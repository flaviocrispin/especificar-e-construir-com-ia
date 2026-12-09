# Constituição do projeto

Regras do projeto. Uma mudança aqui exige acordo da dupla e um registro em `docs/tradeoffs.md`.

1. **A especificação manda.** Nenhum código sem uma história em `docs/prd.md`. Se algo não está no PRD, não é implementado.
2. **Teste primeiro.** Todo comportamento novo nasce de um teste que falha. O valor esperado é calculado à mão, nunca pela própria função testada.
3. **Testes não são afrouxados.** Um teste só muda se o PRD mudou, e o commit diz qual história.
4. **Autorização vive no banco.** Toda regra de acesso é implementada como política RLS. Esconder um botão na interface não conta como controle de acesso.
5. **Dinheiro é inteiro.** Centavos em `int`. `float` nunca toca dinheiro.
6. **O motor é puro.** `motor/` não faz I/O, não acessa banco nem rede e não lê o relógio.
7. **Alertas são indícios.** Nenhum texto afirma que houve cartel. Todo alerta traz os números que o justificam.
8. **Simplicidade acima de generalidade.** Nada de abstração, dependência ou configuração "para o futuro".
9. **Segredos ficam no servidor.** Nenhum segredo em `NEXT_PUBLIC_*`, no repositório ou em logs.
10. **Quem entrega responde pelo código.** A dupla consegue explicar qualquer linha, inclusive as geradas por IA.
