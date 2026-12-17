# Prompt — Claude Design: Assistente de regras flutuante

Este prompt gera o protótipo HTML que servirá de base para a nova spec do Assistente de regras. Cole o bloco abaixo no Claude Design e anexe os arquivos listados em **Anexos**. Ao terminar, exporte em HTML e salve nesta pasta como `Protótipo agent flutuante — Assistente de regras.html`.

## Anexos

- `auditTrace/src/frontend/src/assets/trace/neutra.svg`
- `auditTrace/src/frontend/src/assets/trace/acenando-olhos-abertos.svg`
- `auditTrace/src/frontend/src/assets/trace/acenando-feliz.svg`
- `auditTrace/src/frontend/src/assets/trace/confusa-404.svg`
- `auditTrace/src/frontend/public/brand/audittrace-symbol.svg`
- (opcional) o protótipo anterior, da versão em página (`/agent`), como referência do conteúdo das mensagens. Ele foi substituído pelo protótipo flutuante e continua no histórico do git (commit `7eef069`).

---

## Prompt

```text
Crie um protótipo de alta fidelidade, em português do Brasil, de um ASSISTENTE DE CHAT FLUTUANTE para o AuditTrace, um sistema web de auditoria de compras e conformidade (ISO/IEC 27001:2022). Exporte como um único arquivo HTML estático, sem dependências externas além das fontes Inter e Manrope.

## Contexto
Hoje o "Assistente de regras" é uma página própria (/agent). Ele vai deixar de ser uma página e passar a ser um widget global: um botão flutuante, disponível em qualquer tela da aplicação, que abre um painel de chat. O assistente só explica as regras de auditoria R01 a R04 e as referências ISO. Ele não consulta dados operacionais e não executa ações.

## Mascote
O avatar do assistente é a Trace, nossa mascote (SVGs anexados). Use a Trace:
- no botão flutuante (versão neutra, recortada em círculo);
- no cabeçalho do painel e ao lado de cada resposta do assistente (avatar pequeno, 28–32 px);
- grande no estado vazio (acenando) e no estado de erro (confusa).
Não use ícones genéricos de robô.

## Identidade visual (use exatamente estes tokens como variáveis CSS)
--primary #140c87; --primary-hover #302a9a; --primary-soft #efeef9; --primary-foreground #ffffff;
--canvas #f7f8fc; --surface #ffffff; --surface-alt #f0f2f8; --border #e2e5ef;
--text-primary #25283d; --text-secondary #616b80; --cyan #43bccf; --lime #b8e34b;
--risk-moderate #854d0e / fundo #fff5d6; --risk-critical #b91c1c / fundo #fdebec;
--radius 0.75rem. Texto: Inter. Títulos: Manrope. Sombras suaves, visual limpo e corporativo.

## Fundo da demonstração
Mostre o widget sobre uma tela simplificada do AuditTrace (barra lateral à esquerda com Dashboard, Compras, Alertas, Fornecedores, Auditoria, Políticas e padrões; cabeçalho; uma tabela de compras). O fundo deve parecer clicável, para deixar claro que a aplicação continua utilizável com o chat aberto.

## Comportamento (obrigatório)
1. BOTÃO FLUTUANTE: canto inferior direito, 56–64 px, com a Trace. Tooltip "Assistente de regras". Não cobre conteúdo importante.
2. PAINEL NÃO BLOQUEANTE: ao clicar, abre um painel ancorado acima do botão (cerca de 400 × 600 px no desktop). SEM overlay escurecido e SEM bloquear a página: o usuário continua clicando, rolando e navegando na aplicação com o painel aberto, e o painel permanece aberto ao trocar de tela.
3. CABEÇALHO DO PAINEL: avatar da Trace, título "TraceBot" e duas ações com ícone e rótulo acessível:
   - "Minimizar" (é a única forma de fechar o painel; NÃO há botão X de fechar): recolhe o painel de volta ao botão flutuante. Nada é apagado: a conversa continua guardada até a sessão terminar (fechar a aba ou trocar a identidade simulada);
   - "Reiniciar sessão" (ícone de reiniciar/lixeira, tom de alerta discreto): é a ÚNICA ação que apaga a conversa. Pede confirmação num pequeno diálogo dentro do próprio painel ("Reiniciar sessão? A conversa desta sessão será apagada. Essa ação não pode ser desfeita.", botões "Cancelar" e "Reiniciar sessão"). Ao confirmar, o painel continua aberto e volta ao estado vazio.
   O usuário deve entender claramente a diferença: minimizar guarda, reiniciar apaga.
   NÃO inclua selos "Somente leitura" nem "Sessão".
4. ROLAGEM: a área de mensagens tem altura fixa dentro do painel e rola com a roda do mouse quando o cursor está sobre ela. Ao chegar ao fim das mensagens, a página por trás não deve travar. Nova mensagem rola automaticamente para o fim.
5. UMA ÚNICA CONVERSA: o painel tem uma só conversa por sessão, como um chat de ajuda. NÃO há lista de conversas, seletor de conversas nem botão "Nova conversa". Para mudar de assunto, o usuário reinicia a sessão.
6. CAMPO DE PERGUNTA no rodapé do painel: textarea com até 500 caracteres, botão enviar, contador "N caracteres restantes · N de 150 perguntas nesta semana · renova em X dias" e o aviso "Não digite dados pessoais." A cota é semanal, como nos chats de IA: 150 perguntas numa janela de 7 dias que começa na primeira pergunta. Quando faltam 15 perguntas ou menos, o contador ganha o tom de alerta (--risk-moderate).
7. RESPOSTA DO ASSISTENTE: texto formatado (markdown simples) e uma seção "Fontes" com itens expansíveis (o primeiro aberto), cada um com o nome da regra (ex.: "R01 — Revalidação de compras alteradas") e o trecho da base.
8. MINIMIZADO COM ATIVIDADE: se o painel for minimizado enquanto uma resposta é gerada, o botão flutuante mostra um indicador de carregamento; quando a resposta chega, mostra um ponto de notificação.
9. MOBILE (largura até 640 px): o painel ocupa a tela inteira como uma folha que sobe de baixo, com as mesmas ações no cabeçalho.
10. ACESSIBILIDADE: foco visível; Esc minimiza; ao abrir, o foco vai para o campo de pergunta; ao minimizar, volta para o botão flutuante; contraste AA.

## Telas/estados a mostrar lado a lado (pranchetas nomeadas)
A. Aplicação com o botão flutuante (fechado), com tooltip.
B. Painel aberto, conversa vazia: Trace acenando, "Pergunte sobre as regras de auditoria" e 3 perguntas sugeridas em chips ("O que é R01 e quando ela é disparada?", "Qual a referência ISO da R02?", "Como funciona a R04?").
C. Conversa com uma pergunta e uma resposta com Fontes (uma aberta, uma fechada).
D. Carregando: bloco esqueleto no lugar da resposta.
E. Primeira abertura, serviço sendo preparado: barra de progresso com "Preparando o assistente…".
F. Erro com o botão "Tentar novamente" (Trace confusa).
G. Recusa fora da base: "Esse conteúdo não está na base de regras" com perguntas sugeridas.
H. Diálogo de confirmação "Reiniciar sessão?" e, ao lado, o painel logo depois de reiniciar (estado vazio).
I. Minimizado com indicador de carregamento e minimizado com ponto de notificação.
J. Limite semanal atingido: campo desabilitado com o aviso "Limite semanal de 150 perguntas atingido. Renova em X dias." A conversa anterior continua visível para leitura.
K. Versão mobile do estado C.

Inclua em cada prancheta uma legenda curta descrevendo o estado. Use conteúdo realista das regras R01–R04 de auditoria de compras. Não invente funcionalidades além das listadas.
```

---

## Decisões (confirmadas pelo time em 2026-12-16)

- **Uma única conversa por sessão.** O limite de 5 conversas veio da premissa 9 do PRD, sem justificativa registrada, e fazia sentido na página com barra lateral. Num chat flutuante, menor e mais íntimo, várias conversas pioram a experiência. Saem a H4 do PRD e a J5/H4 da spec (registrar em `revisao.md` junto com a mudança de tela).
- **Não há botão de fechar.** **Minimizar** recolhe o painel ao botão flutuante e não apaga nada. A conversa fica guardada até a sessão acabar (fechar a aba ou trocar a identidade simulada).
- **Reiniciar sessão** é a única ação que apaga a conversa, depois de confirmação, e deixa o painel aberto no estado vazio.
- **Nome no painel: "TraceBot"**, com "Assistente de regras" como subtítulo. O nome veio do design e foi adotado para gerar mais engajamento. A mascote continua se chamando Trace.
- O painel é **não bloqueante** (sem overlay). Tecnicamente não é um "modal", é um painel flutuante.
- A rota `/agent` e o item do menu lateral deixam de existir.
- **Cota semanal no lugar de 30 perguntas por sessão.** O projeto é fictício, mas a decisão mostra que o custo por pergunta e por token foi pensado desde já, como numa proposta comercial:
  - **150 perguntas a cada 7 dias**, numa janela que começa na primeira pergunta (modelo dos chats de IA).
  - Contadas por um **código anônimo do navegador**, guardado além da sessão. Não usa a identidade simulada (no ambiente público, várias pessoas usariam a mesma) nem dados pessoais; o CA9.2 continua valendo.
  - A contagem fica **na memória do servidor**, para manter o assistente somente leitura por construção. **Ressalva para `revisao.md`:** um reinício do servidor zera a contagem; numa proposta comercial, a cota ficaria num banco, ligada a um usuário autenticado.
  - Continuam os limites de **60 perguntas por hora por endereço** e **500 chamadas por dia** ao modelo, que protegem o custo do ambiente.
  - **Reiniciar sessão** apaga a conversa e não mexe na cota.
