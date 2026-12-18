# Situação do laboratório (atualização de 18/12)

**Dupla:** Adriano e Júlia · **Projeto:** Bid Shield · **Revisão:** 18/12/2026

Este feedback atualiza o de 17/12 com o que entrou no repositório até a manhã de 18/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 17/12: ~97%. Agora: ~98%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 a 4 | Spec, design, protótipo, plano | ✅ |
| 5 | Código e testes | ✅ 102 (pytest) e 202 (Vitest, 1 pulado por depender de segredos) passando, segundo o `revisao.md` |
| 6 | README | ✅ Diátaxis, agora com a pasta dos comandos e a contagem do pytest |
| 7 | Commits | ✅ 107 de 107 no padrão |
| 8 | Revisão | ✅ |

## O que mudou desde 17/12

Correção do cliente do Supabase na pré-renderização, com o teste antes (`test(auth)` e depois `fix(auth)`).

## O que falta

1. **Escopo na apresentação:** mostrem o encerramento com os alertas R1 a R3, e não o sistema inteiro.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`. No minuto de perguntas, qualquer pessoa do grupo pode ser chamada a explicar qualquer trecho.
