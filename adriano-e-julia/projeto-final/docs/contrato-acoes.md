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
- Os tipos completos de entrada e saída estão em `lib/servidor/acoes/tipos.ts`, que é a versão em código deste contrato. Valores fixos: papel `comprador | fornecedor | compliance`; status da cotação `aberta | encerrada`; status do alerta `novo | em_analise | descartado | procedente`; regra `R1 | R2 | R3`. Nas listas, `fornecedor` e `fornecedores` vêm como `{ id, razaoSocial }`, e `cotacoes` do alerta como `{ id, titulo }`.
- Ações com um único parâmetro recebem o valor direto (`obterAlerta(id)`); as demais recebem um objeto com os campos da tabela.
- Entrada com formato errado (campo ausente ou de tipo errado) devolve `{ ok: false, erros: {}, mensagem: "Entrada inválida" }`. Item que não existe ou não pertence ao usuário (cotação de outro comprador, cotação para a qual o fornecedor não foi convidado) devolve "Acesso negado", sem revelar se existe.
- Além dos erros listados nas tabelas, as ações podem devolver erros de preenchimento por campo: `email`, `senha` (mínimo de 8 caracteres) e `razaoSocial` no cadastro; `titulo`, `categoriaId`, `itens` (lista vazia) e `itens.<n>.descricao` na cotação; `para` ("O alerta já está neste status") na triagem. O frontend exibe `erros[campo]` junto ao campo, qualquer que seja o texto.
- Dinheiro e quantidades são inteiros até 2^53 − 1; valores com casas decimais são recusados no campo correspondente.
- Falha inesperada no servidor (banco ou rede fora do ar) devolve `{ ok: false, erros: { geral: "Não foi possível concluir. Tente de novo." } }`, nunca uma exceção. O frontend exibe `erros.geral` e deixa a pessoa tentar de novo.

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

A proteção de rotas por papel é feita pelo `proxy.ts` (backend). O frontend só decide o que mostrar dentro de cada tela.

Prefixos de rota que o `proxy.ts` protege: `/comprador`, `/fornecedor` e `/compliance`. Quem entra num prefixo sem sessão vai para `/login`; quem entra no prefixo de outro papel vai para o seu (`/<papel>`). As demais rotas (`/`, `/login`, `/cadastro`) são públicas.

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
| `listarConvites` | nenhuma | `[{ cotacaoId, titulo, prazo, status, propostaEnviada, resultado }]`; `resultado` segue a mesma regra de `obterCotacaoFornecedor`, para a lista não precisar abrir cada cotação |
| `obterCotacaoFornecedor` | `id` | `{ titulo, prazo, status, itens, minhaProposta \| null, resultado: "venceu" \| "nao_venceu" \| null }`; `resultado` só vem preenchido em cotação encerrada para quem enviou proposta |
| `salvarProposta` | `cotacaoId`, `precos: [{ itemId, precoUnitarioCentavos }]`, `freteCentavos` | `{ totalCentavos, atualizadaEm }` |

Erros de `salvarProposta`: `precos.<itemId>` (faltando ou ≤ 0), `freteCentavos` (< 0), `geral` ("O prazo desta cotação já passou"). O total é sempre calculado no servidor.

## Compliance (H14, H15)

| Ação | Entrada | Dados em caso de sucesso |
|---|---|---|
| `listarAlertas` | `status?`, `regra?` | `[{ id, regra, categoria, fornecedores, cotacoes, status, criadoEm }]` |
| `obterAlerta` | `id` | `{ alerta, evidencias, cotacoes: [{ id, titulo, propostas }], historico }` |
| `mudarStatusAlerta` | `alertaId`, `para`, `justificativa?` | `{ status }` |

Erros de `mudarStatusAlerta`: `justificativa` ("Obrigatória para Descartado e Procedente").

## Stub ou real: troca automática

Os arquivos de `lib/servidor/acoes/` são os mesmos nos dois modos, e o frontend não muda nada:
- **Real:** quando `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` existem no `.env.local` (ou na Vercel), as ações usam o Supabase e o motor.
- **Stub:** sem essas variáveis, as ações usam o cenário fictício em memória descrito abaixo, e o `proxy.ts` não bloqueia nenhuma rota. Assim qualquer pessoa roda o app sem conta.

No modo real, toda leitura de cotação (comprador ou fornecedor) e de alertas encerra antes as cotações vencidas e roda o motor (`processarPendentes`). Uma falha do motor nunca derruba a tela: a cotação fica encerrada e é analisada na próxima leitura.

## Stubs para o frontend começar

Na Fase 0, o backend cria todas as ações com estas assinaturas, devolvendo dados fixos de exemplo. Assim o frontend trabalha em paralelo, e cada ação real substitui o stub quando a tarefa dela fica pronta.

Os stubs estão em `lib/servidor/acoes/` (cenário fictício em `stub/dados.ts`) e se comportam assim:
- **Sessão:** `entrar` aceita qualquer e-mail do cenário com qualquer senha, exceto `errada`, que simula senha incorreta. Os botões de `listarAcessosDemo` também funcionam. A sessão fica num cookie `stub_usuario`.
- **Erros para testar telas:** o CNPJ `11.111.111/1111-11` dá "CNPJ inválido"; o CNPJ de um fornecedor do cenário dá "CNPJ já cadastrado"; prazo no passado, item com quantidade 0, menos de 2 convidados, preço 0, frete negativo, nota 6 e Descartado sem justificativa dão os erros por campo da tabela.
- **Estado em memória:** o que se cria ou altera vale até o servidor de desenvolvimento reiniciar.
- **Encerramento:** uma cotação cujo prazo passou é encerrada na próxima leitura, com vencedor pelo menor total (no stub, sem a avaliação nem o motor). Para testar a tela de cotação encerrada, crie uma cotação com prazo de poucos minutos.
- **Só para uso local:** a sessão do stub não é assinada e qualquer um pode se passar por outro usuário. Não publique os stubs na Vercel.
