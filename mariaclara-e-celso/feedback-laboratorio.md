# Situação do laboratório (atualização de 18/12)

**Dupla:** Maria Clara e Celso · **Projeto:** Organizador de Prazos da Faculdade · **Revisão:** 18/12/2026

Este feedback atualiza o de 17/12 com o que entrou no repositório até a manhã de 18/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 17/12: ~30%. Agora: ~88%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ SPEC-001 (visão de prazos) e SPEC-002 (terminal, etapas A a D) |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ |
| 4 | Plano | ✅ **renomeado para `docs/plano.md`** |
| 5 | Código e testes | ✅ **T01 a T32 implementadas, 192 testes passando**, segundo o `revisao.md` |
| 6 | README | ⚠️ existe e é útil (como usar, onde ficam as entregas, erros, roteiro da demonstração), mas não está nas 4 formas: falta a explicação |
| 7 | Commits | ✅ 65 de 66 no padrão |
| 8 | Revisão | ✅ Rejeitado, Corrigido, Aceito com ressalva e uma **tabela com 36 mutantes** e o teste que pegou cada um |

## O que mudou desde 17/12

48 commits; o projeto saiu de "nenhuma linha de código" para as duas specs implementadas.

## O que falta

1. **TDD no histórico:** cada tarefa entrou num único commit `feat:` com teste e código juntos, um por minuto (houve rebase). A tabela de mutantes é a evidência; usem-na na apresentação se perguntarem.
2. **Participação:** 56 commits da Maria Clara contra 10 do Celso. O Celso precisa conseguir explicar o agrupamento por urgência e a CLI.
3. **README:** acrescentem uma seção curta de explicação (por que o "agora" vem de fora, por que o fuso da Bahia, por que JSON).
4. **Escopo congelado:** o modo interativo (Etapa D) entrou no último dia. Nada novo daqui até a entrega.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`. No minuto de perguntas, qualquer pessoa do grupo pode ser chamada a explicar qualquer trecho.
