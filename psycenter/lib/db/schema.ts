/** Идемпотентная схема. Каждый запрос выполняется отдельно: HTTP-драйвер Neon не любит пакеты. */
export const SCHEMA: string[] = [
  `create table if not exists site_content (
    key text primary key,
    value jsonb not null,
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists qa_entries (
    id serial primary key,
    question text not null,
    answer text not null,
    keywords text not null default '',
    source text not null default 'admin' check (source in ('admin','ai')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists chat_sessions (
    id uuid primary key,
    ip_hash text,
    booking_draft jsonb,
    created_at timestamptz not null default now(),
    last_at timestamptz not null default now()
  )`,
  `create table if not exists chat_messages (
    id serial primary key,
    session_id uuid not null references chat_sessions(id) on delete cascade,
    role text not null check (role in ('user','assistant')),
    content text not null,
    source text check (source in ('db','ai','booking','crisis','fallback')),
    qa_id int references qa_entries(id) on delete set null,
    edited_at timestamptz,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists chat_messages_session_idx on chat_messages (session_id, id)`,
  `create table if not exists bookings (
    id serial primary key,
    name text not null,
    phone text not null,
    service text not null,
    comment text not null default '',
    origin text not null check (origin in ('form','chat')),
    session_id uuid references chat_sessions(id) on delete set null,
    ip_hash text,
    status text not null default 'new' check (status in ('new','in_progress','done','cancelled')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create index if not exists bookings_status_idx on bookings (status, created_at desc)`,
];
