# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Bruna e Huann · **Projeto:** AuditTrace / Chatbot de consulta às regras (`/agent`) · **Revisão:** 12/12/2026 · **Atualização:** 15/12/2026

## O que foi feito

- O PRD do chatbot é bom:
  - 8 histórias com critérios de aceite;
  - limites claros (30 mensagens, 500 caracteres, 5 conversas, timeout de 60 s);
  - forte cuidado com o "somente leitura".
- O design doc é sólido, com alternativas, segurança, privacidade e observabilidade.
- O projeto AuditTrace (front-end React e back-end Node/Supabase, cerca de 40 mil linhas) foi adicionado como "projeto modelo". Ele não foi avaliado como entrega desta disciplina.
- O PR #1 foi fechado porque apontava para a `main`. Os detalhes estão no comentário do PR.

## O que falta

1. **Não há protótipo da Aula 04** para a funcionalidade nova (o chatbot).
2. O protótipo do carrinho (`.zip`) e os documentos da Aula 03 **foram apagados** no commit que adicionou o AuditTrace.
3. `auditTrace/` e `docs/` estão **na raiz do repositório**, fora da pasta da dupla.

## Recomendações didáticas

- **Organização:** movam tudo para `bruna-e-huann/` (`git mv auditTrace bruna-e-huann/` e `git mv docs bruna-e-huann/`) e façam push direto neste branch, sem PR para a `main`. Se quiserem recuperar os arquivos apagados: `git checkout fd4cfea -- bruna-e-huann/` (último commit antes da exclusão, com o PRD, o design e o `.zip`).
- **Protótipo do chatbot:** o PRD já está pronto para o mapeamento da aula:
  ```
  Com base no PRD em anexo, crie um protótipo clicável para desktop da
  rota /agent com o fluxo: fazer uma pergunta sobre a regra R01, receber
  a resposta com a fonte citada e fazer uma pergunta de acompanhamento.
  Inclua os estados: nenhuma conversa ainda, carregando resposta, erro e
  nova tentativa, timeout de 60 s, pergunta fora da base, limite de 500
  caracteres e limite de 30 mensagens atingido.
  Crie duas alternativas para [PERGUNTA EM ABERTO DO PRD], cada uma em
  uma prancheta separada.
  Não desenhe nenhuma ação de escrita no sistema; o chatbot é somente
  leitura.
  ```
- **Design system:** como vocês têm o código do AuditTrace, este é o caso ideal para gerar o protótipo a partir do repositório e aproveitar os componentes reais (`shared/components/ui`).
- **Formato:** evitem `.zip`. Prefiram o HTML exportado ou o link do Claude Design, que dá para abrir e revisar direto no GitHub.

## Resumo

O PRD e o design do chatbot são bons, mas falta o protótipo da Aula 04 e a organização do repositório quebra as regras da disciplina. Movam os arquivos para a pasta da dupla e prototipem o `/agent` com seus estados.

## Atualização: 15/12/2026

Revisão dos commits feitos depois do feedback, até `4127237` (14/12).

**Atendido**
- **Organização:** `auditTrace/` e `docs/` foram movidos para `bruna-e-huann/`, e a raiz do repositório voltou a ficar como a `main`.
- **Aula 03 recuperada:** PRD, design e protótipo do carrinho estão em `bruna-e-huann/aula-03/`.
- **Protótipo do chatbot `/agent`**, feito no Claude Design e descrito em `docs/prototipo/especificacao-interface-agent.md`:
  - 13 pranchetas de desktop com o fluxo principal: pergunta sobre a R01, resposta com a fonte e pergunta de acompanhamento;
  - os 7 estados pedidos (vazio, carregando, erro com nova tentativa, timeout, fora da base, limite de 500 caracteres e limite de 30 mensagens) e mais 2;
  - alternativas A (fonte no rodapé) e B (trecho expansível) para a pergunta em aberto 5, com a B escolhida e o motivo registrado;
  - **design system:** o protótipo usa a identidade e os componentes reais do AuditTrace. É exatamente o uso recomendado.
- O README foi atualizado.

**Ainda falta**
- **Exportar o protótipo para o repositório.** Hoje ele existe só como um link `claude.ai/artifact/...`, que quem não tem acesso não consegue abrir. Coloquem o HTML exportado (Share › Export) em `docs/prototipo/`.
- **Registrar o teste de clique:** onde a outra dupla travou e o que mudou por causa disso.

**Resumo da atualização:** a entrega da Aula 04 está feita, bem documentada e no lugar certo. Falta exportar o HTML e registrar o teste de clique.
