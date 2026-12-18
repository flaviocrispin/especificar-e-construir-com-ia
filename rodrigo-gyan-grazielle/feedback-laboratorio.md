# Situação do laboratório (atualização de 18/12)

**Trio:** Rodrigo, Gyan e Grazielle · **Projeto:** ME.Valida · **Revisão:** 18/12/2026

Este feedback atualiza o de 17/12 com o que entrou no repositório até a manhã de 18/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 17/12: ~40%. Agora: ~80%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ SPEC-001 (consulta), 002 (validação) e 003 (tela) |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ |
| 4 | Plano | ✅ `plan.md` e `tasks.md` por spec |
| 5 | Código e testes | ⚠️ consulta à Receita (SPEC-001) e validação T01 a T17 (SPEC-002) com **TDD visível no histórico** (o `test` vem antes do `feat` em cada tarefa); **64 + 99 testes passando**, segundo o `revisao.md`. A tela (SPEC-003) não foi implementada |
| 6 | README | ❌ não há README na pasta do trio |
| 7 | Commits | ✅ 62 de 63 no padrão |
| 8 | Revisão | ✅ escrita tarefa a tarefa, com mutantes onde o teste passou sem Red (T08, T10/T11, T12, T16) |

## O que mudou desde 17/12

52 commits. A Grazielle agora é quem mais aparece (32), seguida do Bikila (25) e do Gyan (6).

## O que falta

1. **README** curto: instalar, rodar os testes, como validar um CNPJ, e o porquê das 3 regras.
2. **Como demonstrar sem a tela:** decidam já se a demonstração é por um script ou pelo terminal do Python. A tela só se sobrar tempo.
3. **Participação:** o Gyan tem 6 commits. Ele deve conseguir explicar a consulta à Receita (SPEC-001), que é dele.
4. A spec 001 ainda fala em "API" em alguns trechos; confiram as mensagens que o usuário vê.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`. No minuto de perguntas, qualquer pessoa do grupo pode ser chamada a explicar qualquer trecho.
