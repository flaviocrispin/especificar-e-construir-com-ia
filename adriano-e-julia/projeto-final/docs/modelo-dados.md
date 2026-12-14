# Modelo de dados

Complemento do [`design.md`](design.md). As migrações em `supabase/migrations/` devem seguir esta tabela. Se elas divergirem, atualize este arquivo no mesmo commit.

| Tabela | Campos principais |
|---|---|
| `perfis` | `id` (= `auth.users.id`), `papel` (`comprador`\|`compliance`\|`fornecedor`), `nome` |
| `fornecedores` | `id` → `perfis`, `razao_social`, `cnpj` (único) |
| `categorias` | `id`, `nome` |
| `cotacoes` | `id`, `comprador_id`, `categoria_id`, `titulo`, `prazo`, `status` (`aberta`\|`encerrada`), `vencedor_id`, `encerrada_em`, `analisada_em`, `criada_em` |
| `cotacao_itens` | `id`, `cotacao_id`, `ordem` (único por cotação), `descricao`, `quantidade` (> 0) |
| `convites` | (`cotacao_id`, `fornecedor_id`) |
| `propostas` | `id`, `cotacao_id`, `fornecedor_id`, `frete_centavos`, `total_centavos`, `atualizada_em`; único (`cotacao_id`, `fornecedor_id`) |
| `proposta_itens` | `proposta_id`, `item_id`, `preco_unitario_centavos` (> 0) |
| `alertas` | `id`, `regra`, `categoria_id`, `fornecedores[]`, `cotacoes[]`, `evidencias` (jsonb), `fingerprint` (único por categoria), `status`, `criado_em`, `atualizado_em` |
| `alerta_historico` | `alerta_id`, `de`, `para`, `justificativa`, `autor_id`, `em` |
| `avaliacoes` | `cotacao_id` (único), `fornecedor_id`, `categoria_id`, `nota` (1 a 5), `comprador_id`, `criada_em` |

Valores monetários são `bigint` em centavos. Datas são `timestamptz` em UTC.

Regras gravadas no banco (migrações de S1 a S7):
- RLS em todas as tabelas. O papel `authenticated` só tem `SELECT`; o `anon` não tem nada. Toda escrita do app passa por uma função `security definer` (TD-18): `criar_cotacao`, `salvar_proposta`, `mudar_status_alerta`, `avaliar_fornecedor` e `cnpj_disponivel` (esta, também para `anon`).
- O cadastro cria o perfil por um trigger em `auth.users`, sempre com papel `fornecedor`.
- `cnpj` passa pela checagem dos dígitos verificadores (`privado.cnpj_valido`).
- `propostas` só aceita (`cotacao_id`, `fornecedor_id`) que exista em `convites`, e um trigger recusa escrita de usuário depois do prazo ou com a cotação encerrada.
- `alerta_historico` exige `justificativa` para `descartado` e `procedente`, e ninguém tem `UPDATE` nem `DELETE` nela.
- Só a chave secreta executa `encerrar_vencidas`, `historico_categoria` e `aplicar_resultado_motor` (encerramento, S5). O encerramento usa o relógio do banco, e `aplicar_resultado_motor` descarta um resultado calculado sobre um histórico mais antigo que o atual (leituras concorrentes).
- `encerrada_em` é o `prazo` da cotação encerrada, e não a hora da leitura que a encerrou (TD-19). `analisada_em` registra quando o motor a analisou.
- `cotacao_itens.quantidade` vai até 2^53 − 1, e a proposta não aceita o mesmo item duas vezes. Nenhuma sequência fica acessível pela API.
