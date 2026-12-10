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
- `calculos.Perfil(consumo, preco_combustivel, minimo_km, meta_hora)`: `minimo_km` e `meta_hora` podem ser `None`.
- `calculos.fechar_turno(ganho, km_inicial, km_final, inicio, fim, perfil) -> ResultadoTurno`
- `calculos.avaliar_corrida(valor, km, perfil) -> ResultadoCorrida`
- `calculos.conferir_corridas(turno, corridas) -> list[str]` (textos de aviso)
- `contas.criar_conta(conn, email, senha) -> int` e `contas.autenticar(conn, email, senha) -> int | None`
- `repositorio`: funções de perfil, turnos e corridas sempre recebem `usuario_id` e só devolvem dados desse usuário.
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
