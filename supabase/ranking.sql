-- Criatura Crunch - Ranking do Time Trial
-- Cole tudo no SQL Editor do Supabase e clique em "Run". Pode rodar de novo sem problema.

-- 1) Tabela do ranking (qualquer um pode LER; ninguém grava direto)
create table if not exists public.ranking (
  id         bigint generated always as identity primary key,
  nome       text        not null check (char_length(nome) between 2 and 16
                                         and nome ~ '^[A-Za-z0-9À-ÿ _.\-]+$'),
  tempo_ms   integer     not null check (tempo_ms between 180000 and 86400000), -- entre 3 min e 24 h
  lingua     text        not null check (lingua in ('pt','en')),
  criado_em  timestamptz not null default now()
);
create index if not exists ranking_tempo_idx on public.ranking (lingua, tempo_ms);

alter table public.ranking enable row level security;
drop policy if exists "ranking leitura publica" on public.ranking;
create policy "ranking leitura publica" on public.ranking
  for select to anon, authenticated using (true);
revoke insert, update, delete on public.ranking from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.ranking to anon, authenticated;  -- sem isso a leitura dá "permission denied"

-- 2) Registro interno de envios (para limitar spam). Invisível para o público.
create table if not exists public.envios (
  ip        text,
  criado_em timestamptz not null default now()
);
alter table public.envios enable row level security;
revoke all on public.envios from anon, authenticated;

-- 3) Única porta de entrada para gravar um tempo, com as validações
create or replace function public.enviar_tempo(p_nome text, p_tempo_ms integer, p_lingua text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ip text;
  v_id bigint;
begin
  v_ip := coalesce(nullif(split_part(
            coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1), ''),
            'desconhecido');

  -- no máximo 3 envios a cada 10 minutos por conexão
  if (select count(*) from envios where ip = v_ip and criado_em > now() - interval '10 minutes') >= 3 then
    raise exception 'limite' using hint = 'Muitos envios seguidos. Tente de novo em alguns minutos.';
  end if;
  -- trava geral contra enxurrada
  if (select count(*) from envios where criado_em > now() - interval '1 minute') >= 30 then
    raise exception 'ocupado' using hint = 'Servidor ocupado. Tente de novo em instantes.';
  end if;

  insert into envios(ip) values (v_ip);
  delete from envios where criado_em < now() - interval '1 day';

  insert into ranking(nome, tempo_ms, lingua)
  values (btrim(p_nome), p_tempo_ms, p_lingua)
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.enviar_tempo(text, integer, text) from public;
grant execute on function public.enviar_tempo(text, integer, text) to anon, authenticated;
