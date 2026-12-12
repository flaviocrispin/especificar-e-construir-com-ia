# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Roberta e Victoria · **Projeto:** Detecção de ataques de autenticação (API) · **Revisão:** 12/12/2026

## O que foi feito

> Avaliação feita sobre o branch `backend` do fork `NightWatch-DetectionLab`. Neste branch do repositório só está a Aula 03.

- A API em FastAPI tem camadas bem separadas: `api/`, `detection/` (uma regra por arquivo: AUTH-001 força bruta, AUTH-002 sucesso após falhas, AUTH-003 fora do horário), `services/` e `models/`.
- Há tratamento de erros e middlewares.
- **169 testes passando** e ruff sem avisos. O TDD aparece no histórico.
- A documentação inclui `docs/api.md`, `decisoes-backend.md` e `relatorio-backend.md`.
- **Exemplos de requisição e resposta validados por teste** (`test_examples.py`): força bruta, sucesso após falhas, fora do horário, cenário completo, **sem alertas** (vazio) e **lote inválido** (erro). Isso atende à variante "exemplos de entrada e saída" do guia da Aula 04.

## O que falta

1. **Abrir o pull request** do fork (`backend`) para `aluno/roberta-e-victoria`. Sem isso, a entrega não chega ao repositório da disciplina.
2. Um exemplo de "muitos dados" (lote grande de eventos) e de limite ou tempo esgotado, se a API tiver limites.
3. Se houver interface (por exemplo, um painel de alertas), um protótipo visual.

## Recomendações didáticas

- **PR:** no GitHub do fork, abram "Compare & pull request" com base em `flaviocrispin/especificar-e-construir-com-ia : aluno/roberta-e-victoria`. Não usem a `main` como base.
- **Estados extremos na API:** o equivalente a "0, 1 e 200 itens" é:
  ```
  Crie exemplos de requisição e resposta para: lote com 1 evento, lote no
  limite máximo de eventos e lote acima do limite. Valide cada um em
  test_examples.py.
  ```
- **Se houver tela:** peçam ao Claude Design o painel com a lista de alertas, o detalhe de um alerta e os estados nenhum alerta, carregando e erro da API, usando os JSON de `examples/responses/` como dados.

## Resumo

É a API com melhor qualidade de código da turma, testada e documentada, com exemplos que fazem o papel do protótipo. Falta abrir o PR para a entrega chegar ao repositório.
