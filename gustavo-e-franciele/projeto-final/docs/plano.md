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

## Front-end (Franciele)

Os testes de tela ficam em `tests/test_rotas.py`, usando o cliente de teste do Flask com o banco em memória (fixture `conn` de `tests/conftest.py`). As funções a chamar estão na seção "Contrato" do `CLAUDE.md`.

| # | Tarefa | Critérios | Usa do back-end | Estado |
|---|---|---|---|---|
| F0 | Protótipo das telas em `docs/prototipo/` (aula 4): fluxo principal e estados de erro | J1 a J4 do `spec.md` | — | ⏳ |
| F1 | App Flask (`create_app` recebendo o caminho do banco), layout base para celular, `SECRET_KEY` por variável de ambiente, log ligado | design | `repositorio.conectar` | ⏳ |
| F2 | Telas de criar conta e entrar, com as mensagens de erro | CA1.1, CA1.3, CA1.4 | `contas.criar_conta`, `contas.autenticar` | ⏳ |
| F3 | Proteger páginas e sair | CA1.5 | sessão com `usuario_id` | ⏳ |
| F4 | Tela de perfil do veículo | CA2.1, CA2.2, CA2.4 | `validar_perfil`, `salvar_perfil`, `obter_perfil` | ⏳ |
| F5 | Guia "Não sei quanto meu veículo faz por litro" | CA2.5 | — | ⏳ |
| F6 | Tela de manutenção: escolher moto ou carro, editar e salvar a lista | CA7.2, CA7.3 | `itens_exemplo`, `validar_item`, `listar_itens_manutencao`, `salvar_itens_manutencao`, `custo_do_item` | ⏳ |
| F7 | Tela de fechar turno, com os erros de cada campo | CA3.3, CA3.4, CA3.7, CA3.8 | `para_decimal`, `para_horario`, `obter_perfil`, `salvar_turno` | ⏳ |
| F8 | Tela de resultado: bruto e líquido lado a lado, combustível, manutenção, vereditos, "—" com 0 km | CA3.5, CA4.5, CA7.4 | `obter_turno`, `formatar_reais` | ⏳ |
| F9 | Lançar corridas no turno e mostrar os avisos | CA5.2 a CA5.4 | `adicionar_corrida`, `obter_turno` | ⏳ |
| F10 | Histórico e "Turno não encontrado" | CA6.1, CA6.3, CA6.4 | `listar_turnos`, `obter_turno` | ⏳ |
| F11 | Registrar erros inesperados com stack trace | design: observabilidade | `logging` (`log.exception`) | ⏳ |

**Ordem sugerida:** F0 → F1 → F2 → F3 → F4 → F7 → F8 já entregam a jornada principal (J2) funcionando. Depois F6, F5, F9, F10 e F11.

## Documentação e entrega (a dupla)

| # | Tarefa | Estado |
|---|---|---|
| D1 | `docs/prd.md` e `docs/design.md` (aula 3, com manutenção e guia de consumo) | ✅ |
| D2 | `docs/spec.md` com jornadas e tabela critério → teste | ✅ (falta preencher os testes de tela) |
| D3 | `docs/plano.md` (este arquivo) | ✅ |
| D4 | `docs/revisao.md`: decisões do back-end | ✅ (falta a parte do front-end e a saída final do pytest) |
| D5 | `README.md` nas quatro formas do Diátaxis (tutorial, guia, referência, explicação) | ⏳ depois das telas |
| D6 | Checklist de entrega do laboratório e ensaio da apresentação com `pytest` ao vivo | ⏳ antes de 18/12 |
