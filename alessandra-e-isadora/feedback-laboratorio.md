# Situação do laboratório

**Dupla:** Alessandra e Isadora · **Projeto:** ProcureRisk / Cotação Certa · **Revisão:** 16/12/2026

Este feedback compara o que está no repositório com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). Ainda faltam as Aulas 08 (plano), 09 (execução) e 10 (pendências, revisão final, README e apresentação).

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ⚠️ specs 001 a 004 no formato Spec Kit, mas **nenhuma do produto principal** (a recomendação entre propostas) e nenhum `docs/spec.md` |
| 2 | Design | ✅ `docs/design.md` e registros de decisão (D09, D10) |
| 3 | Protótipo | ✅ `docs/prototipo/` (Claude Design e exemplos) |
| 4 | Plano | ⚠️ `plan.md` e `tasks.md` por spec, mas sem `docs/plano.md` |
| 5 | Código e testes | ✅ 26 arquivos de teste; o README fala em 416 testes. Na Aula 04, um teste falhava (`test_ia`); a situação atual não foi conferida |
| 6 | README | ⚠️ bem cuidado, mas no formato de apresentação de produto, não nas 4 formas do Diátaxis |
| 7 | Commits | ⚠️ cerca de 89 dos 164 commits no padrão (o histórico inclui merges) |
| 8 | Revisão | ❌ não há `docs/revisao.md` |

## Quanto falta

Cerca de 30%, quase tudo em documentação e corte de escopo.

## O que falta

1. **`docs/spec.md` do produto principal** (comparar propostas com risco e recomendar), sem decisões técnicas.
2. **`docs/revisao.md`** com pelo menos 3 decisões contra o agente e a saída do pytest. Com o volume de código gerado, este é o entregável mais importante de vocês.
3. **README nas 4 formas** (dá para reorganizar o atual: "Como rodar" vira o tutorial e a referência).
4. **`docs/plano.md`** (pode apontar para os planos por spec).
5. **Escopo:** muito código fora do núcleo. O critério "não tem engenharia desnecessária" e o checklist "não há código fora do escopo da especificação" pesam aqui. Na apresentação, mostrem o núcleo.
6. Conventional Commits daqui em diante.
7. **Ponto positivo:** a Isadora agora aparece no histórico (77 commits), o que resolve a pendência de participação apontada na Aula 04.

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

**Exemplo** (os casos são ilustrativos; usem os reais de vocês. O teste `test_ia`, que dependia do pacote `anthropic` (Aula 04), é um bom candidato):

```markdown
# Revisão — ProcureRisk / Cotação Certa

## Rejeitado
- O agente propôs que a IA calculasse o custo esperado das propostas. Viola o
  princípio I da constituição (a IA nunca calcula); o cálculo ficou em `cotacao/`.

## Corrigido
- Frete ausente na proposta virava R$ 0,00. Corrigido para "ausente" (princípio II),
  com teste.
- `test_ia` importava o pacote `anthropic` mesmo com o SDK falso. Teste isolado.

## Aceito com ressalva
- Módulos fora do núcleo (robô de coleta, Chronos). Mantidos, mas fora da
  avaliação: a funcionalidade principal é a recomendação entre propostas.

## Evidência
$ pytest -q
(colem aqui a saída real)
```
