-- S7 (H16): o comprador dono avalia o vencedor de uma cotação encerrada, uma única vez.
-- A nota fica gravada para o fornecedor vencedor, na categoria da cotação; a média por categoria entra no
-- desempate das próximas cotações (historico_categoria, S5).
create function public.avaliar_fornecedor(p_cotacao uuid, p_nota int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cotacao public.cotacoes%rowtype;
begin
  if privado.papel_atual() is distinct from 'comprador' then
    raise exception 'acesso_negado' using errcode = '42501';
  end if;
  if p_nota is null or p_nota not between 1 and 5 then
    raise exception 'nota_invalida' using errcode = '22023';
  end if;

  select * into v_cotacao from public.cotacoes
  where id = p_cotacao and comprador_id = (select auth.uid())
  for update;
  if not found
     or v_cotacao.status <> 'encerrada'
     or v_cotacao.vencedor_id is null
     or exists (select 1 from public.avaliacoes where cotacao_id = p_cotacao) then
    raise exception 'nao_pode_avaliar' using errcode = '22023';
  end if;

  insert into public.avaliacoes (cotacao_id, fornecedor_id, categoria_id, nota, comprador_id)
  values (p_cotacao, v_cotacao.vencedor_id, v_cotacao.categoria_id, p_nota, (select auth.uid()));
end;
$$;

revoke all on function public.avaliar_fornecedor(uuid, int) from public;
grant execute on function public.avaliar_fornecedor(uuid, int) to authenticated;
