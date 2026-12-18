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
