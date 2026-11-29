-- Libera o holandês ('nl') nos dois rankings (Time Trial e Caça ao Cérebro).
-- Não apaga nem altera nenhum tempo já enviado: só troca a regra que aceitava apenas 'pt' e 'en'.
alter table public.ranking drop constraint if exists ranking_lingua_check;
alter table public.ranking add constraint ranking_lingua_check check (lingua in ('pt','en','nl'));
alter table public.ranking_cerebro drop constraint if exists ranking_cerebro_lingua_check;
alter table public.ranking_cerebro add constraint ranking_cerebro_lingua_check check (lingua in ('pt','en','nl'));
-- conferência: deve listar as duas regras com 'nl'
select conrelid::regclass as tabela, pg_get_constraintdef(oid) as regra
from pg_constraint where conname in ('ranking_lingua_check','ranking_cerebro_lingua_check');
