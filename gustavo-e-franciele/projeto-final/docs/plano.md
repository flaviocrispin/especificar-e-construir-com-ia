# Plano de implementação

> **Rascunho** da Pessoa A, para combinar com a Pessoa B. A parte de B é uma sugestão, e
> a ordem e os detalhes são dela.
> Base: `docs/spec.md`, `docs/design.md` e `docs/exemplos.md`.

## 1. Antes de começar: decisões que bloqueiam

Estes pontos do design mudam o código de A. Precisam do "de acordo" de B **antes** do passo A1:

| Ponto | Proposta | Por que bloqueia |
|---|---|---|
| Tipo do preço | String no JSON (`"12.50"`) e `Decimal` no código | Muda o formato de `preco_no_salvamento` no arquivo |
| Parâmetro `pasta` | Opcional, só com nome (keyword-only), com padrão `Path("dados/carrinhos")`, em `salvar_carrinho` e `abrir_carrinho` | Muda a assinatura combinada, e todos os testes de A dependem dele |

Não bloqueiam A, mas B precisa decidir antes dos passos dela:
- P10, o carrinho expirado ser ignorado;
- a mensagem "Nenhum carrinho salvo.";
- o `ValueError` em `abrir_carrinho` para ID inválido;
- a descrição de um item que saiu do catálogo.

## 2. Regras para todos os passos

- **Ciclo TDD:**
  1. escrever o teste;
  2. rodar `pytest` e **mostrar a falha**;
  3. commit `test(carrinho): ...`;
  4. implementar o mínimo para passar;
  5. rodar `pytest` e **mostrar tudo passando**;
  6. commit `feat(carrinho): ...`.
- **Refatoração**, quando houver, vai num commit `refactor(carrinho): ...` separado, com a suíte verde antes e depois.
- **Valores esperados** são escritos à mão no teste, a partir de `docs/exemplos.md`.
- **Falhas seguidas:** depois de 3 falhas seguidas no mesmo teste, paro e aviso.
- **Teste que passa de primeira:** alguns testes de fronteira provavelmente passam assim que são escritos (marcados com ⚠ nas tabelas). Proposta: registrar isso no commit e fazer uma **verificação por mutação**, sem commit. Altero de propósito a linha que o teste protege (por exemplo, trocar `<` por `<=`), mostro o teste falhando e desfaço a alteração. Assim fica provado que o teste pega o erro. **[Aprovar]**

## 3. Passo 0: estrutura (Pessoa A)

Commit `chore: cria estrutura do pacote e configuração do pytest`, com:
- `carrinho/__init__.py`, `carrinho/salvar.py`, `carrinho/recuperar.py` e `carrinho/cli.py`, vazios;
- `carrinho/__main__.py`, que chama `cli.main`;
- `pyproject.toml` só com `[tool.pytest.ini_options]`, onde `testpaths = ["tests"]` e `pythonpath = ["."]`;
- `.gitignore` com `dados/carrinhos/`, `__pycache__/` e `.pytest_cache/`;
- `tests/conftest.py` só com a fixture `agora`, que vale `2026-12-09 14:30 -03:00`.

Cada pessoa põe as próprias fixtures no seu arquivo de teste, para evitar conflito no `conftest.py`.

## 4. Passos da Pessoa A: `salvar` (branch `pessoa-a`)

Fixture local de `test_salvar.py`: `itens_ana`, os três itens do exemplo 1.

| Passo | Critério | Teste | Implementação mínima |
|---|---|---|---|
| A1 | 1.1 | `test_salvar_cria_arquivo_com_campos_combinados` | `Resultado` e escrita direta de `C1.json` com os campos combinados |
| A2 | 1.1 | `test_salvar_mostra_confirmacao_com_validade` | Mensagem com N itens e validade `16/12/2026 14:30` |
| A3 | 4.1 | `test_quantidade_abaixo_do_minimo_nao_salva` | Checagem `quantidade < quantidade_minima` antes de gravar |
| A4 | 4.2 | `test_mensagem_lista_cada_item_abaixo_do_minimo` | Uma linha por item, como no exemplo 6 |
| A5 ⚠ | 4.3 | `test_quantidade_igual_ao_minimo_e_aceita` | Nenhuma, se A3 usou `<`. Verificação por mutação: `<=` |
| A6 | 1.5 | `test_salvar_carrinho_vazio_e_recusado` | Checagem de `itens == []` |
| A7 ⚠ | 1.5 | `test_salvar_vazio_nao_altera_carrinho_existente` | Nenhuma. Verificação por mutação: gravar antes de checar |
| A8 | P12 | `test_salvar_recusa_comprador_id_invalido` | `re.fullmatch`, testado com `../C1`, `C 1`, `C1/x` e `""` (parametrize) |
| A9 | 3.1 | `test_falha_de_gravacao_retorna_erro_e_itens_intactos` | `try/except OSError`, com `pasta` apontando para um arquivo comum |
| A10 | 3.1 | `test_falha_de_gravacao_preserva_carrinho_anterior` | Escrita em `.tmp` + `os.replace` e remoção do `.tmp` (o teste faz o `os.replace` falhar com `monkeypatch`) |
| A11 | CLI | `test_cli_salvar_codigo_de_saida` | `main(argv)` com o subcomando `salvar`: lê o arquivo, imprime e devolve 0 ou 1 |
| A12 | P11 | `test_cli_salvar_arquivo_de_carrinho_invalido` | Captura `OSError` e `json.JSONDecodeError` ao ler o arquivo |

Em A1, a implementação mínima grava com `write_text` direto, sem `.tmp`. Por isso A10 começa
falhando de verdade.

No total são 12 passos, com cerca de 24 commits.

## 5. Passos da Pessoa B: `abrir` (branch `pessoa-b`, sugestão)

Os testes de B gravam o JSON direto em `tmp_path`, sem depender de `salvar.py`. O catálogo é
uma fixture local, um dicionário igual ao da seção 3.3 do design.

| Passo | Critério | Teste |
|---|---|---|
| B1 | 1.2 | `test_abrir_dentro_do_prazo_traz_mesmos_itens` |
| B2 ⚠ | 1.2 | `test_abrir_no_limite_exato_de_7_dias` |
| B3 | 1.4 | `test_abrir_apos_7_dias_retorna_vazio_com_aviso` |
| B4 ⚠ | 1.3 | `test_abrir_le_somente_do_arquivo_salvo` |
| B5 | 2.1 | `test_item_sem_estoque_marcado_indisponivel_sem_remover` |
| B6 | 2.1 | `test_item_fora_do_catalogo_marcado_indisponivel` |
| B7 ⚠ | 2.1 | `test_estoque_parcial_continua_disponivel` |
| B8 | 2.2 | `test_total_exclui_itens_indisponiveis` |
| B9 | 2.3 | `test_preco_alterado_mostra_atual_e_anterior` |
| B10 | P12 | `test_abrir_recusa_comprador_id_invalido` |
| B11 | CLI | `test_cli_abrir_exibe_carrinho` |
| B12 | P11 | `test_cli_abrir_catalogo_invalido` |

## 6. Integração e conflitos

- **`cli.py` é compartilhado.** A cria em A11 o `main` com `argparse` e o subcomando `salvar`, chamando uma função `_cmd_salvar`. B acrescenta só o subcomando `abrir` e a função `_cmd_abrir`. A regra de importar `salvar` ou `abrir` fica cada uma no bloco do seu subcomando.
- **Ordem dos PRs:** primeiro o de A (passo 0, `salvar` e CLI base). B faz rebase do branch `pessoa-b` sobre `main` antes do PR dela. Ninguém faz merge do próprio PR.
- **Teste de ponta a ponta,** depois dos dois merges: `test_cli_salvar_e_abrir_ponta_a_ponta`, que reproduz os exemplos 1 e 3. **[Aprovar]**: ele não está na tabela da spec, e a proposta é que A o escreva na etapa de revisão.
- **Revisão cruzada:** A revisa o PR de B, e B revisa o PR de A, de acordo com as tabelas da spec.

## 7. Definição de pronto

- [ ] Todos os testes da tabela critério → teste existem e passam (`pytest` verde).
- [ ] Os exemplos 1 a 9 de `docs/exemplos.md` foram reproduzidos à mão na CLI.
- [ ] Nada usa bibliotecas fora da padrão, além do `pytest`.
- [ ] Não há `logging` nem `print` de itens fora da saída dos comandos.
- [ ] O PR foi revisado e aprovado pela outra pessoa.
