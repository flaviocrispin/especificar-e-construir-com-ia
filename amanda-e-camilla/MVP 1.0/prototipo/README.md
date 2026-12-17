# Protótipo do MVP 1.0, Desapega Aí

Protótipo desktop navegável que cobre **só** o escopo do [PRD_v1.0](../docs/PRD_v1.0.md), ou seja, as 10 funcionalidades do MVP (constituição, Art. 1.2). Ele foi feito a partir do protótipo completo (MVP 2.0), tirando o que o PRD 2.0 deixa para a próxima fase. O protótipo completo e o PRD 2.0 saíram do repositório e ficaram só no histórico do git (até o commit `1a6935f`).

## Pastas

```
prototipo/
├── README.md                 ← este arquivo
├── html/                     ← abra estes arquivos no navegador
│   ├── desapega-ai-prototipo-mvp1.html     o app do MVP 1.0, sem barra de abas
│   └── desapega-ai-comparacoes-mvp1.html   variantes do teste de funcionalidade
├── artefatos/                ← fontes do Claude Design (.dc.html)
│   ├── canvas.json           disposição dos quadros e notas no canvas
│   ├── Main.dc.html          Fluxo 1, início, entrar e criar conta
│   ├── Fluxo2.dc.html        Fluxo 2, login, achados, busca, filtros, produto, favoritos e pedidos
│   ├── Fluxo3.dc.html        Fluxo 3, meus anúncios e novo anúncio
│   ├── Achados.dc.html       igual ao Fluxo 2, mas já abre logado
│   ├── comparacoes/          variantes testadas (Anúncio A–C, Busca A–C)
│   └── ds/desapegaai/        design system (tokens e componentes)
└── exportar/
    ├── build.py              gera os arquivos de html/ a partir de artefatos/
    ├── runtime.js            mini-runtime que roda os .dc.html fora do Claude Design
    ├── logo.png
    └── testar_prototipo.mjs  teste automático no Chrome headless
```

## Como usar

- **Ver o protótipo:** abra `html/desapega-ai-prototipo-mvp1.html` (não precisa de servidor). Ele funciona como o app de verdade: começa na página inicial, e os fluxos se ligam pelos próprios links (Entrar → Achados → produto → Favoritos → menu da foto → Meus anúncios / Meus pedidos). Para recomeçar, recarregue a página.
- **Gerar de novo depois de editar um `.dc.html`:**
  ```
  python exportar/build.py              # protótipo
  python exportar/build.py comparacoes  # comparações
  ```
- **Testar (opcional; precisa de Node 22+ e do Chrome):**
  ```
  node exportar/testar_prototipo.mjs "<caminho absoluto>/html/desapega-ai-prototipo-mvp1.html" "<pasta para screenshots>"
  ```
  São 50 verificações, todas passando em 15/12/2026. Elas cobrem os fluxos e também confirmam que nenhuma tela da Fase 2 aparece.

### Dicas de teste

| Onde | Como |
|---|---|
| Login (Fluxos 1 e 2) | Entra com qualquer e-mail e senha preenchidos. Campo vazio mostra erro, e `erro@email.com` simula e-mail ou senha incorretos. |
| Cadastro | `ana@email.com` simula e-mail já cadastrado. |
| Novo anúncio | Escreva `#erro` na descrição para a 1ª publicação falhar. |
| Listagem vazia ou com falha (Claude Design) | Na página inicial, no Fluxo 2 ou em Achados, mude a propriedade `listagem` para `vazia` ou `falha`. Na falha, "Tentar novamente" carrega a lista. |
| Meus anúncios | Exclua o anúncio de exemplo para ver o estado vazio. |

## O que mudou em relação ao protótipo do MVP 2.0

### Removido (fica para o MVP 2.0)

| Removido | Onde estava | Referência |
|---|---|---|
| Fluxo 4, perfil (editar dados, trocar senha, excluir conta) | aba própria e menu | PRD 2.0, US14–US16 |
| “Sair” | menu da foto | PRD 2.0, §4 |
| “Esqueci minha senha” | login | Q31 |
| Imperdíveis e “Sugeridos pra você” | Achados | PRD 2.0, §3 |
| Ordenar (preço, distância…) e distância nos cards | Achados e favoritos | RN44 |
| Frete (cálculo, aviso no formulário, resumo) | produto e novo anúncio | PRD 2.0 |
| Carrinho, pagamento simulado, “Quero a doação” | produto, topo | PRD 2.0 |
| Detalhe e acompanhamento do pedido, “Simular próxima etapa” | Meus pedidos | Q38 |
| Perguntas públicas (fazer e responder) | produto e Meus anúncios | Q39 |
| Chat / Mensagens e sininho de notificações | topo e menu | Q39 |
| Rodapé “Termos · Privacidade · Ajuda” | início | PRD 2.0, Q40 |
| Promessas de contato (“Combine direto”, “você recebe o contato”) | início e publicação | Q39 |
| Comparações de **Região** (A–C) | comparações | distância é da Fase 2 |

### Acrescentado ou ajustado para o MVP 1.0

| Mudança | Referência |
|---|---|
| Campo obrigatório **“Bairro e cidade”** no novo anúncio. Ele aparece na prévia, na confirmação e no card. | RN43 |
| Achados e vitrine sempre do mais recente ao mais antigo, sem opção de ordenar | RN44 |
| A vitrine pública mostra os 8 produtos mais recentes do mesmo catálogo de Achados, com filtro por categoria sobre o catálogo todo. Sem login, os produtos não abrem. O link "Ver todos" saiu. | RN45, spec da listagem (CS01 a CS06) |
| Vitrine e Achados com carregamento, lista vazia e falha com "Tentar novamente" | Spec da listagem (CS19 a CS22) |
| Contador de Favoritos também no Fluxo 3 | US33 |
| “Meus pedidos” mostra 3 pedidos de exemplo, só com o status geral | Q38 |
| O produto mostra os dados públicos de quem anuncia, sem canal de contato | Q39 |
| Menu da foto só com “Meus pedidos” e “Meus anúncios” | Art. 1.2 |

### Comparações

- **Anúncio A–C:** iguais às do MVP 2.0. A variante A (chips) é a que está no protótipo.
- **Busca A–C:** mantidas sem mudanças, como registro do teste feito. Por isso ainda mostram o filtro de distância e a navegação completa da época. No protótipo do MVP 1.0, a variante A escolhida aparece **sem** distância.
