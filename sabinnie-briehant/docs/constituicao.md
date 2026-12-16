# Constituição — Radar de Aderência de Prospects com IA

**Dupla:** Sabinnie e Briehant · **Data:** 16/12/2026

Princípios inegociáveis do projeto. Valem para a spec, o plano, o código e a revisão. Se uma proposta (nossa ou do agente) contrariar um princípio, ela é rejeitada e registrada em `docs/revisao.md`.

1. **A IA explica e resume; o score é calculado por regra, com dados públicos e fonte citada.**
   A IA só contribui com a parte contextual (até 30 pontos), dentro de limites validados. Ela nunca altera o score objetivo nem decide a faixa sozinha.

2. **Gatekeeper absoluto: empresa não ativa não é pontuada nem ranqueada.**
   A situação cadastral é verificada antes de qualquer cálculo. Empresa com cadastro incompleto também fica fora do ranking, em "dados incompletos a revisar".

3. **Explicabilidade: todo score mostra os pontos de cada critério, a fonte e o que faltou.**
   A soma dos itens exibidos é sempre igual ao total. Nenhum ponto existe sem uma regra da spec que o justifique.

4. **Reprodutibilidade: mesmos dados e mesma data de referência dão sempre o mesmo resultado.**
   A validação não depende de arquivos pesados, de bases locais nem de serviços externos. Os testes rodam só com a lista de demonstração.

5. **Fidelidade à spec: nenhuma regra ou funcionalidade entra sem estar na spec ou sem validação da dupla.**
   Valores esperados nos testes vêm da spec e são calculados à mão, nunca copiados da saída do próprio código.
