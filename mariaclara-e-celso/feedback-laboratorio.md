# Situação do laboratório

**Dupla:** Maria Clara e Celso · **Projeto:** Organizador de Prazos da Faculdade · **Revisão:** 16/12/2026

Este feedback compara o que está no repositório com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). Ainda faltam as Aulas 08 (plano), 09 (execução) e 10 (pendências, revisão final, README e apresentação).

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ⚠️ SPEC-001 (visão de prazos), com bons critérios, mas cheia de decisões técnicas e sem por quê nem jornadas |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ exemplos de entrada e saída da CLI, com todos os estados |
| 4 | Plano | ✅ `docs/plan.md` e `docs/tasks.md` (fora do caminho `docs/plano.md`) |
| 5 | Código e testes | ❌ **nenhuma linha de código** (a pasta `projeto-final/` só tem configuração) |
| 6 | README | ❌ |
| 7 | Commits | ✅ 17 de 18 no padrão |
| 8 | Revisão | ❌ |

## Quanto falta

Cerca de 70%. Toda a implementação.

## O que falta

1. **Implementar com TDD** a visão de prazos (a lógica pura, que já tem tarefas). Depois, o registro e a conclusão de entregas, se der tempo.
2. **Constituição** e ajustes na spec (tirar `dueAt`, `ValueError`, `datetime`).
3. README (para CLI é simples: instalar, rodar, comandos) e `docs/revisao.md`.
4. O projeto é pequeno e bem delimitado, então cabe nas Aulas 08 e 09 se começarem pelo núcleo.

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
# Revisão — Organizador de Prazos da Faculdade

## Rejeitado
- O agente acrescentou cores na saída da CLI. Fora do escopo desta funcionalidade;
  removido.

## Corrigido
- O agente chamou `datetime.now()` dentro do cálculo dos grupos. A spec diz que o
  "agora" vem de fora; corrigido, e os testes passaram a usar 08/12/2026 às 10:00.
- Entrega às 23:59 de amanhã caía em "Hoje". Teste da virada do dia criado (CA6).

## Aceito com ressalva
- O agente ordenou matérias com acento usando uma normalização própria. Mantido,
  com o teste do CA28 (Cálculo II antes de Física I).

## Evidência
$ pytest -q
(colem aqui a saída real)
```
