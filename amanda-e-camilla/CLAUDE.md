# Desapega Aí — instruções para agentes e equipe

**Escopo do laboratório: somente a listagem de produtos.** O restante do MVP e toda a Fase 2 são visão futura. Não implemente nada deles, exceto como prévia visual, sem funcionamento, com os textos da seção "Textos da prévia visual".

Como a listagem funciona ([spec](docs/spec.md)):

- **"Achados" é a página principal de quem fez login:** todos os produtos disponíveis, do mais recente para o mais antigo, sem limite.
- **Filtro por categoria no botão "Filtros":** menu lateral só com o grupo "Tipo" (US11), uma categoria por vez, aplicada por "Aplicar filtros".
- **Sem login, não há listagem:** a página inicial e "Achados" levam para o login (INV-10). A vitrine pública "Achados da semana" é da Fase 2 (PRD).
- **Login simulado:** o login é de outra spec. No MVP, a aplicação considera a pessoa logada; `--sem-login` mostra o comportamento sem login.

## Leia antes de gerar código

Em caso de conflito, vale o documento que vem primeiro:

1. [Constituição](docs/constituicao.md): os cinco princípios.
2. [PRD_v1.0](docs/PRD.md): o que o produto faz e em qual fase.
3. [Spec da listagem](docs/spec.md): o quê e o porquê.
4. [Plano](docs/plano.md) e [tarefas](docs/task.md): como construir a listagem, inclusive a stack.
5. [TechDesign 1.0](docs/TechDesign.md): invariantes, padrões de código, testes, erros, logs, segurança e stack da visão.
6. [Protótipo do MVP](prototipo/html/desapega-ai-prototipo-mvp1.html): referência visual e de textos, igual à tela construída. A vitrine pública "Achados da semana" é da Fase 2 (PRD), saiu do protótipo em 17/12/2026 e NÃO DEVE ser implementada.

Se a Constituição contradisser o PRD_v1.0, o trabalho no ponto em conflito DEVE parar até que a equipe corrija um dos dois. Ninguém DEVE resolver o conflito por conta própria no código.

O PRD v2.1 e o protótipo completo (os dois só no histórico do git) NÃO DEVEM ser usados como fonte de escopo do MVP.

## Textos da prévia visual

A tela da listagem mostra partes de outras specs só como visual, sem funcionamento ([spec, seção 5.1](docs/spec.md)). Os textos abaixo são os únicos permitidos nessa prévia. Eles vêm dos protótipos e NÃO DEVEM ganhar comportamento sem a spec da funcionalidade. Texto novo na prévia DEVE entrar nesta lista antes de ir para o código. As tabelas também listam os textos da página que já funcionam (coluna "Funciona?"), para que a tela inteira fique num só lugar.

**Página "Achados", do protótipo do MVP (Fluxo 2):**

| Texto | Onde aparece | Funciona? |
|---|---|---|
| "Achados" | Menu do topo | Sim |
| "Favoritos" | Menu do topo | Não (US16) |
| "Menu da conta" e "Minha conta" | Botão do avatar e título do menu | O menu abre; os itens não |
| "Meus pedidos" e "Meus anúncios" | Itens do menu da conta | Não |
| "Achados", "Tudo o que está disponível" e "Os anúncios mais recentes aparecem primeiro." | Título da lista | Sim |
| "Busque por jaqueta, berço, livro…" e "Buscar" | Barra de busca | Não (US10) |
| "Filtros", "Tipo", "Tudo", "Limpar tudo", "1 resultado" ou "N resultados", "Aplicar filtros" e "Fechar filtros" | Botão "Filtros" e menu lateral | Sim, só o grupo "Tipo" (CS06, CS07 e CS09) |
| Etiqueta da categoria, "Tirar filtro …" e "Limpar filtros" | Acima da lista | Sim (CS08 e CS10) |
| "Nada por aqui com esses filtros" | Lista vazia com filtro | Sim (CS11) |
| "1 produto" ou "N produtos" | Acima da lista | Sim (CS05) |
| "Salvar nos favoritos" e "Tirar dos favoritos" | Rótulo do coração nos cards | Só muda na tela, nada é salvo (US16) |

**Página "Achados", do protótipo do MVP (Fluxo 2), US17 (no MVP desde 17/12/2026; a faixa veio do protótipo completo):**

| Texto | Onde aparece | Funciona? |
|---|---|---|
| "Imperdíveis pra você" e "Baixou o preço do que você salvou!" | Faixa amarela do topo | Mostra produtos que baixaram de preço, não só favoritos (US17) |
| "Ver todos os favoritos" | Link da faixa | Não |
| "Imperdíveis anteriores" e "Próximos imperdíveis" | Setas do carrossel | Sim, rolam a faixa |
| Selo de desconto ("-31%", ou "Baixou!" se não der para calcular) | Canto do card na faixa | Sim, calculado do preço anterior |

## Palavras normativas

- **DEVE / NÃO DEVE:** obrigatório. Violar impede a aprovação.
- **PREFERENCIALMENTE:** é a regra padrão. Desviar exige justificativa escrita.
- **PODE:** opcional.

## Processo

As seções abaixo mantêm a numeração do antigo Artigo 6 da Constituição. "Art. 6.2", por exemplo, é a seção 6.2 daqui.

### 6.1 Fluxo de uma funcionalidade

Nenhum código de funcionalidade DEVE ser escrito antes de a spec ser aprovada.

1. **Conferir o escopo:** a funcionalidade está no PRD_v1.0 e na fase atual. Se não estiver, a mudança começa pelo PRD.
2. **Escrever a spec** (o quê e o porquê), com o conteúdo da seção 6.2.
3. **Revisar** contra o checklist da seção 6.3.
4. **Aprovar:** quem não escreveu a spec aprova.
5. **Escrever o plano e as tarefas** (como).
6. **Construir** só o que está na spec, com os testes.
7. **Concluir** conforme a seção 4.4 do TechDesign 1.0 e atualizar a rastreabilidade.

Correção de defeito que não muda comportamento especificado e mudança só de texto em documentação PODEM dispensar a spec.

### 6.2 Conteúdo de uma spec

A spec diz o quê e o porquê, sem decisão técnica. Os números são os da lista original, para que as referências existentes continuem válidas.

**Na spec:**

- 1\. Identificação: título, versão, autoria e situação (rascunho, aprovada ou concluída).
- 2\. Objetivo, em até 3 frases.
- 3\. Histórias, regras e requisitos do PRD que atende, e a fase.
- 4\. O que fica fora, incluindo os critérios da Fase 2.
- 5\. Critérios de aceitação em Dado/Quando/Então, com as mensagens do PRD.
- 6\. **Telas e quem pode acessar cada uma.**
- 7\. **Dados pessoais envolvidos.**
- 8\. Erros e casos de borda, do ponto de vista de quem usa.
- 9\. Invariantes afetadas.
- 12\. Questões em aberto e suposições.

**No plano, nunca exigido na spec:**

- rotas, tabelas, migrações e armazenamento;
- como cada invariante é garantida;
- 10\. plano de testes, com um teste por critério, no mínimo;
- 11\. dependências novas e a justificativa de cada uma, ou "nenhuma".

### 6.3 Checklist de conformidade

**Para aprovar a spec:**

- [ ] Tudo o que ela propõe está no PRD_v1.0?
- [ ] Nada da Fase 2 entrou no MVP?
- [ ] Nenhum princípio ou invariante é violado?
- [ ] Cada critério pode ser verificado por um teste?
- [ ] Cada tela diz quem pode acessá-la?
- [ ] Os dados pessoais envolvidos são só os permitidos na fase?
- [ ] Nenhuma decisão técnica entrou na spec?
- [ ] Nenhuma questão em aberto impede a construção?

**Para aprovar o plano:**

- [ ] Cada rota tem regra de acesso definida?
- [ ] As dependências novas estão justificadas e cumprem a seção 3.2 do TechDesign 1.0?

### 6.4 Revisão de código e agentes de IA

- Todo código DEVE ser revisado por alguém da equipe que não o escreveu.
- Código gerado por IA segue as mesmas regras, e quem o envia responde por ele.
- Agentes de IA NÃO DEVEM criar funcionalidades, regras ou mensagens que não estejam nos documentos acima. Na falta de informação, DEVEM parar e perguntar, ou marcar `[SUPOSIÇÃO - VALIDAR]`.
- Agentes de IA NÃO DEVEM alterar a Constituição nem o PRD sem pedido explícito da equipe.
- Mensagens de commit DEVEM dizer o que mudou, com um prefixo de tipo, por exemplo: `docs: preenche a spec de favoritos`.
- Commits NÃO DEVEM ser feitos diretamente na `main`.

### 6.5 Emenda da Constituição

1. **Propor:** texto atual, texto novo, motivo e impacto em specs e código.
2. **Avaliar:** se a mudança contradisser o PRD_v1.0, o PRD DEVE ser atualizado antes.
3. **Aprovar:** Amanda e Camilla aprovam.
4. **Registrar:** atualizar a data da revisão e o histórico abaixo em um commit exclusivo.
5. **Adequar:** listar e ajustar os documentos afetados antes de continuar a construção.

**Versão:** a Constituição fica na versão 1.0 durante o MVP, e cada mudança é registrada pela data. Não há exceção informal: um desvio temporário DEVE ser uma emenda com data de término.

**Histórico da Constituição:**

- **1.0.0 (15/12/2026):** primeira versão, aprovada por Amanda e Camilla. Antes da ratificação, as 16 suposições iniciais foram resolvidas (Anexo A do TechDesign 1.0), sem mudança no escopo do MVP.
- **1.0.1 (15/12/2026):** correção de texto. O PRD_v2.0 passou a se chamar PRD_v1.0, e os documentos foram separados em duas pastas. Depois, as pastas saíram: hoje vale só o MVP, com os arquivos direto em `amanda-e-camilla/`, e o que é futuro está marcado como Fase 2 no PRD.
- **1.0, revisão de 16/12/2026:** reduzida a cinco princípios, conforme o feedback da Aula 07. O conteúdo técnico foi para o TechDesign 1.0, e o processo, para este arquivo, com a seção 6.2 corrigida.
