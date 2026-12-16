# Feedback: Aula 07 (Especificação no formato SDD)

**Trio:** Rodrigo, Gyan e Grazielle · **Projeto:** ME.Valida (Validador de fornecedores) · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios).

## O que foi feito

- **Specs por funcionalidade** em `specs/`: a 001 (consulta à Receita Federal) e a 002 (validação do fornecedor), no estilo do Spec Kit.
- **Critérios excelentes** na SPEC-002: empresas fictícias com CNPJ, datas e CNAEs, incluindo o limite exato (180 dias aprova, 179 reprova) e o caso com os 3 motivos, na ordem.
- O limite combinado de **no máximo 3 motivos de INAPTO** está respeitado.
- **Constituição** (`docs/constitution.md`) com princípios fortes de produto: "falha técnica nunca decide pelo fornecedor", "textos exatos e status sempre escrito".

## O que falta

1. **As specs estão cheias de decisões técnicas.** Exemplos da SPEC-002:
   - "lendo a configuração em TOML", "arquivo `tipos_compra.toml`";
   - "injeção de dependência", "testada com dublê e data fixa, sem rede e sem tela";
   - fuso `America/Sao_Paulo`;
   - no fora do escopo: "chamadas HTTP diretas à BrasilAPI", "rotas Flask, templates".
2. **Não há "Por quê" nem jornadas.** A "Visão geral" descreve o que a funcionalidade faz. Falta o problema (a homologação manual, o risco de aprovar fornecedor irregular) e o passo a passo da analista.
3. **A constituição tem 8 princípios**, e o VI e o VII são infraestrutura e stack (`127.0.0.1`, Flask, Python 3.11, `requests`). A aula pediu 3 a 5.
4. A spec da interface (SPEC-003) ainda não existe. Não era obrigatória, mas é a que a analista enxerga.

## Recomendações didáticas

- **Reescrevam a visão geral da SPEC-002 sem o como:**
  ```
  Decidir se um fornecedor está APTO, INAPTO ou NÃO VERIFICADO para
  homologação, a partir do CNPJ e do tipo de compra, listando todos os
  motivos de uma reprovação. Os tipos de compra e os ramos aceitos são
  mantidos pela equipe de compras, fora da ferramenta.
  ```
  TOML, injeção de dependência e dublês vão para o `plan.md`.
- **Acrescentem uma jornada:** a analista recebe o CNPJ, escolhe o tipo de compra, vê o resultado e, se INAPTO, repassa os motivos ao fornecedor.
- **Constituição:** fiquem com I, II, III, V e VIII. A segurança (VI) e a stack (VII) vão para o `design.md`.

## Resumo

Os critérios estão entre os melhores da turma e os 3 motivos foram respeitados. Mas as specs misturam o quê com o como. Falta tirar a parte técnica, escrever o "Por quê" e as jornadas, e reduzir a constituição.
