# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Gustavo e Franciele · **Projeto:** FechaTurno · **Revisão:** 12/12/2026

## O que foi feito

- O back-end é excelente:
  - funções puras com `Decimal` e arredondamento explícito;
  - `dataclass(frozen=True)`;
  - SQLite com consultas parametrizadas e chaves estrangeiras;
  - hash de senha;
  - log com e-mail mascarado.
- **191 testes passando**, com TDD rigoroso (`test` → `feat`) ao longo de 63 commits.
- O `revisao.md` registra o que foi rejeitado, corrigido ou aceito com ressalva das propostas do agente. Exemplar.

## O que falta

1. **Não há protótipo da Aula 04**, nem nenhuma tela.
2. A parte de front-end (Franciele) está "a preencher" no `revisao.md`.
3. Ainda não há rotas Flask nem aplicação web, só o domínio e o repositório.

## Recomendações didáticas

- **O protótipo é o insumo do front-end.** Ele evita que a Franciele desenhe as telas no escuro. O PRD de vocês já tem tudo para o mapeamento:
  ```
  Com base no PRD em anexo, crie um protótipo clicável para celular com o
  fluxo: entrar, configurar o perfil do veículo, fechar um turno e ver o
  veredito (atingiu/abaixo do mínimo por km e da meta por hora).
  Inclua os estados: nenhum turno no histórico, erro de validação no
  número com vírgula, turno que passa da meia-noite e turno com 0 km.
  Crie duas alternativas para [PERGUNTA EM ABERTO DO PRD], cada uma em
  uma prancheta separada.
  Não desenhe [ITEM FORA DO ESCOPO].
  ```
- **Usem o celular de verdade no teste de clique.** O público de vocês fecha o turno no fim do dia, pelo telefone. Peçam para outra dupla "fechar o turno de hoje" sem ajuda.
- **Passagem para o código:** com o protótipo aprovado, colem o link no Claude Code dentro de `projeto-final/` e peçam as rotas Flask reutilizando `fechaturno/`. A regra de negócio continua fora das rotas, como diz o design.

## Resumo

O back-end tem qualidade de produção e está muito bem testado e documentado. Faltam a entrega da Aula 04 (protótipo) e, a partir dela, as telas.
