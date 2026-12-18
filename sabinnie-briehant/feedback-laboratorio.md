# Situação do laboratório (atualização de 18/12)

**Projeto individual:** Sabinnie Briehant (individual) · **Projeto:** Radar de Aderência de Prospects · **Revisão:** 18/12/2026

Este feedback atualiza o de 17/12 com o que entrou no repositório até a manhã de 18/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 17/12: ~85%. Agora: ~88%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 a 2 | Spec, design | ✅ |
| 3 | Protótipo | ✅ com o redesenho, que agora usa a mesma lista e busca do código, e os testes dele |
| 4 | Plano | ✅ a lista de tarefas entrou no plano |
| 5 | Código e testes | ✅ testes do código e do protótipo (varredura do redesenho reduzida a 1.728 combinações) |
| 6 | README | ✅ Diátaxis, com os testes do protótipo |
| 7 | Commits | ✅ 58 de 62 no padrão |
| 8 | Revisão | ✅ com o redesenho e a nova evidência |

## O que falta

1. **Teste de clique:** `docs/teste-de-clique.md` continua com a data, quem aplicou e todas as tabelas em branco (pendência da Aula 04).
2. **Histórico:** os commits dos filtros de busca com o mesmo horário (16:02). Se perguntarem do TDD, a evidência são os testes de mutação do `revisao.md`.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`. No minuto de perguntas, qualquer pessoa do grupo pode ser chamada a explicar qualquer trecho.
