# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Maria Clara e Celso · **Projeto:** Organizador de Prazos da Faculdade · **Revisão:** 12/12/2026 · **Atualização:** 15/12/2026

## O que foi feito

- O PRD (critérios CA1 a CA38+), a spec e o design são bem cuidados, com decisões claras:
  - CLI em TypeScript;
  - testes com `node --test`;
  - "agora" recebido como parâmetro, para testes reproduzíveis;
  - gravação segura com `.tmp`.
- O `.claude/settings.json` bloqueia push na `main` e leitura de `.env`. Ótima prática de segurança com agentes.

## O que falta

1. **Não há entrega da Aula 04**: `docs/prototipo/` só tem `.gitkeep`.
2. Os documentos estão duplicados (`aula-03/` e `docs/`).
3. Foi criado um `.gitignore` na **raiz do repositório**, fora da pasta da dupla.

## Recomendações didáticas

- **CLI não precisa de tela.** O guia permite trocar o protótipo por **exemplos de entrada e saída que cubram os mesmos estados**. Criem `docs/prototipo/exemplos.md` com um bloco por estado, por exemplo:
  ```
  $ node prazos/main.ts --agora "08/12/2026 10:00"
  1 atrasada, 1 para hoje

  ATRASADAS
    [Física I] Relatório 2 · 05/12 · há 3 dias
  HOJE
    [APA] Trabalho 1 · até 18:00
  PRÓXIMOS 7 DIAS
    [Cálculo II] Lista 3 · 12/12 às 23:59 · em 4 dias
  ```
  Estados mínimos: nenhuma entrega (vazio), só atrasadas, data inválida (30/02), matéria em branco, `prazos.json` corrompido, erro de uso (argumento faltando) e muitas entregas (por exemplo, 50).
- **Peçam ao Claude** a partir do PRD: `Com base no PRD, escreva exemplos de entrada e saída da CLI para cada critério de aceite, incluindo vazio, erros e muitos itens.` Revisem se as mensagens batem com os critérios.
- **Teste de clique adaptado:** deem a outra dupla só o `--help` e a tarefa "registre uma entrega e veja o que vence hoje", e anotem onde ela travou.
- **Organização:** mantenham só `docs/` e movam o `.gitignore` para `mariaclara-e-celso/`.

## Resumo

A especificação é sólida e o ambiente do agente está bem configurado, mas falta a entrega da Aula 04. Exemplos de entrada e saída da CLI, cobrindo os estados, resolvem o caso.

## Atualização: 15/12/2026

Revisão dos commits feitos depois do feedback, até `a1b4d36` (14/12).

**Atendido**
- **Entrega da Aula 04:** `docs/prototipo/exemplos.md` tem exemplos de entrada e saída da CLI, ligados aos critérios de aceite:
  - visão com os três grupos, vazio, só atrasadas e 50 entregas;
  - registro (com e sem horário, fora da janela, data passada, virada de ano);
  - erros de entrada (data e hora inválidas, campo em branco, duplicata), `prazos.json` corrompido, erros de uso e `--help`.
- **Teste de clique adaptado** para a CLI (seção 11).
- A pergunta em aberto sobre as telas foi resolvida no PRD, apontando para os exemplos.
- **Organização:** a pasta `aula-03/` duplicada foi removida. O `.gitignore` da raiz voltou a ser igual ao da `main`, e o novo `.gitignore` ficou em `mariaclara-e-celso/projeto-final/`.

**Observação**
- Vocês voltaram de TypeScript para Python (pytest) no PRD, no design e na spec. Os exemplos já usam `python -m prazos`. Confiram se não sobrou nenhuma menção a Node ou TypeScript.

**Resumo da atualização:** todos os itens do feedback foram atendidos. Os exemplos cobrem os estados da aula e servem de base para os testes da Aula 05.
