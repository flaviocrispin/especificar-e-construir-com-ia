# ME.Valida

Valida um fornecedor para homologação a partir do CNPJ e do tipo de compra, com dados públicos da Receita Federal. O resultado é **APTO**, **INAPTO** (com todos os motivos) ou **NÃO VERIFICADO** (com a causa).

Trio: Rodrigo, Gyan e Grazielle.

## Comece aqui (tutorial)

Precisa de Python 3.11 ou mais novo. Todos os comandos rodam dentro desta pasta (`rodrigo-gyan-grazielle/`).

1. Crie o ambiente virtual e instale as dependências:

   ```bash
   python -m venv .venv
   .venv\Scripts\activate        # Windows
   source .venv/bin/activate     # Linux ou macOS
   pip install -r requirements.txt
   ```

2. Abra a aplicação:

   ```bash
   flask --app validador.web run
   ```

3. Acesse `http://127.0.0.1:5000` no navegador.
4. Informe o CNPJ `00.117.351/0001-87`, escolha o tipo **Informática** e clique em **Validar**.
5. Veja o resultado: um cartão **INAPTO** com o motivo "Nenhum CNAE da empresa atende ao tipo de compra Informática". A empresa existe e está ativa, mas atua em desenvolvimento de software, que não está entre os ramos aceitos para Informática.

## Como fazer (guias)

- **Validar um fornecedor:** com a aplicação aberta, informe o CNPJ (com ou sem pontuação), escolha o tipo de compra e clique em **Validar**. Se o resultado for INAPTO, repasse ao fornecedor todos os motivos listados. Se for NÃO VERIFICADO, leia a causa e clique em **Tentar novamente**.
- **Rodar os testes:**

  ```bash
  pytest -q
  ```

  Os testes não acessam a internet: a Receita Federal é simulada por um dublê.
- **Incluir um tipo de compra:** acrescente uma tabela em `tipos_compra.toml` e recarregue a página, sem reiniciar a aplicação:

  ```toml
  [limpeza]
  nome = "Limpeza"
  cnaes = ["4649-4/08", "8121-4/00"]
  ```

- **Usar outro arquivo de tipos:** defina `TIPOS_COMPRA_CONFIG` antes de abrir a aplicação.

  ```bash
  set TIPOS_COMPRA_CONFIG=C:\caminho\tipos.toml      # Windows (cmd)
  export TIPOS_COMPRA_CONFIG=/caminho/tipos.toml     # Linux ou macOS
  ```

## Referência

### Comandos

| Comando | O que faz |
| :--- | :--- |
| `pip install -r requirements.txt` | Instala `flask`, `requests`, `pytest` e `tzdata` |
| `flask --app validador.web run` | Abre a aplicação em `http://127.0.0.1:5000` (só neste computador) |
| `pytest -q` | Roda todos os testes, sem acesso à internet |

### Rotas

| Rota | Método | Campos | Resposta |
| :--- | :--- | :--- | :--- |
| `/` | GET | nenhum | Página com o formulário |
| `/validar` | POST | `cnpj`, `tipo` (a chave do tipo, ex.: `informatica`) | Página com o resultado ou com as mensagens dos campos. Sem um dos campos, responde HTTP 400 |

### Variável de ambiente

| Variável | Descrição | Padrão |
| :--- | :--- | :--- |
| `TIPOS_COMPRA_CONFIG` | Caminho do arquivo de tipos de compra | `tipos_compra.toml`, na pasta onde a aplicação foi aberta |

### Arquivo de tipos de compra

Cada tabela é um tipo. A chave (ex.: `[informatica]`) é o valor enviado no campo `tipo`.

| Campo | Descrição |
| :--- | :--- |
| `nome` | Nome que aparece na lista da página |
| `cnaes` | CNAEs aceitos, entre aspas, com ou sem pontuação (7 dígitos) |

### Resultados

| Status | Quando | O que a página mostra |
| :--- | :--- | :--- |
| APTO | Nenhuma regra falhou | O CNAE que atendeu ao ramo (principal ou secundário) |
| INAPTO | CNPJ inválido, CNPJ não encontrado na Receita ou ao menos uma regra falhou | De 1 a 3 motivos, numerados |
| NÃO VERIFICADO | A consulta à Receita falhou ou a data de abertura veio no futuro | A causa e o botão **Tentar novamente** |

### Regras (aplicadas todas, nesta ordem)

| Regra | Passa quando | Motivo de reprovação |
| :--- | :--- | :--- |
| Situação cadastral | Situação `ATIVA` | `Situação cadastral: <SITUAÇÃO> (exigido: ATIVA)` |
| Tempo de abertura | 180 dias ou mais, no horário de Brasília | `Empresa aberta há <N> dias (mínimo: 180 dias)` |
| Ramo da compra | CNAE principal ou algum secundário está no tipo de compra | `Nenhum CNAE da empresa atende ao tipo de compra <nome>` |

### Causas de NÃO VERIFICADO

| Situação | Causa mostrada |
| :--- | :--- |
| Sem resposta em 10 segundos | `Tempo limite atingido: a Receita Federal não respondeu em 10 segundos.` |
| Sem conexão | `Não foi possível conectar à Receita Federal. Verifique a conexão e tente novamente.` |
| Excesso de consultas (HTTP 429) | `Limite de consultas à Receita Federal atingido. Aguarde alguns minutos.` |
| Outro erro HTTP | `A Receita Federal não respondeu corretamente (erro <código>). Tente novamente.` |
| Resposta que não é JSON | `A resposta da Receita Federal não pôde ser lida.` |
| Dado obrigatório ausente | `A resposta da Receita Federal veio sem <informação>.` |
| Data de abertura no futuro | `Data de abertura inconsistente: a Receita Federal informou uma data posterior à consulta.` |

## Por que funciona assim (explicação)

- [`docs/design.md`](docs/design.md): arquitetura, contrato com a BrasilAPI e alternativas consideradas (ReceitaWS, base local da Receita, JSON, Streamlit, React).
- [`docs/prd.md`](docs/prd.md): o problema da homologação manual e as decisões de produto, como listar todos os motivos e não só o primeiro.
- [`docs/constitution.md`](docs/constitution.md): os princípios do projeto, como "falha técnica nunca decide pelo fornecedor", que é a razão de existir o NÃO VERIFICADO.
- [`specs/`](specs/): uma spec por funcionalidade (001 consulta à Receita, 002 validação, 003 tela), cada uma com `plan.md` e `tasks.md`.
- [`docs/revisao.md`](docs/revisao.md): o que o trio aceitou, corrigiu e rejeitou do que a IA produziu, e as evidências dos testes.
