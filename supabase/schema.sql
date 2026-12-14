-- =====================================================================
-- FocoYa · Esquema de base de datos para Supabase
-- Ejecuta este archivo completo en: Supabase > SQL Editor > New query > Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Perfiles (uno por usuario). El nombre NO se guarda: solo un código.
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  codigo           text unique not null,
  grupo            text check (grupo in ('A', 'B')),          -- lo asigna el investigador
  rol              text not null default 'participante'
                   check (rol in ('participante', 'investigador')),
  idioma           text not null default 'es' check (idioma in ('es', 'en', 'qu')),
  consentimiento_at timestamptz,
  created_at       timestamptz not null default now()
);

-- Código seudónimo legible, p. ej. FY-7K2Q9
create or replace function public.generar_codigo()
returns text language sql volatile as $$
  select 'FY-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));
$$;

-- Crea el perfil automáticamente al registrarse
create or replace function public.crear_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
declare nuevo text;
begin
  loop
    nuevo := public.generar_codigo();
    exit when not exists (select 1 from public.profiles where codigo = nuevo);
  end loop;
  insert into public.profiles (id, codigo) values (new.id, nuevo);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- ¿El usuario actual es investigador?
create or replace function public.es_investigador()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and rol = 'investigador');
$$;

-- ---------------------------------------------------------------------
-- 2. Tareas académicas
-- ---------------------------------------------------------------------
create table if not exists public.tasks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  curso         text not null,
  titulo        text not null,
  vence         timestamptz,
  prioridad     smallint not null default 2 check (prioridad between 1 and 3), -- 1 alta, 2 media, 3 baja
  estado        text not null default 'pendiente' check (estado in ('pendiente', 'en_progreso', 'hecha')),
  completada_at timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists tasks_user_idx on public.tasks (user_id, vence);

-- ---------------------------------------------------------------------
-- 3. Sesiones de concentración (bitácora)
-- ---------------------------------------------------------------------
create table if not exists public.sessions (
  id                 uuid primary key,                        -- lo genera la app (evita duplicados)
  user_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
  origen             text not null check (origen in ('nfc', 'qr', 'manual')),
  lugar              text,
  inicio             timestamptz not null,
  fin                timestamptz,
  minutos_planeados  smallint not null,
  minutos_activos    numeric(6,1),
  minutos_fuera      numeric(6,1),
  interrupciones     integer,
  completada         boolean,
  cierre             text check (cierre in ('tiempo', 'manual', 'anomalo')),
  version_app        text,
  created_at         timestamptz not null default now()
);
create index if not exists sessions_user_idx on public.sessions (user_id, inicio);

-- ---------------------------------------------------------------------
-- 4. Cuestionario de distracción digital (D1–D6, escala 0–4)
--    Puntaje = 25 × promedio de ítems válidos (con 5 o 6 respondidos y ≥ 1 día de estudio)
-- ---------------------------------------------------------------------
create table if not exists public.questionnaires (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  momento       text not null check (momento in ('pre', 'post')),
  dias_estudio  smallint not null check (dias_estudio between 0 and 7),
  d1 smallint check (d1 between 0 and 4),
  d2 smallint check (d2 between 0 and 4),
  d3 smallint check (d3 between 0 and 4),
  d4 smallint check (d4 between 0 and 4),
  d5 smallint check (d5 between 0 and 4),
  d6 smallint check (d6 between 0 and 4),
  puntaje       numeric(5,1),
  created_at    timestamptz not null default now(),
  unique (user_id, momento)
);

create or replace function public.calcular_puntaje()
returns trigger language plpgsql as $$
declare
  n int := 0; s int := 0;
  v smallint;
begin
  foreach v in array array[new.d1, new.d2, new.d3, new.d4, new.d5, new.d6] loop
    if v is not null then n := n + 1; s := s + v; end if;
  end loop;
  if new.dias_estudio >= 1 and n >= 5 then
    new.puntaje := round(25.0 * s / n, 1);
  else
    new.puntaje := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_puntaje on public.questionnaires;
create trigger trg_puntaje before insert or update on public.questionnaires
  for each row execute function public.calcular_puntaje();

-- ---------------------------------------------------------------------
-- 5. Seguridad por filas (RLS): cada persona ve solo lo suyo;
--    el investigador puede leer todo (solo lectura).
-- ---------------------------------------------------------------------
alter table public.profiles       enable row level security;
alter table public.tasks          enable row level security;
alter table public.sessions       enable row level security;
alter table public.questionnaires enable row level security;

-- profiles
drop policy if exists "perfil propio lectura" on public.profiles;
create policy "perfil propio lectura" on public.profiles
  for select using (id = auth.uid() or public.es_investigador());
drop policy if exists "perfil propio edicion" on public.profiles;
create policy "perfil propio edicion" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Un participante no puede cambiarse de grupo ni de rol desde la app
create or replace function public.proteger_perfil()
returns trigger language plpgsql as $$
begin
  if not public.es_investigador() and auth.uid() is not null then
    new.grupo := old.grupo;
    new.rol := old.rol;
    new.codigo := old.codigo;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_proteger_perfil on public.profiles;
create trigger trg_proteger_perfil before update on public.profiles
  for each row execute function public.proteger_perfil();

-- tasks
drop policy if exists "tareas propias" on public.tasks;
create policy "tareas propias" on public.tasks
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- sessions
drop policy if exists "sesiones propias" on public.sessions;
create policy "sesiones propias" on public.sessions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "sesiones investigador" on public.sessions;
create policy "sesiones investigador" on public.sessions
  for select using (public.es_investigador());

-- questionnaires
drop policy if exists "cuestionarios propios" on public.questionnaires;
create policy "cuestionarios propios" on public.questionnaires
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "cuestionarios investigador" on public.questionnaires;
create policy "cuestionarios investigador" on public.questionnaires
  for select using (public.es_investigador());

-- ---------------------------------------------------------------------
-- 6. Vista resumen para el investigador (solo códigos, sin correos)
-- ---------------------------------------------------------------------
create or replace view public.resumen_participantes
with (security_invoker = true) as
select
  p.codigo,
  p.grupo,
  pre.puntaje  as puntaje_pre,
  post.puntaje as puntaje_post,
  post.puntaje - pre.puntaje as cambio,
  count(s.id) filter (where s.origen in ('nfc', 'qr') and s.fin is not null)            as sesiones_nfc_qr,
  count(s.id) filter (where s.origen = 'manual' and s.fin is not null)                  as sesiones_manuales,
  coalesce(sum(s.minutos_activos) filter (where s.fin is not null), 0)                  as minutos_activos,
  sum(s.interrupciones) filter (where s.fin is not null)                                as interrupciones,
  case when sum(s.minutos_activos + coalesce(s.minutos_fuera, 0)) filter (where s.fin is not null) > 0
       then round(sum(s.interrupciones) filter (where s.fin is not null)
                  / (sum(s.minutos_activos + coalesce(s.minutos_fuera, 0)) filter (where s.fin is not null) / 60.0), 2)
  end as interrupciones_por_hora
from public.profiles p
left join public.questionnaires pre  on pre.user_id = p.id and pre.momento = 'pre'
left join public.questionnaires post on post.user_id = p.id and post.momento = 'post'
left join public.sessions s on s.user_id = p.id
where p.rol = 'participante'
group by p.id, p.codigo, p.grupo, pre.puntaje, post.puntaje;

grant select on public.resumen_participantes to authenticated;
