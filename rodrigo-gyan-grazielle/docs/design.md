# Design: Validador de fornecedores para homologação

> Mini design doc, para ler ao lado do PRD (`prd.md`) e do protótipo (`docs/prototipo/`). Implementado em Python 3.11+ com Flask.

## Contexto e escopo

Aplicação web local (ME.Valida) que recebe, por um formulário, um único CNPJ e um tipo de compra por consulta,
consulta a BrasilAPI e aplica as regras de homologação descritas no PRD.
Este documento define os componentes, o fluxo de dados, o layout das telas e
como as perguntas em aberto do PRD são resolvidas na implementação.

## Objetivos

- Regras de negócio como funções puras, testáveis sem rede e sem relógio real.
- Um único ponto de contato com a API, fácil de trocar por outro provedor ou por um dublê nos testes.
- Poucas dependências externas: Flask (com templates Jinja), um cliente HTTP (`requests`) e, para os testes, `pytest`. O TOML é lido com o `tomllib`, que já vem no Python 3.11. Sem banco de dados. Qualquer outra dependência só entra com decisão registrada neste design.

## Não objetivos

- Abstração genérica para vários provedores de dados ao mesmo tempo.
- Empacotamento e distribuição (instalador, gerenciador de pacotes).
- Desempenho além de uma consulta por validação.
- Publicação na internet, autenticação e uso por várias pessoas ao mesmo tempo.
- Framework de front-end (React, Vue): as páginas são HTML gerado no servidor, com um script pequeno só para o estado de carregamento.

## Design

**Componentes:**

| Componente | Responsabilidade |
|---|---|
| Interface web | Rota `GET /` mostra o formulário com os tipos lidos da configuração, ou o aviso de erro no arquivo com o formulário desativado. Rota `POST /validar` recebe CNPJ e tipo, confere campos vazios e tipo inexistente, chama o Validador e mostra o resultado na mesma página |
| Templates | `base.html` (layout, cabeçalho com a marca ME.Valida), `index.html` (formulário + área de resultado). Textos de motivos e causas vêm do Validador, sem reescrita na página. Um script pequeno em `index.html` mostra "Consultando a Receita Federal..." e desativa o botão Validar ao enviar o formulário (Critério 1.5). Estilo em `static/estilo.css`, com layout para desktop e para celular |
| CNPJ | Normaliza (só dígitos) e valida tamanho, sequência repetida e dígitos verificadores |
| Configuração | Lê `tipos_compra.toml` e devolve um mapa chave do tipo → nome de exibição e conjunto de CNAEs normalizados em 7 dígitos. Em erro, informa o detalhe (arquivo, linha e problema) |
| Cliente BrasilAPI | `buscar_empresa(cnpj) → Empresa`; traduz HTTP e JSON em objetos e erros do domínio |
| Regras | Uma função por regra: `(empresa, tipo, hoje) → avaliação`, em que o tipo traz o nome de exibição e os CNAEs aceitos. A avaliação traz um motivo de reprovação ou indica que a regra passou. A regra de ramo informa também qual CNAE casou (principal ou secundário) e usa o nome de exibição no motivo |
| Validador | Orquestra: valida CNPJ, busca empresa, confere se a data de abertura é consistente, roda **todas** as regras, monta o resultado |
| Modelos | `Empresa` (inclui a razão social), `Motivo`, `Resultado` (estruturas imutáveis; carrega o status, os motivos, a causa técnica no NÃO VERIFICADO e o CNAE que atendeu ao ramo no APTO) e `Status` (APTO, INAPTO, NÃO VERIFICADO) |

**Fluxo:**

```
Navegador → GET /
               ├─ arquivo de configuração ausente ou inválido → aviso + formulário desativado
               └─ formulário (tipos lidos do tipos_compra.toml)
          → POST /validar
               ├─ campo vazio ─────────────────→ mensagem abaixo do campo, sem rede
               ├─ tipo inexistente ────────────→ "Tipo de compra inválido" abaixo do campo, sem rede
               ├─ CNPJ inválido ───────────────→ INAPTO, sem rede
          → Cliente BrasilAPI
               ├─ 404 confirmando CNPJ inexistente → INAPTO
               └─ qualquer outra falha ───────────→ NÃO VERIFICADO
          → Validador: data de abertura no futuro → NÃO VERIFICADO
          → Regras (todas) → APTO ou INAPTO com lista de motivos
          → página com o resultado abaixo do formulário
```

**Tratamento de falhas da API:** só um 404 cujo corpo confirma que o CNPJ não
existe vira INAPTO. O formato exato desse corpo será conferido em consultas
reais, como pede a pergunta em aberto do PRD. Todas as outras falhas viram
NÃO VERIFICADO, com a causa técnica: 404 sem essa confirmação, outros 4xx,
5xx, 429, timeout, falha de rede ou DNS, erro de certificado TLS, corpo que
não é JSON válido e JSON incompleto. A data de abertura no futuro é conferida
pelo Validador, e não pelo cliente, porque só ele conhece a data de hoje. Esse
NÃO VERIFICADO tem prioridade sobre INAPTO: nesse caso nenhuma regra é aplicada.

**Contrato com a BrasilAPI** (`GET https://brasilapi.com.br/api/cnpj/v1/{cnpj}`):
`descricao_situacao_cadastral` → situação; `data_inicio_atividade` (ISO) →
data de abertura; `razao_social` → razão social; `cnae_fiscal` + `cnaes_secundarios[].codigo` → conjunto de
CNAEs. Códigos `0` (sem secundários) são descartados. Qualquer campo ausente
ou mal formatado, inclusive a razão social vazia, gera um erro de "dados
incompletos", que vira NÃO VERIFICADO.

**Uso e configuração:**

```
flask --app validador.web run
```

e abrir `http://127.0.0.1:5000` no navegador.

A ferramenta procura `tipos_compra.toml` no diretório atual; outro caminho pode
ser passado pela variável de ambiente `TIPOS_COMPRA_CONFIG`. Cada tipo tem um
nome de exibição e a lista de CNAEs:

```toml
[material_escritorio]
nome = "Material de escritório"
cnaes = ["4761-0/03", "4647-8/01"]
```

Se o arquivo está ausente ou inválido, a página mostra o aviso "Não foi
possível ler o arquivo de configuração" com o detalhe (ex.: "tipos_compra.toml,
linha 12: valor sem aspas em cnaes. Corrija o arquivo e recarregue a página.
Nenhuma consulta será feita até lá."), o formulário aparece desativado e a área
de resultado diz "Validação indisponível até o arquivo ser corrigido."

A URL consultada, o status HTTP e o tempo de resposta vão para o log do
servidor (o terminal onde o Flask roda), nunca para a página.

**Layout da página** (referência: protótipo em `docs/prototipo/`):

- Cabeçalho com a marca ME.Valida e, no desktop, o texto "Homologação de fornecedores".
- Faixa azul com o título "Validar fornecedor" e o texto "Informe o CNPJ e o tipo de compra. A consulta usa dados públicos da Receita Federal."
- Formulário: campo CNPJ (exemplo no campo: `00.000.000/0000-00`), lista "Tipo de compra" (texto inicial: "Escolha um tipo") e botão Validar. A lista mostra só o nome de exibição de cada tipo, sem os CNAEs (alternativa A, decidida no PRD).
- Área de resultado abaixo do formulário. Antes da primeira validação: "O resultado aparece aqui: APTO, INAPTO ou NÃO VERIFICADO, com os motivos."
- Identidade visual: fonte Poppins, azul `#0B0A94`, verde-limão `#C4E54C` e botão Validar em ciano `#06BFE0`.
- Desktop: CNPJ, tipo e botão lado a lado; dados do resultado em duas colunas (rótulo e valor). Celular: tudo em uma coluna.
- Textos longos, como uma razão social extensa ou um motivo comprido, quebram linha dentro do cartão e nunca saem da tela nem são cortados, inclusive no celular.

**Layout do resultado:**

- Cartão com uma faixa de status no topo: ícone, o texto APTO, INAPTO ou NÃO VERIFICADO e um resumo. Cor de apoio: verde, vermelho e cinza. A cor nunca é a única indicação; o texto sempre aparece.
- APTO (✓, verde): resumo "Pode seguir com a homologação."; linhas "Razão social", "CNPJ" (formatado), "Tipo de compra" (nome de exibição) e "Ramo atendido por", com "CNAE principal 4761-0/03" ou "CNAE secundário 4647-8/01". Mesmo que a empresa tenha muitos CNAEs secundários (ex.: 15), a tela mostra só essa linha, com o CNAE que atendeu ao ramo.
- INAPTO (✕, vermelho): resumo "N motivos — informe todos ao fornecedor." ou "1 motivo — informe ao fornecedor."; linhas "Razão social" (só quando conhecida), "CNPJ" e "Tipo de compra"; título "Motivos" e a lista numerada de motivos, com os mesmos textos do PRD. A lista tem de 1 a 3 itens: as regras não geram mais que três motivos (ver "Decisões" no PRD). No CNPJ inválido e no CNPJ não encontrado não há razão social; no CNPJ inválido, a linha "CNPJ" mostra os dígitos digitados, formatados quando são 14.
- NÃO VERIFICADO (?, cinza): resumo "O fornecedor não foi aprovado nem reprovado."; linhas "Causa", "CNPJ" e "Tipo de compra", sem razão social; botão Tentar novamente, que repete a mesma consulta. Causas usadas (textos exatos do PRD, Critérios 4.1 a 4.5):
  - "Tempo limite atingido: a Receita Federal não respondeu em 10 segundos.";
  - "Limite de consultas à Receita Federal atingido. Aguarde alguns minutos.";
  - "A Receita Federal não respondeu corretamente (erro <código>). Tente novamente.";
  - "Não foi possível conectar à Receita Federal. Verifique a conexão e tente novamente.";
  - "A resposta da Receita Federal não pôde ser lida.";
  - para dado faltando, "A resposta da Receita Federal veio sem <informação>." (ex.: "sem a data de abertura");
  - "Data de abertura inconsistente: a Receita Federal informou uma data posterior à consulta.".
- Consultando: cartão com um ícone girando e "Consultando a Receita Federal..."; o botão Validar fica desativado.
- Campo vazio ou tipo inválido: mensagem em vermelho abaixo do campo, com a borda do campo em vermelho; o resultado anterior some e a área de resultado diz "Nenhuma consulta foi feita. Corrija os campos acima."

O protótipo é só uma referência visual e interativa, com dados fictícios: não
faz consultas reais e seu código não é reaproveitado na aplicação. A barra
superior do protótipo (botões de formato, alternativa da lista, que mantém a B
só como registro da comparação, e arquivo de configuração), a moldura de navegador e de celular e o painel "Roteiro de
teste" servem só para navegar pelos estados e não fazem parte da aplicação.
A aplicação continua servida só em `127.0.0.1`; o formato celular do protótipo
mostra como a página responsiva fica em telas estreitas.

**Testabilidade:** o validador recebe por injeção de dependência a função
que busca a empresa e a data de hoje, com padrão para a implementação real
e o relógio do sistema, lido no fuso America/Sao_Paulo (horário de Brasília)
e não no fuso da máquina, para que a contagem dos 180 dias não mude conforme
onde a ferramenta roda. Os testes passam um dublê e uma data fixa. O
cliente HTTP é testado à parte com respostas HTTP simuladas. As rotas são
testadas com o cliente de teste do Flask, injetando o mesmo dublê da busca de
empresa e a mesma data fixa. Nenhum teste abre navegador nem chama a API real.

**Decisões que respondem às perguntas em aberto do PRD** (já refletidas no PRD):

- API: BrasilAPI. Timeout de 10 s e **sem** nova tentativa automática no MVP.
- Configuração em **TOML**. Exemplo: `[material_escritorio]` com `nome = "Material de escritório"` e `cnaes = ["4761-0/03", "4647-8/01"]`.
- Data de abertura no futuro: NÃO VERIFICADO (dado inconsistente da fonte), conferido pelo Validador antes das regras.
- Lista de tipos de compra: alternativa A (só o nome), escolhida no teste de clique. A alternativa B (nome + CNAEs) fica descartada no MVP: as opções ficam longas e são cortadas no celular. Os CNAEs aparecem no resultado APTO e no arquivo de configuração.
- Interface: Flask com templates Jinja, servida só em `127.0.0.1`, com layout responsivo para desktop e celular. A página responde HTTP 200 com o resultado ou com as mensagens dos campos (campo vazio e tipo inválido). Formulário malformado (sem os campos esperados na requisição) responde HTTP 400.
- Stack: Python 3.11 ou mais novo, Flask com templates Jinja, `requests` e `pytest`, sem framework de front-end e sem banco de dados.
- Dependência `tzdata`: no Windows, o `zoneinfo` não traz a base de fusos e `ZoneInfo("America/Sao_Paulo")` falha sem esse pacote. Como o trio usa Windows, ele entra no `requirements.txt`. Um `conftest.py` vazio na raiz faz `pytest -q` encontrar o pacote `validador` sem precisar de `python -m pytest`.
- Ordem de construção: uma funcionalidade por vez, na ordem das specs: SPEC-001 (consulta à Receita Federal), SPEC-002 (validação do fornecedor) e SPEC-003 (interface web).

## Alternativas consideradas

- **ReceitaWS como provedor:** também gratuita e com campos parecidos, mas limita a 3 consultas por minuto e devolve HTTP 200 com `"status": "ERROR"` em falhas, o que complica distinguir 404 de erro técnico. Fica como substituta, trocando só o cliente da API.
- **Base pública da Receita baixada localmente (dados abertos do CNPJ):** sem dependência de rede nem limite de consultas, mas são dezenas de GB, atualizados mensalmente, e exigem uma etapa de importação. É desproporcional para uma ferramenta de consulta unitária.
- **Configuração em JSON em vez de TOML:** tem leitor nativo em praticamente toda linguagem, mas não aceita comentários (úteis para explicar cada CNAE) e é menos amigável para edição manual.
- **Regras com parada na primeira falha:** código mais simples, mas contraria a decisão do PRD de listar todos os motivos. A lista de funções independentes custa pouco a mais.
- **Manter a linha de comando:** mais simples de construir e testar, mas a área de compras pediu telas. Fica registrado como a primeira versão do projeto.
- **Streamlit:** cria telas com poucas linhas, mas é difícil de testar com pytest e controla pouco o layout dos estados de erro.
- **React ou outro framework de front-end:** mais flexível, mas exige um segundo projeto (JavaScript, build, testes à parte), desproporcional para uma tela com um formulário.

## Preocupações transversais

- **Segurança:** a URL só é montada depois que o CNPJ foi reduzido a 14 dígitos validados, o que impede injeção de caminho ou parâmetros. Usa só HTTPS com verificação de certificado ativada. Não há segredos nem chaves. O arquivo de configuração é só lido como dados, nunca interpretado como código. O servidor escuta só em `127.0.0.1`, então não fica acessível por outros computadores da rede. A razão social e os demais textos vindos da API são sempre escapados no HTML (o Jinja já faz isso por padrão), para impedir que um texto da API rode como código na página. O modo de depuração do Flask fica desligado fora do desenvolvimento.
- **Privacidade:** os dados são públicos, mas a resposta da API inclui o quadro societário (nomes de sócios). A ferramenta não exibe, não registra em log e não grava esses campos, e não persiste nenhuma consulta. O `User-Agent` é genérico, sem dados de quem consulta.
- **Observabilidade:** o log do servidor recebe a URL consultada, o status HTTP e o tempo de resposta, nunca o corpo da resposta. Todo resultado NÃO VERIFICADO inclui a causa técnica (tempo limite, falha de rede, status HTTP, informação faltando ou data de abertura inconsistente), para que a pessoa possa relatar o problema.
