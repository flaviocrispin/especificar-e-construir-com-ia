# Revisão — Radar de Aderência de Prospects com IA

**Dupla:** Sabinnie e Briehant · **Início:** 16/12/2026

Registro feito **durante** o trabalho, a cada etapa *Diff* de `docs/tasks.md`. Cada item responde a três perguntas: **o que foi proposto**, **o que fizemos** e **por quê**. Quando há, citamos o teste ou o commit.

## Rejeitado

- **Empresa não ativa com "score zero" (spec, 16/12).**
  - **Proposto:** o prompt de trabalho dizia que empresas não ativas "pontuam zero".
  - **Feito:** rejeitamos. A empresa não ativa **não é pontuada nem ranqueada**; ela só entra no contador de descartadas (constituição, princípio 2; spec HS1).
  - **Por quê:** com score 0, ela apareceria no ranking como faixa "baixa", misturada com prospects reais. Teste: `test_score.py::test_gatekeeper_*`.

## Corrigido

- **Empresa com dado faltando continuava no ranking (PRD, premissa 10 e H8).**
  - **Proposto:** o PRD original dava 0 ao item e mantinha a empresa ranqueada, com a marca "dados incompletos a revisar".
  - **Feito:** corrigimos. A empresa sem porte, capital (ou com capital R$ 0,00) ou data de abertura válida **sai do ranking**. O PRD foi alinhado à spec. Commit `fb3dd9e docs(prd): tira do ranking empresa com dados incompletos`.
  - **Por quê:** um score parcial por falta de dado público colocava a empresa abaixo do que ela vale, sem que o comercial percebesse.

## Aceito com ressalva

- **Caminho intermediário em vez de base completa com IA ao vivo, ou de corte total (plano, 16/12).**
  - **Proposto:** implementar busca na base da Receita (13 milhões de estabelecimentos ativos, já exportados localmente), consulta de CNPJ e IA em tempo real. O professor recomendou o contrário: só o cálculo do score sobre uma lista fixa.
  - **Feito:** adotamos o caminho intermediário. O motor determinístico roda sobre uma lista fixa e versionada de 15 empresas fictícias, com padrões copiados de registros reais (CNAE, datas). A análise contextual vem registrada na lista. A base real fica só na máquina local, como insumo de calibração.
  - **Ressalva:** o score contextual não é gerado de verdade nesta versão. Os testes cobrem só a validação da análise (R4) e a regra de pendência (R5).
  - **Por quê:** os testes ficam rápidos, offline e reprodutíveis (princípio 4), e o escopo cabe em duas aulas.

## Evidência

*(saída real de `py -m pytest -v`, colada na T12, sem edição)*
