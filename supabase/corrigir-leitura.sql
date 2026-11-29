-- Criatura Crunch: libera a LEITURA do ranking para o jogo (a gravação continua só pela função enviar_tempo)
grant usage on schema public to anon, authenticated;
grant select on public.ranking to anon, authenticated;
grant execute on function public.enviar_tempo(text, integer, text) to anon, authenticated;
-- mostra o que já foi gravado
select id, nome, tempo_ms, lingua, criado_em from public.ranking order by id desc limit 20;
