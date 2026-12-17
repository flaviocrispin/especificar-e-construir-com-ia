# Teste de clique: "feche o turno de hoje"

> Autoria: Franciele (Pessoa A), 16/12/2026; preparação refeita em 17/12 para o perfil e a manutenção em lista (D25). Revisão: Gustavo (Pessoa B).
> Pedido no retorno da aula 4 (atualização de 15/12): pedir a outra dupla para "fechar o turno de hoje" sem ajuda, de preferência no celular, e registrar onde a pessoa travou.
> Cada problema encontrado vira uma decisão no [`revisao.md`](revisao.md). Se a decisão for mudar uma tela, a mudança vira uma tarefa com TDD no [`plano.md`](plano.md).

## Objetivo

Descobrir se quem nunca usou o FechaTurno consegue, **sozinho e no próprio celular**:

1. fechar o turno de hoje com os números de um turno de verdade;
2. entender no resultado se o turno valeu a pena.

**Meta**, tirada dos objetivos do PRD: fechar o turno **em menos de 1 minuto**, contado do toque em "Fechar turno" (na aba ou no botão do histórico vazio) até a tela do resultado, sem ajuda e com os números certos.

## Quem e quanto tempo

- **Participantes:** 1 ou 2 pessoas de outra dupla, que nunca usaram o app. Cada uma faz o teste sozinha; a outra não assiste.
- **Equipe da dupla:** uma pessoa conduz e fala; a outra só anota.
- **Aparelho:** o celular do participante, com o navegador que ele usa no dia a dia.
- **Duração:** cerca de 10 minutos por pessoa, com 5 minutos de preparação antes.

## Preparação (antes de chamar o participante)

Comandos no PowerShell, na pasta `gustavo-e-franciele\projeto-final`, depois de `git pull --no-rebase`.

### 1. Subir o app na rede local, com um banco só para o teste

```
$env:SECRET_KEY = "teste-de-clique"
python -c "from fechaturno.app import criar_app; from fechaturno import repositorio; criar_app(repositorio.conectar('teste-clique.db')).run(host='0.0.0.0', port=5000, threaded=False)"
```

- O banco `teste-clique.db` é separado do `fechaturno.db` e não vai para o Git, porque o `.gitignore` já ignora `*.db`.
- Se o Windows perguntar sobre o firewall, permita só em **rede privada**.
- O app fica aberto para quem está na mesma rede: suba só durante o teste e desligue logo depois (passo "Depois do teste").

### 2. Descobrir o endereço do computador

```
ipconfig
```

Na placa Wi-Fi, anote o **Endereço IPv4** (ex.: `192.168.0.15`). No celular, ligado **na mesma rede Wi-Fi**, o endereço é `http://192.168.0.15:5000`.

**Se o celular não abrir** (algumas redes de escola isolam os aparelhos): faça o teste no computador, com o DevTools em 375 px, e anote isso no registro. O teste vale, mas com a ressalva de que não foi no celular.

### 3. Preparar a conta no celular do participante

Feito pela pessoa que conduz, **no celular do participante**, antes de entregá-lo:

1. **Criar conta:**
   - nome "Teste";
   - e-mail `teste1@exemplo.com` (`teste2@...` para o segundo participante);
   - senha `senha1234`;
   - veículo **moto**.
2. **Perfil:** a tela é uma lista. Abrir cada linha, preencher e tocar em **Salvar**:
   - **Combustível:** consumo 40 km/l e preço R$ 6,00;
   - **Seus aplicativos:** marcar **iFood** e **99Food**;
   - **Suas metas:** mínimo R$ 1,30 por km e meta R$ 25,00 por hora; a meta da semana fica em branco.
   - **Não** tocar em "Começar o tutorial": o teste é justamente sem ajuda.
3. **Manutenção:** a lista de exemplo da moto tem 6 itens. Deixar só dois, que somam R$ 15,00 a cada 100 km (R$ 0,15 por km):
   - **Óleo e filtro:** já vem com R$ 120,00 a cada 1.000 km (R$ 12,00 a cada 100 km);
   - **Relação:** abrir, trocar para R$ 300,00 a cada 10.000 km (R$ 3,00 a cada 100 km) e tocar em **Salvar**;
   - os outros quatro: abrir cada um e tocar em **Remover este item**.
   - Conferir no topo da lista: "Manutenção total R$ 15,00 a cada 100 km".
4. **Não fechar nenhum turno.** Deixar o celular na tela de **Histórico**, para que o participante precise achar sozinho onde se fecha um turno. Com a conta vazia, o histórico mostra "Nenhum turno fechado ainda" e o botão **Fechar o primeiro turno**: usar esse botão ou a aba **Fechar turno** vale igual.

## Roteiro de quem conduz

Ler em voz alta, sem improvisar:

> "Obrigada por ajudar. Estamos testando o app, não você: se algo ficar difícil, o problema é do app. Vou te dar uma tarefa e um papel com os números. Tente fazer sozinho e vá falando em voz alta o que está pensando, o que procura e o que estranha. Eu não posso ajudar durante a tarefa, mas no fim a gente conversa."

### Tarefa 1: fechar o turno de hoje

Entregar o cartão abaixo, impresso ou escrito num papel. Ele **não** diz quais botões tocar.

> **O seu turno de hoje**
> Você trabalhou de moto **das 18:00 às 23:00**.
> - No **iFood**, ganhou **R$ 120,00** em **14** corridas.
> - No **99Food**, ganhou **R$ 60,00** em **6** corridas.
>
> O painel da moto marcava **12.000 km** quando você saiu e **12.120 km** quando voltou.
>
> **Tarefa:** feche o turno de hoje no FechaTurno.

Começar o cronômetro quando o participante pegar o celular.

### Tarefa 2: o turno valeu a pena?

Na tela do resultado, perguntar:

> "Pela sua meta por hora, hoje valeu a pena? E pelo mínimo por km?"

### Quando ajudar

Nunca durante a tarefa, com uma exceção: se a pessoa ficar **2 minutos parada** no mesmo ponto ou desistir, dê a menor dica possível (ex.: "o que você procura está nas abas de baixo") e marque **"com ajuda"** no registro. A dica é um achado, não uma falha do participante.

### Perguntas finais

1. "O que foi mais difícil?"
2. "Teve alguma palavra ou número que você não entendeu?"
3. "Você usaria isso no fim do seu turno? Por quê?"

## Resultado esperado (calculado à mão)

O mesmo turno da jornada J2 da spec e do CA9.1 do PRD:

| O que aparece | Valor | Conta |
|---|---|---|
| Ganho | R$ 180,00 | R$ 120,00 + R$ 60,00 |
| Km rodados e duração | 120 km em 5h | 12.120 − 12.000; 18:00 → 23:00 |
| Combustível | R$ 18,00 | 120 ÷ 40 × R$ 6,00 |
| Manutenção | R$ 18,00 | 120 × R$ 0,15 |
| **Líquido** | **R$ 144,00** | R$ 180,00 − R$ 18,00 − R$ 18,00 |
| R$/km líquido | R$ 1,20, **abaixo** do mínimo de R$ 1,30 | R$ 144,00 ÷ 120 |
| R$/hora líquido | R$ 28,80, **atingiu** a meta de R$ 25,00 | R$ 144,00 ÷ 5 |
| Por aplicativo | iFood R$ 8,57 por corrida (67%); 99Food R$ 10,00 por corrida (33%) | 120 ÷ 14; 60 ÷ 6; 120 ÷ 180; 60 ÷ 180 |

A resposta certa da tarefa 2 é: **pela meta por hora, valeu** (R$ 28,80 contra R$ 25,00); **pelo mínimo por km, não** (R$ 1,20 contra R$ 1,30).

## Depois do teste

1. No terminal do app, `Ctrl+C` para desligar.
2. Apagar o banco do teste: `Remove-Item teste-clique.db`.
3. Passar a limpo o registro abaixo no mesmo dia, enquanto a lembrança está fresca.

## Registro

Copie o bloco abaixo uma vez por participante.

### Participante N

- **Data e hora:**
- **Quem conduziu / quem anotou:**
- **Participante** (só o primeiro nome ou "Pessoa 1"; nada de e-mail ou telefone):
- **Aparelho e navegador** (ex.: Android, Chrome; ou "computador, DevTools 375 px"):
- **Já tinha usado o FechaTurno?** sim / não

| Tarefa | Conseguiu? | Tempo | Ajuda? | Números certos? |
|---|---|---|---|---|
| 1. Fechar o turno de hoje | sim / não | m:ss | não / sim (qual dica) | líquido R$ 144,00? sim / não |
| 2. Valeu a pena? | sim / não | — | não / sim | hora "atingiu" e km "abaixo"? sim / não |

**Onde travou ou hesitou** (em ordem; o que a pessoa disse entre aspas):

| # | Tela | O que aconteceu | O que a pessoa disse |
|---|---|---|---|
| 1 | | | |

**Respostas às perguntas finais:**
1. Mais difícil:
2. Palavra ou número que não entendeu:
3. Usaria?

### Participante 1 (registro de 17/12/2026)

- **Data:** 17/12/2026.
- **Quem testou:** Franciele, no site publicado (`https://gufechaturno.duckdns.org`).
- **Resultado, contado pelo Gustavo:** ela usou o site e aprovou; nenhum problema foi relatado.
- **Ressalvas:** a Franciele é da própria dupla e já conhecia o app, então este registro não cumpre o pedido de uma pessoa de outra dupla, sem ajuda. O tempo, o aparelho e os números do turno não foram anotados.
- **Se houver tempo antes da aula:** repetir com uma pessoa de outra dupla, seguindo o roteiro acima, e registrar como Participante 2.

## Problemas encontrados e decisões

Preencher depois de todos os participantes. Um problema que apareceu com mais de uma pessoa vem primeiro.

| # | Problema | Quantas pessoas | Gravidade (impediu / atrasou / incomodou) | Decisão no `revisao.md` | Tarefa no plano |
|---|---|---|---|---|---|
| — | Nenhum problema relatado no teste da Franciele (17/12) | 0 | — | — | — |

**Regra:** mudar uma tela por causa do teste segue o TDD do plano:
1. um teste em `tests/test_rotas.py`, mostrado falhando;
2. commit `test(rotas): ...`;
3. a implementação mínima;
4. commit `fix(rotas): ...`.

Um problema que não for corrigido antes da apresentação fica registrado na decisão como "aceito, fica para depois", com o motivo.
