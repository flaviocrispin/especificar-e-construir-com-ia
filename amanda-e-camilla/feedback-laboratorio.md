# Situação do laboratório (atualização)

**Dupla:** Amanda e Camilla · **Projeto:** Desapega Aí · **Revisão:** 17/12/2026

Este feedback atualiza o de 16/12 com o que entrou no repositório até 17/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 16/12: ~35%. Agora: ~85%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ listagem de produtos, aprovada em 17/12 |
| 2 | Design | ✅ `TechDesign_1.0.md` do MVP 1.0 (a pendência de 16/12 foi resolvida) |
| 3 | Protótipo | ✅ |
| 4 | Plano | ✅ `docs/plano.md` com as variações A e B e a escolha registrada (A, com stack simplificada: Python e arquivo JSON) |
| 5 | Código e testes | ✅ **implementado em 16/12**: domínio, leitura do JSON, API e tela; **19 testes passando**, com a fase vermelha colada no `revisao.md` |
| 6 | README | ⚠️ na raiz do branch, bem escrito, mas não está nas 4 formas do Diátaxis |
| 7 | Commits | ✅ 54 de 57 no padrão |
| 8 | Revisão | ✅ rejeitado, corrigido e aceito com ressalva, com a conferência dos valores esperados à mão |

## Quanto falta

Cerca de 15%. A dupla seguiu o que foi pedido em 16/12: cortou o escopo para a listagem, simplificou a stack e implementou com TDD.

## O que falta

1. **README nas 4 formas:** tutorial (rodar e ver a vitrine), guias (rodar os testes, trocar os dados de exemplo), referência (rotas, arquivo JSON, comandos) e explicação (por que JSON, por que a variação A). O conteúdo já existe, falta reorganizar.
2. **Cobertura da tela:** a tela só tem roteiro manual. Registrem isso como "aceito com ressalva", se ainda não está explícito.
3. **Equilíbrio:** o código é quase todo da Camilla (38 commits contra 19 da Amanda). As duas devem conseguir explicar a API e a tela.
4. O caminho `MVP 1.0` tem espaço no nome. Confiram que os comandos do README funcionam copiados e colados.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`.
