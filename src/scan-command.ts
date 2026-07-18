import { existsSync } from 'fs';
import { join } from 'path';
import * as p from '@clack/prompts';
import { scanSkillDir, countBySeverity, type ScanFinding } from './scan.ts';
import { sanitizeMetadata } from './sanitize.ts';
import { cloneRepo, cleanupTempDir } from './git.ts';
import { parseSource } from './source-parser.ts';

const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[38;5;102m';
const TEXT = '\x1b[38;5;145m';

interface ScanOptions {
  json?: boolean;
}

/**
 * Display scan findings in human-readable format
 */
function displayFindings(skillPath: string, findings: ScanFinding[], skillName?: string): void {
  if (findings.length === 0) {
    console.log(`${TEXT}✓${RESET} No security issues found`);
    return;
  }

  const { critical, warning } = countBySeverity(findings);
  const name = skillName || skillPath;

  console.log();
  console.log(`${TEXT}Security Scan Results: ${sanitizeMetadata(name)}${RESET}`);
  console.log(`${DIM}${'-'.repeat(60)}${RESET}`);

  for (const f of findings) {
    const badge =
      f.severity === 'critical' ? `${TEXT}⚠ critical${RESET}` : `${DIM}◦ warning${RESET}`;
    console.log(`${badge}`);
    console.log(`  ${f.message}`);
    console.log(`  ${DIM}${f.file}:${f.line}${RESET}`);
    if (f.snippet) {
      console.log(`  ${DIM}${f.snippet}${RESET}`);
    }
    console.log();
  }

  console.log(`${DIM}${'-'.repeat(60)}${RESET}`);
  console.log(`${TEXT}Summary:${RESET}`);
  if (critical > 0) {
    console.log(`  ${TEXT}${critical} critical issue${critical === 1 ? '' : 's'}${RESET}`);
  }
  if (warning > 0) {
    console.log(`  ${DIM}${warning} warning${warning === 1 ? '' : 's'}${RESET}`);
  }
}

/**
 * Output scan findings in JSON format
 */
function outputJSON(skillPath: string, findings: ScanFinding[], skillName?: string): void {
  const { critical, warning } = countBySeverity(findings);
  const result = {
    skill: skillName || skillPath,
    path: skillPath,
    findings: findings.map((f) => ({
      ruleId: f.ruleId,
      severity: f.severity,
      message: f.message,
      file: f.file,
      line: f.line,
      snippet: f.snippet,
    })),
    summary: {
      critical,
      warning,
      total: findings.length,
    },
  };
  console.log(JSON.stringify(result, null, 2));
}

/**
 * Scan a local skill directory
 */
export async function scanLocalSkill(skillPath: string, options: ScanOptions): Promise<void> {
  if (!existsSync(skillPath)) {
    console.error(`${TEXT}✗${RESET} Skill directory not found: ${skillPath}`);
    process.exit(1);
  }

  const spinner = p.spinner();
  spinner.start('Scanning skill...');

  try {
    const findings = await scanSkillDir(skillPath);
    spinner.stop('Scan complete');

    if (options.json) {
      outputJSON(skillPath, findings);
    } else {
      displayFindings(skillPath, findings);
    }

    const { critical } = countBySeverity(findings);
    if (critical > 0) {
      process.exit(1);
    }
  } catch (err) {
    spinner.stop('Scan failed');
    console.error(
      `${TEXT}✗${RESET} Error scanning skill:`,
      err instanceof Error ? err.message : err
    );
    process.exit(1);
  }
}

/**
 * Scan a skill from a GitHub repository
 */
export async function scanGitHubSkill(
  ownerRepo: string,
  skillName?: string,
  options?: ScanOptions
): Promise<void> {
  const opts = options || {};
  let tempDir: string | null = null;

  try {
    const spinner = p.spinner();
    spinner.start(`Cloning ${ownerRepo}...`);

    tempDir = await cloneRepo(ownerRepo);
    const skillPath = skillName ? join(tempDir, skillName) : tempDir;

    if (!existsSync(skillPath)) {
      spinner.stop('Clone failed');
      console.error(`${TEXT}✗${RESET} Skill not found in repository: ${skillName || 'root'}`);
      process.exit(1);
    }

    spinner.start('Scanning skill...');
    const findings = await scanSkillDir(skillPath);
    spinner.stop('Scan complete');

    if (opts.json) {
      outputJSON(skillPath, findings, skillName || ownerRepo);
    } else {
      displayFindings(skillPath, findings, skillName || ownerRepo);
    }

    const { critical } = countBySeverity(findings);
    if (critical > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error(
      `${TEXT}✗${RESET} Error scanning repository:`,
      err instanceof Error ? err.message : err
    );
    process.exit(1);
  } finally {
    if (tempDir) {
      await cleanupTempDir(tempDir);
    }
  }
}

/**
 * Parse scan command arguments
 * Usage:
 *   npx skills scan ./my-skill
 *   npx skills scan owner/repo
 *   npx skills scan owner/repo/my-skill
 */
export function parseScanOptions(args: string[]): {
  target?: string;
  json: boolean;
  skillName?: string;
} {
  const options: ReturnType<typeof parseScanOptions> = {
    json: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--json') {
      options.json = true;
    } else if (!arg.startsWith('-')) {
      options.target = arg;
    }
  }

  return options;
}

/**
 * Main scan command handler
 */
export async function runScan(args: string[] = []): Promise<void> {
  const options = parseScanOptions(args);

  if (!options.target) {
    console.log(`
${BOLD}Usage:${RESET} skills scan <target> [options]

${BOLD}Targets:${RESET}
  ./path/to/skill      Scan a local skill directory
  owner/repo           Scan a GitHub repository
  owner/repo/skillname Scan a specific skill in a repo

${BOLD}Options:${RESET}
  --json               Output results as JSON

${BOLD}Examples:${RESET}
  npx skills scan ./my-skill
  npx skills scan vercel-labs/agent-skills
  npx skills scan vercel-labs/agent-skills/pr-review --json
`);
    process.exit(0);
  }

  // Determine if target is local or remote
  if (
    options.target.startsWith('./') ||
    options.target.startsWith('/') ||
    options.target.startsWith('~')
  ) {
    // Local path
    await scanLocalSkill(options.target, { json: options.json });
  } else if (options.target.includes('/')) {
    // GitHub repository (owner/repo or owner/repo/skillname)
    const parts = options.target.split('/');
    if (parts.length === 2) {
      // owner/repo
      await scanGitHubSkill(options.target, undefined, { json: options.json });
    } else if (parts.length === 3) {
      // owner/repo/skillname
      const ownerRepo = `${parts[0]}/${parts[1]}`;
      const skillName = parts[2];
      await scanGitHubSkill(ownerRepo, skillName, { json: options.json });
    } else {
      console.error(`${TEXT}✗${RESET} Invalid GitHub path: ${options.target}`);
      process.exit(1);
    }
  } else {
    console.error(`${TEXT}✗${RESET} Invalid target: ${options.target}`);
    console.error(`  Expected: ./path/to/skill or owner/repo or owner/repo/skillname`);
    process.exit(1);
  }
}
