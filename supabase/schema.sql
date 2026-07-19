-- B'H Asistente Visión — Esquema Supabase (Capa 2)
-- Ejecutar en el SQL Editor de Supabase o via `supabase db push`.

-- ============================================================
-- Perfiles (extiende auth.users)
-- ============================================================
create table if not exists perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  rol text not null check (rol in ('papa', 'familiar')),
  push_subscription jsonb,
  creado_en timestamptz not null default now()
);

-- ============================================================
-- Chat familiar
-- ============================================================
create table if not exists mensajes (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null references perfiles (id),
  tipo text not null check (tipo in ('audio', 'texto')),
  texto text,
  audio_url text,
  leido boolean not null default false,
  creado_en timestamptz not null default now()
);

-- ============================================================
-- Recordatorios (medicación, turnos) — Capa 3
-- ============================================================
create table if not exists recordatorios (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  detalle text,
  hora time not null,
  dias_semana int[] not null default '{0,1,2,3,4,5,6}', -- 0=domingo
  activo boolean not null default true,
  creado_por uuid not null references perfiles (id),
  creado_en timestamptz not null default now()
);

create table if not exists recordatorio_disparos (
  id uuid primary key default gen_random_uuid(),
  recordatorio_id uuid not null references recordatorios (id) on delete cascade,
  fecha date not null,
  estado text not null default 'enviado'
    check (estado in ('enviado', 'confirmado', 'escalado')),
  creado_en timestamptz not null default now(),
  unique (recordatorio_id, fecha)
);

-- ============================================================
-- Interacciones (log + señal de actividad para check-in) — Capas 5 y 10
-- ============================================================
create table if not exists interacciones (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references perfiles (id),
  tipo text not null check (tipo in ('hablar', 'ver', 'familia')),
  entrada text,
  respuesta text,
  creado_en timestamptz not null default now()
);

create index if not exists interacciones_usuario_fecha
  on interacciones (usuario_id, creado_en desc);

-- ============================================================
-- Alertas a la familia
-- ============================================================
create table if not exists alertas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('sin_actividad', 'recordatorio_ignorado', 'sos')),
  detalle text,
  resuelta boolean not null default false,
  creado_en timestamptz not null default now()
);

-- ============================================================
-- Memoria de largo plazo del agente (hechos estables) — Capa 5
-- ============================================================
create table if not exists memoria (
  id uuid primary key default gen_random_uuid(),
  clave text not null unique,      -- ej: 'remedios', 'doctor_cabecera', 'rutina_maniana'
  valor text not null,
  actualizado_en timestamptz not null default now()
);

-- ============================================================
-- RLS: solo usuarios autenticados de la familia — Capa 10
-- ============================================================
alter table perfiles enable row level security;
alter table mensajes enable row level security;
alter table recordatorios enable row level security;
alter table recordatorio_disparos enable row level security;
alter table interacciones enable row level security;
alter table alertas enable row level security;
alter table memoria enable row level security;

-- Cualquier miembro autenticado de la familia puede leer todo
create policy familia_lee_perfiles on perfiles
  for select using (auth.uid() is not null);
create policy familia_lee_mensajes on mensajes
  for select using (auth.uid() is not null);
create policy familia_escribe_mensajes on mensajes
  for insert with check (auth.uid() = autor_id);
create policy familia_lee_recordatorios on recordatorios
  for select using (auth.uid() is not null);
create policy familiares_gestionan_recordatorios on recordatorios
  for all using (
    exists (select 1 from perfiles p where p.id = auth.uid() and p.rol = 'familiar')
  );
create policy familia_lee_disparos on recordatorio_disparos
  for select using (auth.uid() is not null);
create policy familia_lee_interacciones on interacciones
  for select using (auth.uid() is not null);
create policy usuario_escribe_interacciones on interacciones
  for insert with check (auth.uid() = usuario_id);
create policy familia_lee_alertas on alertas
  for select using (auth.uid() is not null);
create policy familiares_resuelven_alertas on alertas
  for update using (
    exists (select 1 from perfiles p where p.id = auth.uid() and p.rol = 'familiar')
  );
create policy familia_lee_memoria on memoria
  for select using (auth.uid() is not null);
create policy familiares_editan_memoria on memoria
  for all using (
    exists (select 1 from perfiles p where p.id = auth.uid() and p.rol = 'familiar')
  );

-- Nota: los cron jobs usan SUPABASE_SERVICE_ROLE_KEY (bypasea RLS, solo server-side).
