-- Correções da varredura de bugs de 2026-12-14.

-- 1. O encerramento usa o relógio do banco, o mesmo de salvar_proposta, e não o do servidor do app.
create function public.encerrar_vencidas()
returns setof uuid
language sql
security definer
set search_path = ''
as $$
  update public.cotacoes
  set status = 'encerrada', encerrada_em = now()
  where status = 'aberta' and prazo <= now()
  returning id
$$;

-- 2. Resultado do motor calculado sobre um histórico mais antigo não sobrescreve o mais novo.
drop function public.aplicar_resultado_motor(uuid, jsonb, uuid[]);
create function public.aplicar_resultado_motor(p_categoria uuid, p_resultado jsonb, p_cotacoes uuid[], p_historico jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Leitores concorrentes: se outra cotação da categoria encerrou depois que este histórico foi lido, o
  -- resultado já está velho. Não grava nada; quem leu o histórico novo grava (as cotações encerradas só
  -- aumentam, então a contagem basta como marca d'água).
  if jsonb_array_length(coalesce(p_historico -> 'cotacoes', '[]'::jsonb)) < (
    select count(*) from public.cotacoes where categoria_id = p_categoria and status = 'encerrada'
  ) then
    return;
  end if;

  update public.cotacoes c
  set vencedor_id = (v.valor #>> '{}')::uuid
  from jsonb_each(p_resultado -> 'vencedores') as v (chave, valor)
  where c.id = v.chave::uuid
    and c.categoria_id = p_categoria
    and c.status = 'encerrada'
    and c.vencedor_id is null
    and jsonb_typeof(v.valor) = 'string'
    -- O vencedor tem de ser um dos fornecedores que enviaram proposta nesta cotação.
    and exists (
      select 1 from public.propostas p
      where p.cotacao_id = c.id and p.fornecedor_id = (v.valor #>> '{}')::uuid
    );

  insert into public.alertas as a (regra, categoria_id, fornecedores, cotacoes, evidencias, fingerprint)
  select
    al.valor ->> 'regra',
    p_categoria,
    array(select jsonb_array_elements_text(al.valor -> 'fornecedores'))::uuid[],
    array(select jsonb_array_elements_text(al.valor -> 'cotacoes'))::uuid[],
    al.valor -> 'evidencias',
    al.valor ->> 'fingerprint'
  from jsonb_array_elements(p_resultado -> 'alertas') as al (valor)
  on conflict (fingerprint) do update
    set fornecedores = excluded.fornecedores,
        cotacoes = excluded.cotacoes,
        evidencias = excluded.evidencias,
        atualizado_em = now()
    where (a.fornecedores, a.cotacoes, a.evidencias)
      is distinct from (excluded.fornecedores, excluded.cotacoes, excluded.evidencias);

  update public.cotacoes
  set analisada_em = now()
  where id = any (p_cotacoes) and categoria_id = p_categoria and status = 'encerrada' and analisada_em is null;
end;
$$;

-- 3. Só conta como convidado quem tem papel de fornecedor.
create or replace function public.criar_cotacao(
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
  -- Só conta quem ainda tem papel de fornecedor (uma linha em `fornecedores` não basta).
  select array_agg(distinct f.id) into v_convidados
  from public.fornecedores f
  join public.perfis p on p.id = f.id and p.papel = 'fornecedor'
  where f.id = any (p_fornecedores);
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

-- 4. O mesmo item repetido na proposta é recusado como preço inválido.
create or replace function public.salvar_proposta(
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
  if p_precos is null or jsonb_typeof(p_precos) <> 'array'
     -- O mesmo item duas vezes contaria em dobro no total e quebraria o upsert dos preços.
     or (select count(distinct p.valor ->> 'item_id') from jsonb_array_elements(p_precos) as p (valor))
        <> jsonb_array_length(p_precos) then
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

-- 5. Quantidade cabe num inteiro exato do JavaScript. "not valid": vale para toda linha nova ou alterada, sem
--    falhar a migração por causa de linhas antigas (o banco é compartilhado e não se apaga nada nele).
alter table public.cotacao_itens
  add constraint cotacao_itens_quantidade_maxima check (quantidade <= 9007199254740991) not valid;

-- 6. Nenhuma sequência fica acessível pela API (os defaults do Supabase davam USAGE e UPDATE).
revoke all on all sequences in schema public from anon, authenticated;

revoke all on function public.encerrar_vencidas() from public, anon, authenticated;
revoke all on function public.aplicar_resultado_motor(uuid, jsonb, uuid[], jsonb) from public, anon, authenticated;
grant execute on function public.encerrar_vencidas() to service_role;
grant execute on function public.aplicar_resultado_motor(uuid, jsonb, uuid[], jsonb) to service_role;
