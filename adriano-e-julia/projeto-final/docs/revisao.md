# Revisão crítica — contribuição da Julia

> Documento preparado para revisão independente do Adriano. A revisão da outra trilha ainda não está declarada como concluída.

## Decisões e correções realizadas

1. **Sigilo do fornecedor:** mantive a Versão A, mostrando apenas vitória ou não vitória. A Versão B permanece somente no protótipo como alternativa histórica.
2. **E-mail demonstrativo:** implementei o endereço `example.com` exclusivamente como representação visual. A autenticação continua usando `entrarComoDemo(perfil.id)`.
3. **Atualização automática:** preservei o polling de 30 segundos, pausando enquanto há campo em foco, menu aberto ou aba escondida para evitar perda de dados durante a edição.
4. **Resultado do comprador:** mantive a posição e o vencedor somente onde o contrato permite, sem expor propostas ao fornecedor.
5. **Compliance:** mantive linguagem neutra, histórico de decisões e justificativa obrigatória nos estados Procedente e Descartado.

## Escopo verificado

- Frontend: `app/`, `components/`, `lib/ui/`, `tests/ui/` e protótipo.
- Não foram alterados backend, Server Actions, contratos, banco, autenticação, autorização, motor, infraestrutura ou dependências.
- `components/ui/Resumo.tsx` permanece não versionado e preservado.

## Pendências para revisão do Adriano

- Custo do polling de 30 segundos no ambiente real, especialmente quando a leitura dispara encerramento e espera do motor.
- Leituras individuais de convites encerrados no fornecedor.
- Permissões reais, encerramento pelo relógio, vencedor oficial, desempate e execução real de R1, R2 e R3.
- Validação do cenário demonstrativo e captura do X2 no ambiente real.

## Evidências de validação

- Stub: fluxo de login, comprador, fornecedor e Compliance já validado anteriormente no navegador.
- Testes de tela e servidor: 190 testes passando no baseline desta etapa.
- A validação real do Supabase e do motor não foi executada por não haver autorização para escrita no banco compartilhado.
