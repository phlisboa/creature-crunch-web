-- Anonymous player counter / Contador anônimo de jogadores (applied as migration "contador_jogadores", 2026-12-06).
-- No personal data: only a random id per browser, time played, mode, language and device type.
-- Sem dados pessoais: só um id aleatório por navegador, tempo jogado, modo, idioma e tipo de aparelho.
create table if not exists public.sessoes (
  id uuid primary key,
  jogador uuid not null,
  inicio timestamptz not null default now(),
  atualizado timestamptz not null default now(),
  segundos integer not null default 0 check (segundos between 0 and 43200),
  modo text not null default 'menu' check (modo in ('menu','historia','tt','caca')),
  lingua text check (lingua in ('pt','en','nl')),
  aparelho text check (aparelho in ('cel','pc'))
);
create index if not exists sessoes_jogador_idx on public.sessoes (jogador, inicio);
create index if not exists sessoes_inicio_idx on public.sessoes (inicio);

alter table public.sessoes enable row level security;
-- no policy: nobody reads or writes the table directly through the API
revoke all on public.sessoes from anon, authenticated;

-- Writing: only through this function (creates or updates its own session).
create or replace function public.registrar_sessao(
  p_sessao uuid, p_jogador uuid, p_segundos integer,
  p_modo text default 'menu', p_lingua text default null, p_aparelho text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_modo text := case when p_modo in ('menu','historia','tt','caca') then p_modo else 'menu' end;
  v_lingua text := case when p_lingua in ('pt','en','nl') then p_lingua else null end;
  v_aparelho text := case when p_aparelho in ('cel','pc') then p_aparelho else null end;
  v_seg integer := greatest(0, least(coalesce(p_segundos, 0), 43200));
  r public.sessoes%rowtype;
begin
  if p_sessao is null or p_jogador is null then return; end if;
  select * into r from public.sessoes where id = p_sessao;
  if found then
    if r.jogador <> p_jogador then return; end if;
    update public.sessoes set
      -- time never exceeds real elapsed time since start (+90 s slack)
      segundos = least(greatest(r.segundos, v_seg),
                       extract(epoch from (now() - r.inicio))::int + 90, 43200),
      modo = case when v_modo <> 'menu' then v_modo else r.modo end,
      lingua = coalesce(v_lingua, r.lingua),
      atualizado = now()
    where id = p_sessao;
  else
    -- abuse limits: 30 sessions/hour per browser, 300 new sessions/minute overall
    if (select count(*) from public.sessoes where jogador = p_jogador and inicio > now() - interval '1 hour') >= 30 then return; end if;
    if (select count(*) from public.sessoes where inicio > now() - interval '1 minute') >= 300 then return; end if;
    insert into public.sessoes (id, jogador, segundos, modo, lingua, aparelho)
    values (p_sessao, p_jogador, least(v_seg, 90), v_modo, v_lingua, v_aparelho);
  end if;
end;
$$;

-- Reading: aggregated numbers only (shown at /estatisticas).
create or replace function public.estatisticas_crunch()
returns json
language sql
stable
security definer
set search_path = public
as $$
  with s as (select * from public.sessoes),
  j as (select jogador, sum(segundos) seg from s group by jogador),
  dias as (
    select d::date dia,
      (select count(distinct jogador) from s where s.inicio >= d and s.inicio < d + interval '1 day') jogadores
    from generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') d)
  select json_build_object(
    'jogadores', (select count(*) from j),
    'jogadores_1min', (select count(*) from j where seg >= 60),
    'sessoes', (select count(*) from s),
    'sessoes_jogo', (select count(*) from s where modo <> 'menu'),
    'horas_total', round(coalesce((select sum(segundos) from s), 0) / 3600.0, 1),
    'min_media_sessao', round(coalesce((select avg(segundos) from s where segundos >= 60), 0) / 60.0, 1),
    'min_media_jogador', round(coalesce((select avg(seg) from j where seg >= 60), 0) / 60.0, 1),
    'hoje', (select count(distinct jogador) from s where inicio >= date_trunc('day', now())),
    'ult7', (select count(distinct jogador) from s where inicio >= now() - interval '7 days'),
    'ult30', (select count(distinct jogador) from s where inicio >= now() - interval '30 days'),
    'por_lingua', (select coalesce(json_object_agg(coalesce(lingua,'?'), n), '{}') from (select lingua, count(distinct jogador) n from s group by lingua) x),
    'por_aparelho', (select coalesce(json_object_agg(coalesce(aparelho,'?'), n), '{}') from (select aparelho, count(distinct jogador) n from s group by aparelho) x),
    'por_modo', (select coalesce(json_object_agg(modo, n), '{}') from (select modo, count(*) n from s group by modo) x),
    'dias', (select json_agg(json_build_object('dia', dia, 'n', jogadores) order by dia) from dias),
    'ranking_tt', (select count(*) from public.ranking),
    'ranking_cerebro', (select count(*) from public.ranking_cerebro),
    'desde', (select min(inicio) from s)
  );
$$;

revoke all on function public.registrar_sessao(uuid, uuid, integer, text, text, text) from public;
revoke all on function public.estatisticas_crunch() from public;
grant execute on function public.registrar_sessao(uuid, uuid, integer, text, text, text) to anon, authenticated;
grant execute on function public.estatisticas_crunch() to anon, authenticated;
