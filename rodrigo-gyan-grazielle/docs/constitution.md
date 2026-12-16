# Constituição do ME.Valida (Validador de fornecedores)

Princípios que valem para todas as funcionalidades em `specs/`. Uma spec, um plano ou uma tarefa que contrarie um princípio daqui precisa ser corrigida, ou o princípio precisa ser alterado antes, seguindo a seção Governança.

## Princípios

### I. Documentos como fonte da verdade
O `docs/prd.md` define o comportamento, o `docs/design.md` define como ele é construído e o protótipo em `docs/prototipo/` define as telas. Os três ficam alinhados entre si e com as specs. Toda mudança de comportamento começa pelo PRD e só depois chega às specs, ao plano e ao código. O que está no Fora do escopo do PRD não entra.

### II. Testes primeiro
- Cada critério de aceite ganha um teste antes do código que o faz passar, um critério por vez.
- Os valores esperados são escritos à mão, a partir da spec, nunca copiados da própria função testada.
- Nenhum teste chama a BrasilAPI real nem depende do relógio do sistema.
- Nenhum teste é apagado ou afrouxado para passar. Se um teste parece errado, a spec é revista primeiro.

### III. Falha técnica nunca decide pelo fornecedor
Só uma resposta definitiva da Receita Federal (CNPJ inexistente confirmado) ou as regras de negócio podem reprovar. Qualquer falha técnica (tempo limite, limite de consultas, erro HTTP, rede, resposta incompleta ou inconsistente) resulta em NÃO VERIFICADO, com uma causa curta. Não há nova tentativa automática.

### IV. Textos exatos e status sempre escrito
Motivos, causas e mensagens usam exatamente os textos do PRD e do protótipo. A interface não reescreve textos vindos da validação. Os status APTO, INAPTO e NÃO VERIFICADO aparecem sempre escritos; a cor é só apoio.

### V. Uso de IA com revisão humana
A IA ajuda a escrever documentos, testes e código, mas o trio revisa tudo antes do commit. Decisões em que o trio corrigiu ou rejeitou algo da IA são registradas no `docs/revisao.md`.

## Estrutura de trabalho
- Cada funcionalidade tem sua pasta em `specs/` (`NNN-nome/`), com `spec.md` e, depois, `plan.md` e `tasks.md`.
- O plano e as tarefas seguem a spec aprovada; a interface web entra por último, depois que as regras e a consulta passam nos testes.
- Antes de cada entrega, `pytest -q` passa por inteiro e a saída é colada no `docs/revisao.md`.

## Governança
Esta constituição prevalece sobre specs, planos e tarefas. Para alterar um princípio, o trio registra a mudança e o motivo no `docs/revisao.md`, atualiza esta constituição e confere se as specs continuam de acordo. Toda revisão de código confere os princípios II, III e IV.

**Versão:** 2.0.0 · **Ratificada em:** 15/12/2026 · **Última alteração:** 16/12/2026
