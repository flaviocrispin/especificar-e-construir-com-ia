# Situação do laboratório (atualização)

**Dupla:** Bruna e Huann · **Projeto:** AuditTrace: Assistente de regras (`/agent`) · **Revisão:** 17/12/2026

Este feedback atualiza o de 16/12 com o que entrou no repositório até 17/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 16/12: ~50%. Agora: ~85%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ `docs/spec.md` com por quê, jornadas e critérios em Dado/Quando/Então |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ HTML exportado em `docs/prototipo/`, com o prompt do Claude Design |
| 4 | Plano | ✅ `docs/plano.md`, com as tarefas T1 a T37 |
| 5 | Código e testes | ✅ testes do backend e do frontend e, desde 17/12, de navegador; TDD visível na Fase 9 (testes falhando colados antes de cada implementação) |
| 6 | README | ⚠️ o README do AuditTrace separa "O que foi feito no laboratório" e tem a seção "Documentação do Assistente nas 4 formas", mas o resto continua no formato de apresentação do AuditTrace |
| 7 | Commits | ⚠️ 72 de 82 no padrão |
| 8 | Revisão | ✅ rejeitado, corrigido e aceito com ressalva (R1, C1 a C7, A1 a A4), com a saída do `npm test` |

## Quanto falta

Cerca de 15%. Em 16/12 o processo tinha sido pulado; agora spec, plano, constituição e revisão existem e estão bons.

## O que falta

1. **Equilíbrio na dupla.** Desde 16/12, todo o trabalho é do Huann (67 commits contra 15 da Bruna). A Bruna precisa conseguir explicar o TraceBot na apresentação, inclusive as mudanças de 17/12.
2. **Congelar o escopo.** Na madrugada de 17/12 a funcionalidade mudou de novo (a página `/agent` virou o botão flutuante com cota semanal, T28 a T37). Foi feito com spec, plano e testes antes, mas não cabe mais nenhuma mudança.
3. **Critérios sem teste automático:** o CA6.2 (limite de 500 caracteres) e os estados de timeout, erro e "Tentar novamente" (CA7.2 a CA7.4) ficaram só no roteiro manual. Ou ganham teste, ou entram como "aceito com ressalva" de forma explícita (hoje o A2 cobre isso em parte).
4. **A1 (spec aceita como o agente gerou):** vale reler a spec com olho crítico antes da entrega, já que ela mudou em 17/12.
5. **README:** levar para o topo a parte do TraceBot nas 4 formas, para quem abrir o repositório ver primeiro o que foi feito no laboratório.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`.
