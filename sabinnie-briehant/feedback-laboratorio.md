# Situação do laboratório

**Dupla:** Sabinnie e Briehant · **Projeto:** Radar de Aderência de Prospects com IA · **Revisão:** 16/12/2026

Este feedback compara o que está no repositório com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). Ainda faltam as Aulas 08 (plano), 09 (execução) e 10 (pendências, revisão final, README e apresentação).

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ❌ (o arquivo que existiu com esse nome virou o `prd.md`) |
| 2 | Design | ✅ alinhado ao novo modelo de pontuação |
| 3 | Protótipo | ✅ com alternativas A e B; o teste de clique tem roteiro, mas falta o resultado |
| 4 | Plano | ❌ |
| 5 | Código e testes | ❌ |
| 6 | README | ❌ |
| 7 | Commits | ⚠️ 8 de 11 no padrão |
| 8 | Revisão | ❌ |

## Quanto falta

Cerca de 80%.

## O que falta

1. **`docs/spec.md` e `docs/constituicao.md`** antes ou no início da Aula 08.
2. **Cortar escopo:** IA, dados públicos e ranking juntos é muito para duas aulas. Sugestão: implementar só o **cálculo do score** (regra pura, testável) sobre uma lista fixa de empresas fictícias, e deixar a consulta a dados reais e a IA fora.
3. Plano, implementação com TDD, README e `docs/revisao.md`.
4. Registrar o resultado do teste de clique (pendência da Aula 04).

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
# Revisão — Radar de Aderência de Prospects com IA

## Rejeitado
- O agente propôs que a IA desse a nota de aderência de cada empresa. O score é
  uma regra calculada; a IA só resume o dossiê. Removido.

## Corrigido
- Empresa sem um dado público recebia score 0 nesse critério. Corrigido para
  "sem dado", seguindo a alternativa escolhida no protótipo, com teste.

## Aceito com ressalva
- Lista fixa de empresas fictícias no lugar da consulta real. Mantida para o
  laboratório; a consulta a dados públicos fica fora do escopo.

## Evidência
$ pytest -q
(colem aqui a saída real)
```
