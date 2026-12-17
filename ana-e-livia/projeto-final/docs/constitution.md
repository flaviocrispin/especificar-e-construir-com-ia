# Constituição do Projeto: Calculadora de Frete

Cinco princípios que valem para toda spec, decisão técnica e código do
projeto, feitos por pessoas ou por agentes de IA. Se outro documento
contradisser um deles, vale a constituição.

## 1. Toda mudança de preço é rastreável e conferida antes de valer

Nada é editado nem apagado: cada alteração grava uma versão nova, com autor e
data. A faixa que vale numa data sai sempre da mesma regra de vigência, que
também resolve agendamento, simulação e histórico, sem processos agendados.
Mudanças amplas ou destrutivas (substituir uma faixa igual, reajuste em lote)
passam por prévia e confirmação, e a confirmação é recusada se alguém mudou a
tabela nesse meio-tempo.

## 2. Cada regra existe em um só lugar

Vigência, sobreposição e conversão de unidades têm um único módulo cada. A
simulação e o cálculo do pedido usam a mesma função, então o lojista vê
exatamente o valor que será cobrado.

## 3. Exatidão acima de conveniência

Valores de negócio são inteiros com a unidade no nome: peso em gramas, valor
em centavos, prazo em dias úteis. Arredondamentos são explícitos. Datas têm
fuso, e o relógio é passado às funções, para que todo comportamento dependente
de data seja testável.

## 4. Simples de operar

Python só com a biblioteca padrão, um arquivo JSON e pytest nos testes. A
única exceção é o `tzdata` no Windows, que não tem a base de fusos de que o
`zoneinfo` precisa. Uma dependência nova, um banco ou um serviço externo só
entram com um problema concreto que a solução atual não resolve.

## 5. Do PRD ao código, com o teste primeiro

Uma funcionalidade nova segue PRD, spec, design, tarefas e implementação, uma
tarefa por vez e em TDD. Todo critério da spec tem um teste. Uma pergunta em
aberto do PRD é levada às autoras, e não resolvida por suposição.

---

Mudar um princípio exige o acordo das duas autoras, Ana e Lívia, e a
atualização, no mesmo commit, dos documentos e testes afetados.
