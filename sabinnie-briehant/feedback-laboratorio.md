# Situação do laboratório (atualização)

**Projeto individual:** Sabinnie Briehant · **Projeto:** Radar de Aderência de Prospects com IA · **Revisão:** 17/12/2026

Este feedback atualiza o de 16/12 com o que entrou no repositório até 17/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 16/12: ~20%. Agora: ~85%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que você registrou no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ score de aderência, com regras, invariantes e critérios |
| 2 | Design | ✅ com objetivos, não objetivos e alternativas |
| 3 | Protótipo | ✅ com as alternativas A e B |
| 4 | Plano | ✅ `docs/plano.md` e `docs/tasks.md` |
| 5 | Código e testes | ✅ cálculo do score, ranking, filtros com relaxamento e CLI; **cerca de 150 testes passando**, segundo o `revisao.md` |
| 6 | README | ✅ Diátaxis (tutorial, guias, referência, explicação) |
| 7 | Commits | ✅ 46 de 49 no padrão |
| 8 | Revisão | ✅ rejeitado, corrigido e aceito com ressalva, com testes de mutação e execução por uma pessoa de fora |

## Quanto falta

Cerca de 15%. O corte de escopo sugerido foi seguido: o score é uma regra pura sobre uma lista fixa de 30 empresas fictícias.

## O que falta

1. **Teste de clique:** o roteiro está pronto em `docs/teste-de-clique.md`, mas a data, quem aplicou e as tabelas de resultado continuam em branco (pendência da Aula 04).
2. **Histórico:** os 16 commits dos filtros de busca têm o mesmo horário (16:02). Se foram reescritos, a evidência de TDD fica no `revisao.md` (os testes de mutação ajudam), e vale dizer isso na apresentação.
3. **Nome do projeto:** o título fala em "com IA", mas a IA ficou fora do escopo implementado. Ajuste o título ou explique isso na apresentação.

## Como será a apresentação (Aula 10)

Cada apresentação tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que você discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolha antes o fluxo da demonstração, deixe a aplicação e o terminal abertos e teste tudo antes da aula. O item 4 sai direto do `docs/revisao.md`.
