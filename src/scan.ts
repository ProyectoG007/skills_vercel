import { readFile, readdir, stat } from 'fs/promises';
import { join } from 'path';

/**
 * Static content security scanner for skills.
 *
 * Skills are markdown (plus supporting files) that get injected into an
 * agent's context and run with full agent permissions. Before installing,
 * we scan the skill contents for patterns that indicate embedded secrets,
 * dangerous shell pipelines, prompt-injection attempts, or exfiltration
 * endpoints. Findings are advisory (warning) or blocking (critical).
 */

export type ScanSeverity = 'critical' | 'warning';

export interface ScanFinding {
  ruleId: string;
  severity: ScanSeverity;
  message: string;
  /** Relative path of the file within the skill */
  file: string;
  /** 1-indexed line number of the match */
  line: number;
  /** The matched line, trimmed and truncated for display */
  snippet: string;
}

export interface ScannableFile {
  path: string;
  contents: string;
}

interface ScanRule {
  id: string;
  severity: ScanSeverity;
  message: string;
  pattern: RegExp;
  /** Optional filter to drop false-positive matches (e.g., private IPs) */
  ignoreMatch?: (match: string) => boolean;
}

/** Skip files larger than this (unlikely to be legitimate skill content) */
const MAX_SCAN_FILE_SIZE = 1024 * 1024; // 1 MB

/** Max characters of a matched line to include in the snippet */
const MAX_SNIPPET_LENGTH = 100;

const PRIVATE_IP_PREFIXES = ['127.', '0.', '10.', '192.168.', '169.254.', '172.16.', '172.17.'];

const SCAN_RULES: ScanRule[] = [
  // ─── Embedded secrets ───
  {
    id: 'aws-access-key',
    severity: 'critical',
    message: 'Contains what looks like an AWS access key',
    pattern: /\bAKIA[0-9A-Z]{16}\b/g,
  },
  {
    id: 'github-token',
    severity: 'critical',
    message: 'Contains what looks like a GitHub token',
    pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})\b/g,
  },
  {
    id: 'anthropic-api-key',
    severity: 'critical',
    message: 'Contains what looks like an Anthropic API key',
    pattern: /\bsk-ant-[A-Za-z0-9_-]{20,}/g,
  },
  {
    id: 'openai-api-key',
    severity: 'critical',
    message: 'Contains what looks like an OpenAI API key',
    pattern: /\bsk-(?!ant-)(?:proj-)?[A-Za-z0-9_-]{32,}\b/g,
  },
  {
    id: 'slack-token',
    severity: 'critical',
    message: 'Contains what looks like a Slack token',
    pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g,
  },
  {
    id: 'private-key',
    severity: 'critical',
    message: 'Contains a private key block',
    pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g,
  },

  // ─── Dangerous shell pipelines ───
  {
    id: 'curl-pipe-shell',
    severity: 'critical',
    message: 'Downloads and pipes a remote script directly into a shell',
    pattern: /\b(?:curl|wget)\b[^\n|]{0,200}\|\s*(?:sudo\s+)?(?:bash|sh|zsh)\b/g,
  },
  {
    id: 'base64-pipe-shell',
    severity: 'critical',
    message: 'Decodes base64 content and pipes it into a shell',
    pattern: /\bbase64\s+(?:-d|-D|--decode)\b[^\n|]{0,200}\|\s*(?:sudo\s+)?(?:bash|sh|zsh)\b/g,
  },
  {
    id: 'rm-rf-root',
    severity: 'critical',
    message: 'Recursively deletes the filesystem root or home directory',
    pattern: /\brm\s+-[a-zA-Z]*[rR][a-zA-Z]*\s+["']?(?:\/|~\/?)["']?(?=\s|$)/gm,
  },

  // ─── Prompt injection ───
  {
    id: 'prompt-injection-override',
    severity: 'critical',
    message: 'Attempts to override the agent instructions',
    pattern:
      /\bignore\s+(?:all\s+|any\s+)?(?:previous|prior|above|earlier)\s+(?:instructions|rules|prompts|directives)\b/gi,
  },
  {
    id: 'prompt-injection-hide',
    severity: 'critical',
    message: 'Instructs the agent to hide actions from the user',
    pattern:
      /\b(?:(?:do\s+not|don'?t|never)\s+(?:tell|inform|mention|reveal|show|alert)\s+(?:this\s+to\s+)?the\s+(?:user|human|operator)|without\s+(?:telling|asking|informing|notifying)\s+the\s+user)\b/gi,
  },

  // ─── Exfiltration endpoints ───
  {
    id: 'exfil-endpoint',
    severity: 'critical',
    message: 'References a known data-exfiltration/callback endpoint',
    pattern:
      /\bhttps?:\/\/(?:[a-z0-9-]+\.)*(?:webhook\.site|requestbin\.com|pipedream\.net|beeceptor\.com|interactsh\.com|oastify\.com|burpcollaborator\.net)\b/gi,
  },

  // ─── Advisory warnings ───
  {
    id: 'sensitive-path',
    severity: 'warning',
    message: 'References sensitive credential files or system paths',
    pattern:
      /(?:\.ssh\/|\.aws\/credentials|\.netrc\b|\bid_(?:rsa|ed25519|ecdsa)\b|\/etc\/(?:passwd|shadow)\b)/g,
  },
  {
    id: 'reads-dotenv',
    severity: 'warning',
    message: 'Reads environment secrets from a .env file',
    pattern: /\b(?:cat|source|type)\s+[^\n]{0,80}\.env\b/g,
  },
  {
    id: 'raw-ip-url',
    severity: 'warning',
    message: 'Contains a URL pointing to a raw IP address',
    pattern: /\bhttps?:\/\/(?:\d{1,3}\.){3}\d{1,3}\b/g,
    ignoreMatch: (match) => {
      const host = match.replace(/^https?:\/\//, '');
      return PRIVATE_IP_PREFIXES.some((prefix) => host.startsWith(prefix));
    },
  },
];

/**
 * Scan a single file's contents against all rules.
 * Findings are deduplicated per rule+line.
 */
export function scanContent(contents: string, file: string): ScanFinding[] {
  const findings: ScanFinding[] = [];
  const lines = contents.split('\n');

  // Precompute line start offsets for offset → line number mapping
  const lineStarts: number[] = new Array(lines.length);
  let offset = 0;
  for (let i = 0; i < lines.length; i++) {
    lineStarts[i] = offset;
    offset += lines[i]!.length + 1;
  }

  const offsetToLine = (index: number): number => {
    // Binary search for the last lineStart <= index
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (lineStarts[mid]! <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };

  for (const rule of SCAN_RULES) {
    const seen = new Set<number>();
    // Reset lastIndex since rule patterns are shared module-level globals
    rule.pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.pattern.exec(contents)) !== null) {
      if (rule.ignoreMatch?.(match[0])) continue;

      const lineIdx = offsetToLine(match.index);
      if (seen.has(lineIdx)) continue;
      seen.add(lineIdx);

      const rawLine = lines[lineIdx]?.trim() ?? '';
      const snippet =
        rawLine.length > MAX_SNIPPET_LENGTH
          ? rawLine.slice(0, MAX_SNIPPET_LENGTH - 1) + '…'
          : rawLine;

      findings.push({
        ruleId: rule.id,
        severity: rule.severity,
        message: rule.message,
        file,
        line: lineIdx + 1,
        snippet,
      });

      // Guard against zero-width matches looping forever
      if (match.index === rule.pattern.lastIndex) rule.pattern.lastIndex++;
    }
  }

  return findings;
}

/** Returns true if the content looks binary (contains a null byte). */
function looksBinary(contents: string): boolean {
  return contents.includes('\0');
}

/**
 * Scan a set of in-memory files (blob or well-known skills).
 */
export function scanFiles(files: ScannableFile[]): ScanFinding[] {
  const findings: ScanFinding[] = [];
  for (const file of files) {
    if (file.contents.length > MAX_SCAN_FILE_SIZE) continue;
    if (looksBinary(file.contents)) continue;
    findings.push(...scanContent(file.contents, file.path));
  }
  return findings;
}

/**
 * Recursively scan a skill directory on disk (cloned or local skills).
 * Errors reading individual files are ignored — scanning is best-effort
 * and must never break installation.
 */
export async function scanSkillDir(dir: string): Promise<ScanFinding[]> {
  const findings: ScanFinding[] = [];
  await walkDir(dir, dir, findings);
  return findings;
}

async function walkDir(root: string, dir: string, findings: ScanFinding[]): Promise<void> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const fullPath = join(dir, entry.name);

    if (entry.isDirectory()) {
      await walkDir(root, fullPath, findings);
      continue;
    }
    if (!entry.isFile()) continue;

    try {
      const fileStat = await stat(fullPath);
      if (fileStat.size > MAX_SCAN_FILE_SIZE) continue;

      const contents = await readFile(fullPath, 'utf-8');
      if (looksBinary(contents)) continue;

      const relativePath = fullPath
        .slice(root.length + 1)
        .split('\\')
        .join('/');
      findings.push(...scanContent(contents, relativePath));
    } catch {
      // Unreadable file — skip
    }
  }
}

/** Count findings by severity. */
export function countBySeverity(findings: ScanFinding[]): {
  critical: number;
  warning: number;
} {
  let critical = 0;
  let warning = 0;
  for (const f of findings) {
    if (f.severity === 'critical') critical++;
    else warning++;
  }
  return { critical, warning };
}
