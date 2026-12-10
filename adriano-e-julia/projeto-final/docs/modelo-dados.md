# Modelo de dados

Complemento do [`design.md`](design.md). As migrações em `supabase/migrations/` devem seguir esta tabela. Se elas divergirem, atualize este arquivo no mesmo commit.

| Tabela | Campos principais |
|---|---|
| `perfis` | `id` (= `auth.users.id`), `papel` (`comprador`\|`compliance`\|`fornecedor`), `nome` |
| `fornecedores` | `id` → `perfis`, `razao_social`, `cnpj` (único) |
| `categorias` | `id`, `nome` |
| `cotacoes` | `id`, `comprador_id`, `categoria_id`, `titulo`, `prazo`, `status` (`aberta`\|`encerrada`), `vencedor_id`, `encerrada_em`, `analisada_em` |
| `cotacao_itens` | `id`, `cotacao_id`, `descricao`, `quantidade` (> 0) |
| `convites` | (`cotacao_id`, `fornecedor_id`) |
| `propostas` | `id`, `cotacao_id`, `fornecedor_id`, `frete_centavos`, `total_centavos`, `atualizada_em`; único (`cotacao_id`, `fornecedor_id`) |
| `proposta_itens` | `proposta_id`, `item_id`, `preco_unitario_centavos` (> 0) |
| `alertas` | `id`, `regra`, `categoria_id`, `fornecedores[]`, `cotacoes[]`, `evidencias` (jsonb), `fingerprint` (único), `status` |
| `alerta_historico` | `alerta_id`, `de`, `para`, `justificativa`, `autor_id`, `em` |
| `avaliacoes` | `cotacao_id` (único), `fornecedor_id`, `categoria_id`, `nota` (1 a 5), `comprador_id`, `criada_em` |

Valores monetários são `bigint` em centavos. Datas são `timestamptz` em UTC.
