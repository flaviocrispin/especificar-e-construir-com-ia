# X2: teste ponta a ponta nos três perfis

Executado em 15 e 16/12/2026, no app local (`npm run dev`), com o Supabase local no Docker, o motor local (`npm run motor:local`) e o cenário recriado por `npm run demo:restaurar`. Nada foi gravado no banco da nuvem. Todos os dados são fictícios.

| # | Passo | Perfil | Resultado | Captura |
|---|---|---|---|---|
| 1 | Abrir a página inicial | público | Landing com o fluxo e o botão de entrar | `01-landing.jpg` |
| 2 | Abrir "Entrar com um perfil de demonstração" | público | Lista com comprador, compliance e um fornecedor; nenhuma senha na tela | `02-login-demonstracao.jpg` |
| 3 | Entrar como comprador | comprador | Painel e lista só com as cotações dele | `03-comprador-painel.jpg`, `04-comprador-lista.jpg` |
| 4 | Criar "Arruelas de pressão, teste X2": 1 item (200 un), prazo em 4 minutos, 3 convidados | comprador | Cotação aberta, "0 propostas recebidas", lacrada | `05-comprador-cotacao-aberta.jpg` |
| 5 | Enviar proposta: R$ 1,50 por unidade e frete R$ 20,00 | Alfa | Total registrado pelo servidor: R$ 320,00 (200 × 1,50 + 20,00) | `06-fornecedor-proposta-lacrada.jpg` |
| 6 | Enviar proposta: R$ 1,70 por unidade e frete R$ 15,00 | Beta | Total R$ 355,00 (200 × 1,70 + 15,00). A lista de convites não mostra nada da Alfa | `07-fornecedor-convites.jpg` |
| 7 | Abrir a cotação depois do prazo | comprador | Encerrada; vencedor Alfa, R$ 320,00; Beta +10,94% (355 ÷ 320 − 1) | `08-comprador-vencedor.jpg` |
| 8 | Avaliar a Alfa com 5 estrelas | comprador | "Você avaliou Alfa Fixadores Ltda com 5 de 5"; propostas abertas em ordem | `09-comprador-propostas-abertas.jpg` |
| 9 | Abrir a fila de alertas | compliance | R1, R2 e R3 do cenário, com texto neutro ("indício", "padrão compatível") | `10-compliance-fila.jpg` |
| 10 | Abrir o alerta R1 da Delta | compliance | Evidências: 5 de 5 participações na faixa, diferença média +10,00% | `11-compliance-alerta-r1.jpg` |
| 11 | Triar como "Em análise" com justificativa | compliance | Histórico "Novo → Em análise", com autora, hora e justificativa | `12-compliance-triagem-historico.jpg` |
| 12 | Como compliance, abrir `/comprador` | compliance | Redirecionado para `/compliance` pelo `proxy.ts` | (sem captura) |

Nenhum passo deu erro. A cotação encerrou na primeira leitura depois do prazo, com o vencedor na mesma leitura, porque o motor local estava no ar.
