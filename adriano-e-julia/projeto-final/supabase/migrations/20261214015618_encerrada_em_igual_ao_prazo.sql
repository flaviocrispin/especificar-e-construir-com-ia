-- `encerrada_em` é o prazo da cotação (decisão do Adriano e da Julia em 14/12/2026).
--
-- O encerramento acontece sob leitura: cotações que venceram em momentos diferentes podem ser encerradas pela mesma
-- leitura. Com `encerrada_em = now()` elas empatavam, e a R2, que ordena por (encerrada_em, id), passava a ordená-las
-- pelo UUID, que é aleatório. O prazo é o momento em que a cotação de fato fechou para propostas (o mesmo limite que
-- salvar_proposta usa). As cotações já encerradas não são reescritas: ver TD-19.
create or replace function public.encerrar_vencidas()
returns setof uuid
language sql
security definer
set search_path = ''
as $$
  update public.cotacoes
  set status = 'encerrada', encerrada_em = prazo
  where status = 'aberta' and prazo <= now()
  returning id
$$;

revoke all on function public.encerrar_vencidas() from public, anon, authenticated;
grant execute on function public.encerrar_vencidas() to service_role;
