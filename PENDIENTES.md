# 📋 Pendientes: Envío de PRs a Upstream (vercel-labs/skills)

**Fecha:** 2026-07-19  
**Estado:** En progreso  
**Próximo Hito:** Enviar 5 PRs a vercel-labs/skills

---

## 📊 Resumen de Estado

```
✅ Documentación: 100% completa (5 PRs + guía maestra)
✅ Código: Implementado en fork (proyectog007/skills_vercel)
✅ Pruebas: Pasando en desarrollo
❌ Ramas en fork: POR CREAR
❌ PRs en GitHub: POR CREAR
❌ Merge en upstream: POR COMPLETAR
```

---

## 🎯 Fase 1: Preparación de Ramas

**Dependencia:** Completar antes de crear PRs

### Ramas a Crear

| # | Rama | Basada en | Status |
|---|------|-----------|--------|
| 0 | `pr/security-scanner` | `upstream/main` | ⏳ Pendiente |
| 1 | `pr/update-security-scan` | `upstream/main` | ⏳ Pendiente |
| 2 | `pr/find-trust-signals` | `upstream/main` | ⏳ Pendiente |
| 3 | `pr/scan-command` | `upstream/main` | ⏳ Pendiente |
| 4 | `pr/installation-profiles` | `upstream/main` | ⏳ Pendiente |

### Tareas Específicas por Rama

#### PR #0: Security Scanner
- [ ] Crear rama: `git checkout -b pr/security-scanner upstream/main`
- [ ] Copiar `src/scan.ts` desde development
- [ ] Copiar `test/scan.test.ts`
- [ ] Commit: "feat: Add security scanner module with 100+ rules"
- [ ] Push: `git push origin pr/security-scanner -u`
- [ ] Status: ⏳ Pendiente

#### PR #1: Update Lifecycle Scanning
- [ ] Esperar: PR #0 debe estar merged en upstream
- [ ] Crear rama: `git checkout -b pr/update-security-scan upstream/main`
- [ ] Modificar `src/add.ts` (agregar integración scanner)
- [ ] Modificar `src/update.ts` (agregar post-scan advisory)
- [ ] Commit: "feat: Integrate security scanning in add and update lifecycle"
- [ ] Push: `git push origin pr/update-security-scan -u`
- [ ] Status: ⏳ Pendiente (bloqueado por PR #0)

#### PR #2: Trust Signals
- [ ] Crear rama: `git checkout -b pr/find-trust-signals upstream/main`
- [ ] Modificar `src/find.ts` (agregar badges)
- [ ] Commit: "feat: Add trust signals to skill discovery"
- [ ] Push: `git push origin pr/find-trust-signals -u`
- [ ] Status: ⏳ Pendiente

#### PR #3: Scan Command
- [ ] Esperar: PR #0 debe estar merged en upstream
- [ ] Crear rama: `git checkout -b pr/scan-command upstream/main`
- [ ] Copiar `src/scan-command.ts`
- [ ] Modificar `src/cli.ts` (agregar case 'scan')
- [ ] Commit: "feat: Add independent 'npx skills scan' command"
- [ ] Push: `git push origin pr/scan-command -u`
- [ ] Status: ⏳ Pendiente (bloqueado por PR #0)

#### PR #4: Installation Profiles
- [ ] Crear rama: `git checkout -b pr/installation-profiles upstream/main`
- [ ] Modificar `src/add.ts` (agregar filtrado por profile)
- [ ] Commit: "feat: Add installation profiles (minimal/recommended/complete)"
- [ ] Push: `git push origin pr/installation-profiles -u`
- [ ] Status: ⏳ Pendiente

---

## 🌐 Fase 2: Crear PRs en GitHub

**Requisito:** Todas las ramas pushed a fork

### Orden de Creación (CRÍTICO: respetar dependencias)

#### Paso 1: Crear PR #0 (Foundation)
```
Ir a: https://github.com/vercel-labs/skills/compare/main...tu-usuario:pr/security-scanner
Base: vercel-labs/skills / main
Head: tu-usuario/skills / pr/security-scanner
Title: feat: Add security scanner module with 100+ rules
Body: (Copiar de MASTER_PR_CONSOLIDATION.md - sección PR #0)
```
- [ ] PR creado
- [ ] Asignado a reviewers
- [ ] Status: ⏳ En review

#### Paso 2: Esperar Merge PR #0
- [ ] PR #0 aprobado
- [ ] PR #0 merged en upstream/main
- [ ] Pull upstream/main localmente: `git fetch upstream && git pull upstream main`

#### Paso 3: Crear PR #1 (Después de merge PR #0)
```
Ir a: https://github.com/vercel-labs/skills/compare/main...tu-usuario:pr/update-security-scan
Title: feat: Integrate security scanning in add and update lifecycle
Body: (Copiar de MASTER_PR_CONSOLIDATION.md - sección PR #1)
Mencionar: Depends on PR #0
```
- [ ] PR creado
- [ ] Asignado a reviewers
- [ ] Status: ⏳ En review

#### Paso 4: Crear PR #2 (Independiente)
```
Ir a: https://github.com/vercel-labs/skills/compare/main...tu-usuario:pr/find-trust-signals
Title: feat: Add trust signals to skill discovery (badges)
Body: (Copiar de MASTER_PR_CONSOLIDATION.md - sección PR #2)
```
- [ ] PR creado
- [ ] Status: ⏳ En review

#### Paso 5: Crear PR #3 (Después de merge PR #0)
```
Ir a: https://github.com/vercel-labs/skills/compare/main...tu-usuario:pr/scan-command
Title: feat: Add independent 'npx skills scan' command for pre-audit
Body: (Copiar de MASTER_PR_CONSOLIDATION.md - sección PR #3)
Mencionar: Depends on PR #0
```
- [ ] PR creado
- [ ] Status: ⏳ En review

#### Paso 6: Crear PR #4 (Independiente)
```
Ir a: https://github.com/vercel-labs/skills/compare/main...tu-usuario:pr/installation-profiles
Title: feat: Add installation profiles (minimal/recommended/complete)
Body: (Copiar de MASTER_PR_CONSOLIDATION.md - sección PR #4)
```
- [ ] PR creado
- [ ] Status: ⏳ En review

---

## 🔍 Fase 3: Monitoreo y Merge

### Monitoreo de PRs
- [ ] Activar notificaciones GitHub: https://github.com/settings/notifications
- [ ] Watch repository: vercel-labs/skills
- [ ] Crear Routine para chequear status cada 1 hora (OPCIONAL)

### Feedback y Cambios
- [ ] PR #0: Responder a comentarios de review
- [ ] PR #0: Implementar cambios solicitados
- [ ] PR #0: Esperar aprobación
- [ ] PR #1: Responder feedback (después de merge PR #0)
- [ ] PR #2: Responder feedback
- [ ] PR #3: Responder feedback (después de merge PR #0)
- [ ] PR #4: Responder feedback

### Merge
- [ ] PR #0: ✅ Merged
- [ ] PR #1: ✅ Merged (después de PR #0)
- [ ] PR #2: ✅ Merged
- [ ] PR #3: ✅ Merged (después de PR #0)
- [ ] PR #4: ✅ Merged

---

## 📁 Archivos de Referencia

**Documentación completada (en scratchpad):**

```
/tmp/claude-0/.../scratchpad/
├── PR0_SECURITY_SCANNER.md          (400 líneas)
├── PR1_UPDATE_SECURITY_SCAN.md       (350 líneas)
├── PR2_TRUST_SIGNALS.md              (300 líneas)
├── PR3_SCAN_COMMAND.md               (300 líneas)
├── PR4_INSTALLATION_PROFILES.md      (350 líneas)
└── MASTER_PR_CONSOLIDATION.md        (550 líneas) ← GUÍA MAESTRA
```

**Archivos de código en fork:**

```
/home/user/skills_vercel/src/
├── scan.ts                  ✅ Implementado (PR #0)
├── scan-command.ts          ✅ Implementado (PR #3)
├── add.ts                   ✅ Modificado (PR #1, #4)
├── update.ts                ✅ Modificado (PR #1)
├── find.ts                  ✅ Modificado (PR #2)
└── cli.ts                   ✅ Modificado (PR #1, #3)

/home/user/skills_vercel/test/
├── scan.test.ts             ✅ Implementado (PR #0)
└── (tests otros)            ✅ Actualizado según cambios
```

---

## 🚀 Próximos Pasos Inmediatos

### HOY (Fase 1)
1. Crear 5 ramas locales desde `upstream/main`
2. Copiar/adaptar archivos según PR #
3. Push a fork (origin)
4. Verificar que GitHub ve las ramas

### MAÑANA (Fase 2)
1. Crear PR #0 en GitHub manualmente
2. Pedir review a maintainers vercel-labs
3. Esperar feedback

### SEMANA (Fase 3)
1. Iterar PR #0 según feedback
2. Una vez merged: crear PR #1, #3
3. Crear PR #2, #4 en paralelo
4. Responder feedback en todos

---

## 📝 Notas Importantes

### Dependencias Críticas
```
PR #0 (Scanner) 
  ├→ PR #1 (Update Scanning) - BLOQUEADO hasta merge #0
  └→ PR #3 (Scan Command) - BLOQUEADO hasta merge #0

PR #2 (Trust Signals) - INDEPENDIENTE
PR #4 (Profiles) - INDEPENDIENTE
```

### Guía de Referencia
- **Crear ramas:** Ver MASTER_PR_CONSOLIDATION.md → "Instrucciones para Envío Manual en GitHub"
- **Descripciones PR:** Copy-paste directamente de MASTER_PR_CONSOLIDATION.md → "Descripciones de PR para GitHub"
- **Solucionar problemas:** Revisar archivos PR0_*.md, PR1_*.md, etc. para detalles técnicos

### Comunicación
Si los reviewers solicitan cambios:
1. Hacer cambios en la rama correspondiente
2. Push nuevos commits (NO force push)
3. GitHub actualiza PR automáticamente
4. Comentar en PR: "Cambios implementados, listo para re-review"

---

## ✅ Definición de Éxito

**Fase 1 Completada:** Todas las 5 ramas creadas y pushed  
**Fase 2 Completada:** Todos los 5 PRs creados en GitHub  
**Fase 3 Completada:** Mínimo PR #0 merged en vercel-labs/skills  
**Victory:** Todos los 5 PRs merged → vercel-labs/skills es enterprise-grade 🎉

---

**Actualizado:** 2026-07-19  
**Responsable:** Claude Code (Haiku 4.5)  
**Estado de CI/CD:** Local testing pasa ✅
