# Situação do laboratório

**Dupla:** Bruna e Huann · **Projeto:** AuditTrace: Assistente de regras (`/agent`) · **Revisão:** 16/12/2026

Este feedback compara o que está no repositório com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). Ainda faltam as Aulas 08 (plano), 09 (execução) e 10 (pendências, revisão final, README e apresentação).

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ⚠️ há o PRD e a especificação de interface, mas **não há `docs/spec.md`** no formato SDD |
| 2 | Design | ✅ |
| 3 | Protótipo | ⚠️ feito no Claude Design, com estados e alternativas, mas só como link e na especificação de interface (o HTML não foi exportado) |
| 4 | Plano | ❌ |
| 5 | Código e testes | ✅ feature `/agent` no backend e no frontend, com testes e rastreabilidade critério → teste (`docs/agent-acceptance-traceability.md`). Não executados aqui |
| 6 | README | ⚠️ o README do AuditTrace tem uma seção do `/agent`, mas não está nas 4 formas |
| 7 | Commits | ⚠️ 14 de 22 no padrão |
| 8 | Revisão | ❌ |

## Quanto falta

Cerca de 50%. O código existe, mas o processo foi pulado.

## O que falta

1. **`docs/spec.md`** e **`docs/constituicao.md`** (Aula 07), escritos a partir do PRD e da especificação de interface.
2. **`docs/plano.md`.** Como o código veio antes, o plano pode cobrir o que ainda falta, e a spec serve para conferir o que já existe.
3. **`docs/revisao.md`**, com as decisões tomadas sobre o código gerado e a saída do `npm test`.
4. **README:** deixar claro **o que foi feito no laboratório** (o `/agent`) e o que já existia no AuditTrace. Isso pesa no "a dupla consegue explicar qualquer trecho".
5. Exportar o protótipo para `docs/prototipo/`.
6. **Equilíbrio na dupla:** os commits de código de 15/12 são todos da Bruna. Na Aula 09, dividam as tarefas do plano para que os dois implementem e revisem: na apresentação, qualquer um pode ser perguntado sobre qualquer trecho.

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
# Revisão — AuditTrace: Assistente de regras (`/agent`)

## Rejeitado
- O agente propôs que o assistente respondesse perguntas fora da base usando
  conhecimento geral. Viola o CA3.1 (recusar fora da base); removido.

## Corrigido
- A cota era debitada mesmo quando o provedor dava timeout. Corrigido para não
  debitar (CA6.5), com teste.
- A citação mostrava o nome do arquivo da base, e não o rótulo da regra (CA1.2).

## Aceito com ressalva
- O agente usou `sessionStorage` para as conversas. Mantido, porque o PRD pede
  que elas sumam ao fechar a aba (CA5.2).

## Evidência
$ npm test
(colem aqui a saída real)
```
