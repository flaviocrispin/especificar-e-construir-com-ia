# Situação do laboratório (atualização)

**Dupla:** Alessandra e Isadora · **Projeto:** ProcureRisk / Cotação Certa · **Revisão:** 17/12/2026

Este feedback atualiza o de 16/12 com o que entrou no repositório até 17/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 16/12: ~70%. Agora: ~70%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ⚠️ specs 001 a 004 no formato Spec Kit, mas **nenhuma do produto principal** e nenhum `docs/spec.md` |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ |
| 4 | Plano | ⚠️ `plan.md` e `tasks.md` por spec, sem `docs/plano.md` |
| 5 | Código e testes | ✅ muito código novo em 16 e 17/12 (análises no banco, e-mails do banco, demo online com modos Simulados e Reais) |
| 6 | README | ⚠️ continua no formato de apresentação de produto, não nas 4 formas do Diátaxis |
| 7 | Commits | ⚠️ os da Isadora estão no padrão; o último da Alessandra ("demo online: ...") não |
| 8 | Revisão | ❌ não há `docs/revisao.md` |

## Quanto falta

Cerca de 30%, como em 16/12. Todo o trabalho desde então foi código novo; nenhum dos documentos apontados foi feito.

## O que falta

1. **`docs/revisao.md`**: com o volume de código gerado, este é o entregável mais importante delas. Pelo menos 3 decisões contra o agente e a saída do pytest.
2. **`docs/spec.md` do produto principal** (comparar propostas com risco e recomendar), sem decisões técnicas.
3. **README nas 4 formas.**
4. **`docs/plano.md`** (pode apontar para os planos por spec).
5. **Parar de acrescentar funcionalidades.** O escopo cresceu de novo (banco, e-mails, demo online). O checklist pede "não há código fora do escopo da especificação".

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
