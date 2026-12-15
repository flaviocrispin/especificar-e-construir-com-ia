# Protótipo: exemplos de entrada e saída da CLI

> **Status:** versão 1 (14/12/2026). Entrega da Aula 04.
> Como a interface é a linha de comando (`docs/design.md`), o protótipo são exemplos de entrada e saída que cobrem os mesmos estados de uma tela. Cada bloco cita os critérios de aceite do `docs/prd.md` que ele mostra.

## Convenções

- Em todos os exemplos, **agora = 08/12/2026 às 10:00**, salvo quando indicado. Na demonstração, isso se fixa com `--agora "08/12/2026 10:00"`. Aqui a opção foi omitida para os exemplos ficarem curtos.
- `$` marca o que a estudante digita. O resto é o que a aplicação imprime.
- **Código de saída:** 0 deu certo, 1 erro de entrada ou de arquivo, 2 erro de uso. Mensagens de erro saem no stderr.
- **Formato de cada entrega na visão:** `#id [Matéria] Título, DD/MM às HH:MM, tempo relativo`. No grupo Hoje, a data é trocada por "até HH:MM". Entrega sem horário aparece com 23:59, que é o prazo que ela tem.
- **Grupos vazios não aparecem.** O resumo aparece sempre que há pelo menos uma entrega na visão.

Estas escolhas de formato (vírgulas, títulos em maiúsculas, grupos vazios omitidos) não estavam fixadas no PRD. Os exemplos passam a ser a referência para os testes da interface.

---

## 1. Visão com os três grupos (CA2, CA5, CA11, CA26)

```
$ python -m prazos
1 atrasada, 1 para hoje

ATRASADAS
  #5 [Física I] Relatório 2, 05/12 às 23:59, venceu há 3 dias

HOJE
  #7 [APA] Trabalho 1, até 18:00

PRÓXIMOS 7 DIAS
  #3 [Cálculo II] Lista 3, 12/12 às 23:59, em 4 dias
```

## 2. Vazio (CA14)

Vale para três situações: nenhuma entrega registrada, o `prazos.json` ainda não existe, ou nenhuma entrega pendente cai na janela.

```
$ python -m prazos
Nenhuma entrega pendente nos próximos 7 dias.
```

## 3. Só atrasadas (CA2, CA4, CA37)

O resumo mostra a contagem zerada de hoje. Prazos de dias anteriores contam dias de calendário. Prazos de hoje contam horas ou, abaixo de 1 hora, minutos.

```
$ python -m prazos
3 atrasadas, 0 para hoje

ATRASADAS
  #1 [Química Geral] Lista 4, 07/12 às 23:59, venceu há 1 dia
  #2 [Cálculo II] Quiz 5, 08/12 às 09:00, venceu há 1 hora
  #4 [Física I] Pré-relatório 3, 08/12 às 09:40, venceu há 20 minutos
```

## 4. Muitas entregas (50 registradas)

19 das 50 entram na visão. As outras 31 estão concluídas ou vencem depois de 15/12. Não há paginação: tudo o que está na janela aparece. Dentro do grupo, a ordem é pelo prazo e, no mesmo instante, pela matéria (#3 antes de #27, CA28).

```
$ python -m prazos
4 atrasadas, 3 para hoje

ATRASADAS
  #2 [Física I] Relatório 1, 01/12 às 23:59, venceu há 7 dias
  #5 [Física I] Relatório 2, 05/12 às 23:59, venceu há 3 dias
  #11 [Química Geral] Lista 4, 07/12 às 18:00, venceu há 1 dia
  #14 [Cálculo II] Quiz 5, 08/12 às 08:00, venceu há 2 horas

HOJE
  #7 [APA] Trabalho 1, até 18:00
  #18 [Inglês Instrumental] Resumo do texto 3, até 20:00
  #21 [Estatística] Lista 2, até 23:59

PRÓXIMOS 7 DIAS
  #22 [Química Geral] Relatório de laboratório 3, 09/12 às 08:00, em 1 dia
  #23 [Estatística] Exercícios do cap. 4, 09/12 às 23:59, em 1 dia
  #19 [APA] Prova 2, 10/12 às 14:00, em 2 dias
  #24 [Física I] Lista 6, 10/12 às 23:59, em 2 dias
  #26 [Inglês Instrumental] Glossário, 11/12 às 23:59, em 3 dias
  #3 [Cálculo II] Lista 3, 12/12 às 23:59, em 4 dias
  #27 [Física I] Relatório 3, 12/12 às 23:59, em 4 dias
  #29 [Estatística] Seminário, 13/12 às 10:00, em 5 dias
  #30 [APA] Lista 5, 14/12 às 23:59, em 6 dias
  #31 [Química Geral] Lista 5, 14/12 às 23:59, em 6 dias
  #32 [Cálculo II] Prova 3, 15/12 às 08:00, em 7 dias
  #33 [Inglês Instrumental] Apresentação, 15/12 às 23:59, em 7 dias
```

Com 20 linhas a visão ainda cabe numa tela de terminal. Se ficar longa demais no uso real, um limite por grupo é uma ideia para depois (fora do escopo desta versão).

## 5. Registrar

### Com horário (CA15)

```
$ python -m prazos registrar "Cálculo II" "Lista 3" 12/12/2026 --hora 23:59
Entrega registrada: #1 [Cálculo II] Lista 3, 12/12 às 23:59
```

### Sem ano e sem horário (CA1, CA18)

```
$ python -m prazos registrar "Cálculo II" "Lista 3" 12/12
Entrega registrada: #1 [Cálculo II] Lista 3, 12/12 às 23:59
```

### Fora da janela de 7 dias (CA16)

```
$ python -m prazos registrar "Cálculo II" "Prova 2" 20/12/2026
Entrega registrada: #4 [Cálculo II] Prova 2, 20/12 às 23:59
Vence daqui a 12 dias; aparecerá na visão a partir de 13/12.
```

### Data sem ano que já passou neste ano (CA20)

`01/12` já passou em 2026, então vale 01/12/2027.

```
$ python -m prazos registrar "Física I" "Relatório final" 01/12
Entrega registrada: #5 [Física I] Relatório final, 01/12/2027 às 23:59
Vence daqui a 358 dias; aparecerá na visão a partir de 24/11/2027.
```

### Prazo que já passou (CA17, CA21)

```
$ python -m prazos registrar "Física I" "Relatório 1" 01/12/2026
Entrega registrada: #6 [Física I] Relatório 1, 01/12 às 23:59
Atenção: este prazo já passou.
```

### Virada de ano (CA19)

```
$ python -m prazos --agora "30/12/2026 10:00" registrar "Cálculo II" "Lista 8" 03/01
Entrega registrada: #7 [Cálculo II] Lista 8, 03/01/2027 às 23:59
```

## 6. Erros de entrada (nada é guardado, código 1)

### Data inválida (CA12, CA22)

```
$ python -m prazos registrar "Física I" "Lista 5" 30/02/2026
Data inválida: "30/02/2026". Use DD/MM/AAAA ou DD/MM, por exemplo 12/12/2026.

$ python -m prazos registrar "Física I" "Lista 5" amanhã
Data inválida: "amanhã". Use DD/MM/AAAA ou DD/MM, por exemplo 12/12/2026.

$ python -m prazos registrar "Física I" "Lista 5" 29/02
Data inválida: "29/02" seria 29/02/2027, que não existe. Use DD/MM/AAAA ou DD/MM.
```

### Horário inválido (CA23)

```
$ python -m prazos registrar "Física I" "Lista 5" 12/12 --hora 18h
Horário inválido: "18h". Use HH:MM, de 00:00 a 23:59, por exemplo 18:00.
```

### Matéria ou título em branco (CA13)

```
$ python -m prazos registrar "  " "Lista 5" 12/12
A matéria não pode ficar em branco.

$ python -m prazos registrar "Física I" "" 12/12
O título não pode ficar em branco.
```

### Duplicata (CA24, CA36)

Já existe `#3 [Cálculo II] Lista 3, 12/12 às 23:59`, pendente. Maiúsculas, acentos e espaços nas pontas são ignorados.

```
$ python -m prazos registrar "calculo ii " "Lista 3" 12/12/2026 --hora 23:59
Essa entrega já está registrada (#3).
```

## 7. Concluir (CA29, CA30, CA31)

```
$ python -m prazos concluir 3
Entrega #3 concluída: [Cálculo II] Lista 3

$ python -m prazos concluir 9
Entrega #9 não encontrada. Veja os números na visão: python -m prazos

$ python -m prazos concluir 3
Entrega #3 já está concluída.
```

Os dois últimos saem com código 1 e não alteram o arquivo.

## 8. `prazos.json` corrompido (CA35, CA42)

O arquivo não é sobrescrito, nem na visão nem no registro.

```
$ python -m prazos
Não foi possível ler o arquivo de entregas:
  C:\Users\...\projeto-final\prazos.json
Ele não foi alterado. Abra-o num editor de texto para corrigir, ou peça ajuda mostrando este arquivo.
```

Com `--debug`, a mesma mensagem aparece e, depois dela, o traceback:

```
$ python -m prazos --debug
Não foi possível ler o arquivo de entregas:
  C:\Users\...\projeto-final\prazos.json
Ele não foi alterado. Abra-o num editor de texto para corrigir, ou peça ajuda mostrando este arquivo.

Traceback (most recent call last):
  ...
json.decoder.JSONDecodeError: Expecting ',' delimiter: line 7 column 5 (char 142)
```

## 9. Erros de uso (CA38, CA41, código 2)

Sem "usage:" nem "error:" do argparse.

```
$ python -m prazos registrar "Cálculo II" "Lista 3"
Faltou informar a data. Exemplos no README.

$ python -m prazos concluir
Faltou informar o número da entrega. Exemplos no README.

$ python -m prazos apagar 3
Comando desconhecido: "apagar". Os comandos são registrar e concluir. Exemplos no README.

$ python -m prazos --agora "30/02/2026 10:00"
Opção --agora: data inválida "30/02/2026 10:00". Use "DD/MM/AAAA HH:MM", por exemplo "08/12/2026 10:00".
```

## 10. Ajuda (`--help`)

É o que a outra dupla recebe no teste de uso (seção 11). Os cabeçalhos "usage:", "positional arguments:" e "options:" ficam em inglês, como registrado no `docs/design.md`.

```
$ python -m prazos --help
usage: prazos [-h] [--arquivo CAMINHO] [--agora "DD/MM/AAAA HH:MM"] [--debug] {registrar,concluir} ...

Organizador de prazos da faculdade. Sem comando, mostra o que está atrasado,
o que vence hoje e o que vence nos próximos 7 dias.

positional arguments:
  {registrar,concluir}
    registrar           registra uma entrega: matéria, título, data e, se quiser, --hora
    concluir            marca uma entrega como concluída pelo número (#)

options:
  -h, --help            mostra esta ajuda
  --arquivo CAMINHO     usa outro arquivo de entregas no lugar do prazos.json
  --agora "DD/MM/AAAA HH:MM"
                        finge que agora é esta data e hora (para a demonstração)
  --debug               mostra o erro técnico completo

Exemplos:
  python -m prazos
  python -m prazos registrar "Cálculo II" "Lista 3" 12/12 --hora 23:59
  python -m prazos concluir 3
```

```
$ python -m prazos registrar --help
usage: prazos registrar [-h] [--hora HH:MM] materia titulo data

positional arguments:
  materia       nome da matéria; use aspas se tiver espaço, ex.: "Cálculo II"
  titulo        nome da entrega; use aspas se tiver espaço, ex.: "Lista 3"
  data          DD/MM/AAAA ou DD/MM (sem ano, vale a próxima vez que a data chegar)

options:
  -h, --help    mostra esta ajuda
  --hora HH:MM  horário-limite; sem ele, vale até 23:59
```

## 11. Teste de uso com outra dupla (adaptação do teste de clique)

**Roteiro**

1. Entregar à outra dupla só a saída do `python -m prazos --help` (seção 10) e um terminal na pasta do projeto, com `--arquivo teste.json` já explicado.
2. Tarefa: **"Registre uma entrega e veja o que vence hoje."**
3. Não ajudar. Anotar cada travada: onde, o que a pessoa tentou e o que a destravou.

**Anotações**

| Dupla testadora | Data | Onde travou | O que tentou | Mudança que vamos fazer |
|---|---|---|---|---|
| | | | | |
