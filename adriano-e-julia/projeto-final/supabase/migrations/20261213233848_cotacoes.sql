-- S3 (H3, H4): criação de cotação e contagem de propostas para o comprador.
--
-- As funções são `security definer` porque a API não tem permissão de escrita nas tabelas (ver S1): cada uma
-- confere sozinha quem chama (auth.uid() e o papel em `perfis`) antes de gravar ou responder.

create function public.criar_cotacao(
  p_titulo text,
  p_categoria uuid,
  p_prazo timestamptz,
  p_itens jsonb,          -- [{ "descricao": "...", "quantidade": 10 }, ...]
  p_fornecedores uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_convidados uuid[];
begin
  if privado.papel_atual() is distinct from 'comprador' then
    raise exception 'acesso_negado' using errcode = '42501';
  end if;
  if p_prazo is null or p_prazo <= now() then
    raise exception 'prazo_no_passado' using errcode = '22023';
  end if;
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'sem_itens' using errcode = '22023';
  end if;
  select array_agg(distinct f.id) into v_convidados
  from public.fornecedores f where f.id = any (p_fornecedores);
  if coalesce(array_length(v_convidados, 1), 0) < 2 then
    raise exception 'convidados_insuficientes' using errcode = '22023';
  end if;

  insert into public.cotacoes (comprador_id, categoria_id, titulo, prazo)
  values ((select auth.uid()), p_categoria, btrim(p_titulo), p_prazo)
  returning id into v_id;

  -- A quantidade passa pelo cast para bigint e pela constraint (> 0) da tabela.
  insert into public.cotacao_itens (cotacao_id, ordem, descricao, quantidade)
  select v_id, item.ordem::int, btrim(item.valor ->> 'descricao'), (item.valor ->> 'quantidade')::bigint
  from jsonb_array_elements(p_itens) with ordinality as item (valor, ordem);

  insert into public.convites (cotacao_id, fornecedor_id)
  select v_id, unnest(v_convidados);

  return v_id;
end;
$$;

-- Sigilo (H4): com a cotação aberta o comprador vê só quantas propostas chegaram. A RLS não deixa ele ler
-- `propostas`, então a contagem vem desta função, que só responde sobre cotações do próprio comprador.
create function public.qtd_propostas(p_cotacoes uuid[])
returns table (cotacao_id uuid, qtd int)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, count(p.id)::int
  from public.cotacoes c
  left join public.propostas p on p.cotacao_id = c.id
  where c.id = any (p_cotacoes) and c.comprador_id = (select auth.uid())
  group by c.id
$$;

revoke all on function public.criar_cotacao(text, uuid, timestamptz, jsonb, uuid[]) from public;
revoke all on function public.qtd_propostas(uuid[]) from public;
grant execute on function public.criar_cotacao(text, uuid, timestamptz, jsonb, uuid[]) to authenticated;
grant execute on function public.qtd_propostas(uuid[]) to authenticated;
