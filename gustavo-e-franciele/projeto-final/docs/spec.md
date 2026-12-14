# Especificação: FechaTurno

> Autoria: Franciele (Pessoa A). Revisão: Gustavo (Pessoa B).
> Base: [`prd.md`](prd.md) (H1 a H7), [`design.md`](design.md), o protótipo aprovado em [`prototipo/`](prototipo/index.html) e as decisões em [`revisao.md`](revisao.md).

## O quê

Uma miniaplicação web em Flask, pensada para o celular, em que o trabalhador de app:

1. cria uma conta e entra;
2. configura o veículo (consumo, preço do combustível, mínimo por km, meta por hora) e os itens de manutenção;
3. fecha um turno com seis campos e vê quanto sobrou de verdade, com R$/km, R$/hora e os vereditos;
4. lança as corridas do turno, se quiser, e vê quais não compensaram;
5. consulta o histórico de turnos.

As páginas são HTML gerado no servidor (templates Jinja), com um único `estilo.css` e sem JavaScript. Toda regra fica em `validacao`, `calculos`, `manutencao`, `contas` e `repositorio` (back-end, já implementado e testado). As rotas só recebem o formulário, chamam essas funções e mostram o resultado.

## Por quê

O aplicativo de entrega ou de transporte mostra só o ganho bruto. Ficam de fora o km rodado vazio, o combustível e o desgaste do veículo. Fechar o turno com calma, em casa, mostra o resultado real e ensina, com o tempo, quais horários e corridas valem a pena (PRD, *Contexto*).

Na moto de um integrante da dupla (Yamaha Crosser 150, uso de motoboy), a lista pronta estima cerca de **R$ 0,27 por km de manutenção contra R$ 0,15 por km de gasolina**: o desgaste custa quase o dobro do combustível e não aparece em lugar nenhum.

## Glossário

| Termo | Significado |
|---|---|
| Turno | Período de trabalho com data (dia em que começou), início, fim, ganho bruto, km inicial e km final |
| Perfil | Consumo (km/l), preço do combustível (R$/l), mínimo de R$/km e meta de R$/hora (os dois últimos são opcionais) |
| Item de manutenção | Peça ou serviço com custo da troca e km entre trocas; vira um custo por km |
| Líquido | Ganho bruto − combustível − manutenção |
| Veredito | "atingiu" ou "abaixo", sempre comparando o valor **líquido** com o mínimo ou a meta; não aparece se não houver mínimo/meta ou se o km for 0 |
| Erro | Mensagem que impede salvar; nada é gravado e o formulário volta com o que foi digitado |
| Aviso | Mensagem que só informa; o que foi pedido é feito do mesmo jeito |

## Telas e rotas

Cada tela corresponde a uma página do protótipo. Todas, exceto entrar e criar conta, exigem login (CA1.5).

| Tela (protótipo) | Rota | Métodos | O que faz |
|---|---|---|---|
| Entrar | `/entrar` | GET, POST | Formulário de e-mail e senha; com sucesso, vai para `/turnos/novo` |
| Criar conta | `/criar-conta` | GET, POST | Formulário de e-mail e senha; com sucesso, entra e vai para `/perfil` |
| Sair | `/sair` | POST | Limpa a sessão e vai para `/entrar` |
| Início | `/` | GET | Redireciona para `/turnos/novo` |
| Perfil (`perfil.html`) | `/perfil` | GET, POST | Mostra e salva o perfil; tem o guia de consumo (CA2.5) |
| Manutenção (`manutencao.html`) | `/manutencao` | GET, POST | Lista, edita e salva os itens; lista pronta de moto ou carro quando vazia |
| Fechar turno (`fechar-turno.html`) | `/turnos/novo` | GET, POST | Seis campos; com sucesso, vai para `/turnos/<id>` |
| Resultado do turno (`resultado.html`) | `/turnos/<id>` | GET | Líquido, resumo, bruto × líquido com vereditos, corridas e avisos |
| Lançar corrida | `/turnos/<id>/corridas` | POST | Salva a corrida e volta para `/turnos/<id>` |
| Histórico (`historico.html`) | `/turnos` | GET | Lista do mais recente ao mais antigo; vazio mostra o botão do primeiro turno |

Formatos na tela: dinheiro sempre com `calculos.formatar_reais` (`R$ 1.234,56`, `−R$ 4,50`); data `DD/MM/AAAA`; horário `HH:MM`; duração `5h` ou `6h30`; km sem casas quando inteiro (`120 km`); R$/km de item de manutenção com 4 casas (revisão D1).

## Jornadas

**J1. Primeiro acesso.** Ana cria a conta, cai na tela de perfil, não sabe o consumo da moto, abre o guia, calcula 40 km/l e salva o perfil com combustível a R$ 6,00, mínimo de R$ 1,30/km e meta de R$ 25,00/h. Depois abre Manutenção, escolhe "moto", ajusta o preço do óleo e salva a lista.

**J2. Fechar o turno da noite.** Ana trabalhou das 18:00 às 23:00, ganhou R$ 180,00 e rodou de 12.000 a 12.120 km. Preenche os seis campos e vê que sobraram R$ 144,00, com o R$/km líquido abaixo do mínimo e o R$/hora acima da meta.

**J3. Descobrir a corrida ruim.** No mesmo turno, Ana lança três corridas. Uma de R$ 12,00 com 8 km aparece como "abaixo do mínimo". Um aviso mostra que as corridas lançadas somam menos que o ganho do turno.

**J4. Errar um campo.** Ana troca o km inicial pelo final. O turno não é salvo, ela vê "O km final não pode ser menor que o inicial" e os campos continuam preenchidos para corrigir.

**J5. Comparar dias.** No fim da semana, Ana abre o histórico e compara o líquido, o R$/km e o R$/hora de cada turno.

## Critérios de aceite

A numeração é a do PRD. O texto completo de cada critério está lá; aqui fica o que se vê na tela e quem responde por ele. **A** = front-end (rotas, templates, `tests/test_rotas.py`); **B** = back-end (já coberto pelos testes existentes, ver a tabela no fim).

### H1. Criar conta e entrar

| CA | Dono | Na tela |
|---|---|---|
| 1.1 | A, B | `POST /criar-conta` válido cria a conta, guarda o `usuario_id` na sessão e redireciona para `/perfil` |
| 1.2 | A, B | E-mail repetido: a tela de criar conta mostra o erro "E-mail já cadastrado", com o e-mail preenchido e a senha em branco |
| 1.3 | A, B | Senha curta: mostra "A senha precisa ter pelo menos 8 caracteres" |
| 1.4 | A, B | Login errado: mostra "E-mail ou senha inválidos", sem dizer qual dos dois |
| 1.5 | A | Sem sessão, qualquer rota fora de `/entrar` e `/criar-conta` redireciona para `/entrar` |

### H2. Perfil do veículo

| CA | Dono | Na tela |
|---|---|---|
| 2.1 | A, B | Salvar perfil válido grava e volta para `/perfil` com os valores preenchidos (no formato com vírgula) |
| 2.2 | A, B | Campo inválido: mostra a mensagem de `validar_perfil` (ex.: "Consumo (km/l): precisa ser maior que zero") e não grava |
| 2.3 | B | "5,89" e "5.89" valem o mesmo (já em `para_decimal`) |
| 2.4 | A, B | Mínimo e meta em branco são aceitos; o perfil é salvo |
| 2.5 | A | A tela tem o guia "Não sei quanto meu veículo faz por litro", que abre e fecha sem JavaScript, com os passos e o exemplo 312 km ÷ 7,8 l = 40 km/l |

### H3. Fechar um turno

| CA | Dono | Na tela |
|---|---|---|
| 3.1 | A, B | Turno válido é salvo e a rota redireciona para `/turnos/<id>`, que mostra 120 km, 5h, combustível, manutenção, líquido, e bruto × líquido de R$/km e R$/hora |
| 3.2 | A, B | 19:00 → 01:30 mostra duração 6h30 e a data do início |
| 3.3 | A, B | Início igual ao fim: erro "O fim precisa ser diferente do início"; nada salvo; campos preenchidos |
| 3.4 | A, B | Km final menor: erro "O km final não pode ser menor que o inicial"; nada salvo; campos preenchidos |
| 3.5 | A, B | 0 km: combustível R$ 0,00 e R$/km "—" no bruto e no líquido, sem veredito de km |
| 3.6 | A, B | Líquido negativo aparece como `−R$ 4,50`, em vermelho, com os vereditos "abaixo" |
| 3.7 | A | Sem perfil, `/turnos/novo` redireciona para `/perfil` com o aviso "Configure seu veículo antes de fechar um turno" |
| 3.8 | A, B | Ganho negativo ou que não é número: erro que cita o campo; ganho zero é aceito |

### H4. Veredito do turno

| CA | Dono | Na tela |
|---|---|---|
| 4.1 a 4.3 | B | Regras de "atingiu"/"abaixo" (já testadas) |
| 4.4 | A, B | Sem mínimo (ou sem meta), o número aparece e o selo daquele veredito não aparece |
| 4.5 | A | A tabela mostra bruto e líquido lado a lado, e o selo do veredito fica na célula do líquido |

### H5. Corridas do turno

| CA | Dono | Na tela |
|---|---|---|
| 5.1 | A, B | Corrida lançada aparece na lista do turno com valor, km, líquido e R$/km líquido |
| 5.2 | A, B | Corrida abaixo do mínimo mostra o selo "abaixo do mínimo" |
| 5.3, 5.4 | A, B | Os avisos de `TurnoSalvo.avisos` aparecem no cartão de corridas, como aviso (amarelo), não como erro |
| 5.5 | A, B | Corrida inválida: o erro aparece no cartão de corridas, com os valores digitados; nada salvo |
| 5.6 | A | Turno sem corridas mostra só o formulário de lançar corrida, sem avisos |

### H6. Histórico

| CA | Dono | Na tela |
|---|---|---|
| 6.1 | A, B | Cada linha mostra data, horário, líquido, R$/km líquido e R$/hora líquido, e leva a `/turnos/<id>` |
| 6.2 | B | Turno antigo mantém o perfil da época (já testado) |
| 6.3 | A, B | `/turnos/<id>` de outra pessoa (ou que não existe) responde **404** com "Turno não encontrado"; lançar corrida nele também |
| 6.4 | A | Sem turnos: "Nenhum turno fechado ainda" e o botão "Fechar o primeiro turno" |

### H7. Manutenção

| CA | Dono | Na tela |
|---|---|---|
| 7.1 | A, B | Ao lado de cada item salvo aparece o custo por km (ex.: R$ 0,1200 por km) e, no fim, o total |
| 7.2 | A, B | Sem itens salvos: escolha moto ou carro e a lista pronta preenchida, com o aviso "Exemplo: confira no manual e na sua oficina"; os itens podem ser editados, removidos ou completados |
| 7.3 | A, B | Item inválido: erro que cita o campo; **nenhum** item é salvo; a lista volta como foi digitada |
| 7.4 a 7.7 | B | Cálculo e cópia da manutenção no turno e na corrida (já testados); a tela mostra a linha "Manutenção" no resumo |

## Requisitos de tela (todas as páginas)

- Funcionam bem a partir de 360 px de largura, sem rolagem para os lados; alvos de toque com pelo menos 44 px; campos com `inputmode="decimal"` para números.
- Cada campo tem `<label>`; mensagens de erro e aviso ficam no topo do formulário a que se referem.
- O formulário que deu erro volta com o que foi digitado (menos senhas).
- Senha nunca volta para a tela nem vai para o log.

## Requisitos não funcionais com teste (back-end)

- **Dinheiro exato:** valores em `Decimal`, arredondados a centavos só no resultado, meio centavo para cima (`test_fechar_turno.py::test_meio_centavo_de_combustivel_arredonda_para_cima`, `test_validacao.py::test_devolve_decimal_exato_sem_erro_de_float`).
- **Senha só como hash** (`test_contas.py::test_senha_e_guardada_so_como_hash`).
- **Log sem dados sensíveis:** conta criada, login com falha com e-mail mascarado e turno fechado; nunca a senha (`tests/test_log.py`).

## Fora do escopo

O que o PRD e o CLAUDE.md já listam (overlay durante a corrida, lembretes de manutenção, outros custos, integração com plataformas, recuperar senha, gráficos, exportação, vários veículos etc.) e mais:

- editar ou excluir turno e corrida (pergunta em aberto 2 do PRD);
- resumo da semana no histórico (pergunta em aberto 1 do PRD);
- JavaScript no navegador;
- proteção CSRF completa (design, *Segurança*).

## Perguntas em aberto e decisões propostas

| # | Pergunta | Decisão proposta |
|---|---|---|
| P1 | Quais rotas e para onde cada uma leva? | A tabela de *Telas e rotas*. Depois de criar conta, vai para o perfil, porque ainda não há perfil. Depois de entrar, vai para fechar turno. |
| P2 | Quem converte "18:00" em `time` e "2026-12-11" em `date`? | `validacao.para_horario(texto, campo) -> time` **feito** pelo Gustavo (B1, `tests/test_horario.py`; erro "Início: informe o horário como 18:30"). `validacao.para_data(texto, campo) -> date` **feito** (B3, `tests/test_data.py`; aceita "2026-12-11" e "11/12/2026"; erro "Data: informe uma data, como 11/12/2026"). Os testes de rota ainda usam um dublê, que sai no passo G (`refactor(rotas)`). |
| P3 | O protótipo destaca o campo inválido em vermelho, mas o `ValueError` só traz o texto. Como saber qual campo marcar? | Mostrar só a mensagem no topo do formulário (ela já cita o campo) e tirar o destaque do protótipo. A alternativa seria mudar o contrato para o erro trazer o campo, o que dá trabalho para os dois lados. |
| P4 | Como adicionar e remover itens de manutenção sem JavaScript? | "Adicionar item" reenvia o formulário e volta com uma linha em branco a mais, sem salvar. Cada item tem a caixa "Remover", aplicada ao salvar. Trocar moto/carro é um link (`/manutencao?tipo=carro`) e só aparece enquanto não há itens salvos. |
| P5 | Erro em um item de manutenção: a mensagem diz qual item? | Sim: "Item 3: " antes da mensagem de `validar_item` (ex.: "Item 3: Km entre trocas: precisa ser maior que zero"). |
| P6 | A lista pronta de exemplo já conta no cálculo? | Não. Ela só preenche o formulário; a manutenção do perfil é R$ 0,00 até a pessoa clicar em "Salvar itens" (CA7.5). |
| P7 | Turno de outra pessoa: código de resposta? | 404 com "Turno não encontrado", igual a um turno que não existe (design, *Segurança*). |
| P8 | O que guarda a sessão e de onde vem a `SECRET_KEY`? | Só o `usuario_id`. A `SECRET_KEY` vem da variável de ambiente `SECRET_KEY`; nos testes, um valor fixo de teste. Cookie `HttpOnly` e `SameSite=Lax` (design). |

## Tabela critério → teste

Os testes de B já existem e passam no branch da dupla. Os de A são propostos e serão confirmados no plano; todos ficam em `tests/test_rotas.py`, usando o cliente de teste do Flask e o banco em memória.

| Critério | Teste (pytest) | Arquivo | Resp. |
|---|---|---|---|
| 1.1 | `test_criar_conta_entra_e_vai_para_o_perfil` | `test_rotas.py` | A |
| 1.1 a 1.4 | `test_cria_conta_e_entra_com_o_mesmo_email_e_senha`, `test_email_repetido_e_erro_e_nao_cria_outra_conta`, `test_senha_com_7_caracteres_e_erro`, `test_senha_errada_nao_entra` | `test_contas.py` | B |
| 1.2 | `test_criar_conta_com_email_repetido_mostra_erro` | `test_rotas.py` | A |
| 1.3 | `test_criar_conta_com_senha_curta_mostra_erro` | `test_rotas.py` | A |
| 1.4 | `test_entrar_com_senha_errada_mostra_mensagem_generica` | `test_rotas.py` | A |
| 1.5 | `test_paginas_sem_login_vao_para_entrar` | `test_rotas.py` | A |
| 2.1 | `test_salvar_perfil_e_ver_preenchido` | `test_rotas.py` | A |
| 2.1 a 2.4 | `test_perfil_completo_vira_perfil_com_decimal`, `test_consumo_e_preco_invalidos_citam_o_campo`, `test_minimo_e_meta_em_branco_viram_none`, `test_salva_e_le_o_mesmo_perfil` | `test_validacao_perfil.py`, `test_repositorio_perfil.py` | B |
| 2.2 | `test_perfil_invalido_mostra_erro_e_nao_salva` | `test_rotas.py` | A |
| 2.5 | `test_perfil_tem_guia_de_consumo` | `test_rotas.py` | A |
| 3.1 | `test_fechar_turno_mostra_resultado_do_prd` | `test_rotas.py` | A |
| 3.1, 3.2 | `test_exemplo_completo_do_prd`, `test_turno_que_passa_da_meia_noite_usa_6h30`, `test_turno_da_madrugada_fica_com_a_data_do_inicio` | `test_fechar_turno.py`, `test_repositorio_turnos.py` | B |
| 3.2 | `test_turno_da_madrugada_mostra_6h30_e_data_do_inicio` | `test_rotas.py` | A |
| 3.3, 3.4, 3.8 | `test_turno_invalido_mostra_erro_e_nao_salva` (parametrizado) | `test_rotas.py` | A |
| 3.3, 3.4, 3.8 | `test_inicio_igual_ao_fim_e_erro`, `test_km_final_menor_que_inicial_e_erro`, `test_ganho_negativo_e_erro_e_cita_o_campo`, `test_turno_invalido_nao_e_salvo` | `test_fechar_turno.py`, `test_repositorio_turnos.py` | B |
| 3.5 | `test_turno_com_zero_km_mostra_traco_sem_veredito_de_km` | `test_rotas.py` | A |
| 3.6 | `test_liquido_negativo_aparece_com_sinal` | `test_rotas.py` | A |
| 3.7 | `test_fechar_turno_sem_perfil_vai_para_o_perfil_com_aviso` | `test_rotas.py` | A |
| 4.1 a 4.3 | `test_vereditos.py` (todos) | `test_vereditos.py` | B |
| 4.4 | `test_sem_meta_nao_mostra_veredito_de_hora` | `test_rotas.py` | A |
| 4.5 | `test_veredito_fica_ao_lado_do_liquido` | `test_rotas.py` | A |
| 5.1, 5.2 | `test_lancar_corrida_aparece_na_lista_com_veredito` | `test_rotas.py` | A |
| 5.1 a 5.5 | `test_corridas.py`, `test_conferir_corridas.py`, `test_corrida_invalida_nao_e_salva` | `test_corridas.py`, `test_conferir_corridas.py`, `test_repositorio_turnos.py` | B |
| 5.3, 5.4 | `test_avisos_das_corridas_aparecem_no_turno` | `test_rotas.py` | A |
| 5.5 | `test_corrida_invalida_mostra_erro_e_nao_salva` | `test_rotas.py` | A |
| 5.6 | `test_turno_sem_corridas_nao_mostra_aviso` | `test_rotas.py` | A |
| 6.1 | `test_historico_lista_do_mais_recente_ao_mais_antigo` | `test_rotas.py` | A |
| 6.1 a 6.3 | `test_lista_do_mais_recente_para_o_mais_antigo`, `test_turno_antigo_mantem_o_perfil_da_epoca`, `test_cada_usuario_ve_so_os_proprios_turnos`, `test_nao_adiciona_corrida_em_turno_de_outro_usuario` | `test_repositorio_turnos.py` | B |
| 6.3 | `test_turno_de_outra_pessoa_responde_404` | `test_rotas.py` | A |
| 6.4 | `test_historico_vazio_mostra_botao_do_primeiro_turno` | `test_rotas.py` | A |
| 7.1 | `test_manutencao_mostra_custo_por_km_de_cada_item` | `test_rotas.py` | A |
| 7.1 a 7.7 | `test_manutencao.py`, `test_itens_exemplo.py`, `test_manutencao_no_turno.py`, `test_repositorio_manutencao.py` | (mesmos nomes) | B |
| 7.2 | `test_manutencao_vazia_mostra_lista_pronta_de_moto_ou_carro` | `test_rotas.py` | A |
| 7.3 | `test_item_invalido_mostra_erro_e_nao_salva_nenhum` | `test_rotas.py` | A |
| 7.4 | `test_resultado_mostra_linha_de_manutencao` | `test_rotas.py` | A |
| P2 | `test_converte_horario_digitado`, `test_horario_invalido_cita_o_campo` (`para_horario`); `test_converte_data_digitada`, `test_data_invalida_cita_o_campo` (`para_data`) | `test_horario.py`, `test_data.py` | B |
