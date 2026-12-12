# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Maria Clara e Celso · **Projeto:** Organizador de Prazos da Faculdade · **Revisão:** 12/12/2026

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
