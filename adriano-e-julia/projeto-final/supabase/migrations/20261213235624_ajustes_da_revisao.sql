-- Ajustes da revisão independente (S1 a S7).

-- 1. O vencedor vindo do motor só é aceito se enviou proposta na cotação (defesa em profundidade).
create or replace function public.aplicar_resultado_motor(p_categoria uuid, p_resultado jsonb, p_cotacoes uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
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

-- 2. As funções chamadas pelo app não ficam executáveis pelo visitante anônimo em nenhum ambiente,
--    mesmo que o projeto da nuvem exponha funções novas por padrão. A checagem de papel por dentro continua.
revoke all on function public.criar_cotacao(text, uuid, timestamptz, jsonb, uuid[]) from anon;
revoke all on function public.qtd_propostas(uuid[]) from anon;
revoke all on function public.salvar_proposta(uuid, jsonb, bigint) from anon;
revoke all on function public.mudar_status_alerta(uuid, text, text) from anon;
revoke all on function public.avaliar_fornecedor(uuid, int) from anon;

