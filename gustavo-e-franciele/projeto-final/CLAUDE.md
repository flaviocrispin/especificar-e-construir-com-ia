# Regras do projeto FechaTurno (laboratório do Módulo 2, em dupla)

Miniaplicação web em Python (Flask) para quem trabalha dirigindo por aplicativo: fechar um turno e ver o resultado real (combustível, ganho líquido, R$/km, R$/hora e vereditos).
Requisitos: `docs/prd.md`. Design: `docs/design.md`. Enunciado do professor: laboratório da Aula 10.

## Quem faz o quê

- **Franciele (Pessoa A), front-end**, branch `pessoa-a`: `fechaturno/app.py` (rotas e sessão), `fechaturno/templates/`, CSS, `tests/test_rotas.py` e o protótipo em `docs/prototipo/`.
- **Gustavo (Pessoa B), back-end**, branch `pessoa-b`: `fechaturno/validacao.py`, `fechaturno/calculos.py`, `fechaturno/contas.py`, `fechaturno/repositorio.py` e os testes de cada um.
- Pergunte para quem você está trabalhando antes de começar, e mexa só nos arquivos dessa pessoa.
- Nunca faça commit nem merge no `main`. Tudo chega ao `main` por pull request aprovado pela outra pessoa da dupla.

## Contrato entre front-end e back-end (não mudar sem avisar a outra pessoa)

- `validacao.para_decimal(texto, campo) -> Decimal`: aceita vírgula ou ponto; levanta `ValueError` com o nome do campo.
- `validacao.validar_perfil(consumo, preco_combustivel, minimo_km, meta_hora) -> Perfil`: recebe os textos do formulário; mínimo e meta em branco viram `None`.
- `calculos.Perfil(consumo, preco_combustivel, minimo_km, meta_hora)`: `minimo_km` e `meta_hora` podem ser `None`.
- `calculos.duracao(inicio, fim) -> timedelta`: `inicio` e `fim` são `datetime.time`.
- `calculos.fechar_turno(ganho, km_inicial, km_final, inicio, fim, perfil) -> ResultadoTurno`: números já em `Decimal`.
  - `ResultadoTurno`: `ganho`, `km`, `duracao`, `combustivel`, `liquido`, `rs_km_bruto`, `rs_km_liquido`, `rs_hora_bruto`, `rs_hora_liquido`, `veredito_km`, `veredito_hora`.
  - `rs_km_*` é `None` com 0 km (a tela mostra "—"). Vereditos: `"atingiu"`, `"abaixo"` ou `None` (não mostrar).
- `calculos.avaliar_corrida(valor, km, perfil) -> ResultadoCorrida` com `combustivel`, `liquido`, `rs_km_liquido`, `veredito_km`.
- `calculos.conferir_corridas(turno, corridas) -> list[str]`: `turno` é o `ResultadoTurno`; `corridas` é uma lista de pares `(valor, km)`; devolve os textos de aviso prontos.
- `calculos.formatar_reais(valor) -> str`: `R$ 1.234,56` ou `−R$ 4,50`. Use nas telas para todo valor em dinheiro.
- Erros de regra (`ValueError`) já vêm com a mensagem pronta para mostrar na tela.
- `contas.criar_conta(conn, email, senha) -> int` e `contas.autenticar(conn, email, senha) -> int | None`
- `repositorio.conectar(caminho="fechaturno.db")`: abre o SQLite e cria as tabelas; nos testes use a fixture `conn` de `tests/conftest.py` (banco em memória).
- `repositorio.obter_perfil(conn, usuario_id) -> Perfil | None` (None: mandar para a tela de perfil, CA3.7) e `repositorio.salvar_perfil(conn, usuario_id, perfil)`.
- `repositorio.salvar_turno(conn, usuario_id, data, ganho, km_inicial, km_final, inicio, fim, perfil) -> int`: valida antes de gravar; erro = nada salvo.
- `repositorio.obter_turno(conn, usuario_id, turno_id) -> TurnoSalvo | None` (None: mostrar "Turno não encontrado", CA6.3).
- `repositorio.listar_turnos(conn, usuario_id) -> list[TurnoSalvo]`: do mais recente ao mais antigo; lista vazia = "Nenhum turno fechado ainda".
- `repositorio.adicionar_corrida(conn, usuario_id, turno_id, valor, km) -> int`.
- `TurnoSalvo`: `id`, `data`, `inicio`, `fim`, `perfil`, `resultado` (ResultadoTurno), `corridas` (lista de `CorridaSalva` com `id`, `valor`, `km`, `resultado`) e `avisos` (lista de textos prontos).
- Todas as funções de `repositorio` com `usuario_id` só enxergam dados desse usuário.
- Se o front precisar de uma função do back que ainda não existe, use um dublê no teste com esse mesmo formato.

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

Aviso na tela durante a corrida (overlay), custos além do combustível, regras de caminhoneiros, integração com iFood, Uber ou 99, recuperação de senha, login com Google, gráficos, exportação, app instalável, vários veículos por usuário.
