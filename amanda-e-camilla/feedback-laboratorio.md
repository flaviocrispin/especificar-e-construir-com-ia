# Situação do laboratório

**Dupla:** Amanda e Camilla · **Projeto:** Desapega Aí · **Revisão:** 16/12/2026

Este feedback compara o que está no repositório com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). Ainda faltam as Aulas 08 (plano), 09 (execução) e 10 (pendências, revisão final, README e apresentação).

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ listagem de produtos, a melhor spec da turma |
| 2 | Design | ⚠️ `TechDesign_2.0.md` só na pasta do MVP 2.0; o MVP 1.0 não tem design |
| 3 | Protótipo | ✅ MVP 1.0 e MVP 2.0, com comparações |
| 4 | Plano | ✅ `plano.md` e `task.md` da listagem (fora do caminho `docs/plano.md`) |
| 5 | Código e testes | ❌ **nenhuma linha de código** |
| 6 | README | ❌ |
| 7 | Commits | ⚠️ 12 de 26 no padrão |
| 8 | Revisão | ❌ (há um relatório de revisão do PRD, não do código) |

## Quanto falta

Cerca de 65%. Toda a implementação.

## O que falta

1. **Cortar o escopo para uma funcionalidade:** a listagem de produtos, que já tem spec, plano e tarefas. O MVP 2.0 inteiro fica como visão, fora do laboratório.
2. **Simplificar a stack.** React, Express e PostgreSQL é muita coisa para duas aulas. Vale discutir uma alternativa mais leve no plano da Aula 08.
3. **Implementar com TDD** nas Aulas 08 e 09.
4. Mini design doc do MVP 1.0, README, `docs/revisao.md`.
5. Organizar as pastas para os caminhos pedidos (`docs/spec.md`, `docs/plano.md`) e enxugar a constituição.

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
# Revisão — Desapega Aí

## Rejeitado
- O agente acrescentou ordenação por preço na página "Achados". Fora do escopo
  (Fase 2, US31); removido.

## Corrigido
- O teste da vitrine esperava 10 produtos sem login. A spec diz 8 (CS01); teste e
  código corrigidos.
- Anúncio indisponível continuava na lista (INV-07). Teste criado.

## Aceito com ressalva
- O agente buscou todos os produtos de uma vez em "Achados". Mantido: a spec
  decidiu "todos de uma vez" (seção 6).

## Evidência
$ pytest -q   (ou npm test, conforme a stack)
(colem aqui a saída real)
```
