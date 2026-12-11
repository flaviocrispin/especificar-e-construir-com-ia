# Revisão — decisões fora do PRD e do design

Pontos que o PRD (`prd.md`) e o design (`design.md`) não definem, com a decisão tomada e quem decidiu.

## Protótipo (`docs/prototipo/`)

### D1 — Casas decimais do R$/km de cada item de manutenção

- **Dúvida:** com 2 casas, itens de troca rara somem (fluido de freio: R$ 71,99 a cada 20.000 km = R$ 0,0036/km apareceria como R$ 0,00).
- **Decisão:** a tela de manutenção mostra o custo por km de cada item e o total com **4 casas** (ex.: R$ 0,0036 por km; total R$ 0,2412 por km). No resultado do turno e da corrida, a manutenção continua em reais com 2 casas, como o combustível (premissa 5).
- **Decidido por:** Franciele, a partir de sugestão do Claude. Falta o Gustavo confirmar no PR.

### D2 — Meta de R$/hora usada nos exemplos do protótipo

- **Dúvida:** com a meta do PRD (R$ 30,00/h) e a manutenção do CA7.4, o turno de exemplo fica "abaixo" nos dois vereditos, e a tela não mostra o estado "atingiu".
- **Decisão:** o protótipo usa **meta de R$ 25,00/h** e mínimo de R$ 1,30/km, para mostrar um "atingiu" e um "abaixo" na mesma tela. Vale só para o protótipo: os testes seguem os valores dos critérios de aceite do PRD.
- **Decidido por:** Franciele, a partir de sugestão do Claude.

### D3 — Linha "Vai descontar…" na tela de fechar turno

- **Dúvida:** o PRD não pede que a tela de fechar turno mostre o perfil que será usado.
- **Decisão:** **manter** a linha "Vai descontar combustível (40 km/l a R$ 6,00) e manutenção (R$ 0,15 por km). Mudar", com link para o perfil. Assim, a pessoa vê o preço do combustível antes de fechar, já que o turno guarda uma cópia do perfil (premissa 6). Os valores vêm de `repositorio.obter_perfil` e de `calculos.formatar_reais`, sem regra na rota.
- **Decidido por:** Franciele, a partir de sugestão do Claude.
