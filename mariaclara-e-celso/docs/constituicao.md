# Constituição do Projeto: Organizador de Prazos da Faculdade

Princípios que valem para toda especificação, plano e tarefa deste projeto. Se um plano precisar quebrar um deles, a quebra é justificada no próprio plano.

1. **Toda regra de negócio tem pelo menos um teste.** Cada critério de aceite da spec vira um teste que cita o critério no nome.
2. **O cálculo da visão não depende do relógio nem do arquivo.** O "agora" e as entregas chegam de fora. Assim, o mesmo "agora" e as mesmas entregas sempre dão o mesmo resultado.
3. **Os horários são sempre os da Bahia (UTC−3).** "Hoje", "amanhã" e os prazos são contados no horário da Bahia, mesmo que o "agora" chegue em outro fuso.
4. **Nenhuma dependência nova sem justificativa no plano.** O código usa só a biblioteca padrão. Ferramentas de desenvolvimento (como o `pytest`) entram com justificativa no `plano.md`.
5. **A spec diz o quê; o plano diz o como.** Nomes de campos, funções, arquivos, exceções e bibliotecas ficam no `plano.md`, nunca no `spec.md`.
