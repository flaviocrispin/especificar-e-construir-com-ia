# Constituição: FechaTurno

> Rascunho: Franciele (Pessoa A), 16/12/2026. Revisão: Gustavo (Pessoa B), 17/12/2026.
> Ponto de partida: a sugestão do professor no retorno da aula 7, conferida contra o que a dupla já pratica no repositório.

Os princípios abaixo valem para qualquer mudança no projeto, feita por nós ou pelo agente. Se uma tarefa, uma sugestão do agente ou outro documento (PRD, design, spec, plano) entrar em conflito com eles, vale a constituição: a gente para, discute e registra a decisão no [`revisao.md`](revisao.md). Mudar um princípio exige o acordo das duas pessoas, registrado como decisão.

## 1. Toda regra nasce de um teste que falha

Primeiro o teste, com o valor esperado calculado à mão, depois a implementação mínima. Um teste nunca é afrouxado nem apagado para passar.

- **Por quê:** o teste é a prova de que a regra do PRD foi entendida; se o valor esperado viesse da própria função, ele não provaria nada.
- **Na prática:** um commit `test(...)` antes de cada `feat(...)`. Um teste que passa de primeira é conferido por mutação: estragar de propósito a linha que ele protege, ver o teste falhar e desfazer.
- **Evidência:** 65 commits `test` e 60 `feat` no histórico, contados em 17/12 (ex.: `7f013f9` → `090d2b5`, duração com virada da meia-noite); os testes que passaram de primeira e foram conferidos por mutação ("O que a IA errou", itens 4 a 6, no `revisao.md`).

## 2. Dinheiro nunca usa float, e o arredondamento é explícito

Todo valor em dinheiro é `Decimal`, do formulário ao banco. Arredondar para 2 casas (`ROUND_HALF_UP`) acontece só no resultado.

- **Por quê:** quem usa o app decide se vale a pena trabalhar com base nesses números; um centavo que some ou aparece faz a conta da tela não fechar.
- **Na prática:** a conta que aparece na tela sempre fecha (R$ 180,00 − R$ 18,00 − R$ 18,00 = R$ 144,00), e o veredito compara o valor que a pessoa vê.
- **Evidência:** `test_devolve_decimal_exato_sem_erro_de_float`, `test_meio_centavo_de_combustivel_arredonda_para_cima`, `test_dinheiro_volta_como_decimal_exato` e `test_compara_o_valor_arredondado_que_aparece_na_tela`; "Aceito com ressalva", itens 5 e 6, no `revisao.md`.

## 3. Mudar o perfil não muda os turnos já fechados

O turno guarda o perfil e a manutenção da época em que foi fechado. Mudar o preço do combustível, o consumo ou os itens de manutenção vale só para os próximos turnos. Quando a pessoa corrige um número digitado errado num turno, ele é recalculado com o perfil da época, e não com o de hoje (D24).

- **Por quê:** o histórico é o registro do que aconteceu; se o passado mudasse junto com o perfil, a pessoa não conseguiria comparar um mês com outro.
- **Evidência:** `test_turno_antigo_mantem_o_perfil_da_epoca` e `test_turno_antigo_mantem_a_manutencao_da_epoca`; `test_editar_recalcula_com_o_perfil_da_epoca`; CA6.2, CA6.8 e CA7.6 do PRD; premissa 6; decisão D24.

## 4. Cada pessoa só vê os próprios dados

Toda consulta com dados de turno, perfil, veículo ou manutenção filtra pelo usuário logado. Turno de outra pessoa responde igual a um turno que não existe. Senha só como hash, e senha, nome e telefone nunca vão para o log.

- **Por quê:** ganho e rotina de trabalho são informações pessoais; o app não pode confirmar nem que o turno de outra pessoa existe.
- **Evidência:** `test_turno_de_outra_pessoa_responde_404`, `test_nao_adiciona_corrida_em_turno_de_outro_usuario`, `test_turno_de_outra_pessoa_nao_edita_nem_apaga` e `test_post_no_dia_de_outra_pessoa_nao_apaga_nada`; decisão D7 no `revisao.md`; item "Segurança" do [`design.md`](design.md).

## 5. Toda sugestão do agente é revisada, e a decisão fica registrada

O agente propõe; quem decide é a dupla. O que foi rejeitado, corrigido ou aceito com ressalva vai para o `revisao.md`, com o motivo e quem decidiu. O que não está no PRD, no design ou na spec é perguntado, não inventado.

- **Por quê:** o agente escreve rápido e com confiança, inclusive quando erra; sem registro, a mesma discussão volta, e ninguém sabe por que o projeto é como é.
- **Evidência:** no `revisao.md`, as seções "Rejeitado" (a CLI e o avaliador de corrida na hora, entre outros), "Corrigido", "Aceito com ressalva", as decisões D1 a D26 e "O que a IA errou e como corrigimos".
