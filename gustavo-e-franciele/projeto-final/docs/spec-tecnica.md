# Especificação técnica: FechaTurno

> Autoria: Franciele (Pessoa A). Revisão: Gustavo (Pessoa B). Atualizada em 16/12/2026.
> **O que é este arquivo:** como as telas foram construídas. São as rotas, os formatos, os requisitos de tela e as decisões P1 a P8, citadas no código e nos testes como "spec técnica P…".
> **Onde está o resto:**
> - o produto (por quê, jornadas, critérios de sucesso e fora do escopo) está em [`spec.md`](spec.md);
> - os critérios de aceite estão em [`prd.md`](prd.md);
> - a arquitetura e a segurança estão em [`design.md`](design.md);
> - o contrato entre front-end e back-end está no `CLAUDE.md`;
> - a ligação de cada critério ao teste está em [`plano.md`](plano.md) (grupos A a H; o H é o redesenho de 15/12);
> - as decisões de tela estão em [`revisao.md`](revisao.md) (D1 a D22).

## Telas e rotas

As páginas são HTML gerado no servidor, com um único `estilo.css`. JavaScript só como extra, em `static/fechar_turno.js` e `static/tutorial.js` (revisão D22): sem ele, tudo funciona. As rotas só leem o formulário, chamam `validacao`, `calculos`, `manutencao`, `contas` e `repositorio`, e escolhem a tela ou o redirecionamento.

Fora as páginas públicas, todas exigem login e, sem ele, levam a `/entrar` (CA1.5). As públicas são entrar, criar conta e "Como usar".

| Tela | Rota | Métodos | O que faz |
|---|---|---|---|
| Entrar | `/entrar` | GET, POST | Pública. Com sucesso, vai para `/turnos/novo` |
| Criar conta | `/criar-conta` | GET, POST | Pública. Com sucesso, entra e vai para `/perfil` |
| Como usar | `/como-usar` | GET | Pública (H8) |
| Início | `/` | GET | Redireciona para `/turnos/novo` |
| Perfil | `/perfil` | GET | Lista com Veículo, Combustível, Seus aplicativos, Seus turnos e Suas metas, cada uma com o resumo do que está salvo (D25). Perfil novo mostra o convite do tutorial (D22). Embaixo, "Como usar" e "Sair" (D10) |
| Parte do perfil | `/perfil/<parte>` | GET, POST | `veiculo`, `combustivel` (com o guia de consumo, `#guia-consumo`, CA2.5), `aplicativos` (D18), `turnos` (D19) e `metas` (mínimo, meta por hora e meta da semana, CA12.1). Cada POST valida e grava só a sua parte e volta para `/perfil` com "Salvo". Metas sem combustível vão para `/perfil/combustivel` (CA11.3) |
| Sair | `/sair` | POST | Limpa a sessão e vai para `/entrar` |
| Manutenção | `/manutencao` | GET, POST | Lista com uma linha por item e o total a cada 100 km (D25). Itens salvos ou lista pronta (`itens_para_editar`); o `?tipo=` troca entre moto e carro enquanto a lista é de exemplo (D5). O POST é o "Usar esta lista": grava a lista inteira, validada antes (CA7.3, CA11.5) |
| Item da manutenção | `/manutencao/<n>` e `/manutencao/novo` | GET, POST | A tela de um item. Salvar grava a lista inteira com o item trocado ou acrescentado, também quando ainda era a lista pronta (CA11.5) |
| Remover item | `/manutencao/<n>/remover` | POST | Tira o item e grava o resto da lista |
| Fechar turno | `/turnos/novo` | GET, POST | Data (hoje já preenchida), início e fim com os botões de turno do dia (D19), uma linha por aplicativo com ganho e corridas, ou só o total (D18), e km. Cartão "Primeiros passos" (D10). Um POST com `periodo` só preenche os horários e volta, sem salvar. Sem perfil, vai para `/perfil` com aviso (CA3.7). Com sucesso, vai para `/turnos/<id>` |
| Resultado | `/turnos/<id>` | GET | Painel com o líquido, o resumo, bruto × líquido com vereditos, os medidores (D11), o ganho por aplicativo (D18), as corridas (recolhidas) e os avisos. Com dois turnos ou mais no dia, o total do dia (CA6.7). Botões "Editar turno" e "Apagar turno" (D24) |
| Editar turno | `/turnos/<id>/editar` | GET, POST | O formulário de fechar turno, preenchido. Salva com `repositorio.editar_turno`, que recalcula com o perfil copiado no turno (D24) e mantém as corridas. Um POST com `periodo` só preenche os horários. Com sucesso, volta para `/turnos/<id>` com "Turno atualizado" |
| Apagar turno | `/turnos/<id>/apagar` | GET, POST | GET mostra a confirmação; só o POST apaga, com as corridas e os aplicativos, e vai para `/turnos` com "Turno apagado" (CA6.9) |
| Dia | `/dias/<aaaa-mm-dd>` | GET | Painel com a conta inteira do dia e os turnos dele (CA6.10). Sem turnos da pessoa ou com data inválida: 404, "Nenhum turno neste dia" |
| Apagar dia | `/dias/<aaaa-mm-dd>/apagar` | GET, POST | Confirmação e, no POST, `repositorio.apagar_dia`, só com os turnos da pessoa naquela data (CA6.10, CA6.11) |
| Lançar corrida | `/turnos/<id>/corridas` | POST | Salva a corrida e volta para `/turnos/<id>`. Com erro, mostra o resultado com o erro no cartão de corridas |
| Relatório | `/relatorio?periodo=dia\|semana\|mes&data=AAAA-MM-DD` | GET | Abas Dia, Semana e Mês com setas, o líquido em destaque, barras do líquido de cada dia (na semana e no mês) o detalhe (corridas feitas, ganho bruto, ganho líquido, km e horas), o R$/hora e o R$/km atrás de um `<details>` e a lista de turnos do período, com o total do dia que abre `/dias/<data>` (CA6.1, CA6.5, CA12.3, CA12.4, D26) |
| Histórico | `/turnos` | GET | Do mais recente ao mais antigo. Vazio mostra o botão do primeiro turno. Abas "Turnos" e "Aplicativos". No topo, uma semana por vez (a do turno mais recente, ou a escolhida com `?semana=AAAA-MM-DD`, pelas setas ou pela lista, CA12.2), com a conta inteira (`calculos.somar` e `calculos.semana_de`, D23), a meta da semana (CA12.1) e o botão do relatório. Desde a D26, a lista de turnos fica no relatório; dia com dois turnos ou mais ganha a linha do total, que abre `/dias/<data>` |
| Aplicativos | `/aplicativos` | GET | Comparação entre aplicativos em todos os turnos (D18) |
| Criar conta | `/criar-conta` | GET, POST | Inclui moto ou carro (D17). Com `?tutorial=1`, segue no tutorial depois do cadastro (D22) |

**Respostas de erro**
- **Turno de outra pessoa ou que não existe:** 404 com "Turno não encontrado", na página e no POST de corrida (P7).
- **Erro inesperado:** 500 com "Algo deu errado" e registro com stack trace no log (D8).
- **Formulário com erro:** responde 200. Depois de salvar, redireciona (302).

**Navegação (D10):** com login, abas fixas embaixo (Fechar turno, Histórico, Manutenção e Perfil), "Como usar" no topo e "Sair" só no perfil.

## Formatos na tela

| Dado | Formato |
|---|---|
| Dinheiro | Sempre com `calculos.formatar_reais`: `R$ 1.234,56` ou `−R$ 4,50` |
| R$/km com 0 km | `—` |
| Data | `DD/MM/AAAA` |
| Horário | `HH:MM` |
| Duração | `5h` ou `6h30` |
| Km | Sem casas quando inteiro (`120 km`) |
| Custo de manutenção | A cada 100 km (`R$ 12,00 a cada 100 km`, revisão D16, no lugar da D1) |
| Campos de formulário | Os números voltam com vírgula (`6,00`) |
| Medidores (`<meter>`) | Os números vão com ponto, porque é o que o HTML exige (filtro `decimal_html`) |

## Requisitos de tela (todas as páginas)

- **Largura e toque:** funcionam a partir de 360 px de largura, sem rolagem para os lados. Os alvos de toque têm pelo menos 44 px, e os campos numéricos usam `inputmode="decimal"`.
- **Rótulos e mensagens:** cada campo tem `<label>`. Os erros e avisos ficam no topo do formulário ou do cartão a que se referem.
- **Formulário com erro:** volta com o que foi digitado, menos as senhas.
- **Senha:** nunca volta para a tela nem vai para o log.
- **Contraste e foco:** contraste AA nos temas claro e escuro, e foco sempre visível (D9).

## Decisões P1 a P8

| # | Pergunta | Decisão |
|---|---|---|
| P1 | Para onde cada rota leva? | A tabela de *Telas e rotas*. Depois de criar conta, vai para o perfil, porque ainda não há perfil. Depois de entrar, vai para fechar turno. |
| P2 | Quem converte "18:00" em horário e "2026-12-11" em data? | O back-end: `validacao.para_horario` e `validacao.para_data`. A data aceita "2026-12-11" e "11/12/2026". Os erros são "Início: informe o horário como 18:30" e "Data: informe uma data, como 11/12/2026". O dublê dos testes de rota saiu em 14/12 (`e57e0f8`). |
| P3 | O protótipo destaca o campo inválido, mas o erro do back-end só traz o texto. Como saber qual campo marcar? | A mensagem aparece no topo do formulário e já cita o campo. Não há destaque por campo, para não mudar o contrato. |
| P4 | Como adicionar e remover itens de manutenção sem JavaScript? | Desde a D25, cada item tem a sua tela: "Adicionar item" abre `/manutencao/novo` e "Remover este item" é um POST em `/manutencao/<n>/remover`. Antes, "Adicionar item" reenviava o formulário e voltava com uma linha em branco a mais, e cada item tinha a caixa "Remover". Trocar moto/carro é um link (`/manutencao?tipo=carro`) e só aparece enquanto a lista é de exemplo (D5). Na lista compacta, um botão "Salvar itens" escondido no começo do formulário faz o Enter salvar (D12). |
| P5 | Erro em um item de manutenção diz qual item? | Sim, com "Item 3: " antes da mensagem de `validar_item` (ex.: "Item 3: Km entre trocas: precisa ser maior que zero"). |
| P6 | A lista pronta de exemplo já conta no cálculo? | Não. Ela só preenche o formulário, e a manutenção do perfil é R$ 0,00 até a pessoa tocar em "Salvar itens" (CA7.5). O aviso da tela diz isso (D12). |
| P7 | Turno de outra pessoa: que resposta? | 404 com "Turno não encontrado", igual a um turno que não existe, também no POST de corrida (design, *Segurança*). |
| P8 | O que a sessão guarda e de onde vem a `SECRET_KEY`? | Só o `usuario_id`. A `SECRET_KEY` vem da variável de ambiente `SECRET_KEY`, e sem ela o app não inicia. Nos testes, é um valor fixo. O cookie é `HttpOnly` e `SameSite=Lax` (design). |
