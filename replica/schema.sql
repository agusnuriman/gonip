-- Rancangan. Tabel "user" dibuat oleh Better Auth (id bertipe text)
-- dan ditambah kolom: role ('user'|'admin'), formation.

create table questions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  section text not null check (section in ('TWK','TIU','TKP')),
  topic text not null,
  stem text not null,
  figure_svg text,
  -- [{ key: 'A'..'E', text, figureSvg?, points }]
  -- TWK/TIU: satu opsi 5, lainnya 0. TKP: 1-5 masing-masing sekali. Divalidasi Zod.
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 5),
  explanation text not null,
  reference text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on questions (status, section, topic);

create table attempts (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  mode text not null check (mode in ('simulation','practice','retry')),
  formation text not null check (formation in
    ('umum','cumlaude','diaspora','disabilitas','disabilitas_netra','papua')),
  status text not null default 'active' check (status in ('active','submitted','expired')),
  started_at timestamptz not null default now(),
  ends_at timestamptz,
  submitted_at timestamptz,
  score_twk int,
  score_tiu int,
  score_tkp int,
  passed boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint simulation_has_deadline check ((mode = 'simulation') = (ends_at is not null)),
  constraint finished_has_time check ((status = 'active') = (submitted_at is null))
);
create index on attempts (user_id, started_at desc);
create unique index one_active_simulation on attempts (user_id)
  where mode = 'simulation' and status = 'active';

create table attempt_items (
  attempt_id uuid not null references attempts(id) on delete cascade,
  position int not null check (position > 0),
  question_id uuid references questions(id) on delete set null,
  section text not null check (section in ('TWK','TIU','TKP')),
  topic text not null,
  snapshot jsonb not null,
  selected_key text check (selected_key in ('A','B','C','D','E')),
  flagged boolean not null default false,
  points int check (points between 0 and 5),
  revision int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (attempt_id, position)
);
create index on attempt_items (question_id);
create index on attempt_items (attempt_id, topic);
