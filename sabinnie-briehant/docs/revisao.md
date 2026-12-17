# Revisão — Radar de Aderência de Prospects com IA

**Dupla:** Sabinnie e Briehant · **Período:** 14/12 a 17/12/2026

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
| Busca por filtros | Spec primeiro, depois TDD. Relaxa filtros com aviso e nunca altera dados da empresa. Lista ampliada para 30 empresas |
| Redesenho do teste de usabilidade | Mantivemos o visual e os cenários do redesenho, mas a lista e a busca passaram a ser as do código, com teste que roda a tela inteira |
| Protótipo com resultado vazio | O protótipo tinha uma busca própria, sem relaxamento, com 18 empresas e só 6 UFs. Passou a usar a mesma lista e a mesma busca do código, com teste de paridade |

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

- **Adaptar os dados da empresa para "combinar" com o filtro da demonstração.**
  - **Proposto:** para a demonstração nunca ficar vazia, o pedido da busca sugeria adaptar UF, município, CNAE e porte do prospect devolvido para refletir o critério buscado.
  - **Decidimos:** rejeitar. A busca só **seleciona** empresas e nunca altera uma empresa. Quando não há correspondência, os filtros são **relaxados um a um, com aviso** (spec, R13).
  - **Por quê:** CNAE e porte pontuam. Adaptá-los mudaria o score e exibiria um dado que a empresa não tem, contra os princípios 1 e 3 da constituição.
  - **Referências:** invariantes 10 e 11; `test_busca.py::test_nenhuma_combinacao_de_filtros_termina_vazia_nem_altera_dados`, que percorre 4.992 combinações.

## Corrigido

- **A demonstração visual devolvia ranking vazio quase sempre.**
  - **Proposto:** investigar por que a busca e o ranking voltavam zerados na demonstração, mesmo depois da busca com relaxamento.
  - **Achamos:** o código Python devolvia resultado em todas as combinações. O problema estava no protótipo (`docs/prototipo/Main.dc.html`), que tinha uma busca própria em JavaScript, separada do código:
    - só 18 empresas, 14 delas em SP;
    - o mapa de macrorregiões e a lista de UFs com só 6 UFs. Escolher "Norte" ou uma UF fora delas não achava nada;
    - os filtros exigiam tudo ao mesmo tempo, sem relaxamento nem aviso. Fora de "SP + Manufatura", a tela mostrava "Nenhuma empresa ativa encontrada";
    - o município era comparado por trecho do nome, diferente da spec.

    Medimos: das 3.444 combinações que a tela permitia, **3.354 (97,4%) davam ranking vazio**.
  - **Decidimos:** não mexer de novo no código Python, que estava certo. O protótipo passou a usar a mesma lista de 30 empresas e uma cópia fiel de `regras.py`, `score.py` e `busca.py`:
    - as 27 UFs;
    - filtros opcionais;
    - o bloco "Resultado aproximado" com os avisos e os filtros usados.

    A mesma correção foi aplicada ao `prototipo.html` exportado.
  - **Por quê:** a constituição pede uma regra só. Duas implementações sem teste entre elas divergem, e foi o que aconteceu. Agora o `tests/test_prototipo.py` roda a busca em JavaScript e em Python em mais de 11 mil combinações e exige resultado idêntico (ranking, scores, faixas e avisos).

- **Conta errada no nosso teste de desempate do protótipo.**
  - **Proposto:** no teste de desempate em JavaScript, escrevemos que uma empresa com capital de R$ 0,5 mi teria objetivo 63.
  - **Decidimos:** corrigir o teste, não o código. Capital de R$ 0,5 mi vale 4 pontos, então o objetivo é 64. Com a conta certa, o teste passou.
  - **Por quê:** mesmo caso do erro de contagem da T16. O valor esperado vem da conta à mão e, quando a conta está errada, quem muda é o teste.

- **Duas mutações sobreviveram no protótipo e revelaram testes fracos.**
  - **Proposto:** os primeiros testes do protótipo pareciam cobrir o desempate e o CNAE secundário.
  - **Achamos:** na lista de demonstração, sempre que há empate, o maior score objetivo também tem o maior capital. E nenhum secundário pontua um valor ímpar. Por isso, trocar o desempate ou arredondar a metade para cima não quebrava nenhum teste.
  - **Decidimos:** criar dois testes com empresas montadas para esses casos. Agora as duas mutações são detectadas.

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

- **Contagem errada no nosso próprio teste da busca (T16).**
  - **Proposto:** o primeiro rascunho do teste de porte "Médio/Grande" esperava 11 empresas no ranking.
  - **Decidimos:** recontar à mão antes do Green. São 10 empresas Demais (ME 5 + EPP 10 + Demais 10 = 25), e corrigimos o teste ainda no Red. O código não foi ajustado para bater com o teste errado.
  - **Por quê:** o valor esperado precisa vir da conta à mão (princípio 5), não do que o código devolve.

- **A lista ampliada mudou a 1ª colocada da demonstração (T15).**
  - **Proposto:** os testes da demonstração conferiam a Plásticos Horizonte como 1ª (94).
  - **Decidimos:** com 30 empresas, a 1ª passa a ser o Hospital Vida Plena (97). Atualizamos os valores esperados pelo `plano.md` 10.2, calculados à mão, no mesmo Red da T15. Nenhum teste foi removido nem afrouxado.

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

- **Busca por filtros entrou no escopo, só sobre a lista de demonstração.**
  - **Proposto:** a spec deixava a busca por região, segmento e porte fora do escopo. Para a demonstração, pedimos filtros por macrorregião, UF, município, segmento ou CNAE e porte, que nunca terminassem vazios.
  - **Decidimos:**
    1. atualizar primeiro a spec (2.8, R10 a R14, HS8 a HS10), o plano e as tarefas;
    2. só depois implementar com TDD (T13 a T18);
    3. ampliar a lista para 30 empresas, cobrindo as 5 macrorregiões, os 12 segmentos e os 3 portes;
    4. tornar os filtros opcionais na demonstração, com registro no PRD (H1).
  - **Ressalva:** "nunca vazio" vale para a lista de demonstração. Com dados reais, uma busca relaxada pode trazer empresas bem diferentes do pedido; por isso o resultado é marcado como "aproximado".

- **Quando a UF conflita com a macrorregião, vale a UF (R12).**
  - **Decidimos:** a UF é mais específica e foi digitada de propósito. A macrorregião deixa de filtrar, com aviso.
  - **Ressalva:** a alternativa seria recusar a busca com erro de validação, que é mais "correta", mas deixaria a demonstração vazia.

- **Sinônimos de porte: MEI conta como ME.**
  - **Decidimos:** a classificação de porte da Receita tem só ME, EPP e Demais; o MEI é uma ME optante do Simei. Aceitamos "MEI", "Micro", "Pequena", "Médio/Grande" e semelhantes como sinônimos (R11).
  - **Ressalva:** filtrar "MEI" traz todas as ME, não só as optantes pelo MEI, porque a lista não tem esse dado.

- **Redesenho do teste de usabilidade com a lista e a busca do código.**
  - **Proposto:** o agente propôs levar para o redesenho (`Redesenho.dc.html`, prancheta "Ranking com filtros" no Claude Design) a mesma lista e a mesma busca do protótipo corrigido. O redesenho tinha 41 empresas fictícias e um filtro estrito próprio.
  - **Decidimos:**
    - o visual, os cenários de simulação, o dossiê e a comparação ficaram como estavam;
    - o bloco de lógica é copiado sem mudanças do `Main.dc.html`;
    - empresas com cadastro incompleto saem do ranking e ganham uma seção própria;
    - quando nada atende exatamente, a tela mostra os avisos da busca e os filtros usados.

    O teste `tests/prototipo/redesenho.test.mjs` veio antes (commit `test`). Contra o redesenho original, 6 dos 7 testes falharam.
  - **Ressalvas:**
    - a lista do código não tem a "sugestão de abordagem" da IA, então o dossiê do redesenho mostra só a justificativa e os alertas;
    - a varredura do redesenho cobre 1.728 combinações, menos que a do protótipo, porque cada uma renderiza a tela inteira. Com 10.800 combinações, o teste levava 97 s;
    - as pranchetas "Teste DS" (literal e ajustado) foram removidas do Claude Design e não foram atualizadas.
  - **Pendente:** o teste com pessoas. A principal pergunta é se a pessoa percebe o aviso de busca ampliada, por exemplo quando pede Saúde no Sudeste e recebe empresas do Nordeste.

## Evidência

### Saída dos testes

Saída real dos comandos, rodados em 16/12/2026 a partir de `sabinnie-briehant/`, com a busca por filtros implementada (T13 a T18) e a busca do protótipo corrigida. Colada sem edição. O `pytest` levou 60 s nesta rodada porque a máquina estava ocupada; o normal é cerca de 20 s. O teste mais lento é o de paridade, que roda a busca nas duas linguagens em mais de 11 mil combinações.

```
$ python -m pytest -v
============================= test session starts =============================
platform win32 -- Python 3.12.10, pytest-9.2.0, pluggy-1.7.0 -- C:\Users\DiverseDev\AppData\Local\Programs\Python\Python312\python.exe
rootdir: C:\Users\DiverseDev\especificar-e-construir-com-ia\sabinnie-briehant
configfile: pyproject.toml
testpaths: tests
collecting ... collected 152 items

tests/test_busca.py::test_macrorregiao_da_uf[DF-Centro-Oeste] PASSED     [  0%]
tests/test_busca.py::test_macrorregiao_da_uf[sp-Sudeste] PASSED          [  1%]
tests/test_busca.py::test_macrorregiao_da_uf[ ba -Nordeste] PASSED       [  1%]
tests/test_busca.py::test_macrorregiao_da_uf[AM-Norte] PASSED            [  2%]
tests/test_busca.py::test_macrorregiao_da_uf[RS-Sul] PASSED              [  3%]
tests/test_busca.py::test_macrorregiao_da_uf[XX-None] PASSED             [  3%]
tests/test_busca.py::test_macrorregiao_da_uf[-None] PASSED               [  4%]
tests/test_busca.py::test_macrorregiao_da_uf[None-None] PASSED           [  5%]
tests/test_busca.py::test_as_27_ufs_estao_em_exatamente_uma_macrorregiao PASSED [  5%]
tests/test_busca.py::test_busca_por_macrorregiao PASSED                  [  6%]
tests/test_busca.py::test_busca_por_varias_ufs PASSED                    [  7%]
tests/test_busca.py::test_busca_por_municipio_sem_acento_e_minusculo PASSED [  7%]
tests/test_busca.py::test_busca_por_nome_de_segmento PASSED              [  8%]
tests/test_busca.py::test_busca_por_cnae_com_e_sem_mascara[6201-5/01] PASSED [  9%]
tests/test_busca.py::test_busca_por_cnae_com_e_sem_mascara[6201501] PASSED [  9%]
tests/test_busca.py::test_busca_por_cnae_com_e_sem_mascara[6201.5-01] PASSED [ 10%]
tests/test_busca.py::test_busca_por_divisao_cnae_inclui_secundario PASSED [ 11%]
tests/test_busca.py::test_busca_por_porte_com_sinonimo PASSED            [ 11%]
tests/test_busca.py::test_busca_uf_prevalece_sobre_macrorregiao_incoerente PASSED [ 12%]
tests/test_busca.py::test_busca_combina_filtros_com_e PASSED             [ 13%]
tests/test_busca.py::test_busca_todas_equivale_a_sem_filtro[Todas] PASSED [ 13%]
tests/test_busca.py::test_busca_todas_equivale_a_sem_filtro[todos] PASSED [ 14%]
tests/test_busca.py::test_busca_todas_equivale_a_sem_filtro[] PASSED     [ 15%]
tests/test_busca.py::test_busca_todas_equivale_a_sem_filtro[None] PASSED [ 15%]
tests/test_busca.py::test_busca_exata_nao_tem_aviso_nem_aproximado PASSED [ 16%]
tests/test_busca.py::test_busca_nao_altera_dados_nem_score PASSED        [ 17%]
tests/test_busca.py::test_relaxa_municipio_uf_e_regiao_em_ordem PASSED   [ 17%]
tests/test_busca.py::test_relaxa_so_o_municipio_quando_basta PASSED      [ 18%]
tests/test_busca.py::test_segmento_nao_reconhecido_e_removido_com_aviso PASSED [ 19%]
tests/test_busca.py::test_relaxa_porte_antes_da_uf PASSED                [ 19%]
tests/test_busca.py::test_cnae_especifico_vira_segmento_antes_de_sair PASSED [ 20%]
tests/test_busca.py::test_sem_filtro_traz_panorama_sem_aviso PASSED      [ 21%]
tests/test_busca.py::test_busca_e_deterministica PASSED                  [ 21%]
tests/test_busca.py::test_nenhuma_combinacao_de_filtros_termina_vazia_nem_altera_dados PASSED [ 22%]
tests/test_cli.py::test_cli_mostra_ranking_contadores_e_composicao PASSED [ 23%]
tests/test_cli.py::test_cli_sem_data_de_referencia_encerra_com_erro PASSED [ 23%]
tests/test_cli.py::test_cli_data_invalida_encerra_com_erro PASSED        [ 24%]
tests/test_cli.py::test_cli_mostra_as_tres_descricoes_da_r9 PASSED       [ 25%]
tests/test_cli.py::test_cli_linha_do_ranking_tem_faixa_objetivo_e_contextual PASSED [ 25%]
tests/test_cli.py::test_cli_filtros_com_relaxamento_mostram_avisos PASSED [ 26%]
tests/test_cli.py::test_cli_filtros_repetiveis_e_exatos PASSED           [ 26%]
tests/test_cli.py::test_cli_sem_filtros_mostra_ranking_completo PASSED   [ 27%]
tests/test_dados_prospects.py::test_demo_tem_30_empresas_com_cnpj_valido_e_unico PASSED [ 28%]
tests/test_dados_prospects.py::test_demo_ordem_do_ranking PASSED         [ 28%]
tests/test_dados_prospects.py::test_demo_scores_calculados_a_mao PASSED  [ 29%]
tests/test_dados_prospects.py::test_demo_pendentes_de_ia PASSED          [ 30%]
tests/test_dados_prospects.py::test_demo_contagem_por_faixa PASSED       [ 30%]
tests/test_dados_prospects.py::test_demo_descartadas_por_situacao PASSED [ 31%]
tests/test_dados_prospects.py::test_demo_dados_incompletos_e_motivos PASSED [ 32%]
tests/test_dados_prospects.py::test_demo_nenhuma_mensagem_de_lista_vazia PASSED [ 32%]
tests/test_dados_prospects.py::test_demo_toda_empresa_tem_uf_valida_e_municipio PASSED [ 33%]
tests/test_dados_prospects.py::test_demo_cobre_regioes_segmentos_e_portes PASSED [ 34%]
tests/test_prototipo.py::test_base_do_prototipo_e_a_lista_de_demonstracao PASSED [ 34%]
tests/test_prototipo.py::test_busca_do_prototipo_da_o_mesmo_resultado_do_codigo PASSED [ 35%]
tests/test_regras.py::test_faixa_por_score[0-Faixa.BAIXA] PASSED         [ 36%]
tests/test_regras.py::test_faixa_por_score[49-Faixa.BAIXA] PASSED        [ 36%]
tests/test_regras.py::test_faixa_por_score[50-Faixa.MEDIA] PASSED        [ 37%]
tests/test_regras.py::test_faixa_por_score[70-Faixa.MEDIA] PASSED        [ 38%]
tests/test_regras.py::test_faixa_por_score[71-Faixa.ALTA] PASSED         [ 38%]
tests/test_regras.py::test_faixa_por_score[100-Faixa.ALTA] PASSED        [ 39%]
tests/test_regras.py::test_porte_pontos[Porte.DEMAIS-15] PASSED          [ 40%]
tests/test_regras.py::test_porte_pontos[Porte.EPP-8] PASSED              [ 40%]
tests/test_regras.py::test_porte_pontos[Porte.ME-3] PASSED               [ 41%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[10000000.00-10] PASSED [ 42%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[12000000-10] PASSED [ 42%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[9999999.99-7] PASSED [ 43%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[1000000.00-7] PASSED [ 44%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[999999.99-4] PASSED [ 44%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[100000.00-4] PASSED [ 45%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[99999.99-1] PASSED [ 46%]
tests/test_regras.py::test_capital_pontos_nas_fronteiras[50000-1] PASSED [ 46%]
tests/test_regras.py::test_anos_completos[abertura0-referencia0-10] PASSED [ 47%]
tests/test_regras.py::test_anos_completos[abertura1-referencia1-9] PASSED [ 48%]
tests/test_regras.py::test_anos_completos[abertura2-referencia2-18] PASSED [ 48%]
tests/test_regras.py::test_anos_completos[abertura3-referencia3-0] PASSED [ 49%]
tests/test_regras.py::test_anos_completos[abertura4-referencia4-0] PASSED [ 50%]
tests/test_regras.py::test_anos_completos[abertura5-referencia5-1] PASSED [ 50%]
tests/test_regras.py::test_maturidade_pontos[25-15] PASSED               [ 51%]
tests/test_regras.py::test_maturidade_pontos[10-15] PASSED               [ 51%]
tests/test_regras.py::test_maturidade_pontos[9-10] PASSED                [ 52%]
tests/test_regras.py::test_maturidade_pontos[5-10] PASSED                [ 53%]
tests/test_regras.py::test_maturidade_pontos[4-5] PASSED                 [ 53%]
tests/test_regras.py::test_maturidade_pontos[2-5] PASSED                 [ 54%]
tests/test_regras.py::test_maturidade_pontos[1-0] PASSED                 [ 55%]
tests/test_regras.py::test_maturidade_pontos[0-0] PASSED                 [ 55%]
tests/test_regras.py::test_cnae_pontos[2229-3/99-secundarios0-30] PASSED [ 56%]
tests/test_regras.py::test_cnae_pontos[4120-4/00-secundarios1-22] PASSED [ 57%]
tests/test_regras.py::test_cnae_pontos[5510-8/01-secundarios2-15] PASSED [ 57%]
tests/test_regras.py::test_cnae_pontos[6911-7/01-secundarios3-15] PASSED [ 58%]
tests/test_regras.py::test_cnae_pontos[6920-6/01-secundarios4-0] PASSED  [ 59%]
tests/test_regras.py::test_cnae_pontos[6911701-secundarios5-15] PASSED   [ 59%]
tests/test_regras.py::test_cnae_pontos[9511-8/00-secundarios6-15] PASSED [ 60%]
tests/test_regras.py::test_cnae_pontos[9511-8/00-secundarios7-11] PASSED [ 61%]
tests/test_regras.py::test_cnae_pontos[9511-8/00-secundarios8-7] PASSED  [ 61%]
tests/test_regras.py::test_cnae_pontos[4120-4/00-secundarios9-22] PASSED [ 62%]
tests/test_regras.py::test_cnae_pontos[9511-8/00-secundarios10-15] PASSED [ 63%]
tests/test_regras.py::test_cnae_pontos[None-secundarios11-0] PASSED      [ 63%]
tests/test_regras.py::test_cnae_pontos[-secundarios12-0] PASSED          [ 64%]
tests/test_regras.py::test_analise_aceita[analise0] PASSED               [ 65%]
tests/test_regras.py::test_analise_aceita[analise1] PASSED               [ 65%]
tests/test_regras.py::test_analise_aceita[analise2] PASSED               [ 66%]
tests/test_regras.py::test_analise_recusada[analise0] PASSED             [ 67%]
tests/test_regras.py::test_analise_recusada[analise1] PASSED             [ 67%]
tests/test_regras.py::test_analise_recusada[analise2] PASSED             [ 68%]
tests/test_regras.py::test_analise_recusada[analise3] PASSED             [ 69%]
tests/test_regras.py::test_analise_recusada[analise4] PASSED             [ 69%]
tests/test_regras.py::test_analise_recusada[analise5] PASSED             [ 70%]
tests/test_regras.py::test_analise_recusada[analise6] PASSED             [ 71%]
tests/test_regras.py::test_segmento_do_cnae[8610-1/01-Sa\xfade] PASSED   [ 71%]
tests/test_regras.py::test_segmento_do_cnae[8720-4/99-Sa\xfade] PASSED   [ 72%]
tests/test_regras.py::test_segmento_do_cnae[4639-7/01-Distribui\xe7\xe3o (atacado)] PASSED [ 73%]
tests/test_regras.py::test_segmento_do_cnae[0115-6/00-Agroneg\xf3cio] PASSED [ 73%]
tests/test_regras.py::test_segmento_do_cnae[6911701-Jur\xeddico] PASSED  [ 74%]
tests/test_regras.py::test_segmento_do_cnae[6920-6/01-None] PASSED       [ 75%]
tests/test_regras.py::test_segmento_do_cnae[6201501-None] PASSED         [ 75%]
tests/test_regras.py::test_segmento_do_cnae[None-None] PASSED            [ 76%]
tests/test_regras.py::test_segmento_do_cnae[-None] PASSED                [ 76%]
tests/test_sanidade.py::test_pacote_radar_importa PASSED                 [ 77%]
tests/test_score.py::test_gatekeeper_descarta_nao_ativa[Situacao.BAIXADA] PASSED [ 78%]
tests/test_score.py::test_gatekeeper_descarta_nao_ativa[Situacao.SUSPENSA] PASSED [ 78%]
tests/test_score.py::test_gatekeeper_descarta_nao_ativa[Situacao.INAPTA] PASSED [ 79%]
tests/test_score.py::test_gatekeeper_descarta_nao_ativa[Situacao.NULA] PASSED [ 80%]
tests/test_score.py::test_gatekeeper_descarta_nao_ativa[None] PASSED     [ 80%]
tests/test_score.py::test_gatekeeper_vem_antes_de_dados_incompletos PASSED [ 81%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca0-motivos0] PASSED [ 82%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca1-motivos1] PASSED [ 82%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca2-motivos2] PASSED [ 83%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca3-motivos3] PASSED [ 84%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca4-motivos4] PASSED [ 84%]
tests/test_score.py::test_incompleta_sai_do_ranking_com_motivos[mudanca5-motivos5] PASSED [ 85%]
tests/test_score.py::test_incompleta_mostra_item_faltante_com_zero PASSED [ 86%]
tests/test_score.py::test_incompleta_sem_cnae_continua_no_ranking PASSED [ 86%]
tests/test_score.py::test_score_objetivo_exemplo_maximo PASSED           [ 87%]
tests/test_score.py::test_score_objetivo_exemplo_me_hotelaria PASSED     [ 88%]
tests/test_score.py::test_score_com_analise_aceita_soma_e_fica_alta PASSED [ 88%]
tests/test_score.py::test_pendente_sem_analise_usa_score_parcial PASSED  [ 89%]
tests/test_score.py::test_pendente_com_analise_recusada_nao_exibe_topicos PASSED [ 90%]
tests/test_score.py::test_pendente_nunca_fica_na_faixa_alta PASSED       [ 90%]
tests/test_score.py::test_score_contextual_nao_altera_objetivo PASSED    [ 91%]
tests/test_score.py::test_composicao_soma_igual_ao_total PASSED          [ 92%]
tests/test_score.py::test_composicao_cita_fontes PASSED                  [ 92%]
tests/test_score.py::test_composicao_respeita_maximos PASSED             [ 93%]
tests/test_score.py::test_score_e_deterministico PASSED                  [ 94%]
tests/test_score.py::test_ranking_ordena_por_aderencia_decrescente PASSED [ 94%]
tests/test_score.py::test_ranking_empate_desempata_por_maior_objetivo PASSED [ 95%]
tests/test_score.py::test_ranking_empate_desempata_por_maior_capital PASSED [ 96%]
tests/test_score.py::test_ranking_empate_total_desempata_por_menor_cnpj PASSED [ 96%]
tests/test_score.py::test_resultado_cada_empresa_em_um_unico_grupo PASSED [ 97%]
tests/test_score.py::test_resultado_sem_empresa_ativa_mostra_mensagem PASSED [ 98%]
tests/test_score.py::test_resultado_exige_data_de_referencia PASSED      [ 98%]
tests/test_score.py::test_resultado_e_deterministico PASSED              [ 99%]
tests/test_score.py::test_ranking_filtro_por_faixa_mantem_ordem PASSED   [100%]

======================= 152 passed in 60.40s (0:01:00) ========================
```

Testes da busca do protótipo e do redesenho, em JavaScript:

```
$ node --test tests/prototipo
✔ a base do protótipo tem as 30 empresas da lista de demonstração (1.1243ms)
✔ sem filtros: 25 no ranking, 1º Hospital Vida Plena com 97, faixas 7/12/6 (23.9303ms)
✔ busca padrão da tela (Sudeste / SP · Manufatura · EPP e Demais) não volta vazia (1.5638ms)
✔ macrorregião fora do Sudeste agora encontra empresas (Norte: 3) (0.3807ms)
✔ comparação tolerante: acento, maiúsculas, espaços, máscara de CNAE e sinônimo de porte (1.8248ms)
✔ município exige o nome inteiro: "Paulo" não pega São Paulo (2.1467ms)
✔ sem match exato: relaxa em ordem, avisa cada passo e não volta vazio (0.9627ms)
✔ UF prevalece sobre macrorregião incoerente, com aviso (0.4067ms)
✔ propriedade: nenhuma combinação da tela termina vazia e os dados das empresas não mudam (5770.7123ms)
✔ nomes de propriedades do JavaScript não viram segmento, porte nem região (3.1705ms)
✔ R7: empate de aderência desempata por objetivo, depois capital, depois menor CNPJ (1.1749ms)
✔ R1: CNAE secundário vale metade, arredondada para baixo (0.7554ms)
✔ o redesenho usa o mesmo bloco de lógica e a mesma lista do protótipo principal (3.0606ms)
✔ sem filtros: o ranking da tela é o do código, na mesma ordem e com os mesmos totais (58.0665ms)
✔ filtros da tela dão o mesmo resultado e os mesmos avisos da busca do código, nunca vazio (16747.9157ms)
✔ Hotelaria em Campinas: aviso de município removido e os dois hotéis da lista (43.397ms)
✔ IA indisponível: notas iguais ao score objetivo do código (alternativa A) (18.8097ms)
✔ dossiê abre para todas as empresas sem mostrar "undefined" (159.4371ms)
✔ desmarcar o último porte volta a marcar todos, em vez de esvaziar a lista (49.1743ms)
ℹ tests 19
ℹ suites 0
ℹ pass 19
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 17224.7688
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

### Teste de mutação da busca

Mesmo procedimento, aplicado ao `radar/busca.py` depois da T18. Todas as 6 mutações foram detectadas.

| Mutação introduzida | Resultado |
|---|---|
| Porte relaxado depois da UF (ordem da R13 trocada) | 1 failed, 149 passed |
| Filtro de CNAE ignora os secundários | 1 failed, 149 passed |
| Comparação sem tirar acentos | 3 failed, 147 passed |
| Sem a coerência UF × macrorregião (R12) | 1 failed, 149 passed |
| Relaxa sem registrar aviso | 7 failed, 143 passed |
| "MEI" não reconhecido como ME | 2 failed, 148 passed |

### Teste de mutação da busca do protótipo

Mesmo procedimento, aplicado ao `docs/prototipo/Main.dc.html` depois da correção, com `node --test tests/prototipo` e `pytest tests/test_prototipo.py`. Todas as 8 mutações foram detectadas. As mutações 4 e 6 só passaram a ser detectadas depois dos dois testes novos (ver "Corrigido").

| Mutação introduzida | node --test | pytest (paridade) |
|---|---|---|
| 1. Sem relaxamento (o bug original) | 4 failed | 1 failed |
| 2. Município comparado por trecho (como antes) | 1 failed | passou |
| 3. Comparação sem tirar acentos | 1 failed | 1 failed |
| 4. Desempate sem o score objetivo | 1 failed | passou |
| 5. Desempate sem o CNPJ | 1 failed | passou |
| 6. CNAE secundário arredondado para cima | 1 failed | passou |
| 7. Capital R$ 0,00 entra no ranking | 2 failed | 1 failed |
| 8. Tabela de regiões com protótipo (`constructor` vira região) | 1 failed | passou |

### Execução por uma pessoa de fora

Seguindo só o tutorial do `README.md`: clone do GitHub, `checkout` da branch, ambiente Python limpo, `pip install -r requirements-dev.txt`, `py -m radar --data-referencia 2026-12-16` e `py -m pytest -q`. Tudo levou **30 segundos** em 16/12/2026.
