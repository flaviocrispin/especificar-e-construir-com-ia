# Especificação — FechaTurno

Documentos relacionados: [`prd.md`](prd.md) (requisitos completos, com cada critério em Dado/Quando/Então) e [`design.md`](design.md) (como foi construído). Esta especificação junta o essencial dos dois e mostra **qual teste garante cada critério**.

## O quê

Uma miniaplicação web (Flask) em que quem trabalha dirigindo por aplicativo **fecha o turno** e vê quanto sobrou de verdade: ganho bruto menos **combustível** e menos **manutenção**, com R$ por km, R$ por hora e um veredito de "atingiu" ou "abaixo" do mínimo por km e da meta por hora que a própria pessoa define.

## Por quê

O app de entrega ou de transporte mostra só o ganho bruto. Ficam de fora o km rodado vazio, a gasolina e o desgaste do veículo. Na moto de um integrante da dupla (Yamaha Crosser 150, uso de motoboy), a estimativa da lista pronta dá cerca de **R$ 0,27 por km de manutenção contra R$ 0,15 por km de gasolina**: o desgaste custa quase o dobro do combustível e não aparece em lugar nenhum. Sem esses números, a pessoa não sabe se compensou trabalhar naquele horário ou aceitar aquele tipo de corrida.

## Para quem

Entregadores de moto (iFood e apps de entrega), motoristas de carro (Uber, 99) e entregadores com carro próprio (Shopee, Mercado Livre). Uma pessoa por conta, um veículo por conta.

## Jornadas

### J1 — Primeiro uso

1. Cria a conta com e-mail e senha (H1).
2. Configura o perfil: consumo do veículo, preço do combustível e, se quiser, mínimo por km e meta por hora (H2). Se não sabe o consumo, abre o guia "Não sei quanto meu veículo faz por litro" (CA2.5).
3. Abre a tela de manutenção, escolhe moto ou carro e ajusta a lista pronta com os valores dela (H7).
4. Segue para a J2.

**Estados de erro:** e-mail já cadastrado, senha curta, e-mail inválido; consumo ou preço zero, negativo ou que não é número; item de manutenção com km entre trocas zero. Em todos, a tela diz qual campo está errado e nada é salvo.

### J2 — Fim do turno (a funcionalidade principal)

1. Entra no app (H1).
2. Preenche o turno: ganho total do app, km inicial e final do hodômetro, horário de início e de fim (H3).
3. Vê o resultado: km rodado, horas, combustível, manutenção, líquido, R$/km e R$/hora (bruto e líquido) e os vereditos (H4).
4. Se quiser, lança as corridas do turno e vê quais ficaram abaixo do mínimo e se a soma bate com o turno (H5).

**Estados de erro e casos de borda:** perfil não configurado (manda para o perfil); início igual ao fim; km final menor que o inicial; ganho negativo; turno que passa da meia-noite; 0 km rodado (R$/km aparece como "—"); custos maiores que o ganho (líquido negativo); corridas que não batem com o turno (aviso, não erro).

### J3 — Consultar o histórico

1. Abre o histórico e vê os turnos do mais recente ao mais antigo (H6).
2. Abre um turno antigo e vê os números com o preço da gasolina e a manutenção **da época**.

**Estados de erro:** sem turnos ("Nenhum turno fechado ainda"); endereço de turno de outra pessoa ("Turno não encontrado").

### J4 — Atualizar custos

1. A gasolina subiu, ou a pessoa trocou o óleo por um preço diferente: atualiza o perfil ou a lista de manutenção (H2, H7).
2. Os próximos turnos usam os valores novos; os turnos antigos continuam iguais (CA6.2, CA7.6).

## Critérios de aceite e testes

Cada critério está escrito por inteiro no [`prd.md`](prd.md). A coluna "Testes" aponta os testes automatizados que falham se a regra quebrar (arquivos em `tests/`). Os critérios só de tela são cobertos pelos testes de rota do front-end.

| Critério | O que garante | Testes | Parte |
|---|---|---|---|
| CA1.1 | Criar conta e entrar com ela | `test_contas.py::test_cria_conta_e_entra_com_o_mesmo_email_e_senha`, `::test_senha_e_guardada_so_como_hash` | back |
| CA1.2 | E-mail repetido não cria outra conta | `test_contas.py::test_email_repetido_e_erro_e_nao_cria_outra_conta` | back |
| CA1.3 | Senha com menos de 8 caracteres | `test_contas.py::test_senha_com_7_caracteres_e_erro`, `::test_senha_com_8_caracteres_e_aceita` | back |
| CA1.4 | Login errado sem dizer qual campo | `test_contas.py::test_senha_errada_nao_entra`, `::test_email_que_nao_existe_nao_entra` | back |
| CA1.5 | Página protegida manda para "entrar" | `test_rotas.py` (pendente) | front |
| CA2.1 | Perfil salvo volta preenchido | `test_repositorio_perfil.py::test_salva_e_le_o_mesmo_perfil`, `::test_salvar_de_novo_substitui_o_perfil` | back |
| CA2.2 | Consumo ou preço inválido cita o campo | `test_validacao_perfil.py::test_consumo_e_preco_invalidos_citam_o_campo` | back |
| CA2.3 | Vírgula e ponto valem o mesmo número | `test_validacao.py::test_aceita_virgula_ou_ponto_como_separador_decimal` | back |
| CA2.4 | Mínimo e meta são opcionais | `test_validacao_perfil.py::test_minimo_e_meta_em_branco_viram_none` | back |
| CA2.5 | Guia "não sei quanto faz por litro" | `test_rotas.py` (pendente) | front |
| CA3.1 | Exemplo completo do turno | `test_fechar_turno.py::test_exemplo_completo_do_prd` | back |
| CA3.2 | Turno que passa da meia-noite | `test_duracao.py::test_turno_que_passa_da_meia_noite`, `test_repositorio_turnos.py::test_turno_da_madrugada_fica_com_a_data_do_inicio` | back |
| CA3.3 | Início igual ao fim é erro | `test_duracao.py::test_inicio_igual_ao_fim_e_erro`, `test_repositorio_turnos.py::test_turno_invalido_nao_e_salvo` | back |
| CA3.4 | Km final menor que o inicial é erro | `test_fechar_turno.py::test_km_final_menor_que_inicial_e_erro` | back |
| CA3.5 | Zero km: sem R$/km e sem veredito de km | `test_fechar_turno.py::test_zero_km_tem_combustivel_zero_e_sem_r_por_km`, `test_vereditos.py::test_zero_km_nao_tem_veredito_de_km_mas_tem_de_hora` | back |
| CA3.6 | Líquido negativo | `test_fechar_turno.py::test_liquido_negativo_quando_combustivel_passa_do_ganho` | back |
| CA3.7 | Sem perfil, manda para o perfil | `test_repositorio_perfil.py::test_usuario_sem_perfil_devolve_none` + `test_rotas.py` (pendente) | back + front |
| CA3.8 | Ganho negativo é erro; zero é aceito | `test_fechar_turno.py::test_ganho_negativo_e_erro_e_cita_o_campo`, `::test_ganho_zero_e_aceito` | back |
| CA4.1 | Acima e abaixo do mínimo por km | `test_vereditos.py::test_r_por_km_acima_do_minimo_atingiu`, `::test_r_por_km_abaixo_do_minimo` | back |
| CA4.2 | Igual ao mínimo conta como atingiu | `test_vereditos.py::test_r_por_km_igual_ao_minimo_atingiu`, `::test_compara_o_valor_arredondado_que_aparece_na_tela` | back |
| CA4.3 | Meta por hora | `test_vereditos.py::test_r_por_hora_acima_da_meta_atingiu`, `::test_r_por_hora_abaixo_da_meta` | back |
| CA4.4 | Sem mínimo ou meta, sem veredito | `test_vereditos.py::test_sem_minimo_e_sem_meta_nao_ha_veredito` | back |
| CA4.5 | Bruto e líquido lado a lado | `test_rotas.py` (pendente) | front |
| CA5.1 | Resultado de uma corrida | `test_corridas.py::test_exemplo_do_prd` | back |
| CA5.2 | Corrida abaixo do mínimo | `test_corridas.py::test_corrida_abaixo_do_minimo` | back |
| CA5.3 | Aviso quando a soma das corridas difere | `test_conferir_corridas.py::test_corridas_somam_menos_que_o_turno`, `::test_corridas_somam_mais_que_o_turno` | back |
| CA5.4 | Aviso quando as corridas passam do km | `test_conferir_corridas.py::test_corridas_com_mais_km_que_o_turno` | back |
| CA5.5 | Corrida inválida não é salva | `test_corridas.py::test_km_zero_ou_negativo_e_erro`, `test_repositorio_turnos.py::test_corrida_invalida_nao_e_salva` | back |
| CA5.6 | Turno sem corridas, sem avisos | `test_conferir_corridas.py::test_turno_sem_corridas_nao_tem_aviso` | back |
| CA6.1 | Histórico do mais recente ao mais antigo | `test_repositorio_turnos.py::test_lista_do_mais_recente_para_o_mais_antigo` | back |
| CA6.2 | Turno antigo mantém o perfil da época | `test_repositorio_turnos.py::test_turno_antigo_mantem_o_perfil_da_epoca` | back |
| CA6.3 | Cada usuário só vê os próprios turnos | `test_repositorio_turnos.py::test_cada_usuario_ve_so_os_proprios_turnos`, `::test_nao_adiciona_corrida_em_turno_de_outro_usuario` | back |
| CA6.4 | Histórico vazio | `test_repositorio_turnos.py::test_lista_vazia_quando_nao_ha_turnos` | back |
| CA7.1 | Custo por km de um item | `test_manutencao.py::test_custo_por_km_de_um_item` | back |
| CA7.2 | Listas prontas de moto e carro | `test_itens_exemplo.py::test_lista_de_moto_tem_os_itens_comuns_na_ordem`, `::test_lista_de_carro_tem_os_itens_comuns_na_ordem` | back |
| CA7.3 | Item de manutenção inválido | `test_manutencao.py::test_item_invalido_cita_o_campo` | back |
| CA7.4 | Turno desconta combustível e manutenção | `test_manutencao_no_turno.py::test_turno_desconta_combustivel_e_manutencao` | back |
| CA7.5 | Sem manutenção, resultado de antes | `test_manutencao_no_turno.py::test_sem_manutencao_o_resultado_e_o_de_antes` | back |
| CA7.6 | Turno antigo mantém a manutenção da época | `test_repositorio_manutencao.py::test_turno_antigo_mantem_a_manutencao_da_epoca` | back |
| CA7.7 | Corrida desconta manutenção | `test_manutencao_no_turno.py::test_corrida_desconta_combustivel_e_manutencao` | back |

**Cobertura hoje:** 37 de 40 critérios com teste de back-end. Os 3 que faltam (CA1.5, CA2.5, CA4.5) são de tela e entram com `tests/test_rotas.py`.

## Requisitos não funcionais com teste

- **Dinheiro exato:** valores em `Decimal`, arredondados a centavos só no resultado, meio centavo para cima (`test_fechar_turno.py::test_meio_centavo_de_combustivel_arredonda_para_cima`, `test_validacao.py::test_devolve_decimal_exato_sem_erro_de_float`).
- **Senha só como hash** (`test_contas.py::test_senha_e_guardada_so_como_hash`).
- **Log sem dados sensíveis:** conta criada, login com falha com e-mail mascarado e turno fechado; nunca a senha (`tests/test_log.py`).
- **Horário digitado** no formato do navegador, com erro citando o campo (`tests/test_horario.py`).

## Fora do escopo

Resumo; a lista completa e a visão futura estão no [`prd.md`](prd.md#fora-do-escopo).

- Aviso na tela durante a corrida (overlay sobre iFood, Uber, 99).
- Lembretes de manutenção (agenda com avisos).
- Consumo ou manutenção sugeridos pelo modelo do veículo.
- Custos além de combustível e manutenção (seguro, IPVA, alimentação, pedágio).
- Integração com as plataformas, recuperação de senha, login com Google, gráficos, exportação, vários veículos por usuário.
