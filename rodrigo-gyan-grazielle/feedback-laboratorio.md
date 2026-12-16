# Situação do laboratório

**Trio:** Rodrigo, Gyan e Grazielle · **Projeto:** ME.Valida (validador de fornecedores) · **Revisão:** 16/12/2026

Este feedback compara o que está no repositório com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). Ainda faltam as Aulas 08 (plano), 09 (execução) e 10 (pendências, revisão final, README e apresentação).

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ⚠️ a `specs/002` foi ajustada em 16/12 (por quê, jornada e sem detalhes técnicos) ✅; a `specs/001` ainda está técnica e sem por quê; a SPEC-003 (tela) ainda não existe |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ Claude Design, com o teste de clique registrado |
| 4 | Plano | ❌ |
| 5 | Código e testes | ❌ **nenhuma linha de código** |
| 6 | README | ❌ |
| 7 | Commits | ✅ 11 de 12 no padrão |
| 8 | Revisão | ❌ |

## Quanto falta

Cerca de 70%. Plano e toda a implementação.

## O que falta

1. **Plano** (Aula 08). Os critérios das specs já estão no formato certo para virar testes.
2. **Implementação com TDD** (Aula 09): primeiro a validação do CNPJ e as 3 regras (funções puras), depois a consulta (com dublê) e, por último, a tela.
3. Fazer na `specs/001` o mesmo ajuste que fizeram na 002 em 16/12 (por quê, jornada e sem BrasilAPI, HTTP ou tempo limite no texto). A constituição já está enxuta (5 princípios): ótimo.
4. README e `docs/revisao.md`.
5. Como são três pessoas, dividam as trilhas (regras, consulta e tela) para caber no tempo.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`.

## Como fazer o `docs/revisao.md`

O relatório de revisão vale **20% da nota**. Ele mostra que vocês leram criticamente o que o agente produziu, em vez de aceitar tudo. O enunciado pede **pelo menos três decisões** em que vocês discordaram do agente ou corrigiram algo, mais a **saída real dos testes**.

**Como fazer:**

1. **Escrevam durante o trabalho, não no fim.** Ao revisar o diff de cada tarefa, anotem na hora o que mudaram e por quê. Reconstruir isso na Aula 10 vira um texto genérico.
2. **Organizem em quatro seções:** Rejeitado, Corrigido, Aceito com ressalva e Evidência.
3. **Cada item responde três perguntas:** o que o agente propôs, o que vocês fizeram e por quê. Quando houver, citem o teste ou o commit (por exemplo, `fix(...)`).
4. **Onde procurar decisões:**
   - código ou opção que não está na spec (fora do escopo);
   - teste cujo valor esperado foi copiado da saída da própria função, e não calculado à mão;
   - regra da spec ou da constituição que o agente ignorou;
   - dependência nova sem justificativa;
   - caso de borda que o agente esqueceu (limite exato, lista vazia, erro).
5. **Evidência:** colem a saída do comando de testes (`pytest -q` ou `npm test`), sem editar.

**Exemplo** (vocês ainda não têm código, então os casos são hipotéticos, do tipo que costuma aparecer. Comecem o arquivo na primeira tarefa da Aula 09):

```markdown
# Revisão — ME.Valida (validador de fornecedores)

## Rejeitado
- O agente fez uma nova tentativa automática quando a BrasilAPI deu timeout. A
  constituição (princípio III) diz que não há nova tentativa; removido.

## Corrigido
- O teste do tempo de abertura usava o relógio do sistema. Trocado por data fixa
  (10/12/2026): 180 dias aprova e 179 reprova (CA-01.3 e CA-02.2).
- Com situação SUSPENSA, o agente parava na primeira regra. A spec exige avaliar as
  três e listar todos os motivos (CA-02.4).

## Aceito com ressalva
- O agente criou um tipo próprio para o resultado (APTO, INAPTO, NÃO VERIFICADO).
  Mantido, porque deixa os testes mais claros.

## Evidência
$ pytest -q
(colem aqui a saída real)
```
