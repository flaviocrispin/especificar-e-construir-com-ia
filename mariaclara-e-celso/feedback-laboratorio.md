# Situação do laboratório (atualização)

**Dupla:** Maria Clara e Celso · **Projeto:** Organizador de Prazos da Faculdade · **Revisão:** 17/12/2026

Este feedback atualiza o de 16/12 com o que entrou no repositório até 17/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 16/12: ~30%. Agora: ~30%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ corrigida em 16/12 (por quê, jornada, sem `dueAt`, `ValueError` nem `datetime`) |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ |
| 4 | Plano | ✅ `docs/plan.md` e `docs/tasks.md` (fora do caminho `docs/plano.md`) |
| 5 | Código e testes | ❌ **nenhuma linha de código** (a pasta `projeto-final/` só tem configuração) |
| 6 | README | ❌ |
| 7 | Commits | ✅ 15 de 16 no padrão |
| 8 | Revisão | ❌ |

## Quanto falta

Cerca de 70%. **Nada novo desde a manhã de 16/12.** É a dupla mais atrasada.

## O que falta

1. **Implementar com TDD a visão de prazos** (a lógica de agrupar em atrasado, vence hoje e próximos 7 dias), que já tem tarefas. Só isso já é uma entrega defensável.
2. README curto (instalar, rodar, comandos) e `docs/revisao.md`.
3. Renomear `docs/plan.md` para `docs/plano.md`.
4. Se não houver código até a véspera da entrega, conversar com a dupla sobre o que apresentar.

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

**Exemplo** (os casos são ilustrativos; usem os reais de vocês):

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
