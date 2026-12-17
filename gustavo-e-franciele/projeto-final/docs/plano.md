# Plano — FechaTurno

Tarefas pequenas, cada uma com o que entrega, os critérios do [`prd.md`](prd.md) que cobre e como se verifica. Toda tarefa de código segue TDD: um commit `test(...)` com o teste falhando e depois um `feat(...)` com ele passando. Pronto = `python -m pytest -q` todo verde e push no branch `aluno/gustavo-e-franciele`.

## Antes de deixar o agente trabalhar sozinho

As cinco perguntas do laboratório, respondidas para este projeto:

1. **O agente sabe o que é "pronto"?** Sim: cada tarefa abaixo aponta os critérios do PRD e o arquivo de teste que precisa passar.
2. **Ele consegue verificar o próprio trabalho?** Sim: `python -m pytest -q` a partir de `gustavo-e-franciele/projeto-final/`. Nenhum teste pode ser afrouxado ou apagado para passar.
3. **O que ele pode tocar?** Só os arquivos da pessoa da tarefa (ver `CLAUDE.md`), dentro de `gustavo-e-franciele/projeto-final/`, no branch `aluno/gustavo-e-franciele`. Nunca o `main` do professor.
4. **O que o faz parar?** Fim de cada tarefa (espera aprovação), 3 falhas seguidas no mesmo teste, ou qualquer dúvida de escopo.
5. **Para onde vai o resultado e quem aprova?** Commit e push no branch da dupla. A pessoa da tarefa revisa o código antes do commit, e a outra confere depois do `git pull`. As decisões vão para o `revisao.md`.

## Base

| # | Tarefa | Verificação | Estado |
|---|---|---|---|
| P0 | Estrutura do projeto: pastas, `requirements.txt`, `.gitignore`, `pytest.ini` | `tests/test_estrutura.py` | ✅ |
| P1 | `CLAUDE.md` com divisão do trabalho e contrato entre front e back | leitura da dupla | ✅ |

## Back-end (Gustavo)

| # | Tarefa | Critérios | Teste | Estado |
|---|---|---|---|---|
| G1 | Converter número com vírgula ou ponto (`para_decimal`) | CA2.3, CA3.8, CA5.5 | `test_validacao.py` | ✅ |
| G2 | Validar perfil com metas opcionais (`validar_perfil`) | CA2.2, CA2.4 | `test_validacao_perfil.py` | ✅ |
| G3 | Duração do turno com virada da meia-noite (`duracao`) | CA3.2, CA3.3 | `test_duracao.py` | ✅ |
| G4 | Combustível, líquido, R$/km e R$/hora (`fechar_turno`) | CA3.1, CA3.4 a CA3.6, CA3.8 | `test_fechar_turno.py` | ✅ |
| G5 | Vereditos de mínimo por km e meta por hora | CA4.1 a CA4.4 | `test_vereditos.py` | ✅ |
| G6 | Avaliar uma corrida (`avaliar_corrida`) | CA5.1, CA5.2, CA5.5 | `test_corridas.py` | ✅ |
| G7 | Conferir corridas com o turno e formatar reais | CA5.3, CA5.4, CA5.6 | `test_conferir_corridas.py` | ✅ |
| G8 | Criar conta e autenticar com hash de senha (`contas`) | CA1.1 a CA1.4 | `test_contas.py` | ✅ |
| G9 | Salvar e ler o perfil no banco | CA2.1, CA3.7 | `test_repositorio_perfil.py` | ✅ |
| G10 | Salvar turnos e corridas por usuário, com cópia do perfil | CA3.3, CA3.4, CA3.8, CA5.x, CA6.1 a CA6.4 | `test_repositorio_turnos.py` | ✅ |
| M1 | Item de manutenção e custo por km | CA7.1, CA7.3 | `test_manutencao.py` | ✅ |
| M2 | Descontar manutenção no turno e nas corridas | CA7.4, CA7.5, CA7.7 | `test_manutencao_no_turno.py` | ✅ |
| M3 | Itens de manutenção no banco e cópia no turno | CA7.6 | `test_repositorio_manutencao.py` | ✅ |
| M4 | Listas prontas de moto e carro (peça + mão de obra) | CA7.2 | `test_itens_exemplo.py` | ✅ |
| B1 | Converter horário digitado (`para_horario`) | apoio a CA3.2, CA3.3 | `test_horario.py` | ✅ |
| B2 | Registro de eventos (log) sem dados sensíveis | design: observabilidade | `test_log.py` | ✅ |
| B3 | Converter a data digitada (`para_data`), usada pela rota de fechar turno | spec técnica P2 | `test_data.py` | ✅ |

## Front-end (Franciele): plano detalhado

> Autoria: Franciele (Pessoa A). Revisão: Gustavo (Pessoa B).
> Base: [`spec.md`](spec.md) (produto), [`spec-tecnica.md`](spec-tecnica.md) (rotas, formatos e decisões P1 a P8), [`design.md`](design.md), o protótipo em [`prototipo/`](prototipo/index.html) e [`revisao.md`](revisao.md).
> O back-end já está pronto e testado no branch da dupla. Este plano cobre o que falta: `fechaturno/app.py`, `fechaturno/templates/` e `tests/test_rotas.py`, mais a única peça nova do back-end (P2 da spec).

### 1. Antes de começar

#### Ambiente (sem commit)

Nesta máquina não há `.venv` e o Python não tem pytest. Passo 0 local:

```
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m pytest -q
```

O último comando tem de mostrar a suíte do back-end toda verde antes do passo A1. O `.venv/` já está no `.gitignore`.

#### Combinado com o Gustavo

| Ponto | Proposta | Bloqueia? |
|---|---|---|
| P2 da spec | `validacao.para_horario` (B1) e `validacao.para_data` (B3) **feitos**. Formato combinado:, com `ValueError` que cita o campo ("Início: informe um horário, como 18:00"; "Data: informe uma data, como 11/12/2026"). Passos B1 e B2 abaixo. | Não. Até a entrega, os testes de rota usam um dublê com o mesmo formato (`monkeypatch.setattr(validacao, "para_horario", ..., raising=False)`), como manda o CLAUDE.md. Quando a função chegar, o dublê sai num commit `refactor(rotas)`. |
| Como o app recebe o banco | `criar_app(conn, secret_key=None)` recebe a conexão já aberta. Nos testes, é a fixture `conn` do `conftest.py` (banco em memória). Para rodar de verdade: `python -m fechaturno`, que abre `repositorio.conectar()` e sobe o Flask sem threads (`threaded=False`), porque uma conexão SQLite só pode ser usada na thread que a abriu. | Sim, para A0. Muda só arquivos de A e um `fechaturno/__main__.py` novo. |

### 2. Regras para todos os passos

- **Ciclo TDD:** escrever o teste; rodar `python -m pytest -q` e **mostrar a falha**; commit `test(rotas): ...`; implementar o mínimo; rodar e **mostrar tudo passando**; commit `feat(rotas): ...` (ou `feat(templates): ...` quando a mudança for só de template).
- **Valores esperados** escritos à mão no teste, a partir dos exemplos do PRD, e conferidos no HTML da resposta (`resposta.get_data(as_text=True)`), nunca chamando `calculos` dentro do teste.
- **Nenhuma regra nas rotas:** cada rota só lê o formulário, chama `validacao`, `calculos`, `manutencao`, `contas` e `repositorio`, e escolhe o template ou o redirecionamento. Formatar data, horário, duração e km na tela é apresentação e fica em filtros Jinja registrados no `app.py`.
- **Erros:** toda rota que recebe formulário captura `ValueError`, mostra `str(erro)` no topo do formulário (`.erro`) e devolve o formulário com o que foi digitado, menos senhas (spec técnica P3). Código de resposta 200 no formulário com erro; 302 depois de salvar (padrão POST → redirecionar → GET).
- **Falhas seguidas:** depois de 3 falhas seguidas no mesmo teste, paro e aviso.
- **Teste que passa de primeira** (marcado com ⚠): registro no commit e faço uma **verificação por mutação**, sem commit: altero de propósito a linha que o teste protege, mostro o teste falhando e desfaço. **[Aprovar]**
- Um passo por vez; ao fim de cada grupo (A, B, C...) paro e mostro o resultado.

### 3. Fixtures de `tests/test_rotas.py`

Ficam no próprio arquivo, para não mexer no `conftest.py` de B.

- `app(conn)`: `criar_app(conn, secret_key="teste")` com `TESTING = True`.
- `cliente(app)`: `app.test_client()`.
- `logado(cliente, conn)`: cria a conta `ana@exemplo.com` / `senha1234` com `contas.criar_conta` e põe o `usuario_id` na sessão (`cliente.session_transaction()`).
- `com_perfil(logado, conn)`: salva o perfil do CA3.1 (40 km/l, R$ 6,00, mínimo R$ 1,30, meta R$ 30,00).
- `turno_prd(com_perfil, conn)`: grava com `repositorio.salvar_turno` o turno do CA3.1 (R$ 180,00, 12.000 → 12.120, 18:00 → 23:00, 11/12/2026) e devolve o id.

### 4. Passos

#### Grupo A: estrutura e conta (H1)

| Passo | Critério | Teste | Implementação mínima |
|---|---|---|---|
| A0 ✅ | — | `test_tela_usa_o_layout_base_para_celular` | `criar_app`, `templates/base.html` (topo e `estilo.css` do protótipo) e `GET /entrar` |
| A1 ✅ | 1.5 | `test_paginas_sem_login_vao_para_entrar` (parametrizado com as rotas da spec) | Decorador `login_obrigatorio` |
| A2 ✅ | 1.1 | `test_criar_conta_entra_e_vai_para_o_perfil` | `GET/POST /criar-conta` com `contas.criar_conta`; `GET /perfil` vazio |
| A3 ✅ | 1.2, 1.3 | `test_criar_conta_com_email_repetido_mostra_erro`, `test_criar_conta_com_senha_curta_mostra_erro_e_nao_cria` | `except ValueError` com o e-mail de volta no campo e a senha em branco |
| A4 ✅ | 1.4 | `test_entrar_errado_mostra_mensagem_generica` (senha errada e e-mail que não existe) | `POST /entrar` com `contas.autenticar`; erro "E-mail ou senha inválidos" |
| A5 ✅ | 1.4 | `test_entrar_vai_para_fechar_turno` | Redireciona para `/turnos/novo` |
| A6 ✅ | — | `test_sair_limpa_a_sessao_e_vai_para_entrar` | `POST /sair` |

#### Grupo B: horário e data (back-end, Gustavo)

| Passo | Critério | Teste (em `tests/test_validacao.py`) |
|---|---|---|
| B1 ✅ | P2 | `test_horario.py`: `test_converte_horario_digitado`, `test_horario_invalido_cita_o_campo` |
| B3 ✅ | P2 | `test_data.py`: `test_converte_data_digitada`, `test_data_invalida_cita_o_campo` |

Commits de B: `test(validacao): ...` e `feat(validacao): ...`, mais `docs: adiciona para_horario e para_data ao contrato` no CLAUDE.md.

#### Grupo C: perfil e manutenção (H2, H7)

| Passo | Critério | Teste | Implementação mínima |
|---|---|---|---|
| C1 ✅ | 2.1, 2.4 | `test_salvar_perfil_e_ver_preenchido` (com mínimo e meta em branco) | `POST /perfil` com `validar_perfil` e `salvar_perfil`; valores voltam com vírgula |
| C2 ✅ | 2.2 | `test_perfil_invalido_mostra_erro_e_nao_salva` | `except ValueError`; `obter_perfil` continua `None` |
| C3 ⚠ ✅ | 2.5 | `test_perfil_tem_guia_de_consumo` | `<details>` do protótipo no template |
| C4 ✅ | 7.2 | `test_manutencao_vazia_mostra_lista_pronta_do_tipo_do_veiculo` (parametrizado `moto`/`carro`) e `test_manutencao_troca_para_a_lista_do_outro_tipo` | `GET /manutencao` com `repositorio.itens_para_editar` (tipo do perfil, CA2.7); `?tipo=` só para trocar enquanto a lista é de exemplo; aviso de exemplo |
| C5 ✅ | 7.1 | `test_manutencao_mostra_custo_por_km_de_cada_item` (óleo R$ 120,00 a cada 1.000 km → "R$ 0,1200 por km") | `POST /manutencao` com `validar_item` e `salvar_itens_manutencao`; filtro de 4 casas |
| C6 ✅ | 7.3 | `test_item_invalido_mostra_erro_e_nao_salva_nenhum` | Valida a lista inteira antes de salvar; erro "Item N: ..." (spec técnica P5) |
| C7 ✅ | P4 | `test_adicionar_item_nao_salva_e_mostra_linha_vazia`, `test_remover_item_ao_salvar` | Botão `acao=adicionar`; caixa `remover` |

#### Grupo D: fechar turno e resultado (H3, H4, H7)

| Passo | Critério | Teste | Valores esperados (à mão) |
|---|---|---|---|
| D1 ✅ | 3.7 | `test_fechar_turno_sem_perfil_vai_para_o_perfil_com_aviso` | Redireciona para `/perfil`; aviso "Configure seu veículo antes de fechar um turno" |
| D2 ✅ | 3.1 | `test_fechar_turno_mostra_resultado_do_prd` | 302 para `/turnos/<id>`; a página tem "120 km", "5h", "R$ 18,00", "R$ 162,00", "R$ 1,50", "R$ 1,35", "R$ 36,00", "R$ 32,40" |
| D3 ✅ | 3.2 | `test_turno_da_madrugada_mostra_6h30_e_data_do_inicio` | 19:00 → 01:30 em 11/12/2026: "6h30" e "11/12/2026" |
| D4 ✅ | 3.3, 3.4, 3.8 | `test_turno_invalido_mostra_erro_e_nao_salva` (parametrizado) | As três mensagens do back-end; `listar_turnos` vazio; o ganho digitado volta no campo |
| D5 ✅ | 3.5 | `test_turno_com_zero_km_mostra_traco_sem_veredito_de_km` | R$ 30,00, 0 km, 08:00 → 11:00: "—" no R$/km e nenhum selo na linha de R$/km |
| D6 ✅ | 3.6 | `test_liquido_negativo_aparece_com_sinal` | R$ 10,50, 100 km, sem manutenção: combustível R$ 15,00, líquido "−R$ 4,50" |
| D7 ✅ | 4.4 | `test_sem_meta_nao_mostra_veredito_de_hora` | Perfil sem meta: nenhum selo na linha de R$/hora |
| D8 ⚠ ✅ | 4.5 | `test_veredito_fica_ao_lado_do_liquido` | O selo "atingiu" está na célula `.liquido` da linha de R$/km (R$ 1,35 ≥ R$ 1,30) |
| D9 ✅ | 7.4 | `test_resultado_mostra_linha_de_manutencao` | Item de R$ 150,00 a cada 1.000 km (R$ 0,15/km): manutenção "R$ 18,00", líquido "R$ 144,00" |

#### Grupo E: corridas (H5)

| Passo | Critério | Teste | Valores esperados (à mão) |
|---|---|---|---|
| E1 ✅ | 5.1, 5.2 | `test_lancar_corrida_aparece_na_lista_com_veredito` | R$ 12,00 e 8 km, mínimo R$ 1,40: líquido "R$ 10,80", "R$ 1,35", selo "abaixo do mínimo" |
| E2 ✅ | 5.3, 5.4 | `test_avisos_das_corridas_aparecem_no_turno` | Corrida de R$ 170,00 com 130 km no turno do CA3.1: os dois avisos dentro de `.aviso` |
| E3 ✅ | 5.5 | `test_corrida_invalida_mostra_erro_e_nao_salva` | Km 0: "Km da corrida: precisa ser maior que zero"; turno sem corridas |
| E4 ⚠ ✅ | 5.6 | `test_turno_sem_corridas_nao_mostra_aviso` | Nenhum `.aviso` na página |

#### Grupo F: histórico e isolamento (H6)

| Passo | Critério | Teste | Valores esperados (à mão) |
|---|---|---|---|
| F1 ✅ | 6.1 | `test_historico_lista_do_mais_recente_ao_mais_antigo` | Turnos de 09/12 e 11/12: "11/12/2026" aparece antes de "09/12/2026"; líquido, R$/km e R$/hora líquidos na linha |
| F2 ✅ | 6.4 | `test_historico_vazio_mostra_botao_do_primeiro_turno` | "Nenhum turno fechado ainda" e link para `/turnos/novo` |
| F3 ✅ | 6.3 | `test_turno_de_outra_pessoa_responde_404` | Turno de Bia aberto por Ana: 404 e "Turno não encontrado"; `POST` de corrida nele também 404 |

#### Grupo G: fechamento

- ✅ `refactor(rotas)`: dublê de `para_horario`/`para_data` removido (`e57e0f8`); o teste de turno inválido ganhou os casos de horário e data com as mensagens reais.
- ✅ Logging do design (*Observabilidade*): `logging.basicConfig` no `__main__` e erro inesperado registrado com `log.exception` e página amigável, testado com `caplog` (`test_erro_inesperado_vai_para_o_log_e_mostra_pagina_amigavel`). Conta criada, login com falha e turno fechado já eram registrados pelo back-end.
- ✅ Ajustes visuais: escala de espaçamento e de texto, topo em 375 px, `.escolha` no tipo de veículo, contraste AA nos dois temas, foco visível e passos do "Como usar" (commits `style(estilo)`).
- ✅ Conferência manual das jornadas J1 a J5 em 375 px, temas claro e escuro: tudo certo (Franciele, 14/12/2026).

#### Fora do plano original, feito durante a implementação

- Passos marcados com ⚠ que passaram de primeira (D7, D8, E3, E4) foram conferidos por mutação, como combinado; o C3 estava marcado com ⚠, mas falhou antes, porque o guia ainda não existia no perfil.
- `test_turno_de_outra_pessoa_responde_404` cobre também um id que não existe e confere que o turno da outra pessoa não aparece no histórico.

#### Melhorias de 15/12 (Gustavo, depois de usar o app)

| Pedido | Revisão | Commits |
|---|---|---|
| Visual no computador (menu lateral) | — | `style(ui)` |
| Custo a cada 100 km | D16 | `test`/`feat(manutencao)` |
| Tipo de veículo no cadastro | D17 | `test`/`feat(contas)` |
| Ganho por aplicativo e comparação | D18 | `test`/`feat(aplicativos)` |
| Turnos do dia | D19 | `test`/`feat(periodos)` |
| Marca da peça | D20 | `test`/`feat(manutencao)` |
| Guia de consumo com desenhos | D21 | `test`/`feat(perfil)` |
| Tutorial guiado | D22 | `test`/`feat(tutorial)` |
| Total do dia e resumo da semana (16/12) | D23 | `docs(spec)`, depois `test`/`feat(historico)` |
| Editar e apagar turno e dia; conta inteira no dia e na semana (16/12) | D24, D23 | `docs(spec)`, depois `test`/`feat(historico)` |
| Perfil e Manutenção em lista; meta da semana, semanas e relatório (16/12) | D25 | `docs(spec)`, depois `test`/`feat` de `historico`, `perfil` e `manutencao` |

#### Grupo H: redesenho de 15/12 (Gustavo, `tests/test_painel.py`)

Testes escritos antes da implementação (`f5714e6` → `eec49e2`), decisões D10 e D11. Os valores vêm do perfil do CA3.1 (40 km/l, R$ 6,00) e do turno do CA3.1 sem manutenção (R$ 180,00, 120 km, 18:00 → 23:00, 11/12/2026): R$ 1,35 por km e R$ 32,40 por hora líquidos.

| Passo | Critério | Teste | Valores esperados (à mão) |
|---|---|---|---|
| H1 ✅ | 3.9 | `test_primeiros_passos_mostram_o_que_falta` | Só o perfil salvo: cartão "Primeiros passos" com "1 de 3", um passo marcado como feito, link para `/manutencao` e a ordem configurar o veículo → salvar a manutenção → fechar o primeiro turno |
| H2 ✅ | 3.9 | `test_turno_fechado_sem_manutencao_continua_pedindo_a_manutencao` | Perfil e turno do CA3.1, sem manutenção: "2 de 3" e "Salve a manutenção" |
| H3 ✅ | 3.9 | `test_primeiros_passos_somem_quando_tudo_esta_feito` | Perfil, um item (óleo R$ 120,00 a cada 1.000 km) e um turno: o cartão não aparece |
| H4 ✅ | 10.3 | `test_data_vem_preenchida_com_hoje` | O campo de data vem com a data do dia em que o teste roda |
| H5 ✅ | 10.3 | `test_data_digitada_volta_quando_ha_erro` | Data 10/12/2026 com início e fim às 18:00 (erro do CA3.3): a data volta como `2026-12-10` |
| H6 ✅ | 4.6 | `test_resultado_tem_medidores_contra_o_minimo_e_a_meta` | Mínimo R$ 1,40 e meta R$ 30,00: medidor "abaixo" com 1.35 de 1.40 e medidor "atingiu" com 32.40 de 30.00 |
| H7 ✅ | 4.6 | `test_sem_minimo_nem_meta_nao_ha_medidor` | Perfil sem mínimo nem meta: nenhum `<meter>` |
| H8 ✅ | 1.10 | `test_abas_de_baixo_tem_os_quatro_destinos` | As abas têm Fechar turno, Histórico, Manutenção e Perfil, e não têm "Sair" |
| H9 ✅ | 1.10 | `test_sair_fica_no_perfil` | "Sair" aparece no perfil e não no histórico |

O "Como usar" no topo, a outra parte do CA1.10, já era coberto por `test_link_como_usar_aparece_sem_e_com_login` (`tests/test_como_usar.py`). O menu lateral no computador vem só do CSS e é conferido à mão, com a janela acima de 900 px.

### 5. Tamanho

Cerca de 35 passos de A e 2 de B, com uns 75 commits. Depois do plano vêm a revisão (no branch da dupla; não há PR para o `main` do professor) e o README.

## Documentação e entrega (a dupla)

| # | Tarefa | Estado |
|---|---|---|
| D1 | `docs/prd.md` e `docs/design.md` (aula 3, com manutenção e guia de consumo) | ✅ |
| D2 | `docs/spec.md` (produto: por quê, jornadas, critérios de sucesso e fora do escopo) e `docs/spec-tecnica.md` (rotas, formatos e decisões P1 a P8; a ligação critério → teste fica neste plano), separados e enxugados em 15/12 (Franciele, com a parte do back-end) | ✅ |
| D3 | `docs/plano.md` (este arquivo) | ✅ |
| D4 | `docs/revisao.md`: decisões do back-end, do protótipo e do front-end, com a saída do pytest | ✅ |
| D5 | `README.md` nas quatro formas do Diátaxis (tutorial, guia, referência, explicação) | ⏳ depois das telas |
| D6 | Checklist de entrega do laboratório e ensaio da apresentação com `pytest` ao vivo | ⏳ antes de 18/12 |

## Tarefas finais (15/12/2026)

O que falta para concluir, organizado em 15/12 e atualizado no mesmo dia, depois das melhorias do Gustavo (D16 a D22), e de novo em 16/12, com os retornos do professor (`../feedback-laboratorio.md` e `../feedback-aula-07.md`): falta o README, a constituição e as pendências da aula 4, e o escopo não cresce mais ("nada novo sem estar na spec"). Não há código pendente: a suíte está verde (413 passed, nenhum teste pulado), e tanto os testes do redesenho (`tests/test_painel.py`, `f5714e6` → `eec49e2`) quanto os das melhorias (um commit `test` antes de cada `feat`) vieram antes da implementação. Por isso todas as tarefas são de documentação: o teste que falha antes **não se aplica**, e a coluna *Verificação* diz como conferir cada uma.

Se o teste de clique (F8) achar um problema de tela, a correção vira uma tarefa nova com TDD:
1. teste em `tests/test_rotas.py`;
2. `python -m pytest -q tests/test_rotas.py -k <nome>` mostrando a falha;
3. commit `test(rotas): ...`;
4. implementação mínima;
5. `python -m pytest -q` todo verde;
6. commit `feat(rotas): ...` ou `fix(rotas): ...`.

Comandos no PowerShell, na pasta `gustavo-e-franciele\projeto-final`, depois de `git pull --no-rebase`.

### Franciele

| # | Tarefa | Arquivos | Verificação | Commit | Depende de | Estado |
|---|---|---|---|---|---|---|
| F1 | Critérios do redesenho no PRD: corrigir o **CA3.9** (Primeiros passos só aparecem com o perfil salvo, porque sem perfil a tela nem abre, CA3.7), completar o **CA10.3** (a data digitada volta quando há erro) e incluir o **CA1.10** (abas embaixo, menu lateral no computador, "Como usar" no topo, "Sair" no perfil) | `docs/prd.md` | `python -m pytest -q tests/test_painel.py tests/test_como_usar.py -k "primeiros_passos or sem_manutencao or data_vem or data_digitada or abas_de_baixo or sair_fica or link_como_usar_aparece"` dá 8 passed | `docs(prd): corrige o CA3.9, completa o CA10.3 e inclui a navegação (CA1.10)` (`e6239cd`) | — | ✅ |
| F2 | Critério dos medidores no PRD (**CA4.6**) | `docs/prd.md` | `python -m pytest -q tests/test_painel.py -k "medidor"` dá 2 passed | feito pelo Gustavo em `09c5f53` | — | ✅ |
| F3 | A spec acompanha o PRD: troca os "(novo, D10/D11)" pelos CAs (S2.2 → CA10.3, S2.8 → CA3.9, S3.8 → CA4.6, seção 6 → CA1.10), leva a seção 7 (melhorias de 15/12) para antes de "Fora do escopo", atualiza a base (H2 a H7 → H2 a H10) e marca como resolvida a pendência da D14. Do retorno da aula 7: tira as referências à spec técnica dos critérios ("spec técnica P4" a "P7" ficam só com o CA ou a decisão) e reescreve a S5.3 como "tentar abrir um turno de outra pessoa". A S1.8 deixa de falar em "4 casas por km", porque a tela agora mostra só o valor a cada 100 km (D16). Na spec técnica, a lista de decisões passa de "D1 a D15" para "D1 a D22". | `docs/spec.md`, `docs/spec-tecnica.md`, `docs/revisao.md` | `Select-String -Path docs\spec.md -Pattern "\(novo\|spec técnica P\|4 casas"` não encontra nada; todo CA citado existe no PRD; "Fora do escopo" é a última seção da spec | `docs(spec): liga os critérios do redesenho e das melhorias ao PRD` (`dc2dc89`) | F1, F2 | ✅ |
| F4 | Grupo H: os 9 testes de `tests/test_painel.py`, com o CA de cada um (CA3.9, CA10.3, CA4.6 e CA1.10) | `docs/plano.md` | o comando de conferência dos nomes de teste (abaixo) imprime `ok` | `docs(plano): grupo H com os testes do redesenho de 15/12` | F1, F2 | ✅ |
| F5 | Aula 4: duas alternativas lado a lado para a pergunta em aberto 1 do PRD (resumo da semana no histórico): A, só a lista; B, com o cartão da semana. Só protótipo. | `docs/prototipo/historico-alternativa-a.html`, `historico-alternativa-b.html`, `historico-alternativas.html` (as duas lado a lado, em 375 px), `index.html` | `index.html` leva às duas a 375 px; as duas usam o `estilo.css`; nada fora do escopo | `docs(prototipo): duas alternativas para o resumo da semana no histórico` | — | ✅ |
| F6 | Decisão com o próximo número livre no `revisao.md` (hoje **D23**): a pergunta, as alternativas, os prós e contras, a escolha e quem decidiu | `docs/revisao.md` | a decisão cita os arquivos da F5; o fora do escopo da spec continua coerente | `docs(revisao): escolha entre as alternativas do histórico (D23)` | F5 | ✅ (D23: B, decidida pelo Gustavo em 16/12 e aceita pela Franciele em 17/12) |
| F7 | Aula 4: roteiro e modelo do teste de clique ("feche o turno de hoje", no celular, sem ajuda) | `docs/teste-de-clique.md` | alguém de fora consegue aplicar o teste só com o documento | `docs: roteiro e modelo do teste de clique` | — | ✅ |
| F8 | Aplicar o teste com outra dupla e registrar; cada problema vira uma decisão | `docs/teste-de-clique.md`, `docs/revisao.md` | pelo menos um participante registrado; todo problema tem decisão | `docs(revisao): resultado do teste de clique` | F7 | ⏳ |

Conferência dos nomes de teste citados neste plano (F4):

```
python -c "import re,pathlib; n=set(re.findall(r'`(test_\w+)`', pathlib.Path('docs/plano.md').read_text(encoding='utf-8'))); d=set(re.findall(r'def (test_\w+)\(', ''.join(p.read_text(encoding='utf-8') for p in pathlib.Path('tests').glob('*.py')))); print(sorted(n-d) or 'ok')"
```

### Gustavo

README (D5) nas quatro formas do Diátaxis, em `README.md` na raiz do projeto, e o roteiro da apresentação. Em 16/12, com a permissão do Gustavo, a Franciele escreveu os dois como rascunho: o README em `297ff97` e o roteiro em `b5d93ca`. Falta a revisão dele (G6).

| # | Tarefa | Arquivos | Verificação | Commit | Depende de | Estado |
|---|---|---|---|---|---|---|
| G1 | Tutorial: do clone ao primeiro turno, com `.venv`, `requirements.txt`, `SECRET_KEY` e `python -m fechaturno.app`, seguindo a J1 e a J2 | `README.md` | seguido numa pasta nova em 16/12: `pip install`, 419 passed, app na porta 5000 e, pelos formulários, os R$ 144,00 da J2 | `docs(readme): tutorial, guias, referência e explicação (rascunho)` (`297ff97`) | — | ✅ |
| G2 | Guias práticos: rodar os testes, medir o consumo, ajustar a manutenção, informar o ganho por aplicativo, usar os turnos do dia, lançar corridas e resolver o erro de `SECRET_KEY` ausente | `README.md` | cada comando roda como está escrito; os textos citados existem na tela | mesmo commit | — | ✅ |
| G3 | Referência: pastas, fórmulas e comandos, com links para o `spec-tecnica.md` e o `CLAUDE.md`, sem repetir o que está neles | `README.md` | as fórmulas batem com as premissas 3 a 5 do PRD; o verificador de links (abaixo) não aponta nada | mesmo commit | — | ✅ |
| G4 | Explicação: Decimal, manutenção por km (mostrada a cada 100 km, D16), cálculo no servidor com JavaScript só como extra (D22), fechamento em vez de aviso na hora, total por aplicativo em vez de integração (D18) | `README.md` | cada afirmação tem fonte no `design.md`, no `revisao.md` ou no PRD | mesmo commit | T0 | ✅ |
| G5 | Roteiro da apresentação no formato do professor, em **4 minutos** (mais 1 de perguntas): 1) problema e funcionalidade, com o protótipo (30 s); 2) demonstração rápida (a J2, até os R$ 144,00); 3) `python -m pytest -q` ao vivo, disparado no segundo 0, porque a suíte leva cerca de 1 minuto; 4) uma decisão em que a dupla discordou do agente ("Rejeitado" 2 e 3 no `revisao.md`); 5) o que fariam diferente. Com quem fala em cada parte. | `docs/apresentacao.md` | ensaio cronometrado (T3) dentro do tempo | `docs: roteiro da apresentação (rascunho)` (`b5d93ca`) | F3–F6, T0 | rascunho ✅; ensaio ⏳ |
| G6 | Revisão do Gustavo: README, roteiro (quem fala e os 2 itens de "o que faríamos diferente"), constituição (T4), critérios do PRD mudados pela Franciele (CA1.7, CA3.9, CA10.3, CA1.10, CA6.3) | os arquivos citados | cada item aprovado ou ajustado por ele; os "pendente" e "rascunho" dos cabeçalhos trocados pela data da revisão | um commit por arquivo ajustado | G1–G5 | ✅ 17/12: README, constituição e roteiro revisados (roteiro com o vídeo) |
| G7 | CA1.7 no PRD com o telefone com +55 (`3e10930` → `ce0049c`), para a regra nova estar no critério ("nada novo sem estar na spec") | `docs/prd.md` | `python -m pytest -q tests/test_nome_telefone.py` verde; o critério cita os exemplos do teste | `docs(prd): CA1.7 aceita o telefone com +55` | — | ✅ |

Verificador de links relativos dos `.md` (G3):

```
python -c "import re,pathlib; [print(f,l) for f in pathlib.Path('.').rglob('*.md') if not any(x.startswith('.') for x in f.parts) for l in re.findall(r'\]\(([^)#:]+)\)', f.read_text(encoding='utf-8')) if not (f.parent/l).exists()]"
```

### Dupla

| # | Tarefa | Arquivos | Verificação | Commit | Depende de | Estado |
|---|---|---|---|---|---|---|
| T0 | Conversa (15 ou 16/12) sobre duas decisões do Gustavo que mudaram decisões já tomadas: a **D16** (custo a cada 100 km) substituiu a **D1** da Franciele (4 casas por km) e a **D22** trouxe JavaScript como extra. Aceitas, a D1 recebe "substituída pela D16" e o `design.md` tira "JavaScript no navegador" dos não objetivos (linha 19), que hoje contradiz a atualização da seção 4; revertidas, viram tarefas de código com TDD. | `docs/revisao.md`, `docs/design.md` | a D1 e a D22 dizem quem aceitou e quando; os não objetivos do `design.md` não listam mais o JavaScript | `docs(revisao): Franciele aceita a D16 e a D22` | — | ✅ (Franciele aceitou as duas em 16/12) |
| T4 | Constituição (pedida na aula 7): 3 a 5 princípios que a dupla já pratica, cada um com a evidência no repositório. Ponto de partida, sugerido pelo professor: toda regra nasce de um teste que falha; dinheiro nunca em float, com arredondamento explícito; turno fechado não muda quando o perfil muda; cada pessoa só vê os próprios turnos; toda sugestão do agente é revisada e a decisão vai para o `revisao.md`. Rascunho da Franciele, revisão do Gustavo. | `docs/constituicao.md` | entre 3 e 5 princípios; cada um aponta um teste, um commit ou uma decisão que o comprova; nenhum contradiz o `CLAUDE.md` | `docs: constituição do projeto` | — | ⏳ |
| T1 | Evidência final: trocar o "339 passed" pela saída do dia, com o hash do último commit, depois que nenhum código mudar mais | `docs/revisao.md` | o número é igual ao de `python -m pytest -q` naquela hora; o hash é o de `git log -1 --format=%h` | `docs(revisao): evidência final do pytest` | todas as outras | ✅ 522 passed em `eb1b250` (17/12) |
| T2 | Checklist de entrega e as linhas D5 e D6 acima marcadas com ✅. O enunciado da aula 10 não está no repositório: trazer a lista do professor. | `docs/plano.md` | `git ls-files \| Select-String -Pattern "\.db$\|\.env\|\.venv"` não encontra nada; `python -m pytest -q` verde | `docs(plano): marca README e entrega como concluídos` | T1, G1–G4 | ⏳ |
| T3 | Ensaio com `pytest` ao vivo num clone limpo (hoje leva cerca de 45 s) e demonstração da J2, com o app e o terminal já abertos | — | os 5 itens em até 4 minutos, sem comando improvisado | sem commit | T2 | ⏳ |

**Ordem:**
- **15 e 16/12:**
  - Dupla: T0 primeiro, porque muda o que o README (G4) vai dizer; depois T4.
  - Franciele: F3 e F4; F5 → F6; F7 → F8. Combinar o horário da outra dupla logo.
  - Nenhuma funcionalidade nova até a apresentação (retorno do professor de 16/12). Exceções, pedidas depois de usar o app e escritas na spec antes do código: o total do dia e o resumo da semana (D23; CA6.5 a CA6.7, J6) editar e apagar turnos (D24; CA6.8 a CA6.11, J7) e as telas em lista, a meta e o relatório (D25; H11 e H12).
  - Gustavo: G6 (revisão) e G7; o README e o roteiro já têm rascunho.
- **17/12:** ensaio do roteiro (G5), depois T1 → T2 → T3.
