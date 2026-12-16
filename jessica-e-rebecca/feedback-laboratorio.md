# Situação do laboratório

**Dupla:** Jéssica e Rebecca · **Projeto:** Classificador de chaves Pix · **Revisão:** 16/12/2026

Este feedback compara o que está no repositório com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). Ainda faltam as Aulas 08 (plano), 09 (execução) e 10 (pendências, revisão final, README e apresentação).

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ uma por funcionalidade (`docs/specs/001-lote-csv` e `002-validacao-avulsa`), com ressalvas técnicas na 001 |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ exportado do Claude Design |
| 4 | Plano | ✅ `plano-implementacao-geral.md` + `plan.md` e `tasks.md` por funcionalidade |
| 5 | Código e testes | ⚠️ validação avulsa pronta (CLI e Web); lote CSV só com a leitura. 8 arquivos de teste (não executados aqui) |
| 6 | README | ✅ Diátaxis (tutorial, guias, referência, explicação) |
| 7 | Commits | ✅ 18 de 20 no padrão |
| 8 | Revisão | ❌ não há `docs/revisao.md` |

## Quanto falta

Cerca de 35%.

## O que falta

1. **Concluir o lote CSV** (etapas 3 e 4 do plano geral): processamento, duplicadas, resumo, CLI e Web. É a parte mais pesada.
2. **`docs/revisao.md`** com pelo menos 3 decisões e a saída do `npm test`.
3. Na SPEC-001, tirar as flags e os códigos de saída para o plano, e acrescentar o "Por quê".
4. Atualizar o README quando o lote estiver pronto.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`.

## Como fazer o `docs/revisao.md`

O relatório de revisão vale **20% da nota**. Ele mostra que vocês leram criticamente o que o agente produziu, em vez de aceitar tudo. O enunciado pede **pelo menos três decisões** em que vocês discordaram do agente ou corrigiram algo, mais a **saída real dos testes**.

**Como fazer:**

1. **Escrevam durante o trabalho, não no fim.** Ao revisar o diff de cada tarefa, anotem na hora o que mudaram e por quê. Reconstruir isso na Aula 10 vira um texto genérico.
2. **Organizem em quatro seções:** Rejeitado, Corrigido, Aceito com ressalva e Evidência.
3. **Cada item responde três perguntas:** o que o agente propôs, o que vocês fizeram e por quê. Quando houver, citem o teste ou o commit (por exemplo, `fix(...)`).
4. **Onde procurar decisões:**
   - código ou opção que não está na spec (fora do escopo);
   - teste cujo valor esperado foi copiado da saída da própria função, e não calculado à mão;
   - regra da spec ou da constituição que o agente ignorou;
   - dependência nova sem justificativa;
   - caso de borda que o agente esqueceu (limite exato, lista vazia, erro).
5. **Evidência:** colem a saída do comando de testes (`pytest -q` ou `npm test`), sem editar.

**Exemplo** (os casos são ilustrativos; usem os reais de vocês. O commit `fix(pix): identifica telefone com mascara invalida` já é um bom candidato a item "Corrigido"):

```markdown
# Revisão — Classificador de chaves Pix

## Rejeitado
- O agente propôs aceitar CNPJ alfanumérico. Está fora do escopo (SPEC-002); removido.

## Corrigido
- Telefone com máscara inválida era aceito como válido. Teste criado com o caso
  `+55 61 91234-5678` (fix(pix): identifica telefone com mascara invalida).
- Um teste de CPF usava como esperado o valor devolvido pela própria função.
  Reescrito com o valor calculado à mão.

## Aceito com ressalva
- O agente separou as mensagens num módulo próprio (`mensagens.js`). Mantido,
  porque CLI e Web precisam dos mesmos textos (constituição, princípio 2).

## Evidência
$ npm test
(colem aqui a saída real)
```
