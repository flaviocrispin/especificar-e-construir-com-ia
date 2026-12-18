# Situação do laboratório (atualização de 18/12)

**Dupla:** Bruna e Huann · **Projeto:** AuditTrace: TraceBot · **Revisão:** 18/12/2026

Este feedback atualiza o de 17/12 com o que entrou no repositório até a manhã de 18/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 17/12: ~85%. Agora: ~95%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 a 4 | Spec, design, protótipo, plano | ✅ design, PRD e plano alinhados ao RAG com Gemini; constituição v1.2.0 aprovada |
| 5 | Código e testes | ✅ **testes de navegador para o CA6.2 e o CA7.2 a CA7.4**, que estavam só no roteiro manual |
| 6 | README | ✅ o README da pasta abre com "TraceBot — Laboratório final", os 8 entregáveis e "Rodar em 2 minutos" |
| 7 | Commits | ⚠️ 90 de 102 no padrão (os de fora são anteriores a `919892e`, como o README explica) |
| 8 | Revisão | ✅ com a evidência final depois das correções |

## O que mudou desde 17/12

15 commits, 14 deles da Bruna, incluindo os testes de navegador e o roteiro da apresentação com as falas das duas pessoas.

## O que falta

1. **Escopo congelado.** Nenhuma mudança na funcionalidade daqui até a entrega.
2. **Equilíbrio:** no total, 72 commits do Huann e 30 da Bruna. O roteiro divide as falas; garantam que cada um consegue explicar a parte do outro.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`. No minuto de perguntas, qualquer pessoa do grupo pode ser chamada a explicar qualquer trecho.
