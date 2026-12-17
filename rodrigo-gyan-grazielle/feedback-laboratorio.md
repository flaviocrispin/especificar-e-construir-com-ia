# Situação do laboratório (atualização)

**Dupla:** Rodrigo, Gyan e Grazielle · **Projeto:** ME.Valida (validador de fornecedores) · **Revisão:** 17/12/2026

Este feedback atualiza o de 16/12 com o que entrou no repositório até 17/12. Ele compara o projeto com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). **Concluído em 16/12: ~30%. Agora: ~40%.**

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ a `specs/001` foi reescrita em 16/12 (por quê, jornada e sem detalhes técnicos), como a 002. Resta só falar em "API" em algumas mensagens de erro para o usuário |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ |
| 4 | Plano | ✅ `plan.md` e `tasks.md` nas specs 001 e 002 (feitos em 16/12) |
| 5 | Código e testes | ❌ **nenhuma linha de código** |
| 6 | README | ❌ |
| 7 | Commits | ✅ 11 de 12 no padrão |
| 8 | Revisão | ❌ |

## Quanto falta

Cerca de 60%. Toda a implementação.

## O que falta

1. **Implementar com TDD, já:** primeiro a validação do CNPJ e as 3 regras de INAPTO (funções puras, a partir das `tasks.md` da 002), depois a consulta com dublê (001). A tela fica para o fim, só se der tempo.
2. **Dividir as trilhas entre as três pessoas.** A Grazielle não aparece no histórico do branch (há commits do Bikila e do GyanRibeiro).
3. README e `docs/revisao.md`, escritos durante a implementação.
4. Trocar "API" por "Receita Federal" nas mensagens ao usuário da spec 001 (ajuste pequeno).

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
# Revisão — ME.Valida (validador de fornecedores)

## Rejeitado
- O agente fez uma nova tentativa automática quando a BrasilAPI deu timeout. A
  constituição (princípio III) diz que não há nova tentativa; removido.

## Corrigido
- O teste do tempo de abertura usava o relógio do sistema. Trocado por data fixa
  (10/12/2026): 180 dias aprova e 179 reprova (CA-01.3 e CA-02.2).
- Com situação SUSPENSA, o agente parava na primeira regra. A spec exige avaliar as
  três e listar todos os motivos (CA-02.4).

## Aceito com ressalva
- O agente criou um tipo próprio para o resultado (APTO, INAPTO, NÃO VERIFICADO).
  Mantido, porque deixa os testes mais claros.

## Evidência
$ pytest -q
(colem aqui a saída real)
```
