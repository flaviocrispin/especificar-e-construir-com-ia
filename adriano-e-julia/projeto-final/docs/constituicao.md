# Constituição do projeto

Princípios do projeto. Uma mudança aqui exige acordo da dupla e um registro em `docs/tradeoffs.md`. As decisões técnicas que valem para todo o código (autorização no banco, dinheiro em centavos, motor sem I/O, simplicidade e segredos no servidor) ficam em `docs/design.md`, na seção "Regras de design".

1. **A especificação manda.** Nenhum código sem uma história na especificação (`docs/spec.md` e `docs/prd.md`). Se algo não está nela, não é implementado.
2. **Teste primeiro.** Todo comportamento novo nasce de um teste que falha. O valor esperado é calculado à mão, nunca pela própria função testada.
3. **Testes não são afrouxados.** Um teste só muda se a especificação mudou, e o commit diz qual história.
4. **Alertas são indícios.** Nenhum texto afirma que houve conluio. Todo alerta traz os números que o justificam, e quem decide é uma pessoa.
5. **Quem entrega responde pelo código.** A dupla consegue explicar qualquer linha, inclusive as geradas por IA.
