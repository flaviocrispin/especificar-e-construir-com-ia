-- S6 (H15): triagem do alerta com histórico. Muda o status e grava o histórico na mesma transação.
-- O histórico é só de inclusão: nenhum papel tem UPDATE ou DELETE em alerta_historico.
create function public.mudar_status_alerta(p_alerta uuid, p_para text, p_justificativa text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_de text;
  v_justificativa text := nullif(btrim(p_justificativa), '');
begin
  if privado.papel_atual() is distinct from 'compliance' then
    raise exception 'acesso_negado' using errcode = '42501';
  end if;
  if p_para not in ('novo', 'em_analise', 'descartado', 'procedente') then
    raise exception 'status_invalido' using errcode = '22023';
  end if;
  if p_para in ('descartado', 'procedente') and v_justificativa is null then
    raise exception 'justificativa_obrigatoria' using errcode = '22023';
  end if;

  select status into v_de from public.alertas where id = p_alerta for update;
  if not found then
    raise exception 'alerta_nao_encontrado' using errcode = '22023';
  end if;
  if v_de = p_para then
    raise exception 'mesmo_status' using errcode = '22023';
  end if;

  insert into public.alerta_historico (alerta_id, de, para, justificativa, autor_id)
  values (p_alerta, v_de, p_para, v_justificativa, (select auth.uid()));
  update public.alertas set status = p_para where id = p_alerta;
  return p_para;
end;
$$;

revoke all on function public.mudar_status_alerta(uuid, text, text) from public;
grant execute on function public.mudar_status_alerta(uuid, text, text) to authenticated;
