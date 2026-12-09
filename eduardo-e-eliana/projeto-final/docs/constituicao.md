# Constituição do projeto: Agenda de plantão

> Princípios que valem para toda tarefa do projeto, feita pela dupla ou pelo
> agente de código. Quando uma tarefa entrar em conflito com um princípio, o
> princípio vence, e a tarefa é revista.

## Princípios

1. **A especificação manda.** O que construir está em `prd.md` e `spec.md`.
   Mudou uma regra? Atualize primeiro o PRD e a spec, depois o código. Nada
   fora do escopo entra no código.

2. **Teste antes do código.** Toda regra de negócio nasce de um teste que
   falha. Cada critério de aceite tem pelo menos um teste. Valores esperados
   são calculados à mão, nunca copiados da saída da função. Um teste nunca é
   apagado nem afrouxado só para passar.

3. **Regra de negócio isolada.** A geração e o ajuste da escala, as datas, o
   CPF e as permissões ficam em funções puras, sem banco e sem tela. A mesma
   entrada gera sempre o mesmo resultado.

4. **Nenhuma regra quebrada em silêncio.** Se não há gente para uma vaga, ela
   fica livre e mostra o motivo. Ninguém é escalado fora das regras de
   descanso para completar um turno.

5. **Permissão é checada no servidor.** Esconder um botão não protege nada.
   Toda ação confere o perfil e a unidade do usuário antes de executar.

6. **Dado pessoal só para quem pode ver.** CPF, e-mail e telefone aparecem só
   para o próprio usuário, o gestor da unidade e o administrador, e nunca vão
   para logs. Senha só como hash. Segredos e arquivos `.env` não vão para o
   repositório.

7. **Simples antes de esperto.** Sem dependência, camada ou abstração que o
   design não peça. Uma funcionalidade bem feita vale mais que várias pela
   metade.

8. **Código e documentos em português.** Nomes de funções, variáveis, testes,
   mensagens de commit e documentos seguem o vocabulário da spec (`gerarEscala`,
   `folgasAprovadas`, `Plantao`).

9. **Commits pequenos e padronizados.** Uma tarefa do plano por vez, com
   `npm test` passando, em commits no padrão `tipo(escopo): descrição curta`.
   Antes de começar, `git pull`. Nada vai para o `master` sem a dupla saber.

10. **Revisão crítica do que o agente propõe.** Toda sugestão do agente é lida
    antes de ser aceita. O que foi aceito, corrigido ou rejeitado, e por quê,
    é registrado em `revisao.md`.

## Como mudar esta constituição

Qualquer mudança precisa do acordo das duas pessoas da dupla. Ela é feita
num commit próprio (`docs(constituicao): ...`), que explica o motivo.
