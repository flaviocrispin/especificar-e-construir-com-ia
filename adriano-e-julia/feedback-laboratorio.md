# Situação do laboratório

**Dupla:** Adriano e Júlia · **Projeto:** Bid Shield (detector de conluio em cotações) · **Revisão:** 16/12/2026

Este feedback compara o que está no repositório com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). Ainda faltam as Aulas 08 (plano), 09 (execução) e 10 (pendências, revisão final, README e apresentação).

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ⚠️ virou um "resumo de entrega": critérios só numa tabela-resumo, sem Dado/Quando/Então (estão no PRD), e com detalhes técnicos |
| 2 | Design | ✅ mais contratos e `tradeoffs.md` |
| 3 | Protótipo | ✅ `docs/prototipo/index.html`, com as versões A e B |
| 4 | Plano | ✅ fases e trilhas por pessoa, com verificação em cada tarefa |
| 5 | Código e testes | ✅ **152 (pytest) + 202 e 102 (Vitest) passando**, segundo o `revisao.md` |
| 6 | README | ✅ Diátaxis completo (tutorial, guias, referência, explicação) |
| 7 | Commits | ✅ 106 de 106 no padrão |
| 8 | Revisão | ✅ rejeitado, corrigido e aceito com ressalva, rastreabilidade critério → teste e evidência |

## Quanto falta

Cerca de 10%.

## O que falta

1. **Spec:** trazer para o `spec.md` os critérios centrais em Dado/Quando/Então (pelo menos um por regra R1 a R3) e tirar os detalhes técnicos ("calculado no servidor", "relógio do banco", a URL).
2. **Constituição:** de 10 para 3 a 5 princípios.
3. **Escopo:** é o maior projeto da turma (3 perfis, 17 histórias, banco na nuvem). O enunciado pede "uma funcionalidade principal". Na apresentação, deixem claro qual é ela (o encerramento com alertas).

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`.
