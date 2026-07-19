# B'H Asistente Visión

Asistente familiar por **voz y cámara** para papá (baja visión, vive solo).
PWA privada — sin WhatsApp, sin Meta, sin terceros.

**📋 Plan completo:** [PLAN.md](./PLAN.md) — arquitectura B'H (10 capas), protocolo E5,
flujos, esquema de datos y roadmap.

## Stack

- **Vercel** — hosting, funciones serverless, cron (Capas 1 y 3)
- **Supabase** — Postgres, Auth, Realtime, Storage (Capas 2, 5, 6, 10)
- **Claude API** — conversación + visión multimodal (Capa 7)
- **Next.js PWA** — pantalla de 3 botones gigantes, todo por voz (Capas 8 y 9)

## Desarrollo local

```bash
npm install
npm run dev
# abrir http://localhost:3000
```

## Deploy

1. Crear proyecto en Supabase y ejecutar `supabase/schema.sql`.
2. Importar este repo en Vercel.
3. Cargar las variables de entorno (ver PLAN.md §10).
4. Deploy. En el celular de papá: abrir la URL → "Agregar a pantalla de inicio".

## Estado

- ✅ Fase 0 — Estructuración (plan + esquema + esqueleto PWA)
- 🔨 Fase 1 — HABLAR · VER · FAMILIA
- ⏳ Fase 2 — Recordatorios 24/7 + check-in diario
