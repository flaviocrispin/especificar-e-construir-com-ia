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

- **`True` passaria como "ponto inteiro" na validação da análise (T06).**
  - **Proposto:** a checagem óbvia para "inteiro" seria `isinstance(pontos, int)`, como está no contrato do plano (`pontos: int`).
  - **Feito:** em Python, `bool` é subclasse de `int`, então `pontos=True` seria aceito como 1 ponto. Acrescentamos um teste com `pontos=True` e a exclusão explícita de `bool`. Teste: `test_regras.py::test_analise_recusada[analise3]`.
  - **Por quê:** R4 exige um número inteiro de 0 a 30. Um valor lógico vindo de uma resposta malformada da IA não pode virar ponto.

- **Critérios R9 e HS5 só parcialmente testados (conferência do checklist de entrega).**
  - **Proposto:** o teste da demonstração (T11) conferia só a descrição do Score objetivo e o nome da 1ª empresa.
  - **Feito:** ao conferir "cada critério de aceite tem pelo menos um teste", achamos a lacuna. Acrescentamos testes para as descrições do Score contextual e do Score de aderência (R9, HS6) e para o conteúdo de cada linha do ranking: faixa, objetivo, contextual e selo (HS5). Testes: `test_cli.py::test_cli_mostra_as_tres_descricoes_da_r9` e `test_cli_linha_do_ranking_tem_faixa_objetivo_e_contextual`.
  - **Por quê:** um critério da spec sem teste pode quebrar sem ninguém perceber. Para ter certeza de que o teste novo pega o erro, trocamos de propósito a descrição da aderência no código: o teste falhou e o código foi restaurado.

## Aceito com ressalva

- **Aniversário de empresa aberta em 29/02 (T04).**
  - **Proposto:** a spec diz que "a empresa completa o ano no dia do aniversário da abertura", mas não trata o 29/02.
  - **Feito:** aceitamos a regra natural da comparação (mês, dia). Quem abriu em 29/02 completa o ano em **01/03** nos anos não bissextos. Testes: `test_regras.py::test_anos_completos` (28/02/2021 → 0 anos; 01/03/2021 → 1 ano).
  - **Ressalva:** a escolha é nossa, não do negócio. Se o comercial preferir 28/02, muda uma linha e um teste.

- **Ordem das listas de descartadas e de dados incompletos (T09).**
  - **Proposto:** a spec define a ordem só para o ranking (R7). As outras duas listas sairiam na ordem em que as empresas chegam.
  - **Feito:** ordenamos as duas por CNPJ. Teste: `test_score.py::test_resultado_e_deterministico`, que inverte a entrada e espera o mesmo resultado.
  - **Ressalva:** é uma regra de exibição que não está na spec. Ela foi adotada para cumprir a invariante 8 (mesmos dados → mesmo resultado). Se a dupla quiser outra ordem, ela deve entrar na spec primeiro.

- **Caminho intermediário em vez de base completa com IA ao vivo, ou de corte total (plano, 16/12).**
  - **Proposto:** implementar busca na base da Receita (13 milhões de estabelecimentos ativos, já exportados localmente), consulta de CNPJ e IA em tempo real. O professor recomendou o contrário: só o cálculo do score sobre uma lista fixa.
  - **Feito:** adotamos o caminho intermediário. O motor determinístico roda sobre uma lista fixa e versionada de 15 empresas fictícias, com padrões copiados de registros reais (CNAE, datas). A análise contextual vem registrada na lista. A base real fica só na máquina local, como insumo de calibração.
  - **Ressalva:** o score contextual não é gerado de verdade nesta versão. Os testes cobrem só a validação da análise (R4) e a regra de pendência (R5).
  - **Por quê:** os testes ficam rápidos, offline e reprodutíveis (princípio 4), e o escopo cabe em duas aulas.

## Evidência

### Saída dos testes

Saída real do comando, rodado em 16/12/2026 a partir de `sabinnie-briehant/` no commit `8540e92`. Colada sem edição.

```
$ python -m pytest -v
============================= test session starts =============================
platform win32 -- Python 3.12.10, pytest-9.2.0, pluggy-1.7.0 -- C:\Users\DiverseDev\AppData\Local\Programs\Python\Python312\python.exe
cachedir: .pytest_cache
rootdir: C:\Users\DiverseDev\especificar-e-construir-com-ia\sabinnie-briehant
configfile: pyproject.toml
testpaths: tests
collecting ... collected 102 items

tests/test_cli.py::test_cli_mostra_ranking_contadores_e_composicao PASSED [  0%]
tests/test_cli.py::test_cli_sem_data_de_referencia_encerra_com_erro PASSED [  1%]
tests/test_cli.py::test_cli_data_invalida_encerra_com_erro PASSED        [  2%]
tests/test_cli.py::test_cli_mostra_as_tres_descricoes_da_r9 PASSED       [  3%]
tests/test_cli.py::test_cli_linha_do_ranking_tem_faixa_objetivo_e_contextual PASSED [  4%]
tests/test_dados_prospects.py::test_demo_tem_15_empresas_com_cnpj_valido_e_unico PASSED [  5%]
tests/test_dados_prospects.py::test_demo_ordem_do_ranking PASSED         [  6%]
tests/test_dados_prospects.py::test_demo_scores_calculados_a_mao PASSED  [  7%]
tests/test_dados_prospects.py::test_demo_pendentes_de_ia PASSED          [  8%]
tests/test_dados_prospects.py::test_demo_contagem_por_faixa PASSED       [  9%]
tests/test_dados_prospects.py::test_demo_descartadas_por_situacao PASSED [ 10%]
tests/test_dados_prospects.py::test_demo_dados_incompletos_e_motivos PASSED [ 11%]
tests/test_dados_prospects.py::test_demo_nenhuma_mensagem_de_lista_vazia PASSED [ 12%]
tests/test_regras.py::test_faixa_por_score[0-Faixa.BAIXA] PASSED         [ 13%]
tests/test_regras.py::test_faixa_por_score[49-Faixa.BAIXA] PASSED        [ 14%]
tests/test_regras.py::test_faixa_por_score[50-Faixa.MEDIA] PASSED        [ 15%]
tests/test_regras.py::test_faixa_por_score[70-Faixa.MEDIA] PASSED        [ 16%]
tests/test_regras.py::test_faixa_por_score[71-Faixa.ALTA] PASSED         [ 17%]
tests/test_regras.py::test_faixa_por_score[100-Faixa.ALTA] PASSED        [ 18%]
tests/test_regras.py::test_porte_pontos[Porte.DEMAIS-15] PASSED          [ 19%]
tests/test_regras.py::test_porte_pontos[Porte.EPP-8] PASSED              [ 20%]
tests/test_regras.py::test_porte_pontos[Porte.ME-3] PASSED               [ 21%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[10000000.00-10] PASSED [ 22%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[12000000-10] PASSED [ 23%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[9999999.99-7] PASSED [ 24%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[1000000.00-7] PASSED [ 25%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[999999.99-4] PASSED [ 26%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[100000.00-4] PASSED [ 27%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[99999.99-1] PASSED [ 28%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[50000-1] PASSED [ 29%]
tests/test_regras.py::test_anos_completos[abertura0-referencia0-10] PASSED [ 30%]
tests/test_regras.py::test_anos_completos[abertura1-referencia1-9] PASSED [ 31%]
tests/test_regras.py::test_anos_completos[abertura2-referencia2-18] PASSED [ 32%]
tests/test_regras.py::test_anos_completos[abertura3-referencia3-0] PASSED [ 33%]
tests/test_regras.py::test_anos_completos[abertura4-referencia4-0] PASSED [ 34%]
tests/test_regras.py::test_anos_completos[abertura5-referencia5-1] PASSED [ 35%]
tests/test_regras.py::test_maturidade_pontos[25-15] PASSED               [ 36%]
tests/test_regras.py::test_maturidade_pontos[10-15] PASSED               [ 37%]
tests/test_regras.py::test_maturidade_pontos[9-10] PASSED                [ 38%]
tests/test_regras.py::test_maturidade_pontos[5-10] PASSED                [ 39%]
tests/test_regras.py::test_maturidade_pontos[4-5] PASSED                 [ 40%]
tests/test_regras.py::test_maturidade_pontos[2-5] PASSED                 [ 41%]
tests/test_regras.py::test_maturidade_pontos[1-0] PASSED                 [ 42%]
tests/test_regras.py::test_maturidade_pontos[0-0] PASSED                 [ 43%]
tests/test_regras.py::test_cnae_pontos[2229-3/99-secundarios0-30] PASSED [ 44%]
tests/test_regras.py::test_cnae_pontos[4120-4/00-secundarios1-22] PASSED [ 45%]
tests/test_regras.py::test_cnae_pontos[5510-8/01-secundarios2-15] PASSED [ 46%]
tests/test_regras.py::test_cnae_pontos[6911-7/01-secundarios3-15] PASSED [ 47%]
tests/test_regras.py::test_cnae_pontos[6920-6/01-secundarios4-0] PASSED  [ 48%]
tests/test_regras.py::test_cnae_pontos[6911701-secundarios5-15] PASSED   [ 49%]
tests/test_regras.py::test_cnae_pontos[9511-8/00-secundarios6-15] PASSED [ 50%]
tests/test_regras.py::test_cnae_pontos[9511-8/00-secundarios7-11] PASSED [ 50%]
tests/test_regras.py::test_cnae_pontos[9511-8/00-secundarios8-7] PASSED  [ 51%]
tests/test_regras.py::test_cnae_pontos[4120-4/00-secundarios9-22] PASSED [ 52%]
tests/test_regras.py::test_cnae_pontos[9511-8/00-secundarios10-15] PASSED [ 53%]
tests/test_regras.py::test_cnae_pontos[None-secundarios11-0] PASSED      [ 54%]
tests/test_regras.py::test_cnae_pontos[-secundarios12-0] PASSED          [ 55%]
tests/test_regras.py::test_analise_aceita[analise0] PASSED               [ 56%]
tests/test_regras.py::test_analise_aceita[analise1] PASSED               [ 57%]
tests/test_regras.py::test_analise_aceita[analise2] PASSED               [ 58%]
tests/test_regras.py::test_analise_recusada[analise0] PASSED             [ 59%]
tests/test_regras.py::test_analise_recusada[analise1] PASSED             [ 60%]
tests/test_regras.py::test_analise_recusada[analise2] PASSED             [ 61%]
tests/test_regras.py::test_analise_recusada[analise3] PASSED             [ 62%]
tests/test_regras.py::test_analise_recusada[analise4] PASSED             [ 63%]
tests/test_regras.py::test_analise_recusada[analise5] PASSED             [ 64%]
tests/test_regras.py::test_analise_recusada[analise6] PASSED             [ 65%]
tests/test_sanidade.py::test_pacote_radar_importa PASSED                 [ 66%]
tests/test_score.py::test_gatekeeper_descarta_nao_ativa[Situacao.BAIXADA] PASSED [ 67%]
tests/test_score.py::test_gatekeeper_descarta_nao_ativa[Situacao.SUSPENSA] PASSED [ 68%]
tests/test_score.py::test_gatekeeper_descarta_nao_ativa[Situacao.INAPTA] PASSED [ 69%]
tests/test_score.py::test_gatekeeper_descarta_nao_ativa[Situacao.NULA] PASSED [ 70%]
tests/test_score.py::test_gatekeeper_descarta_nao_ativa[None] PASSED     [ 71%]
tests/test_score.py::test_gatekeeper_vem_antes_de_dados_incompletos PASSED [ 72%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca0-motivos0] PASSED [ 73%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca1-motivos1] PASSED [ 74%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca2-motivos2] PASSED [ 75%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca3-motivos3] PASSED [ 76%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca4-motivos4] PASSED [ 77%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca5-motivos5] PASSED [ 78%]
tests/test_score.py::test_incompleta_mostra_item_faltante_com_zero PASSED [ 79%]
tests/test_score.py::test_incompleta_sem_cnae_continua_no_ranking PASSED [ 80%]
tests/test_score.py::test_score_objetivo_exemplo_maximo PASSED           [ 81%]
tests/test_score.py::test_score_objetivo_exemplo_me_hotelaria PASSED     [ 82%]
tests/test_score.py::test_score_com_analise_aceita_soma_e_fica_alta PASSED [ 83%]
tests/test_score.py::test_pendente_sem_analise_usa_score_parcial PASSED  [ 84%]
tests/test_score.py::test_pendente_com_analise_recusada_nao_exibe_topicos PASSED [ 85%]
tests/test_score.py::test_pendente_nunca_fica_na_faixa_alta PASSED       [ 86%]
tests/test_score.py::test_score_contextual_nao_altera_objetivo PASSED    [ 87%]
tests/test_score.py::test_composicao_soma_igual_ao_total PASSED          [ 88%]
tests/test_score.py::test_composicao_cita_fontes PASSED                  [ 89%]
tests/test_score.py::test_composicao_respeita_maximos PASSED             [ 90%]
tests/test_score.py::test_score_e_deterministico PASSED                  [ 91%]
tests/test_score.py::test_ranking_ordena_por_aderencia_decrescente PASSED [ 92%]
tests/test_score.py::test_ranking_empate_desempata_por_maior_objetivo PASSED [ 93%]
tests/test_score.py::test_ranking_empate_desempata_por_maior_capital PASSED [ 94%]
tests/test_score.py::test_ranking_empate_total_desempata_por_menor_cnpj PASSED [ 95%]
tests/test_score.py::test_resultado_cada_empresa_em_um_unico_grupo PASSED [ 96%]
tests/test_score.py::test_resultado_sem_empresa_ativa_mostra_mensagem PASSED [ 97%]
tests/test_score.py::test_resultado_exige_data_de_referencia PASSED      [ 98%]
tests/test_score.py::test_resultado_e_deterministico PASSED              [ 99%]
tests/test_score.py::test_ranking_filtro_por_faixa_mantem_ordem PASSED   [100%]

============================= 102 passed in 0.18s =============================
```

### Teste de mutação: os testes falham quando o código está errado?

Em 16/12/2026 introduzimos de propósito um erro por vez no código, rodamos `pytest -q` e restauramos o arquivo (`git checkout`). Todas as 10 mutações foram detectadas.

| Mutação introduzida | Resultado |
|---|---|
| Faixa alta a partir de 70, em vez de 71 | 7 failed, 95 passed |
| Capital: `>` em vez de `>=` na fronteira de R$ 10 mi | 2 failed, 100 passed |
| CNAE secundário arredondado, em vez de para baixo | 1 failed, 101 passed |
| Sem a exceção do Jurídico (grupo 691) | 4 failed, 98 passed |
| Anos completos sem descontar o aniversário que ainda não chegou | 3 failed, 99 passed |
| Validação aceita `bool` como ponto | 1 failed, 101 passed |
| Gatekeeper só descarta situação ausente | 14 failed, 88 passed |
| Capital R$ 0,00 aceito como dado | 7 failed, 95 passed |
| Desempate por CNPJ antes do capital | 1 failed, 101 passed |
| Tópicos de análise recusada exibidos | 1 failed, 101 passed |

### Execução por uma pessoa de fora

Seguindo só o tutorial do `README.md`: clone do GitHub, `checkout` da branch, ambiente Python limpo, `pip install -r requirements-dev.txt`, `py -m radar --data-referencia 2026-12-16` e `py -m pytest -q`. Tudo levou **30 segundos** em 16/12/2026.
