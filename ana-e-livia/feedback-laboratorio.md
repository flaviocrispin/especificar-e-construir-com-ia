# Situação do laboratório (atualização de 18/12)

**Dupla:** Ana e Lívia · **Projeto:** Calculadora de Frete · **Revisão:** 18/12/2026

Este feedback atualiza o de 17/12 com o que entrou no repositório até a manhã de 18/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 17/12: ~60%. Agora: ~92%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

**Onde está:** tudo o que é novo veio pelo **PR #11**, mergeado em 18/12.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ critério do CEP ajustado (só o formato é validado) |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ |
| 4 | Plano | ✅ **variação A registrada** e as 6 decisões fechadas (T38 a T41) |
| 5 | Código e testes | ✅ **155 testes passando**, segundo o `revisao.md`; as três tarefas novas vieram com o teste antes |
| 6 | README | ✅ **nas 4 formas do Diátaxis** |
| 7 | Commits | ✅ 21 de 22 no padrão |
| 8 | Revisão | ✅ **10 itens** e, como o histórico não mostrava o TDD, quatro regras estragadas de propósito com o teste falhando |

## O que mudou desde 17/12

Todos os pontos do feedback foram fechados. A constituição caiu de 478 linhas para 5 princípios (o nome `constitution.md` foi mantido, e a revisão explica por quê).

## O que falta

1. **Cada uma explica a parte da outra:** o PR #9 é todo da Lívia, e o #11 todo da Ana.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`. No minuto de perguntas, qualquer pessoa do grupo pode ser chamada a explicar qualquer trecho.
