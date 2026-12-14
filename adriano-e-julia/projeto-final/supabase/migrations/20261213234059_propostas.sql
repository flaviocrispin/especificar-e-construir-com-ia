-- S4 (H6, H7): proposta com total calculado no banco e prazo garantido pelo banco.

-- Garantia do prazo para qualquer escrita feita em nome de um usuário (auth.uid() presente), mesmo que algum dia
-- exista outro caminho além de salvar_proposta. A chave secreta (sem usuário) não passa por esta checagem: é o
-- caso do script de demonstração, que recria o histórico de cotações já encerradas.
create function privado.recusar_proposta_fora_do_prazo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cotacao uuid;
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  if tg_table_name = 'propostas' then
    v_cotacao := new.cotacao_id;
  else
    select p.cotacao_id into v_cotacao from public.propostas p where p.id = new.proposta_id;
  end if;
  if not exists (
    select 1 from public.cotacoes c where c.id = v_cotacao and c.status = 'aberta' and c.prazo > now()
  ) then
    raise exception 'prazo_encerrado' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger recusar_fora_do_prazo
  before insert or update on public.propostas
  for each row execute function privado.recusar_proposta_fora_do_prazo();

create trigger recusar_fora_do_prazo
  before insert or update on public.proposta_itens
  for each row execute function privado.recusar_proposta_fora_do_prazo();

-- Grava (ou corrige) a proposta do fornecedor da sessão. O total é sempre calculado aqui:
-- Σ(quantidade × preço unitário) + frete. Qualquer total enviado pelo cliente é ignorado.
create function public.salvar_proposta(
  p_cotacao uuid,
  p_precos jsonb,         -- [{ "item_id": "uuid", "preco": 1235 }, ...]
  p_frete bigint
)
returns table (total_centavos bigint, atualizada_em timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_fornecedor uuid := (select auth.uid());
  v_total numeric;
  v_faltando int;
  v_proposta uuid;
begin
  if privado.papel_atual() is distinct from 'fornecedor'
     or not exists (select 1 from public.convites where cotacao_id = p_cotacao and fornecedor_id = v_fornecedor) then
    raise exception 'acesso_negado' using errcode = '42501';
  end if;

  -- Trava a cotação contra o encerramento enquanto a proposta é gravada.
  perform 1 from public.cotacoes where id = p_cotacao and status = 'aberta' and prazo > now() for share;
  if not found then
    raise exception 'prazo_encerrado' using errcode = '22023';
  end if;

  if p_frete is null or p_frete < 0 then
    raise exception 'frete_invalido' using errcode = '22023';
  end if;
  if p_precos is null or jsonb_typeof(p_precos) <> 'array' then
    raise exception 'preco_invalido' using errcode = '22023';
  end if;

  -- Todo item da cotação precisa de um preço inteiro maior que zero.
  select count(*) into v_faltando
  from public.cotacao_itens i
  where i.cotacao_id = p_cotacao
    and not exists (
      select 1 from jsonb_array_elements(p_precos) as p (valor)
      where p.valor ->> 'item_id' = i.id::text and (p.valor ->> 'preco')::bigint > 0
    );
  if v_faltando > 0 then
    raise exception 'preco_invalido' using errcode = '22023';
  end if;

  select sum(i.quantidade::numeric * (p.valor ->> 'preco')::bigint) + p_frete into v_total
  from public.cotacao_itens i
  join jsonb_array_elements(p_precos) as p (valor) on p.valor ->> 'item_id' = i.id::text
  where i.cotacao_id = p_cotacao;
  if v_total > 9007199254740991 then  -- 2^53 − 1: o maior inteiro exato no JavaScript
    raise exception 'total_alto_demais' using errcode = '22023';
  end if;

  insert into public.propostas as pr (cotacao_id, fornecedor_id, frete_centavos, total_centavos, atualizada_em)
  values (p_cotacao, v_fornecedor, p_frete, v_total::bigint, clock_timestamp())
  on conflict (cotacao_id, fornecedor_id) do update
    set frete_centavos = excluded.frete_centavos,
        total_centavos = excluded.total_centavos,
        atualizada_em = excluded.atualizada_em
  returning pr.id into v_proposta;

  insert into public.proposta_itens (proposta_id, item_id, preco_unitario_centavos)
  select v_proposta, i.id, (p.valor ->> 'preco')::bigint
  from public.cotacao_itens i
  join jsonb_array_elements(p_precos) as p (valor) on p.valor ->> 'item_id' = i.id::text
  where i.cotacao_id = p_cotacao
  on conflict (proposta_id, item_id) do update
    set preco_unitario_centavos = excluded.preco_unitario_centavos;

  return query
    select pr.total_centavos, pr.atualizada_em from public.propostas pr where pr.id = v_proposta;
end;
$$;

revoke all on function privado.recusar_proposta_fora_do_prazo() from public, anon, authenticated;
revoke all on function public.salvar_proposta(uuid, jsonb, bigint) from public;
grant execute on function public.salvar_proposta(uuid, jsonb, bigint) to authenticated;
