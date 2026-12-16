# Design — Fechamento de turno

Requisitos: [`prd.md`](prd.md). Este documento descreve **como** implementá-los e cita os critérios de aceite pelo identificador (ex.: CA3.2).

## Contexto e escopo

O FechaTurno é uma miniaplicação web nova, sem código anterior. O escopo deste design é a aplicação inteira do laboratório: páginas web simples que funcionam bem no celular, regras de cálculo, persistência dos dados e login. Tudo roda numa única máquina, com um único processo, para demonstração e testes.

## Objetivos

- Deixar **todo cálculo em funções puras** de Python, sem Flask, banco nem relógio, testáveis com pytest de forma rápida e direta.
- Garantir **exatidão ao centavo** (CA3.1, CA4.2): igual ao mínimo tem que dar "atingiu", sem erro de arredondamento.
- Manter as dependências no mínimo (Flask e pytest), para a dupla entender e explicar cada parte.
- Permitir que front-end e back-end sejam feitos em paralelo, cada um nos próprios arquivos, com as funções de `calculos`, `contas` e `repositorio` como contrato entre os dois.

## Não objetivos

- Suportar muitos usuários ao mesmo tempo ou publicar o app na internet.
- Depender do navegador para funcionar: as páginas são HTML gerado no servidor, com um único CSS. O JavaScript entrou só como extra e não calcula nada que seja salvo (alternativa 4, revisão D22).
- Recuperação de senha, e-mail de confirmação ou outros recursos de conta.
- Resolver as perguntas em aberto do PRD; onde o design depende delas, isso está indicado.

## Design

### Estrutura

```
fechaturno/
├── calculos.py      # funções puras, sem Flask nem banco (back-end)
├── manutencao.py    # custo por km dos itens e lista pronta de exemplo (back-end)
├── aplicativos.py   # ganho por aplicativo e comparação entre aplicativos (back-end, revisão D18)
├── validacao.py     # converte e valida números e horários do formulário (back-end)
├── contas.py        # criar conta e autenticar com hash de senha (back-end)
├── repositorio.py   # acesso ao SQLite: usuários, perfis, turnos e corridas (back-end)
├── app.py           # rotas Flask e sessão (front-end)
└── templates/       # entrar, criar conta, perfil, fechar turno, turno, histórico (front-end)
tests/               # um arquivo por assunto: regras (test_fechar_turno, test_vereditos, test_manutencao…), validação (test_validacao…), banco (test_repositorio_…), contas (test_contas) e telas (test_rotas, test_painel)
```

As rotas só recebem o formulário, chamam `validacao` e `calculos`, gravam via `repositorio` e mostram o resultado. Nenhuma regra de negócio fica na rota.

### Dinheiro e números

- Todos os valores usam `decimal.Decimal`, nunca `float`. `validacao.para_decimal("5,89")` aceita vírgula ou ponto (CA2.3) e levanta `ValueError` com o nome do campo quando o valor é inválido (CA2.2, CA3.8, CA5.5).
- O cálculo é feito com precisão total, e o arredondamento para 2 casas (`ROUND_HALF_UP`) acontece só na saída (premissa 5).
- O veredito compara os valores **já arredondados**, com `>=`, para que o que aparece na tela e o veredito nunca se contradigam (CA4.2).

### Cálculo (`calculos.py`)

```python
def duracao(inicio: time, fim: time) -> timedelta      # fim <= inicio soma 24h (CA3.2); igual é erro (CA3.3)
def fechar_turno(ganho, km_inicial, km_final, inicio, fim, perfil) -> ResultadoTurno
def avaliar_corrida(valor, km, perfil) -> ResultadoCorrida
def conferir_corridas(turno, corridas) -> list[str]     # avisos de CA5.3 e CA5.4
```

`ResultadoTurno` é um `dataclass(frozen=True)` com km, horas, combustível, líquido, R$/km e R$/hora (bruto e líquido) e os vereditos (`"atingiu"`, `"abaixo"` ou `None` quando não há meta ou o km é zero; CA3.5, CA4.4).

### Manutenção (H7)

- `manutencao.custo_por_km(itens)` soma "custo ÷ km entre trocas" de cada item, com precisão total (CA7.1). `manutencao.itens_exemplo(tipo)` devolve a lista pronta do CA7.2, uma para `"moto"` e outra para `"carro"`: a tela mostra esses itens enquanto o usuário não salvou os dele.
- O `Perfil` ganha `manutencao_km` (padrão zero). `repositorio.obter_perfil` preenche esse campo com a soma dos itens do usuário, então `fechar_turno` e `avaliar_corrida` só fazem `km × perfil.manutencao_km` (CA7.4, CA7.7). Sem itens, o resultado é o de antes (CA7.5), e os testes existentes continuam valendo.
- O custo de manutenção do turno e da corrida é arredondado a centavos como o combustível, e o líquido desconta os dois já arredondados.

### Persistência

SQLite pelo módulo `sqlite3` da biblioteca padrão, em um arquivo `fechaturno.db` (fora do Git). Tabelas: `usuarios` (id, email único, hash_senha), `perfis` (usuario_id, consumo, preco_combustivel, minimo_km, meta_hora), `turnos` (id, usuario_id, data, ganho, km_inicial, km_final, inicio, fim **e a cópia do perfil usado, com o custo de manutenção por km**, premissa 6, CA6.2 e CA7.6), `corridas` (id, turno_id, valor, km) e `manutencoes` (id, usuario_id, nome, custo, km_intervalo). Valores em dinheiro são gravados como texto (`"5.89"`) e lidos de volta como `Decimal`. Toda consulta de turno filtra por `usuario_id` da sessão (CA6.3). Os testes usam um banco em memória (`:memory:`).

### Dados acrescentados em 15/12 (revisões D17 a D20)

- `usuarios` ganhou `tipo_veiculo` e `apelido` (o veículo passou do perfil para a conta, para existir desde o cadastro), `apps` (aplicativos em que a pessoa trabalha) e `periodos` (horários de manhã, almoço, janta e madrugada).
- Tabela nova `turno_apps (turno_id, app, valor, corridas)`: quanto cada aplicativo pagou no turno. Se houver linhas, a soma é igual ao ganho do turno.
- `manutencoes` ganhou `marca`, só para anotar.
- Bancos antigos recebem as colunas novas ao abrir (`ALTER TABLE`), sem perder dados; quem tinha o veículo no perfil o leva para a conta.

### Login

A tabela `usuarios` guarda também `nome` e `telefone` (só dígitos, ou vazio) e, desde a revisão D17, `tipo_veiculo` (`moto`/`carro`) e `apelido`; colunas novas entram com `ALTER TABLE` quando faltam, para não perder bancos já criados. Senhas guardadas com `werkzeug.security.generate_password_hash` (o Werkzeug já vem com o Flask). Depois de entrar, a sessão do Flask guarda só o `usuario_id`. Um decorador `login_obrigatorio` protege as rotas (CA1.5).

## Alternativas consideradas

### 1. Onde guardar os dados: SQLite × um arquivo JSON por usuário

| | SQLite (escolhida) | JSON por usuário |
|---|---|---|
| Prós | Filtrar por usuário e ordenar por data é uma consulta; e-mail único garantido pelo banco (CA1.2); gravação atômica | Mais simples de ler e de depurar; era o plano original da dupla |
| Contras | Exige um pouco de SQL | Ordenar, buscar turno por id e checar e-mail repetido viram código nosso; risco de arquivo corrompido se duas gravações acontecerem juntas |

O login fez o JSON perder: com várias contas, o banco resolve de graça a unicidade e o isolamento.

### 2. Tipo numérico: `Decimal` × `float` × centavos em `int`

| | `Decimal` (escolhida) | `float` | `int` em centavos |
|---|---|---|---|
| Prós | Exato; mostra direto em reais; arredondamento explícito | Nativo e mais simples de escrever | Exato e rápido |
| Contras | Exige converter o que vem do formulário e do banco | `0.1 + 0.2 != 0.3`: o caso "igual ao mínimo" (CA4.2) pode falhar | Divisões (R$/km, litros) geram frações de centavo; converte o tempo todo |

### 3. Manutenção por km × por semana

Cobrar a manutenção como valor fixo por semana é o jeito que a pessoa pensa ("gasto R$ 120 por semana em óleo"), mas distorce o resultado: numa semana fraca o turno pagaria o mesmo desgaste de uma semana cheia. Por km, o custo acompanha o uso, e a conta vira uma multiplicação testável. O preço é pedir o intervalo em km, e o guia da tela ajuda a converter.

### 4. Onde calcular: servidor (Python) × navegador (JavaScript)

Calcular no navegador mostraria o resultado sem recarregar a página, mas duplicaria a regra em duas linguagens e tiraria o cálculo do alcance do pytest. Fica no servidor.

**Atualização de 15/12 (revisão D22):** o JavaScript entrou, mas só como extra, em dois arquivos do próprio app (`static/fechar_turno.js` e `static/tutorial.js`), carregados com `defer` e sem nada de fora. Ele não calcula nada que vá para o banco: preenche os horários do turno do dia, cria mais linhas de aplicativo, mostra a soma enquanto a pessoa digita e roda o tutorial guiado. Sem JavaScript, o app funciona igual, porque o servidor valida e soma tudo.

## Preocupações transversais

- **Segurança:** senhas só como hash; mensagem de login genérica (CA1.4); `SECRET_KEY` lida de variável de ambiente, com `.env` no `.gitignore`; cookie de sessão `HttpOnly` e `SameSite=Lax`; consultas SQL sempre com parâmetros (`?`), nunca montadas com texto; acesso a turno de outro usuário responde "não encontrado" em vez de "proibido", para não revelar que o turno existe (CA6.3). Proteção CSRF completa fica fora, por o app não ser publicado.
- **Privacidade:** o app guarda e-mail, nome, telefone (opcional) e números de trabalho. O telefone não tem uso no app; ele é opcional e guardado só com os dígitos, e nem ele nem o nome vão para o log. Não coleta localização, endereço, placa nem nome das plataformas. Dados de um usuário nunca aparecem para outro. O banco local não vai para o repositório.
- **Observabilidade:** `logging` da biblioteca padrão registra criação de conta, login com falha (sem a senha e sem o e-mail completo), turno fechado (id e usuário) e erros inesperados com stack trace. Erros de validação do usuário não viram log de erro. A saída do pytest é a principal evidência de funcionamento na apresentação.
