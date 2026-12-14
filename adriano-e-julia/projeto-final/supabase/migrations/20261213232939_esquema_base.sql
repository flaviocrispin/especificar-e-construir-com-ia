-- S1: tabelas, constraints e RLS (docs/modelo-dados.md e docs/design.md).
--
-- Regras de acesso:
-- * Toda tabela tem RLS. O papel do usuário fica em `perfis` e só muda pela chave secreta (script de demonstração).
-- * A API expõe só leitura (SELECT) para usuários autenticados. Toda escrita passa por funções do servidor
--   (migrações seguintes), que conferem papel, prazo e calculam o total, ou pela chave secreta no encerramento.
-- * As checagens usadas nas políticas ficam no schema `privado`, que a API não expõe.

create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated, service_role;

-- ---------------------------------------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------------------------------------

-- CNPJ com 14 dígitos e dígitos verificadores corretos (o mesmo algoritmo do validador em TypeScript).
create function privado.cnpj_valido(p_cnpj text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  d int[];
  soma int;
  resto int;
  pesos1 int[] := array[5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  pesos2 int[] := array[6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
begin
  if p_cnpj is null or p_cnpj !~ '^[0-9]{14}$' or p_cnpj ~ '^(.)\1{13}$' then
    return false;
  end if;
  select array_agg(substr(p_cnpj, i, 1)::int order by i) into d from generate_series(1, 14) as i;
  soma := 0;
  for i in 1..12 loop soma := soma + d[i] * pesos1[i]; end loop;
  resto := soma % 11;
  if (case when resto < 2 then 0 else 11 - resto end) <> d[13] then
    return false;
  end if;
  soma := 0;
  for i in 1..13 loop soma := soma + d[i] * pesos2[i]; end loop;
  resto := soma % 11;
  return (case when resto < 2 then 0 else 11 - resto end) = d[14];
end;
$$;

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  papel text not null default 'fornecedor' check (papel in ('comprador', 'fornecedor', 'compliance')),
  nome text not null check (length(btrim(nome)) > 0)
);

create table public.fornecedores (
  id uuid primary key references public.perfis (id) on delete cascade,
  razao_social text not null check (length(btrim(razao_social)) > 0),
  cnpj text not null unique check (privado.cnpj_valido(cnpj))
);

create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (length(btrim(nome)) > 0)
);

create table public.cotacoes (
  id uuid primary key default gen_random_uuid(),
  comprador_id uuid not null references public.perfis (id),
  categoria_id uuid not null references public.categorias (id),
  titulo text not null check (length(btrim(titulo)) > 0),
  prazo timestamptz not null,
  status text not null default 'aberta' check (status in ('aberta', 'encerrada')),
  vencedor_id uuid references public.fornecedores (id),
  encerrada_em timestamptz,
  analisada_em timestamptz,
  criada_em timestamptz not null default now(),
  -- Aberta não tem encerramento nem vencedor; encerrada sempre tem a data de encerramento.
  check (
    (status = 'aberta' and encerrada_em is null and vencedor_id is null and analisada_em is null)
    or (status = 'encerrada' and encerrada_em is not null)
  )
);

create table public.cotacao_itens (
  id uuid primary key default gen_random_uuid(),
  cotacao_id uuid not null references public.cotacoes (id) on delete cascade,
  ordem int not null check (ordem > 0),
  descricao text not null check (length(btrim(descricao)) > 0),
  quantidade bigint not null check (quantidade > 0),
  unique (cotacao_id, ordem)
);

create table public.convites (
  cotacao_id uuid not null references public.cotacoes (id) on delete cascade,
  fornecedor_id uuid not null references public.fornecedores (id),
  primary key (cotacao_id, fornecedor_id)
);

create table public.propostas (
  id uuid primary key default gen_random_uuid(),
  cotacao_id uuid not null,
  fornecedor_id uuid not null,
  frete_centavos bigint not null check (frete_centavos >= 0),
  total_centavos bigint not null check (total_centavos > 0),
  atualizada_em timestamptz not null default now(),
  unique (cotacao_id, fornecedor_id),
  -- Só quem foi convidado tem proposta.
  foreign key (cotacao_id, fornecedor_id) references public.convites (cotacao_id, fornecedor_id) on delete cascade
);

create table public.proposta_itens (
  proposta_id uuid not null references public.propostas (id) on delete cascade,
  item_id uuid not null references public.cotacao_itens (id) on delete cascade,
  preco_unitario_centavos bigint not null check (preco_unitario_centavos > 0),
  primary key (proposta_id, item_id)
);

create table public.alertas (
  id uuid primary key default gen_random_uuid(),
  regra text not null check (regra in ('R1', 'R2', 'R3')),
  categoria_id uuid not null references public.categorias (id),
  fornecedores uuid[] not null,
  cotacoes uuid[] not null,
  evidencias jsonb not null,
  fingerprint text not null unique,
  status text not null default 'novo' check (status in ('novo', 'em_analise', 'descartado', 'procedente')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Trilha de auditoria da triagem: só recebe inclusões (nenhum papel tem UPDATE ou DELETE).
create table public.alerta_historico (
  id bigint generated always as identity primary key,
  alerta_id uuid not null references public.alertas (id) on delete cascade,
  de text not null check (de in ('novo', 'em_analise', 'descartado', 'procedente')),
  para text not null check (para in ('novo', 'em_analise', 'descartado', 'procedente')),
  justificativa text,
  autor_id uuid not null references public.perfis (id),
  em timestamptz not null default now(),
  check (para not in ('descartado', 'procedente') or length(btrim(coalesce(justificativa, ''))) > 0)
);

create table public.avaliacoes (
  cotacao_id uuid primary key references public.cotacoes (id) on delete cascade,
  fornecedor_id uuid not null references public.fornecedores (id),
  categoria_id uuid not null references public.categorias (id),
  nota smallint not null check (nota between 1 and 5),
  comprador_id uuid not null references public.perfis (id),
  criada_em timestamptz not null default now()
);

-- Índices das chaves estrangeiras e das consultas mais frequentes.
create index on public.cotacoes (comprador_id);
create index on public.cotacoes (categoria_id);
create index on public.cotacoes (vencedor_id);
create index cotacoes_abertas_por_prazo on public.cotacoes (prazo) where status = 'aberta';
create index cotacoes_pendentes_de_analise on public.cotacoes (categoria_id) where status = 'encerrada' and analisada_em is null;
create index on public.convites (fornecedor_id);
create index on public.propostas (fornecedor_id);
create index on public.proposta_itens (item_id);
create index on public.alertas (categoria_id);
create index on public.alerta_historico (alerta_id);
create index on public.alerta_historico (autor_id);
create index on public.avaliacoes (fornecedor_id, categoria_id);
create index on public.avaliacoes (categoria_id);
create index on public.avaliacoes (comprador_id);

-- ---------------------------------------------------------------------------------------------------------
-- Cadastro: todo usuário novo nasce fornecedor (H1). O papel pedido nos metadados é ignorado.
-- ---------------------------------------------------------------------------------------------------------

create function privado.ao_criar_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_razao text := nullif(btrim(new.raw_user_meta_data ->> 'razao_social'), '');
  v_cnpj text := new.raw_user_meta_data ->> 'cnpj';
  v_nome text := coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nome'), ''), v_razao, split_part(new.email, '@', 1));
begin
  insert into public.perfis (id, papel, nome) values (new.id, 'fornecedor', v_nome);
  if v_cnpj is not null then
    insert into public.fornecedores (id, razao_social, cnpj) values (new.id, coalesce(v_razao, v_nome), v_cnpj);
  end if;
  return new;
end;
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function privado.ao_criar_usuario();

-- ---------------------------------------------------------------------------------------------------------
-- Checagens usadas nas políticas. São `security definer` para lerem as tabelas sem cair na própria RLS
-- (o que daria recursão), e só respondem sobre o usuário da sessão.
-- ---------------------------------------------------------------------------------------------------------

create function privado.papel_atual()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select papel from public.perfis where id = (select auth.uid())
$$;

create function privado.eh_convidado(p_cotacao uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.convites where cotacao_id = p_cotacao and fornecedor_id = (select auth.uid())
  )
$$;

create function privado.eh_dono_da_cotacao(p_cotacao uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cotacoes where id = p_cotacao and comprador_id = (select auth.uid())
  )
$$;

create function privado.pode_ver_cotacao(p_cotacao uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select privado.eh_dono_da_cotacao(p_cotacao)
      or privado.eh_convidado(p_cotacao)
      or privado.papel_atual() = 'compliance'
$$;

-- O comprador só vê propostas da própria cotação, e só depois do encerramento (sigilo, H4).
create function privado.comprador_ve_propostas(p_cotacao uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cotacoes
    where id = p_cotacao and comprador_id = (select auth.uid()) and status = 'encerrada'
  )
$$;

create function privado.pode_ver_proposta(p_proposta uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.propostas p
    where p.id = p_proposta
      and (
        p.fornecedor_id = (select auth.uid())
        or privado.comprador_ve_propostas(p.cotacao_id)
        or privado.papel_atual() = 'compliance'
      )
  )
$$;

revoke all on all functions in schema privado from public, anon, authenticated;
grant execute on function
  privado.papel_atual(),
  privado.eh_convidado(uuid),
  privado.eh_dono_da_cotacao(uuid),
  privado.pode_ver_cotacao(uuid),
  privado.comprador_ve_propostas(uuid),
  privado.pode_ver_proposta(uuid)
to authenticated;

-- ---------------------------------------------------------------------------------------------------------
-- Privilégios: a API só lê; quem escreve é o servidor (funções) ou a chave secreta.
-- ---------------------------------------------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------------------------------------

alter table public.perfis enable row level security;
alter table public.fornecedores enable row level security;
alter table public.categorias enable row level security;
alter table public.cotacoes enable row level security;
alter table public.cotacao_itens enable row level security;
alter table public.convites enable row level security;
alter table public.propostas enable row level security;
alter table public.proposta_itens enable row level security;
alter table public.alertas enable row level security;
alter table public.alerta_historico enable row level security;
alter table public.avaliacoes enable row level security;

create policy "perfis: o próprio, ou todos para o compliance" on public.perfis
  for select to authenticated
  using (id = (select auth.uid()) or (select privado.papel_atual()) = 'compliance');

create policy "fornecedores: o próprio, ou todos para comprador e compliance" on public.fornecedores
  for select to authenticated
  using (id = (select auth.uid()) or (select privado.papel_atual()) in ('comprador', 'compliance'));

create policy "categorias: leitura para autenticados" on public.categorias
  for select to authenticated
  using (true);

create policy "cotacoes: dono, convidados e compliance" on public.cotacoes
  for select to authenticated
  using (
    comprador_id = (select auth.uid())
    or privado.eh_convidado(id)
    or (select privado.papel_atual()) = 'compliance'
  );

create policy "cotacao_itens: quem vê a cotação" on public.cotacao_itens
  for select to authenticated
  using (privado.pode_ver_cotacao(cotacao_id));

create policy "convites: o próprio, ou todos para dono e compliance" on public.convites
  for select to authenticated
  using (
    fornecedor_id = (select auth.uid())
    or privado.eh_dono_da_cotacao(cotacao_id)
    or (select privado.papel_atual()) = 'compliance'
  );

create policy "propostas: a própria, dono após encerrar, compliance" on public.propostas
  for select to authenticated
  using (
    fornecedor_id = (select auth.uid())
    or privado.comprador_ve_propostas(cotacao_id)
    or (select privado.papel_atual()) = 'compliance'
  );

create policy "proposta_itens: quem vê a proposta" on public.proposta_itens
  for select to authenticated
  using (privado.pode_ver_proposta(proposta_id));

create policy "alertas: só o compliance" on public.alertas
  for select to authenticated
  using ((select privado.papel_atual()) = 'compliance');

create policy "alerta_historico: só o compliance" on public.alerta_historico
  for select to authenticated
  using ((select privado.papel_atual()) = 'compliance');

create policy "avaliacoes: as próprias, ou todas para o compliance" on public.avaliacoes
  for select to authenticated
  using (comprador_id = (select auth.uid()) or (select privado.papel_atual()) = 'compliance');
