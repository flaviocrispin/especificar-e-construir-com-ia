-- Alerta R1 por categoria (decisão do Adriano e da Julia em 14/12/2026).
--
-- O fingerprint da R1 é só regra e fornecedor, e o motor analisa uma categoria por vez. Com o fingerprint único no
-- banco inteiro, o R1 de um fornecedor em duas categorias virava um único alerta, sobrescrito a cada análise. A
-- deduplicação passa a ser por categoria e fingerprint. Nenhum dado muda: o único global já garante o composto.

alter table public.alertas drop constraint alertas_fingerprint_key;
alter table public.alertas add constraint alertas_categoria_fingerprint_key unique (categoria_id, fingerprint);

create or replace function public.aplicar_resultado_motor(p_categoria uuid, p_resultado jsonb, p_cotacoes uuid[], p_historico jsonb)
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
  on conflict (categoria_id, fingerprint) do update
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

revoke all on function public.aplicar_resultado_motor(uuid, jsonb, uuid[], jsonb) from public, anon, authenticated;
grant execute on function public.aplicar_resultado_motor(uuid, jsonb, uuid[], jsonb) to service_role;
