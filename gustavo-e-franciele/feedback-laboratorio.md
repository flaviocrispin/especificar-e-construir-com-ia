# Situação do laboratório

**Dupla:** Gustavo e Franciele · **Projeto:** FechaTurno · **Revisão:** 16/12/2026

Este feedback compara o que está no repositório com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). Ainda faltam as Aulas 08 (plano), 09 (execução) e 10 (pendências, revisão final, README e apresentação).

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ `docs/spec.md`, uma das melhores da turma, e a parte técnica separada em `spec-tecnica.md` |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ 8 páginas HTML em `docs/prototipo/` |
| 4 | Plano | ✅ `docs/plano.md` com dono, verificação e ordem |
| 5 | Código e testes | ✅ **339 testes passando**, segundo o `revisao.md`; TDD visível no histórico (`test` → `feat`) |
| 6 | README | ❌ **não existe** `README.md` no projeto |
| 7 | Commits | ✅ 166 de 169 no padrão |
| 8 | Revisão | ✅ rejeitado, corrigido e aceito com ressalva; seção "O que a IA errou"; evidência do pytest |

## Quanto falta

Cerca de 10%.

## O que falta

1. **README no formato Diátaxis**: como instalar e rodar, como fechar um turno, referência e link para o design. Hoje uma pessoa de fora não consegue rodar o app.
2. **Constituição** (`docs/constituicao.md`, da Aula 07).
3. **Pendências da Aula 04:** duas alternativas lado a lado e o registro do teste de clique.
4. **Cuidar do escopo.** As melhorias de 15/12 (vários aplicativos, turnos com horário, tutorial) ampliaram o projeto. Daqui em diante, nada novo sem estar na spec.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`.
