# Situação do laboratório (atualização)

**Dupla:** Adriano e Júlia · **Projeto:** Bid Shield (detector de conluio em cotações) · **Revisão:** 17/12/2026

Este feedback atualiza o de 16/12 com o que entrou no repositório até 17/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 16/12: ~90%. Agora: ~97%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ autossuficiente: critérios centrais em Dado/Quando/Então, sem os detalhes técnicos |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ |
| 4 | Plano | ✅ |
| 5 | Código e testes | ✅ 152 (pytest) e 27 arquivos do Vitest passando, segundo o `revisao.md` |
| 6 | README | ✅ Diátaxis completo |
| 7 | Commits | ✅ 104 de 104 no padrão |
| 8 | Revisão | ✅ |

## Quanto falta

Cerca de 3%. A spec e a constituição (agora com 5 princípios) foram ajustadas em 16/12.

## O que falta

1. **Escopo na apresentação:** o projeto continua o maior da turma. Mostrem a funcionalidade principal (o encerramento com alertas R1 a R3) e não o sistema inteiro.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`.
