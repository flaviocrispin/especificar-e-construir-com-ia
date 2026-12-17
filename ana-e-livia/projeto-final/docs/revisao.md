# Revisão: Calculadora de Frete por Faixa de CEP e Peso

Decisões em que discordamos do agente (Claude Code) ou corrigimos o que ele
produziu, e a evidência de que os testes protegem as regras. Revisão feita em
17/12/2026, ao fechar os pontos do feedback do laboratório.

Cada item diz o que o agente propôs, o que fizemos e por quê.

## Rejeitado

### 1. Base de CEPs: o agente recomendou adiar, e decidimos validar só o formato

- **O que o agente propôs:** manter a base fictícia de CEPs dos testes e
  deixar a origem dos dados reais como pergunta em aberto no PRD (opção
  marcada como "Recomendado").
- **O que fizemos:** escolhemos validar só o formato do CEP (8 dígitos, com ou
  sem hífen). Um CEP com formato válido que nenhuma faixa cobre recebe "Não
  entregamos nessa região".
- **Por quê:** ninguém tinha definido de onde viria a base de CEPs nem quem a
  manteria. Ela também só detectava CEPs inexistentes, e não um CEP que existe
  mas foi digitado errado. Ver a decisão "CEP: só o formato é validado" no
  [prd.md](prd.md).
- **Onde está:**
  - o critério 4.7 do PRD e o CS-5.7 da spec;
  - a decisão 3 do [plano.md](plano.md);
  - as tarefas T38 e T39;
  - o teste `test_cs_5_7_so_o_formato_e_validado`.

### 2. Lock das escritas: o agente recomendou aceitar o limite, e decidimos torná-lo portável

- **O que o agente propôs:** manter o `fcntl.flock`, que só existe no Linux e
  no macOS, e usar o WSL no Windows (opção marcada como "Recomendado").
- **O que fizemos:** o lock passou a usar `fcntl.flock` no Linux e no macOS e
  `msvcrt.locking` no Windows, os dois da biblioteca padrão, numa única função
  (`_lock_exclusivo`, em `frete/repositorio.py`).
- **Por quê:** a Ana trabalha no Windows, onde a suíte não rodava. Antes da
  mudança, todos os testes paravam na importação do `fcntl`.
- **Onde está:**
  - a decisão 4 do plano;
  - a tarefa T40;
  - o teste `test_transacao_trava_as_outras_escritas`.

## Corrigido

### 4. O plano não batia com o código

- **O que o agente tinha escrito:** o [plano.md](plano.md), gerado pelo
  agente, pedia Python 3.11 e descrevia um cache como se já existisse.
- **O que fizemos:** conferimos cada ponto com o código e corrigimos:
  - o código usa `X | None` em tempo de execução, então o mínimo é o 3.10;
  - o cache não existe: o cálculo relê o arquivo a cada chamada, e o cache
    só entra se a medição da meta de 200 ms pedir.
- **Por quê:** o plano é a referência das tarefas, e um plano que descreve um
  código que não existe engana quem for implementar a próxima tarefa.

### 5. O teste do lock dependia do mecanismo que ele testava

- **O que o agente tinha escrito:** o teste chamava `fcntl.flock` direto
  para ver se o lock estava preso. No Windows, ele nem chegava a rodar.
- **O que fizemos:** o teste passou a abrir um segundo processo que tenta
  gravar. Ele confere que esse processo espera enquanto a transação está
  aberta e que só grava depois que ela fecha.
- **Por quê:** agora o teste vale em qualquer sistema e testa o
  comportamento (uma escrita por vez), e não a implementação.

### 6. Uma asserção perdida ao trocar o teste do CS-5.7

- **O que o agente fez:** na T38, ao dividir o teste antigo do CS-5.7 em dois,
  deixou a última asserção do teste antigo no fim do teste novo.
- **O que fizemos:** a suíte acusou o erro (`NameError: name 'erro' is not
  defined`), e a asserção voltou para `test_cs_5_7_cep_invalido`, onde ela
  confere a mensagem "Informe um CEP válido.".
- **Por quê:** sem a correção, o teste de formato inválido deixaria de
  conferir a mensagem.

### 7. O exemplo do README quebraria depois da T39

- **O que o agente fez:** a T39 removeu a `BaseCeps`, mas o exemplo de "Como
  usar" do README ainda a importava.
- **O que fizemos:** corrigimos o exemplo e o rodamos numa pasta temporária.
  Ele devolveu Econômico, 1590 centavos e 3 dias úteis.
- **Por quê:** o README é o que o professor e quem for usar o projeto
  executam primeiro.

## Aceito com ressalva

### 8. `tzdata` como dependência no Windows

- **O que o agente propôs:** instalar o pacote `tzdata` no Windows, porque lá
  o `zoneinfo` não encontra o fuso `America/Sao_Paulo`.
- **O que fizemos:** aceitamos e registramos como a única exceção ao princípio
  4 da constituição ("só a biblioteca padrão"). Está na decisão 6 do plano e
  na T41.
- **Ressalva:** a alternativa de um fuso fixo UTC-3 evitaria a dependência,
  mas deixaria as datas uma hora erradas se o horário de verão voltar.

### 9. Diferenças do lock entre os sistemas

- **O que aceitamos:** o `fcntl.flock` espera o lock pelo tempo que for
  preciso. Já o `msvcrt.locking` desiste depois de cerca de 10 segundos e
  levanta erro, sem gravar nada.
- **Ressalvas:**
  - a T40 foi testada só no Windows. No Linux e no macOS, o código é o
    mesmo `fcntl` de antes, mas não rodamos a suíte lá depois da mudança;
  - no Linux e no macOS, o teste novo do lock passa antes da mudança, então
    ali ele não teve a etapa "vermelha" do TDD.

### 10. Testes removidos

- **O que aceitamos:** a suíte passou de 163 para 155 testes.
- **Ressalva:** conferimos que os 8 testes removidos eram todos do
  `tests/test_ceps.py`, que testava a base de CEPs retirada pela T39 (4 casos
  de "CEP existe" e 4 de "CEP fora da base"). Nenhum teste de comportamento
  do cálculo foi perdido.

## Evidência

O código e os testes entraram num único commit (`4509436 feat: adiciona
testes`), então o histórico não mostra o teste antes do código. Por isso,
estragamos quatro regras de propósito, uma de cada vez, e rodamos a suíte
inteira em cada caso. Cada arquivo foi copiado antes e restaurado depois, e
conferido com `md5sum`.

Ambiente: Windows, Python 3.13.7, pytest 9.2.0, em 17/12/2026.

| # | Regra estragada | Mudança no código | Testes que falharam |
| --- | --- | --- | --- |
| 1 | Na sobreposição, vale a **cadastrada** por último (critério 4.8 do PRD) | `frete/calculo.py`: `max(candidatas, key=lambda f: f.prioridade)` virou `key=lambda f: f.seq` | `test_cs_3_5_edicao_nao_muda_qual_vale` e `test_cs_2_7_reajuste_nao_muda_qual_vale` |
| 2 | Faixa de peso "acima de X até Y, inclusive" | `frete/calculo.py`: `peso_ini_g < peso_g <= peso_fim_g` virou `peso_ini_g <= peso_g < peso_fim_g` | `test_cs_5_3_peso_no_limite_da_faixa` |
| 3 | Meio centavo arredonda para cima no reajuste | `frete/reajuste.py`: saiu o `+ 5000` de `(valor × (10000 + p) + 5000) // 10000` | os dois casos de meio centavo de `test_cs_2_1_percentual_arredonda_para_o_centavo` (R$ 0,05 com +10% e com −10%) |
| 4 | Uma escrita por vez | `frete/repositorio.py`: o lock virou um `yield` sem travar nada | `test_transacao_trava_as_outras_escritas` |

A mutação 1 volta à regra antiga do PRD ("vale a cadastrada **ou alterada**
por último"). O `test_cs_5_4_vale_a_cadastrada_por_ultimo` não a detecta,
porque num cadastro o `seq` e a `prioridade` são iguais. Quem protege a regra
são os testes de edição (CS-3.5) e de reajuste (CS-2.7).

Os valores esperados do teste de arredondamento foram calculados à mão:
5 centavos + 10% = 5,5, que arredonda para 6; 5 centavos − 10% = 4,5, que
arredonda para 5.

### Saída com cada regra estragada

```
===== 1 prioridade -> seq
$ python -m pytest -q --tb=no
................F....................................................... [ 46%]
..........F............................................................. [ 92%]
...........                                                              [100%]
=========================== short test summary info ===========================
FAILED tests/test_calculo.py::test_cs_3_5_edicao_nao_muda_qual_vale - Asserti...
FAILED tests/test_reajuste.py::test_cs_2_7_reajuste_nao_muda_qual_vale - Asse...
2 failed, 153 passed in 4.60s
===== 2 limite do peso
$ python -m pytest -q --tb=no
........F............................................................... [ 46%]
........................................................................ [ 92%]
...........                                                              [100%]
=========================== short test summary info ===========================
FAILED tests/test_calculo.py::test_cs_5_3_peso_no_limite_da_faixa - Assertion...
1 failed, 154 passed in 4.42s
===== 3 arredondamento
$ python -m pytest -q --tb=no
........................................................................ [ 46%]
..............F..F...................................................... [ 92%]
...........                                                              [100%]
=========================== short test summary info ===========================
FAILED tests/test_regra_reajuste.py::test_cs_2_1_percentual_arredonda_para_o_centavo[5-1000-6]
FAILED tests/test_regra_reajuste.py::test_cs_2_1_percentual_arredonda_para_o_centavo[5--1000-5]
2 failed, 153 passed in 4.49s
===== 4 lock desligado
$ python -m pytest -q --tb=no
........................................................................ [ 46%]
..................................F..................................... [ 92%]
...........                                                              [100%]
=========================== short test summary info ===========================
FAILED tests/test_repositorio.py::test_transacao_trava_as_outras_escritas - F...
1 failed, 154 passed in 3.42s
```

### Saída final, com o código restaurado

```
$ python -m pytest -q
........................................................................ [ 46%]
........................................................................ [ 92%]
...........                                                              [100%]
155 passed in 5.15s
```

Além das quatro mutações, as tarefas desta revisão seguiram o teste antes do
código:

| Tarefa | Teste | Falha antes da implementação |
| --- | --- | --- |
| T38 | `test_cs_5_7_so_o_formato_e_validado` | `ErroValidacao: cep: Informe um CEP válido.` para o CEP `15000-000` |
| T40 | `test_transacao_trava_as_outras_escritas` | `ModuleNotFoundError: No module named 'fcntl'` no Windows |
