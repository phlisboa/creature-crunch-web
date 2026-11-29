-- Criatura Crunch - Ranking da Caça ao Cérebro do Brian
-- Cole tudo no SQL Editor do Supabase (projeto crunch-ranking) e clique em "Run". Pode rodar de novo sem problema.
-- Usa a mesma tabela "envios" do Time Trial para o limite anti-spam.

create table if not exists public.ranking_cerebro (
  id         bigint generated always as identity primary key,
  nome       text        not null check (char_length(nome) between 2 and 16
                                         and nome ~ '^[A-Za-z0-9À-ÿ _.\-]+$'),
  tempo_ms   integer     not null check (tempo_ms between 15000 and 300000), -- entre 15 s e 5 min
  lingua     text        not null check (lingua in ('pt','en')),
  criado_em  timestamptz not null default now()
);
create index if not exists ranking_cerebro_tempo_idx on public.ranking_cerebro (lingua, tempo_ms);

alter table public.ranking_cerebro enable row level security;
drop policy if exists "cerebro leitura publica" on public.ranking_cerebro;
create policy "cerebro leitura publica" on public.ranking_cerebro
  for select to anon, authenticated using (true);
revoke insert, update, delete on public.ranking_cerebro from anon, authenticated;
grant select on public.ranking_cerebro to anon, authenticated;

create table if not exists public.envios (
  ip        text,
  criado_em timestamptz not null default now()
);
alter table public.envios enable row level security;
revoke all on public.envios from anon, authenticated;

create or replace function public.enviar_cerebro(p_nome text, p_tempo_ms integer, p_lingua text)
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
  if (select count(*) from envios where ip = v_ip and criado_em > now() - interval '10 minutes') >= 3 then
    raise exception 'limite' using hint = 'Muitos envios seguidos. Tente de novo em alguns minutos.';
  end if;
  if (select count(*) from envios where criado_em > now() - interval '1 minute') >= 30 then
    raise exception 'ocupado' using hint = 'Servidor ocupado. Tente de novo em instantes.';
  end if;
  insert into envios(ip) values (v_ip);
  delete from envios where criado_em < now() - interval '1 day';
  insert into ranking_cerebro(nome, tempo_ms, lingua)
  values (btrim(p_nome), p_tempo_ms, p_lingua)
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.enviar_cerebro(text, integer, text) from public;
grant execute on function public.enviar_cerebro(text, integer, text) to anon, authenticated;
