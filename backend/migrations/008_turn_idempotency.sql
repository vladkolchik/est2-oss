-- Older turns remain valid with a NULL request ID and hash.
alter table public.turns
    add column if not exists request_id uuid,
    add column if not exists request_hash text;

create unique index if not exists turns_session_request_id_uidx
    on public.turns (session_id, request_id)
    where request_id is not null;
