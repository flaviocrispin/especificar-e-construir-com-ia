# Roteiro da apresentação: FechaTurno (18/12/2026)

> Rascunho: Franciele (Pessoa A), 16/12/2026; refeito em 17/12 para as telas em lista (D25, D26) e a suíte de 517 testes. Revisão: Gustavo (Pessoa B), 17/12/2026, com o vídeo no lugar da demonstração ao vivo. A divisão final das falas a dupla combina em 17/12.
> Formato do professor (`../feedback-laboratorio.md`): **4 minutos de apresentação e 1 de perguntas**, com cinco partes:
> 1. problema e funcionalidade, com o protótipo (30 s);
> 2. demonstração rápida;
> 3. saída dos testes ao vivo;
> 4. uma decisão em que a dupla discordou do agente;
> 5. o que fariam diferente.
>
> **Como a dupla dividiu:** o Gustavo fala 1 minuto (partes 1 e 4), um vídeo de 1min45s faz a demonstração (parte 2) e a Franciele fala 1 minuto (partes 3 e 5). A decisão (4) vem antes do vídeo para cada pessoa falar uma vez só, e os testes ficam para o fim, quando a suíte já terminou.

## Resumo

| # | Parte | Tempo | Quem fala | O que aparece na tela |
|---|---|---|---|---|
| 0 | Disparar o `pytest` no terminal 2 | 0:00 (2 s) | Franciele | terminal 2 |
| 1 | Problema e funcionalidade | 0:00–0:30 | Gustavo | protótipo: [`resultado.html`](prototipo/resultado.html) |
| 4 | Decisão em que discordamos do agente | 0:30–1:00 | Gustavo | `revisao.md`, "Rejeitado" |
| 2 | Demonstração: o vídeo | 1:00–2:45 | o vídeo (narração do Gustavo) | `FechaTurno-video-v3.mp4` em tela cheia |
| 3 | Testes ao vivo | 2:45–3:15 | Franciele | terminal 2, com a saída pronta |
| 5 | O que faríamos diferente | 3:15–3:45 | Franciele | — |
| | Folga | 3:45–4:00 | — | — |
| | Perguntas | 4:00–5:00 | os dois | app aberto, se precisar mostrar algo |

**Por que o `pytest` começa no segundo 0:** a suíte inteira leva quase 2 minutos (513 testes levaram 1min41s no computador da Franciele em 17/12; cada teste de conta gera um hash de senha). Começando junto com a fala, em 2:45 a saída já está pronta, e continua sendo a suíte inteira, rodando ao vivo na frente da turma.

**O que o vídeo mostra (o app de verdade, gravado com dados reais da moto do Gustavo):** o Gustavo na moto à noite e a pergunta "quanto sobrou de verdade?"; criar a conta escolhendo moto e cadastrar a Crosser 150; informar o combustível (38 km/l, R$ 5,99); cadastrar as peças (óleo Yamalube, R$ 119,90 a cada 1.000 km); fechar o turno das 18h às 23h (iFood R$ 160,00, km 4.854 → 4.900) e ver **R$ 139,79** de lucro real; o relatório por dia, semana e mês, a meta da semana e qual aplicativo rendeu mais.

## Antes da aula (no máximo 15 minutos antes)

Comandos no PowerShell, na pasta `gustavo-e-franciele\projeto-final`, num clone limpo do branch (tarefa T3 do plano), depois de `git pull --no-rebase`.

**1. Terminal 1, o app, com um banco só da apresentação:**

```
$env:SECRET_KEY = "apresentacao-18-12"
python -c "from fechaturno.app import criar_app; from fechaturno import repositorio; criar_app(repositorio.conectar('apresentacao.db')).run(port=5000, threaded=False)"
```

**2. Navegador (plano B do vídeo):** abrir `http://127.0.0.1:5000`, ligar o DevTools em modo celular (375 px) e aumentar o zoom para a turma enxergar. Preparar a conta, como no teste de clique:
- **criar conta:** Ana, `ana@exemplo.com`, senha `senha1234`, **moto**;
- **perfil**, uma tela por linha da lista, cada uma com **Salvar**:
  - **Combustível:** 40 km/l e R$ 6,00;
  - **Seus aplicativos:** **iFood** e **99Food**;
  - **Suas metas:** mínimo R$ 1,30 e meta R$ 25,00 por hora, sem meta da semana;
- **manutenção:** a lista de exemplo tem 6 itens. Deixar só dois, que somam R$ 15,00 a cada 100 km:
  - **Óleo e filtro:** já vem com R$ 120,00 a cada 1.000 km;
  - **Relação:** abrir, trocar para R$ 300,00 a cada 10.000 km e **Salvar**;
  - os outros quatro: abrir cada um e tocar em **Remover este item**;
- **parar** na tela **Fechar turno**, sem fechar nenhum turno. O cartão "Primeiros passos" deve mostrar **2 de 3**. Não abrir o tutorial.

**3. Abas e janelas, nesta ordem:**
1. o protótipo, `docs/prototipo/resultado.html`;
2. o `docs/revisao.md`, aberto em "Rejeitado";
3. o vídeo `FechaTurno-video-v3.mp4` (1min45s) aberto no player, em tela cheia, pausado no primeiro quadro e com o som do computador ligado e testado;
4. o app, na tela Fechar turno, só como plano B do vídeo e para as perguntas.

**4. Terminal 2, na mesma pasta:** deixar digitado, **sem apertar Enter**:

```
python -m pytest -q
```

**5. Ensaio:** rodar o roteiro inteiro uma vez com cronômetro. Se passar de 4 minutos, cortar da parte 5, e nunca da demonstração nem dos testes.

## Roteiro

### 0. Disparar os testes (0:00)

Franciele aperta **Enter** no terminal 2 e volta para o navegador. Ninguém comenta ainda.

### 1. Problema e funcionalidade (0:00–0:30), com o protótipo — Gustavo

Na tela: `prototipo/resultado.html`.

> "Eu sou motoboy de aplicativo. No fim do dia, o app mostra só o ganho bruto. Fica de fora o combustível e o desgaste da moto: óleo, pneu, freio, relação. Na minha moto, a manutenção custa mais por km do que a gasolina, e ninguém vê isso.
> O FechaTurno resolve no fim do dia: você fecha o turno e vê quanto sobrou de verdade, quanto rendeu cada km e cada hora, e se bateu o mínimo e a meta que você escolheu."

*Fonte: spec, "Por quê", e os números da moto do Gustavo no vídeo (R$ 7,25 de gasolina e R$ 12,96 de manutenção num turno de 46 km).*

### 4. Uma decisão em que discordamos do agente (0:30–1:00) — Gustavo

Na tela: o `revisao.md`, em "Rejeitado", item 2.

> "O agente propôs um 'avaliador de corrida': digitar valor e km quando a corrida aparece, para decidir se aceita. A gente rejeitou: no meio de uma entrega ninguém para e digita dois números. O produto virou o fechamento do turno, usado com calma no fim do dia. E o agente também queria deixar a manutenção de fora; rejeitamos, porque sem o desgaste o lucro fica inflado."

*Fonte: `revisao.md`, "Rejeitado", itens 2 e 3. Se faltar tempo, contar só o item 2.*

### 2. Demonstração (1:00–2:45): o vídeo

Gustavo dá o play e não fala por cima: a narração já está no vídeo, com legenda.

**Plano B:** se o vídeo não tocar ou ficar sem som, fazer a demonstração ao vivo no app (aba 4), com a conta da Ana preparada antes:

Na tela: o app, em Fechar turno.

| Faz | Fala |
|---|---|
| Mostra o cartão "Primeiros passos" (2 de 3) | "A conta da Ana já tem o perfil e a manutenção. Falta fechar o primeiro turno." |
| Toca em **Janta** | "Um toque preenche das 18:00 às 23:00. A data de hoje já vem." |
| Preenche **iFood** R$ 120,00 em 14 corridas e **99Food** R$ 60,00 em 6 | "Em vez de lançar corrida por corrida, ela informa o total de cada aplicativo." |
| Preenche km **12000** → **12120** e toca em **Fechar turno** | "O km vem do painel da moto, então já conta o km rodado vazio." |
| Aponta o painel: **R$ 144,00** | "Dos R$ 180,00 que o app mostrou, sobraram R$ 144,00: menos R$ 18,00 de combustível e R$ 18,00 de manutenção." |
| Aponta os medidores | "R$ 28,80 por hora atingiu a meta de R$ 25,00. Mas R$ 1,20 por km ficou abaixo do mínimo de R$ 1,30. O turno pagou a hora, mas não o km." |
| Aponta o ganho por aplicativo | "E por corrida, o 99Food pagou mais: R$ 10,00, contra R$ 8,57 do iFood." |

*Valores calculados à mão e conferidos no app em 16/12 (`docs/teste-de-clique.md`, "Resultado esperado").*

**Plano B:** se o app travar, mostrar o mesmo turno no protótipo (`prototipo/resultado.html`) e seguir. Não depurar na frente da turma.


### 3. Testes ao vivo (2:45–3:15) — Franciele

Na tela: o terminal 2, com a saída pronta.

> "Esta é a suíte inteira, que começou a rodar quando a gente começou a falar: 517 testes passando. Toda regra nasceu de um teste que falhava antes: no histórico, cada `feat` vem depois de um `test`. Os valores esperados são calculados à mão, a partir dos exemplos do PRD, e nunca com a própria função."

Se o número mudar até lá, falar o número que estiver na tela.

**Se a suíte ainda estiver rodando:** falar a frase sobre o TDD enquanto ela termina. **Se algum teste falhar ao vivo:** ler o nome do teste e dizer o que ele protege. Não esconder. Não tentar corrigir na hora.

### 5. O que faríamos diferente (3:15–3:45) — Franciele

Escolher **dois** itens antes do ensaio. Os candidatos abaixo vêm do que está registrado no repositório:

- **Segurar o escopo.** Em 15/12 entraram o ganho por aplicativo, os turnos do dia e o tutorial, e o professor pediu "nada novo sem estar na spec". Em 16/12, as novidades já vieram com spec e teste antes (D23 a D26), mas a suíte quase dobrou de tempo e o professor pediu para parar. Faríamos uma data de congelamento combinada desde o começo.
- **Combinar antes de mudar a decisão do outro.** Uma melhoria de 15/12 trocou uma decisão já tomada (D16 no lugar da D1) e trouxe JavaScript (D22) sem conversa antes. Faríamos uma conversa curta antes de cada mudança de decisão.
- **Protótipo e teste de clique mais cedo.** O protótipo chegou ao branch da entrega depois do back-end, e o teste de clique ficou para o fim.
- **Testar o que a pessoa vê, e não só o HTML.** Um `<script>` dentro do título da aba passou por todos os testes, até alguém olhar a tela (`3778cfd`).


## Perguntas prováveis (1 minuto)

| Pergunta | Resposta curta | Fonte |
|---|---|---|
| Por que não integrar com o iFood ou a Uber? | As plataformas não dão acesso aberto aos dados do entregador. O total por aplicativo resolve a parte de não lançar corrida por corrida. | PRD, *Fora do escopo*; D18 |
| Por que `Decimal`, e não `float`? | Com `float`, 0,1 + 0,2 não é 0,3. O caso "igual ao mínimo conta como atingiu" poderia falhar por um erro de arredondamento. | Design, alternativa 2; CA4.2 |
| Se eu mudar o preço da gasolina, os turnos antigos mudam? | Não. Cada turno guarda uma cópia do perfil da época. | Premissa 6; CA6.2 |
| E se a pessoa errar um número do turno? | Dá para editar o turno: ele é recalculado com o perfil da época, e as corridas lançadas continuam. Apagar pede confirmação. | CA6.8, CA6.9; D24 |
| Uma pessoa vê os turnos da outra? | Não. Toda consulta filtra pelo usuário, e o turno de outra pessoa responde "Turno não encontrado", igual a um que não existe. | CA6.3; D7 |
| Por que manutenção por km, e não por semana? | Por semana, uma semana fraca pagaria o mesmo desgaste de uma cheia. Por km, o custo acompanha o uso. | Design, alternativa 3 |
| E o JavaScript? | Só como extra, para os botões dos turnos do dia e o tutorial. Todo cálculo fica no servidor, e o app funciona sem ele. | Design, seção 4; D22 |

## Depois da aula

1. Terminal 1: `Ctrl+C`.
2. Apagar o banco da apresentação: `Remove-Item apresentacao.db`.
