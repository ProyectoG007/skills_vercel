# PLAN.md — B'H Asistente Visión

**Proyecto:** Agente asistente por voz y cámara para papá (baja visión, vive solo)
**Arquitectura:** Protocolo B'H (10 capas) · Ciclo de desarrollo: Protocolo E5
**Stack:** Vercel (hosting + cron) · Supabase (DB + auth + realtime + storage) · Claude API (conversación + visión)
**Canal:** PWA propia, privada, familiar. **Sin WhatsApp, sin Meta, sin terceros.**

---

## 1. Visión del Producto

Un asistente que vive en el celular de papá como una app con **3 botones gigantes**,
donde todo se opera **por voz** y todo responde **con voz**:

| Botón | Qué hace |
|-------|----------|
| 🎤 **HABLAR** | Mantiene apretado y pregunta lo que sea. El agente responde hablando. |
| 👁 **VER** | Abre la cámara. El agente describe en voz alta lo que hay adelante: lee cartas, remedios, precios, vencimientos, reconoce objetos. |
| 👨‍👦 **FAMILIA** | Manda audio directo a Guille y su hermano. Las respuestas de ellos se le leen en voz alta. |

Y de fondo, **el sistema está activo 24/7** aunque nadie lo toque:
- Recordatorios hablados (medicación, turnos) vía notificaciones push que hablan.
- Check-in diario: si papá no interactúa en todo el día → alerta a los hijos.

---

## 2. Estado E1 — Entendimiento

| Pregunta | Respuesta | Estado |
|----------|-----------|--------|
| Grado de visión | Pérdida avanzada, ~25-30% en un solo ojo | ⏳ Confirmar detalle |
| Tecnología | Tiene celular. Ya no puede leer WhatsApp. **Sí puede hablarle a un dispositivo.** | ✅ |
| Dolores concretos | — | ⏳ **PENDIENTE: preguntar a papá** |
| Contexto | **Vive solo** → el check-in diario es prioridad alta | ✅ |

**Decisiones tomadas en E1:**
1. ❌ WhatsApp descartado (no lo puede leer + dependencia de Meta es un dolor).
2. ✅ Canal propio: PWA privada entre papá, Guille y hermano.
3. ✅ Hosting en Vercel (serverless alcanza para Fase 1 y 2; Railway solo si algún día
   se agrega dispositivo siempre-escuchando en casa → Fase 3).
4. ⚠️ La cámara sirve para **leer y entender** (2-4 seg por escena). NO se promete
   guiado en la calle en tiempo real: un error ahí es peligroso.

---

## 3. Mapa de las 10 Capas B'H

| Capa | Componente | Implementación en este proyecto |
|------|-----------|--------------------------------|
| 1. Infraestructura | Vercel | Hosting Next.js, funciones serverless, Vercel Cron |
| 2. Base de Datos | Supabase Postgres | `perfiles`, `mensajes`, `recordatorios`, `interacciones`, `alertas` (ver §5) |
| 3. Orquestación | Vercel Cron | `/api/cron/recordatorios` (cada 5 min) + `/api/cron/checkin` (diario) |
| 4. Skills & Tools | Voz + Visión | STT/TTS del navegador (Web Speech API, es-AR) + Claude visión multimodal |
| 5. Persistencia/Memoria | Supabase | Perfil de papá: remedios, rutinas, contactos, historial de interacciones (contexto del agente) |
| 6. Integración/Webhooks | Supabase Realtime + Web Push | Chat familiar en vivo; notificaciones push que hablan |
| 7. Agentes/LLM | Claude API | `claude-sonnet-5` para visión/lectura · `claude-haiku-4-5` para respuestas rápidas de conversación |
| 8. UI/UX | PWA Next.js | 2 vistas: **Pantalla Papá** (3 botones, alto contraste, todo por voz) y **Panel Familia** (chat + estado + config recordatorios) |
| 9. Canales | La PWA misma | Instalada como ícono en pantalla de inicio. Cero terceros. |
| 10. Seguridad/Observabilidad | Supabase Auth + logs | Solo 3 cuentas autorizadas (RLS). Toda interacción queda logueada en `interacciones`. |

---

## 4. Flujos principales (Fase 1)

### Flujo A — HABLAR
```
Papá mantiene apretado 🎤
  → STT navegador (es-AR) transcribe
  → POST /api/agente/hablar { texto }
  → Claude (con memoria: perfil + últimas interacciones desde Supabase)
  → respuesta texto → TTS navegador la lee en voz alta
  → se guarda en `interacciones`
```

### Flujo B — VER
```
Papá toca 👁
  → getUserMedia abre cámara trasera
  → cada captura: canvas → JPEG comprimido (~1024px)
  → POST /api/agente/ver { imagen, pregunta? }
  → Claude visión: describe / lee texto de la imagen
  → TTS lee la descripción en voz alta
  → modo continuo: nueva captura al terminar de hablar (loop manual, no video stream)
```

### Flujo C — FAMILIA
```
Papá toca 👨‍👦 y habla
  → audio se transcribe (y se guarda el audio original en Supabase Storage)
  → INSERT en `mensajes`
  → Supabase Realtime lo empuja al Panel Familia + push notification a los hijos
Respuesta de un hijo (texto o audio)
  → Realtime al celular de papá → TTS la lee en voz alta automáticamente
```

### Flujo D — RECORDATORIOS (24/7)
```
Vercel Cron cada 5 min → /api/cron/recordatorios
  → busca recordatorios activos cuya hora venció y no fueron disparados hoy
  → Web Push al celular de papá
  → al abrirse, la PWA lee el recordatorio en voz alta
  → papá confirma por voz ("listo", "ya la tomé") → se marca cumplido
  → sin confirmación en 30 min → segundo aviso → luego alerta a hijos
```

### Flujo E — CHECK-IN DIARIO (vive solo)
```
Vercel Cron 20:00 → /api/cron/checkin
  → ¿hubo alguna interacción de papá hoy? (query a `interacciones`)
  → NO → INSERT en `alertas` + push a Guille y hermano: "Papá no usó el asistente hoy"
```

---

## 5. Esquema de Base de Datos (Supabase)

Ver `supabase/schema.sql` (ejecutable). Resumen:

```
perfiles        id (=auth.users.id), nombre, rol ('papa'|'familiar'), push_subscription
mensajes        id, autor_id→perfiles, tipo ('audio'|'texto'), texto, audio_url, leido, creado_en
recordatorios   id, titulo, detalle, hora, dias_semana[], activo, creado_por→perfiles
recordatorio_disparos  id, recordatorio_id, fecha, estado ('enviado'|'confirmado'|'escalado')
interacciones   id, usuario_id→perfiles, tipo ('hablar'|'ver'|'familia'), entrada, respuesta, creado_en
alertas         id, tipo ('sin_actividad'|'recordatorio_ignorado'|'sos'), detalle, resuelta, creado_en
memoria         id, clave, valor, actualizado_en   -- hechos estables: remedios, doctor, rutinas
```

**RLS:** solo los 3 usuarios autenticados acceden; papá no ve el panel de config;
los hijos ven todo.

---

## 6. Endpoints (API Routes de Next.js)

| Método | Ruta | Función | Capa |
|--------|------|---------|------|
| POST | `/api/agente/hablar` | Conversación con memoria | 4, 5, 7 |
| POST | `/api/agente/ver` | Descripción/lectura de imagen | 4, 7 |
| POST | `/api/mensajes` | Enviar mensaje al chat familiar | 6 |
| POST | `/api/push/suscribir` | Guardar suscripción Web Push | 6 |
| GET | `/api/cron/recordatorios` | Disparo de recordatorios (Cron, cada 5 min) | 3 |
| GET | `/api/cron/checkin` | Check-in diario 20:00 (Cron) | 3 |

Todos los endpoints validan sesión Supabase; los cron validan `CRON_SECRET`.

---

## 7. Fases y alcance

### ✅ Fase 0 — E2 Estructuración (este commit)
- Repo, PLAN.md, esquema SQL, esqueleto PWA compilando.

### 🔨 Fase 1 — MVP usable por papá
| Módulo | Contenido | Estado |
|--------|-----------|--------|
| 1.1 Pantalla Papá | 3 botones gigantes, alto contraste, TTS de bienvenida | Esqueleto ✅ |
| 1.2 HABLAR | STT + `/api/agente/hablar` + TTS | ⏳ |
| 1.3 VER | Cámara + `/api/agente/ver` + lectura en voz | ⏳ |
| 1.4 Auth | Login simple (link mágico) + RLS | ⏳ |
| 1.5 FAMILIA | Chat con Realtime + lectura en voz | ⏳ |

### Fase 2 — Sistema activo 24/7
- Recordatorios + Web Push hablado + confirmación por voz.
- Check-in diario + alertas.
- Panel Familia completo (config recordatorios, historial).

### Fase 3 — (futuro, requiere servidor persistente → Railway)
- Dispositivo en casa siempre-escuchando (wake word).
- Modo "guiame dentro de casa".

---

## 8. Checklist E5 por módulo

Cada módulo de Fase 1/2 debe pasar por:

- **E1 Entendimiento:** input/output definidos en este PLAN. Sin ambigüedad → no se codea.
- **E2 Estructuración:** qué capas toca, qué tablas, qué endpoint (tabla §6).
- **E3 Ejecución:** código modular, manejo de errores localizado, **todo mensaje de error
  también se dice por voz** (papá no lee pantallas de error).
- **E4 Evaluación:** probar con TTS/STT reales en un Android físico; latencia objetivo:
  HABLAR < 3 seg, VER < 5 seg; cron responde 200; RLS verificada (un anónimo no lee nada).
- **E5 Evolución:** revisar `interacciones` semanalmente → qué usa papá de verdad define
  la próxima iteración. Optimizar costo de tokens (haiku donde alcance).

---

## 9. Seguridad y privacidad (Capa 10)

- Repo **privado**. Datos de salud de una persona real: nunca públicos.
- Supabase RLS en todas las tablas. Solo 3 cuentas.
- API keys solo en variables de entorno de Vercel (nunca en el repo).
- Los audios de papá se guardan en bucket privado con URLs firmadas.
- Log de toda interacción → auditable por la familia, por nadie más.

---

## 10. Variables de entorno

```
ANTHROPIC_API_KEY=          # Claude API
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=  # solo server-side (cron)
CRON_SECRET=                # protege /api/cron/*
VAPID_PUBLIC_KEY=           # Web Push
VAPID_PRIVATE_KEY=
```

---

*B'H — que este proyecto le devuelva independencia a papá.*
