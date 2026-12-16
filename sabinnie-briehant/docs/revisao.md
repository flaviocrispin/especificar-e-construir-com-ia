# Revisão — Radar de Aderência de Prospects com IA

**Dupla:** Sabinnie e Briehant · **Período:** 14/12 a 16/12/2026

Este relatório registra as decisões que tomamos sobre o que o agente (Claude Code) propôs, e também sobre o que nós mesmas propusemos. Cada item responde a três perguntas: **o que foi proposto**, **o que decidimos** e **por quê**. Quando há, citamos o teste ou o commit.

**Resumo das decisões**

| Tema | Decisão |
|---|---|
| Escopo | Caminho intermediário: motor determinístico testado offline sobre uma lista fixa, com a base real só como calibração |
| Dados | `data/` fora do Git; a base de ativos convertida para Parquet com DuckDB |
| LGPD | Da base real copiamos só padrões; CNPJs e nomes são fictícios |
| Gatekeeper | Empresa não ativa não é pontuada nem ranqueada |
| Dados incompletos | Capital R$ 0,00 conta como ausente e data de abertura futura como inválida: as duas vão para "dados incompletos a revisar". Sem CNAE, o item vale 0 e a empresa segue no ranking |
| Desempate | Score objetivo → capital social → menor CNPJ |
| Documentação | PRD (premissa 10 e H8) alinhado à spec; códigos de situação da Receita registrados no `design.md` |

## Rejeitado

- **Base completa da Receita e IA ao vivo dentro do código do laboratório.**
  - **Proposto:** com a base de 13 milhões de estabelecimentos ativos já convertida localmente, uma opção considerada era o motor ler o Parquet e chamar APIs de CNPJ e um modelo de IA em tempo real.
  - **Decidimos:** rejeitar. O código e os testes não leem `data/` nem fazem chamadas externas.
  - **Por quê:**
    - a suíte ficaria lenta, instável e dependente de rede e de arquivos de gigabytes que não vão para o repositório;
    - ninguém de fora conseguiria rodar os testes;
    - o escopo não caberia em duas aulas.
  - **Referências:** constituição, princípio 4; `spec.md`, seção 6.

- **Corte total, só com dados fictícios (recomendação do professor), na forma literal.**
  - **Proposto:** o feedback do laboratório sugeria implementar só o cálculo sobre uma lista fictícia, deixando de lado os dados reais.
  - **Decidimos:** não seguir ao pé da letra (ver "Caminho intermediário" em *Aceito com ressalva*).
  - **Por quê:** exemplos sem relação com dados reais escondem casos que existem na base, como empresas sem CNAE, capital zerado e datas inconsistentes. Copiar esses padrões deixa os testes mais próximos da realidade, sem custo de execução.

- **Empresa não ativa com "score zero".**
  - **Proposto:** o nosso próprio prompt de trabalho dizia que empresas não ativas "pontuam zero".
  - **Decidimos:** a empresa não ativa **não é pontuada nem ranqueada**. Ela é barrada antes de qualquer cálculo e entra só no contador de descartadas.
  - **Por quê:** com score 0, ela apareceria no ranking na faixa "baixa", misturada com prospects reais.
  - **Referências:** constituição, princípio 2; spec, HS1; testes `test_score.py::test_gatekeeper_*`.

- **Baixar o arquivo de Empresas da Receita e usar nomes e CNPJs reais.**
  - **Proposto:** porte e capital social não estão no arquivo de Estabelecimentos. Para calibrá-los com dados reais, seria preciso baixar também o arquivo de Empresas, e os casos de teste poderiam usar empresas reais.
  - **Decidimos:** não baixar o arquivo de Empresas nesta etapa. Da base local extraímos **só padrões** (CNAE, situação cadastral, UF e data de abertura). CNPJs e nomes da lista de demonstração são **fictícios**: os CNPJs têm padrão repetido e dígito verificador válido.
  - **Por quê:** nomes de MEIs e de empresários individuais costumam conter nomes de pessoas (LGPD). Além disso, o arquivo de Empresas aumentaria o volume local sem mudar o que o laboratório testa.
  - **Referências:** `radar/dados_prospects.py`; `plano.md`, seção 9.

## Corrigido

- **Conversão da base com `encoding='latin1'` falhava.**
  - **Proposto:** o comando DuckDB da conversão usava `encoding='latin1'`.
  - **Decidimos:** corrigir. A primeira tentativa, já com `'latin-1'`, parou em 22% com `File is not latin-1 encoded`. O arquivo da Receita tem caracteres do Windows que não existem no latin-1. A conversão que funcionou usa `LOAD encodings;`, `encoding='windows-1252'` e `COMPRESSION ZSTD`, filtrando `situacao_cadastral = '02'` (ATIVA).
  - **Resultado:** `data/estabelecimentos_ativos.parquet`, com cerca de 293 MB e 13.022.269 registros. Verificamos que há uma única situação cadastral, CNPJs sempre com 14 dígitos e acentos corretos.
  - **Por quê:** sem a codificação certa, ou a conversão falha, ou os nomes saem corrompidos.

- **Arquivo bruto de 7,5 GB fora de `data/`, a um `git add` do commit.**
  - **Proposto:** a base bruta de Estabelecimentos tinha sido movida para `data/`, que ficaria fora do Git.
  - **Decidimos:** corrigir. O `git status` mostrou que restava uma cópia idêntica, conferida por hash MD5, em `docs/prototipo/`. Ela não estava ignorada, e o GitHub recusa arquivos acima de 100 MB. Apagamos a cópia e incluímos no `.gitignore` as regras `data/`, `*.parquet` e `*.duckdb`.
  - **Por quê:** proteger o repositório de arquivos pesados e de um push que falharia.
  - **Referência:** commit `f81096f chore(gitignore): ignora pasta data e arquivos parquet/duckdb`.

- **Empresa com dado faltando continuava no ranking (PRD, premissa 10 e H8).**
  - **Proposto:** o PRD original dava 0 ao item faltante e mantinha a empresa ranqueada, com a marca "dados incompletos a revisar".
  - **Decidimos:** sem porte, capital social ou data de abertura válida, a empresa **sai do ranking** e vai para "dados incompletos a revisar", com o motivo. Atualizamos a premissa 10 e a H8 do PRD e fizemos o commit junto com a spec, para os dois documentos não se contradizerem.
  - **Por quê:** um score parcial por falta de dado público rebaixaria a empresa sem que o comercial percebesse.
  - **Referência:** commit `fb3dd9e docs(prd): tira do ranking empresa com dados incompletos`.

- **`True` passaria como "ponto inteiro" na validação da análise (T06).**
  - **Proposto:** a checagem natural para "inteiro" seria `isinstance(pontos, int)`, como no contrato do plano (`pontos: int`).
  - **Decidimos:** em Python, `bool` é subclasse de `int`, então `pontos=True` seria aceito como 1 ponto. Excluímos `bool` explicitamente e criamos um teste para isso.
  - **Por quê:** a R4 exige um número inteiro de 0 a 30. Um valor lógico vindo de uma resposta malformada da IA não pode virar ponto.
  - **Referência:** `test_regras.py::test_analise_recusada[analise3]`.

- **Critérios R9 e HS5 só parcialmente testados.**
  - **Proposto:** o teste da demonstração (T11) conferia só a descrição do Score objetivo e o nome da 1ª empresa.
  - **Decidimos:** ao conferir o checklist de entrega ("cada critério de aceite tem pelo menos um teste"), encontramos a lacuna. Criamos testes para as descrições do Score contextual e do Score de aderência (R9, HS6) e para o conteúdo de cada linha do ranking: faixa, objetivo, contextual e selo (HS5). Para confirmar que o teste novo pega o erro, trocamos de propósito a descrição no código: o teste falhou, e o código foi restaurado.
  - **Referência:** commit `550b5a8 test(cli): cobre descrições dos três scores e conteúdo da linha do ranking`.

- **Entregáveis fora do formato do enunciado.**
  - **Proposto:** o plano se chamava `plan.md`, o `design.md` não tinha não objetivos nem alternativas consideradas, e o README não seguia o Diátaxis.
  - **Decidimos:**
    - renomear para `plano.md`;
    - incluir no `design.md` objetivos, não objetivos e alternativas (A × B e o escopo do laboratório);
    - reorganizar o README em tutorial, guias, referência e explicação.
  - **Referências:** commits `4c2dd6c`, `80e726f` e `8540e92`.

## Aceito com ressalva

- **Caminho intermediário viável.**
  - **Proposto:** um meio-termo entre o corte total sugerido pelo professor e o uso direto da base completa com IA ao vivo.
  - **Decidimos:**
    - o motor determinístico roda sobre uma lista fixa e versionada de 15 empresas, com casos fictícios e casos inspirados em padrões da base real;
    - a análise contextual (IA) vem registrada na lista;
    - a suíte de testes é rápida, isolada e offline;
    - a base real fica preservada na máquina local, para calibrar regras e exemplos e sustentar a evolução do produto.
  - **Ressalva:** o score contextual não é gerado de verdade nesta versão. Os testes cobrem só a validação da análise (R4) e a regra de pendência (R5, alternativa A).
  - **Referências:** `design.md`, seções 9.2 e 10.

- **Capital social de R$ 0,00 tratado como ausente.**
  - **Decidimos:** a empresa vai para "dados incompletos a revisar", com "capital social não informado pela Receita".
  - **Ressalva:** na base da Receita, zero costuma significar "não informado", mas pode haver casos de capital realmente nulo. Para o laboratório, preferimos não pontuar a pontuar errado.
  - **Referência:** `test_score.py::test_incompleta_sai_do_ranking_com_motivos`.

- **Data de abertura posterior à data de referência tratada como inválida.**
  - **Decidimos:** o efeito é o mesmo de dado ausente, com o motivo "data de abertura inválida".
  - **Ressalva:** com uma data de referência no passado, uma empresa real e válida aberta depois dessa data também cai aqui. Isso é aceitável, porque a data de referência é sempre a data da análise.

- **Empresa sem CNAE continua no ranking.**
  - **Decidimos:** o critério CNAE vale 0, a mesma lógica de CNAE fora da tabela, e a empresa segue ranqueada.
  - **Ressalva:** é diferente do tratamento de porte, capital e data, que tiram a empresa do ranking. Aceitamos porque CNAE fora da tabela já vale 0 por regra, e a ausência não distorce os demais itens.
  - **Referência:** `test_score.py::test_incompleta_sem_cnae_continua_no_ranking`.

- **Desempate final pelo menor CNPJ.**
  - **Decidimos:** a ordem do ranking é aderência → score objetivo → capital social → menor CNPJ.
  - **Ressalva:** o CNPJ não tem significado comercial. Ele está ali só para garantir uma ordem reprodutível (invariante 8).
  - **Referência:** `test_score.py::test_ranking_empate_total_desempata_por_menor_cnpj`.

- **Aniversário de empresa aberta em 29/02 (T04).**
  - **Proposto:** a spec diz que a empresa completa o ano no dia do aniversário, mas não trata o 29/02.
  - **Decidimos:** quem abriu em 29/02 completa o ano em **01/03** nos anos não bissextos.
  - **Ressalva:** a escolha é técnica, não do negócio. Se o comercial preferir 28/02, muda uma linha e um teste.
  - **Referência:** `test_regras.py::test_anos_completos`.

- **Ordem das listas de descartadas e de dados incompletos (T09).**
  - **Decidimos:** ordenar as duas listas por CNPJ.
  - **Ressalva:** é uma regra de exibição que não está na spec. Ela foi adotada para cumprir a invariante 8. Outra ordem teria que entrar na spec primeiro.
  - **Referência:** `test_score.py::test_resultado_e_deterministico`.

- **Commits antigos fora do padrão e teste de clique com 1 pessoa.**
  - **Commits:** os 4 commits das Aulas 03 e 04 ficaram fora do padrão Conventional Commits e foram mantidos, para não reescrever um histórico já publicado. A branch segue sincronizada por rebase e push, sem force push.
  - **Teste de clique:** foi reduzido de 3 pessoas para 1. Com uma pessoa só, os achados são indícios, não conclusões.

- **Ambiente local.**
  - **Decidimos:** instalar o DuckDB CLI pelo winget, que adiciona o `duckdb` ao PATH do usuário no Windows, e o Python 3.12 com `pytest`.
  - **Pendência:** a pasta vazia `docs/` na raiz está marcada para remoção. Ela não pôde ser apagada enquanto a sessão do agente estava aberta dentro dela. A estrutura oficial fica em `sabinnie-briehant/docs/`.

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
