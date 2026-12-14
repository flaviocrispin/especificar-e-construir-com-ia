-- S2: o cadastro público precisa saber, antes de criar a conta, se o CNPJ já existe (H1, "CNPJ já cadastrado").
-- A função responde só sim ou não, para um CNPJ válido; o índice único de fornecedores.cnpj continua sendo a
-- garantia final se dois cadastros correrem ao mesmo tempo.
create function public.cnpj_disponivel(p_cnpj text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select privado.cnpj_valido(p_cnpj)
     and not exists (select 1 from public.fornecedores where cnpj = p_cnpj)
$$;

revoke all on function public.cnpj_disponivel(text) from public;
grant execute on function public.cnpj_disponivel(text) to anon, authenticated;

-- A chave secreta (script de demonstração) grava em `fornecedores`, cuja constraint usa o validador de CNPJ.
grant execute on function privado.cnpj_valido(text) to service_role;
