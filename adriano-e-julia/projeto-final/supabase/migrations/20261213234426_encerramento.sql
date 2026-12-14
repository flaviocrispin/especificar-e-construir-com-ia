-- S5 (H9, H13): leitura do histórico para o motor e gravação do resultado. Só a chave secreta executa
-- estas funções (processarPendentes, no servidor); nenhum usuário da API tem acesso a elas.

-- Requisição v1 do motor (docs/contrato-motor.md) com todas as cotações encerradas da categoria.
-- `avaliacao` é a média das notas do fornecedor na categoria no momento do envio, com duas casas ("4.50"),
-- ou null se ele nunca foi avaliado. Datas em UTC com "Z".
create function public.historico_categoria(p_categoria uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with medias as (
    select fornecedor_id, round(avg(nota)::numeric, 2) as media
    from public.avaliacoes
    where categoria_id = p_categoria
    group by fornecedor_id
  )
  select jsonb_build_object(
    'versao', 1,
    'cotacoes', coalesce(jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'encerrada_em', to_char(c.encerrada_em at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
        'vencedor_id', c.vencedor_id,
        'propostas', (
          select coalesce(jsonb_agg(
            jsonb_build_object(
              'fornecedor_id', p.fornecedor_id,
              'total_centavos', p.total_centavos,
              'atualizada_em', to_char(p.atualizada_em at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
              'avaliacao', m.media::text
            ) order by p.fornecedor_id
          ), '[]'::jsonb)
          from public.propostas p
          left join medias m on m.fornecedor_id = p.fornecedor_id
          where p.cotacao_id = c.id
        )
      ) order by c.encerrada_em, c.id
    ), '[]'::jsonb)
  )
  from public.cotacoes c
  where c.categoria_id = p_categoria and c.status = 'encerrada'
$$;

-- Grava a resposta do motor numa transação:
-- * vencedor só para cotação que ainda não tem (uma avaliação nova não troca vencedor antigo);
-- * alertas por upsert no fingerprint, atualizando cotações e evidências sem tocar no status de triagem;
-- * marca como analisadas as cotações que estavam pendentes.
create function public.aplicar_resultado_motor(p_categoria uuid, p_resultado jsonb, p_cotacoes uuid[])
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
    and jsonb_typeof(v.valor) = 'string';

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

revoke all on function public.historico_categoria(uuid) from public, anon, authenticated;
revoke all on function public.aplicar_resultado_motor(uuid, jsonb, uuid[]) from public, anon, authenticated;
grant execute on function public.historico_categoria(uuid) to service_role;
grant execute on function public.aplicar_resultado_motor(uuid, jsonb, uuid[]) to service_role;
