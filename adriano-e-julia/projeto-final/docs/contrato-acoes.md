# Contrato das Server Actions (v1)

Esta é a fronteira entre o **backend** (Adriano) e o **frontend** (Julia). O frontend chama só as funções listadas aqui, e não acessa o Supabase nem o motor diretamente. Mudar uma assinatura exige atualizar este arquivo no mesmo commit, com aprovação dos dois combinada antes do push.

## Regras gerais

- Todas as ações ficam em `lib/servidor/acoes/` e rodam só no servidor (`"use server"`).
- A sessão e o papel são lidos no servidor. O frontend nunca envia `papel` ou `usuarioId`.
- Dinheiro trafega sempre em **centavos inteiros**. O frontend formata para exibir (`R$ 1.234,56`) e converte o que o usuário digita antes de chamar a ação.
- Datas trafegam como string ISO 8601 em UTC. O frontend exibe em `America/Sao_Paulo`.
- Formato de retorno de toda ação:

```ts
type Resultado<T> =
  | { ok: true; dados: T }
  | { ok: false; erros: Record<string, string>; mensagem?: string };
// erros: mensagem por campo, pronta para exibir junto ao campo.
// mensagem: erro geral (por exemplo, "Acesso negado").
```

- Quando o papel do usuário não pode usar a ação, ela retorna `{ ok: false, erros: {}, mensagem: "Acesso negado" }` e nenhum dado.

## Sessão e cadastro (H1, H2)

| Ação | Entrada | Dados em caso de sucesso | Erros por campo |
|---|---|---|---|
| `cadastrarFornecedor` | `email`, `senha`, `razaoSocial`, `cnpj` | `{ papel: "fornecedor" }` | `cnpj`: "CNPJ inválido" ou "CNPJ já cadastrado"; `email`, `senha` |
| `entrar` | `email`, `senha` | `{ papel }` | `geral`: "E-mail ou senha inválidos" |
| `sair` | nenhuma | `{}` | nenhum |
| `obterSessao` | nenhuma | `{ id, papel, nome } \| null` | nenhum |

### Acesso de demonstração (H17)

| Ação | Entrada | Dados em caso de sucesso | Erros |
|---|---|---|---|
| `listarAcessosDemo` | nenhuma | `[{ id, rotulo, papel }]`, ou `[]` quando a demonstração está desabilitada | nenhum |
| `entrarComoDemo` | `id` (um dos devolvidos por `listarAcessosDemo`) | `{ papel }` | `geral`: "Acesso de demonstração indisponível" |

O frontend só recebe `id`, `rotulo` (por exemplo, "Compliance: Marina Souza") e `papel`. E-mail e senha dos usuários de demonstração ficam no servidor: a senha vem da variável de ambiente `DEMO_SENHA`, e a demonstração só fica habilitada com `DEMO_HABILITADO=true`.

A proteção de rotas por papel é feita pelo `middleware.ts` (backend). O frontend só decide o que mostrar dentro de cada tela.

## Comprador (H3, H4, H9, H16)

| Ação | Entrada | Dados em caso de sucesso |
|---|---|---|
| `listarCategorias` | nenhuma | `[{ id, nome }]` |
| `listarFornecedores` | nenhuma | `[{ id, razaoSocial }]` |
| `criarCotacao` | `titulo`, `categoriaId`, `prazo`, `itens: [{ descricao, quantidade }]`, `fornecedorIds` | `{ id }` |
| `listarCotacoesComprador` | nenhuma | `[{ id, titulo, categoria, prazo, status, qtdPropostas }]` |
| `obterCotacaoComprador` | `id` | aberta: `{ ..., itens, qtdPropostas }`; encerrada: `{ ..., itens, propostas: [{ fornecedor, totalCentavos, freteCentavos, precos }], vencedorId, avaliacao: number \| null }` |
| `avaliarFornecedor` | `cotacaoId`, `nota` (inteiro de 1 a 5) | `{ nota }` |

Erros de `criarCotacao`: `prazo` ("O prazo deve ser futuro"), `itens.<n>.quantidade`, `fornecedorIds` (mínimo de 2).

Erros de `avaliarFornecedor`: `nota` ("A nota deve ser de 1 a 5"), `geral` ("Esta cotação não pode ser avaliada" para cotação aberta, sem vencedor ou já avaliada).

`listarCotacoesComprador` e `obterCotacaoComprador` processam os encerramentos pendentes antes de responder (ver `design.md`). O frontend não chama isso por conta própria.

## Fornecedor (H5 a H8)

| Ação | Entrada | Dados em caso de sucesso |
|---|---|---|
| `listarConvites` | nenhuma | `[{ cotacaoId, titulo, prazo, status, propostaEnviada }]` |
| `obterCotacaoFornecedor` | `id` | `{ titulo, prazo, status, itens, minhaProposta \| null, resultado: "venceu" \| "nao_venceu" \| null }` |
| `salvarProposta` | `cotacaoId`, `precos: [{ itemId, precoUnitarioCentavos }]`, `freteCentavos` | `{ totalCentavos, atualizadaEm }` |

Erros de `salvarProposta`: `precos.<itemId>` (faltando ou ≤ 0), `freteCentavos` (< 0), `geral` ("O prazo desta cotação já passou"). O total é sempre calculado no servidor.

## Compliance (H14, H15)

| Ação | Entrada | Dados em caso de sucesso |
|---|---|---|
| `listarAlertas` | `status?`, `regra?` | `[{ id, regra, categoria, fornecedores, cotacoes, status, criadoEm }]` |
| `obterAlerta` | `id` | `{ alerta, evidencias, cotacoes: [{ id, titulo, propostas }], historico }` |
| `mudarStatusAlerta` | `alertaId`, `para`, `justificativa?` | `{ status }` |

Erros de `mudarStatusAlerta`: `justificativa` ("Obrigatória para Descartado e Procedente").

## Stubs para o frontend começar

Na Fase 0, o backend cria todas as ações com estas assinaturas, devolvendo dados fixos de exemplo. Assim o frontend trabalha em paralelo, e cada ação real substitui o stub quando a tarefa dela fica pronta.
