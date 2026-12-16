# Feedback: Aula 07 (Especificação no formato SDD)

**Dupla:** Adriano e Júlia · **Projeto:** Detector de Conluio em Cotações (Bid Shield) · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios).

## O que foi feito

- **`projeto-final/docs/spec.md`**, atualizada em 16/12:
  - **Por quê** muito bom: "num acordo entre fornecedores, cada cotação isolada parece legítima: o padrão só aparece no histórico";
  - **métrica de sucesso** verificável (cada regra gera o alerta esperado; mudar um preço o faz desaparecer);
  - **jornadas** por perfil (comprador, fornecedor, encerramento, compliance);
  - **fora do escopo** longo e claro;
  - a alternativa do protótipo (A: só "venceu/não venceu") registrada com o motivo.
- **Constituição** (`docs/constituicao.md`, de 09/12) com princípios fortes: "a especificação manda", "testes não são afrouxados", "alertas são indícios".
- Muito código e teste em 15 e 16/12 (encerramento, UI por perfil, protótipo A/B).

## O que falta

1. **A spec virou um "resumo de entrega (Aula 10)".** Os critérios estão numa tabela-resumo, sem Dado/Quando/Então, e o leitor é mandado ao PRD. A spec da Aula 07 precisa se sustentar sozinha, porque será a entrada da Aula 08.
2. **Detalhes técnicos na spec:**
   - "o total é calculado no servidor", "pelo relógio do banco", "motor de regras";
   - "o papel vem do banco, nunca do cliente", "inclusive pela API";
   - a URL na Vercel.
3. **A constituição tem 10 princípios**, vários técnicos: política RLS, `int`, `motor/`, `NEXT_PUBLIC_*`. A aula pediu 3 a 5.

## Recomendações didáticas

- **Tragam alguns critérios completos para a spec**, um por regra de alerta, por exemplo:
  ```
  Dado três propostas de R$ 1.000, R$ 1.002 e R$ 1.004 numa cotação encerrada
  Quando o histórico da categoria é analisado
  Então o compliance recebe um alerta de preços próximos demais, com a variação de 0,16%
  ```
  O resto pode continuar no PRD, mas a spec precisa ter os critérios centrais.
- **Troquem o como pelo quê:** "o total é calculado pelo sistema, nunca informado pelo fornecedor"; "a cotação encerra sozinha no prazo".
- **Constituição:** fiquem com 1, 2, 3, 7 e 10. RLS, centavos, motor puro e segredos são decisões de design.

## Resumo

O "Por quê", as jornadas e o fora do escopo estão excelentes. Mas a spec é um resumo que depende do PRD, sem critérios em Dado/Quando/Então e com detalhes técnicos, e a constituição é longa demais.
