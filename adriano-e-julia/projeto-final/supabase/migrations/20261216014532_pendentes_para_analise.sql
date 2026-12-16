-- Desempenho: o encerramento sob leitura roda antes de toda leitura. Antes eram duas idas ao banco em sequência
-- (encerrar_vencidas e a busca das pendentes); agora é uma. O comportamento é o mesmo: encerra pelo relógio do
-- banco, com encerrada_em = prazo (TD-19), e devolve todas as cotações encerradas ainda não analisadas.
-- encerrar_vencidas continua existindo, sem uso no app, para não quebrar quem a chamava.
create or replace function public.pendentes_para_analise()
returns table (id uuid, categoria_id uuid)
language sql
security definer
set search_path = ''
as $$
  with fechadas as (
    update public.cotacoes
    set status = 'encerrada', encerrada_em = prazo
    where status = 'aberta' and prazo <= now()
    returning cotacoes.id, cotacoes.categoria_id
  )
  -- Na mesma instrução, o select abaixo não enxerga o update: as recém-encerradas vêm de "fechadas".
  select f.id, f.categoria_id from fechadas f
  union all
  select c.id, c.categoria_id from public.cotacoes c where c.status = 'encerrada' and c.analisada_em is null
$$;

revoke all on function public.pendentes_para_analise() from public, anon, authenticated;
grant execute on function public.pendentes_para_analise() to service_role;
