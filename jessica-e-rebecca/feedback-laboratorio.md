# Situação do laboratório (atualização)

**Dupla:** Jéssica e Rebecca · **Projeto:** Classificador de chaves Pix · **Revisão:** 17/12/2026

Este feedback atualiza o de 16/12 com o que entrou no repositório até 17/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 16/12: ~65%. Agora: ~95%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ `docs/spec.md` como índice das SPEC-001 e 002; a 001 ganhou o "Por quê" e perdeu as flags e os códigos de saída |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ |
| 4 | Plano | ✅ `docs/plano.md` e os planos por funcionalidade |
| 5 | Código e testes | ✅ **lote CSV concluído** (CLI e Web, duplicadas, exportação com máscara e proteção de fórmulas); **129 testes passando**, segundo o `revisao.md` |
| 6 | README | ✅ Diátaxis, atualizado com o lote |
| 7 | Commits | ✅ 26 de 28 no padrão |
| 8 | Revisão | ✅ rejeitado, corrigido e aceito com ressalva, cobertura dos critérios e saída do `npm test` |

## Quanto falta

Cerca de 5%. Era a dupla com mais trabalho pela frente entre as adiantadas, e fechou tudo em 16/12.

## O que falta

1. **Equilíbrio na apresentação:** a Jéssica tem 19 commits e a Rebecca 9. As duas devem conseguir explicar o lote CSV.
2. Ensaiar a demonstração com o lote de 10 mil linhas (critério 2.8), que já está medido no `revisao.md`.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`.
