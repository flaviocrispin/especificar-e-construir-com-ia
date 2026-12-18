# Situação do laboratório (atualização de 18/12)

**Dupla:** Alessandra e Isadora · **Projeto:** ProcureRisk / Cotação Certa · **Revisão:** 18/12/2026

Este feedback atualiza o de 17/12 com o que entrou no repositório até a manhã de 18/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 17/12: ~70%. Agora: ~90%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ **`docs/spec.md` do produto principal** (17/12) |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ |
| 4 | Plano | ✅ **`docs/plano.md`** |
| 5 | Código e testes | ✅ **484 passando e 1 pulado**, segundo o `revisao.md` (o README fala em 490), com a página "testes ao vivo" |
| 6 | README | ⚠️ continua no formato de apresentação de produto ("Veja funcionando", "Em números"), não nas 4 formas |
| 7 | Commits | ⚠️ três commits da Alessandra desde 16/12 fora do padrão ("demo online: ...", "Caixa: ...", "Texto do modo Reais ...") |
| 8 | Revisão | ✅ **12 itens**, com o teste instável do modo Reais tratado no item 9 |

## O que mudou desde 17/12

Spec, plano e revisão, os três documentos que faltavam. O item 10 aceita com ressalva as funcionalidades além do núcleo.

## O que falta

1. **README nas 4 formas:** o conteúdo existe ("Como rodar", "Documentação"); falta reorganizar em tutorial, guias, referência e explicação.
2. **Acertar a contagem dos testes** entre README e `revisao.md`.
3. **Participação:** os 14 commits de 17/12 são todos da Alessandra. A Isadora deve conseguir explicar a spec e a revisão.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`. No minuto de perguntas, qualquer pessoa do grupo pode ser chamada a explicar qualquer trecho.
