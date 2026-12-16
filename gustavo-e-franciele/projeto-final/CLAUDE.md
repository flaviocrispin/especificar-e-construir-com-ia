# Regras do projeto FechaTurno (laboratório do Módulo 2, em dupla)

Miniaplicação web em Python (Flask) para quem trabalha dirigindo por aplicativo: fechar um turno e ver o resultado real (combustível, ganho líquido, R$/km, R$/hora e vereditos).
Requisitos: `docs/prd.md`. Design: `docs/design.md`. Enunciado do professor: laboratório da Aula 10.

## Quem faz o quê

- **Franciele (Pessoa A), front-end**: `fechaturno/app.py` (rotas e sessão), `fechaturno/templates/`, CSS, `tests/test_rotas.py` e o protótipo em `docs/prototipo/`.
- **Gustavo (Pessoa B), back-end**: `fechaturno/validacao.py`, `fechaturno/calculos.py`, `fechaturno/manutencao.py`, `fechaturno/contas.py`, `fechaturno/repositorio.py` e os testes de cada um.
- Pergunte para quem você está trabalhando antes de começar, e mexa só nos arquivos dessa pessoa.
- Exceção combinada (melhorias N1 a N5): o Gustavo mexeu em `app.py`, `base.html`, `criar_conta.html`, `perfil.html`, `como_usar.html` e `estilo.css` para nome e telefone no cadastro, veículo no perfil, "Olá" no topo, página "Como usar" e `SECRET_KEY` obrigatória. Faça `git pull --no-rebase` antes de mexer nesses arquivos.
## Onde fica o projeto (Git)

- Repositório do professor (`flaviocrispin/especificar-e-construir-com-ia`), branch **`aluno/gustavo-e-franciele`**, pasta **`gustavo-e-franciele/projeto-final/`**. Os dois commitam nesse mesmo branch.
- Nunca faça commit no `main` do professor nem em arquivos fora de `gustavo-e-franciele/`.
- Antes de começar a trabalhar: `git pull`. Depois de cada commit: `git push`. Assim um não sobrescreve o trabalho do outro.
- Rode os comandos (pytest, git add) a partir de `gustavo-e-franciele/projeto-final/`.
- O repositório antigo da dupla (`francielleneves/projeto-ada-m2-g5`) é só arquivo: não commitar mais nele.

## Contrato entre front-end e back-end (não mudar sem avisar a outra pessoa)

- `validacao.para_decimal(texto, campo) -> Decimal`: aceita vírgula ou ponto; levanta `ValueError` com o nome do campo.
- `validacao.validar_perfil(consumo, preco_combustivel, minimo_km, meta_hora) -> Perfil`: recebe os textos do formulário; mínimo e meta em branco viram `None`.
- `validacao.validar_veiculo(tipo, apelido) -> Veiculo`: tipo `"moto"` ou `"carro"` (sem tipo: "Tipo de veículo: escolha moto ou carro"); apelido opcional, até 40 caracteres (CA2.6). `Veiculo(tipo, apelido)` não entra nos cálculos, só na tela.
- `validacao.validar_nome(texto) -> str` e `validacao.para_telefone(texto) -> str` (só dígitos, opcional): usados por `contas.criar_conta`.
- `calculos.Perfil(consumo, preco_combustivel, minimo_km, meta_hora, manutencao_km)`: `minimo_km` e `meta_hora` podem ser `None`; `manutencao_km` começa em zero e é preenchido pelo `repositorio.obter_perfil` (não vem do formulário do perfil).
- `calculos.duracao(inicio, fim) -> timedelta`: `inicio` e `fim` são `datetime.time`.
- `calculos.fechar_turno(ganho, km_inicial, km_final, inicio, fim, perfil) -> ResultadoTurno`: números já em `Decimal`.
  - `ResultadoTurno`: `ganho`, `km`, `duracao`, `combustivel`, `manutencao`, `liquido`, `rs_km_bruto`, `rs_km_liquido`, `rs_hora_bruto`, `rs_hora_liquido`, `veredito_km`, `veredito_hora`.
  - `rs_km_*` é `None` com 0 km (a tela mostra "—"). Vereditos: `"atingiu"`, `"abaixo"` ou `None` (não mostrar).
- `calculos.avaliar_corrida(valor, km, perfil) -> ResultadoCorrida` com `combustivel`, `manutencao`, `liquido`, `rs_km_liquido`, `veredito_km`.
- `validacao.validar_item(nome, custo, km_intervalo) -> ItemManutencao`: recebe os textos do formulário de um item de manutenção.
- `manutencao.ItemManutencao(nome, custo, km_intervalo)`, `manutencao.custo_do_item(item)` (R$ por km de um item, para mostrar ao lado dele) e `manutencao.custo_por_km(itens)` (soma).
- `manutencao.itens_exemplo(tipo) -> list[ItemManutencao]`: lista pronta para `"moto"` ou `"carro"` (CA7.2); mostrar quando `listar_itens_manutencao` vier vazio, com o aviso "exemplo: confira no manual e na sua oficina".
- `calculos.conferir_corridas(turno, corridas) -> list[str]`: `turno` é o `ResultadoTurno`; `corridas` é uma lista de pares `(valor, km)`; devolve os textos de aviso prontos.
- `calculos.formatar_reais(valor) -> str`: `R$ 1.234,56` ou `−R$ 4,50`. Use nas telas para todo valor em dinheiro.
- Erros de regra (`ValueError`) já vêm com a mensagem pronta para mostrar na tela.
- `validacao.para_horario(texto, campo) -> time`: converte o "18:30" do campo de horário.
- `validacao.para_data(texto, campo) -> date`: aceita "2026-12-11" (campo de data) e "11/12/2026" (digitado).
- Log: `contas` e `repositorio` já registram conta criada, login com falha (e-mail mascarado) e turno fechado. O `app.py` deve ligar o log (`logging.basicConfig(level=logging.INFO)`) e registrar erros inesperados com stack trace (`log.exception`), como pede o design.
- `contas.criar_conta(conn, email, senha, nome, telefone="", tipo_veiculo=None) -> int` (a tela de cadastro sempre manda o tipo; revisão D17) e `contas.autenticar(conn, email, senha) -> int | None`. Nome e telefone nunca vão para o log.
- `repositorio.obter_usuario(conn, usuario_id)`: linha com `id`, `email`, `nome`, `telefone` (sem o hash), ou `None`.
- `repositorio.conectar(caminho="fechaturno.db")`: abre o SQLite e cria as tabelas; nos testes use a fixture `conn` de `tests/conftest.py` (banco em memória).
- `repositorio.obter_perfil(conn, usuario_id) -> Perfil | None` (None: mandar para a tela de perfil, CA3.7) e `repositorio.salvar_perfil(conn, usuario_id, perfil, veiculo=None)`: com `veiculo`, grava perfil e veículo juntos; sem ele, mantém o veículo que já tinha.
- `repositorio.obter_veiculo(conn, usuario_id) -> Veiculo | None` (None: ainda não escolheu o tipo).
- `repositorio.itens_para_editar(conn, usuario_id) -> (itens, e_exemplo)`: os itens salvos (`e_exemplo=False`) ou, sem nenhum, a lista pronta do tipo do veículo do perfil, moto se não escolheu (`e_exemplo=True`, CA2.7). É o que a tela de manutenção deve usar.
- `repositorio.salvar_turno(conn, usuario_id, data, ganho, km_inicial, km_final, inicio, fim, perfil) -> int`: valida antes de gravar; erro = nada salvo.
- `repositorio.obter_turno(conn, usuario_id, turno_id) -> TurnoSalvo | None` (None: mostrar "Turno não encontrado", CA6.3).
- `repositorio.listar_turnos(conn, usuario_id) -> list[TurnoSalvo]`: do mais recente ao mais antigo; lista vazia = "Nenhum turno fechado ainda".
- `repositorio.adicionar_corrida(conn, usuario_id, turno_id, valor, km) -> int`.
- `repositorio.listar_itens_manutencao(conn, usuario_id) -> list[ItemManutencao]` e `repositorio.salvar_itens_manutencao(conn, usuario_id, itens)`: a tela manda a lista inteira, que substitui a anterior.
- `TurnoSalvo`: `id`, `data`, `inicio`, `fim`, `perfil`, `resultado` (ResultadoTurno), `corridas` (lista de `CorridaSalva` com `id`, `valor`, `km`, `resultado`) e `avisos` (lista de textos prontos).
- Todas as funções de `repositorio` com `usuario_id` só enxergam dados desse usuário.
- Se o front precisar de uma função do back que ainda não existe, use um dublê no teste com esse mesmo formato.
- App (`app.py`): `criar_app(conn, secret_key=None)` exige a chave (parâmetro ou variável de ambiente `SECRET_KEY`); sem ela levanta `RuntimeError`. Toda página logada recebe `ola` ("Olá, Gustavo · Moto · Crosser 150") pelo `context_processor`. `/como-usar` é pública, como `/entrar` e `/criar-conta`.
- O guia de consumo (CA2.5) na tela do combustível (`perfil_secao.html`, D25) precisa ter `id="guia-consumo"`: a página "Como usar" aponta para `/perfil/combustivel#guia-consumo`.
- Visual (15/12, revisão D10 a D12): abas fixas embaixo (`<nav class="abas">`), "Como usar" no topo e "Sair" no perfil. Os ícones vêm de `templates/_icones.html` (`{% from "_icones.html" import icone %}` e depois `{{ icone("road") }}`), e a fonte Barlow fica em `static/fontes/`. A tela de fechar turno recebe `passos` ("Primeiros passos", ou `None` quando tudo foi feito), e o filtro `decimal_html` escreve os números dos medidores com ponto.
- Melhorias de 15/12 (revisão D16 a D22):
  - o veículo é da conta: `obter_veiculo` lê de `usuarios`, e `salvar_perfil(..., veiculo)` grava lá;
  - `aplicativos.GanhoApp(app, valor, corridas)`, `aplicativos.resumir(listas)`, `validacao.validar_ganhos_app(apps, valores, corridas)`, `validacao.validar_lista_apps(marcados, outro)`, `repositorio.salvar_turno(..., apps=[...])` (a soma precisa ser igual ao ganho), `TurnoSalvo.apps`, `repositorio.salvar_apps/obter_apps/resumo_por_app`;
  - `validacao.validar_periodos(textos)`, `validacao.PERIODOS`, `repositorio.salvar_periodos/obter_periodos` (horários-padrão em `PERIODOS_PADRAO`);
  - `ItemManutencao(..., marca="")` e `validar_item(nome, custo, km_intervalo, marca="")`;
  - filtro `reais_a_cada_100_km` no lugar de `reais_por_km`;
  - JavaScript só como extra (`static/fechar_turno.js`, `static/tutorial.js`); o tutorial lê `data-tour`, `data-tour-titulo`, `data-tour-texto`, `data-tour-proxima` e `data-tour-fim` nas telas.

## Como trabalhar

- Ordem das etapas: PRD e design → protótipo → spec → plano → implementação → revisão → README.
- Ao fim de cada etapa ou tarefa, PARE, mostre o resultado e espere aprovação.
- TDD: escreva o teste, mostre ele falhando, implemente o mínimo, mostre passando.
- Um commit por passo, em Conventional Commits: `test(calculos): ...`, depois `feat(calculos): ...`. Use também `fix`, `docs`, `refactor` e `chore`.
- Valores esperados nos testes são calculados à mão (como os exemplos do PRD), nunca com a função testada.
- Nunca afrouxe nem apague um teste para ele passar.
- Pare depois de 3 falhas seguidas no mesmo teste, ou diante de qualquer dúvida de escopo.
- Se algo não estiver definido no PRD ou no design, pergunte em vez de inventar, e anote a decisão para o `docs/revisao.md`.

## Código

- Simples e sem engenharia desnecessária. Dependências: só Flask e pytest (`requirements.txt`).
- Dinheiro sempre em `decimal.Decimal`, nunca `float`; arredondar para 2 casas (`ROUND_HALF_UP`) só no resultado.
- Nenhuma regra de negócio dentro das rotas: as rotas chamam `validacao`, `calculos`, `contas` e `repositorio`.
- SQL sempre com parâmetros (`?`). Senha só como hash (`werkzeug.security`). Nunca registrar senha em log.
- Nunca subir `.venv`, `.env`, `*.db`, senhas ou tokens.
- Rodar os testes com `python -m pytest -q` a partir da raiz do projeto.

## Fora do escopo (não implementar)

Aviso na tela durante a corrida (overlay), lembretes de manutenção, custos além de combustível e manutenção, manutenção por tempo, consumo ou manutenção sugeridos pelo modelo do veículo, regras de caminhoneiros, integração com iFood, Uber ou 99, recuperação de senha, login com Google, gráficos, exportação, app instalável, vários veículos por usuário.
