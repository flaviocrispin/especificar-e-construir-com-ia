# Situação do laboratório (atualização)

**Dupla:** Ana e Lívia · **Projeto:** Calculadora de Frete por Faixa de CEP e Peso · **Revisão:** 17/12/2026

Este feedback atualiza o de 16/12 com o que entrou no repositório até 17/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 16/12: ~20%. Agora: ~60%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

**Onde está:** tudo o que é novo está no **PR #9** (`liviadfsilva:aluno/ana-e-livia`), aberto e ainda não mergeado. A tabela considera o conteúdo do PR.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ `docs/spec.md` com por quê, jornadas e critérios em Dado/Quando/Então |
| 2 | Design | ✅ atualizado para o armazenamento em JSON |
| 3 | Protótipo | ✅ |
| 4 | Plano | ⚠️ `docs/plano.md` e `docs/tarefas.md`, mas com as variações A e B e uma seção "Decisões a confirmar": falta registrar a escolha |
| 5 | Código e testes | ⚠️ núcleo em Python (cadastro, cálculo, sobreposição, reajuste, histórico) com **163 testes**, segundo o README. Mas o código e os testes entraram **num único commit** de 3.500 linhas ("feat: adiciona testes"), e o TDD não aparece no histórico |
| 6 | README | ⚠️ tem "Como usar" e "Rodar os testes", mas não está nas 4 formas |
| 7 | Commits | ✅ 14 de 15 no padrão |
| 8 | Revisão | ❌ não há `docs/revisao.md` |

## Quanto falta

Cerca de 40%. O salto foi grande, mas a parte de processo (revisão e evidência de TDD) está por fazer.

## O que falta

1. **`docs/revisao.md`** com pelo menos 3 decisões e a saída do pytest. Como o histórico não mostra o teste antes do código, a revisão precisa trazer outra evidência de que os testes protegem as regras (por exemplo, estragar uma regra de propósito e mostrar o teste falhando).
2. **Constituição:** o `constitution.md` tem 478 linhas, em formato de artigos e RFC 2119, com itens "[SUPOSIÇÃO - VALIDAR]". Reduzam para 3 a 5 princípios, em `docs/constituicao.md`.
3. **Plano:** registrem qual variação foi escolhida e fechem as "Decisões a confirmar".
4. **README nas 4 formas.**
5. **Participação:** todos os commits do PR são da Lívia. A Ana precisa aparecer no histórico e conseguir explicar o código.
6. **Pedir o merge do PR #9.**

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

**Exemplo** (os casos são ilustrativos; usem os reais de vocês):

```markdown
# Revisão — Calculadora de Frete por Faixa de CEP e Peso

## Rejeitado
- O agente acrescentou consulta à API dos Correios. A integração por API saiu do
  escopo (H5); removida.

## Corrigido
- CEP igual ao limite final da faixa não era encontrado. O limite é inclusivo;
  teste criado.
- Com faixas sobrepostas, valia a primeira cadastrada. A decisão foi "vale a
  cadastrada por último"; corrigido, com teste.

## Aceito com ressalva
- Valores do frete em centavos inteiros. Mantido para evitar erro de
  arredondamento; registrado no design.

## Evidência
$ pytest -q
(colem aqui a saída real)
```
