import { arquivoParaBaixar, itensResumo, linhasNaPrevia, previa } from "./lote-apresentacao.js";

const formulario = document.getElementById("form-lote");
const campoArquivo = document.getElementById("campo-arquivo");
const botaoProcessar = document.getElementById("botao-processar");
const erro = document.getElementById("lote-erro");
const aviso = document.getElementById("lote-aviso");
const progresso = document.getElementById("lote-progresso");
const barra = document.getElementById("barra-progresso");
const textoProgresso = document.getElementById("texto-progresso");
const resultado = document.getElementById("lote-resultado");
const resumoTotais = document.getElementById("resumo-totais");
const resumoTipos = document.getElementById("resumo-tipos");
const legenda = document.getElementById("previa-legenda");
const corpoPrevia = document.getElementById("previa-corpo");
const botoesFiltro = document.querySelectorAll("[data-filtro]");
const mascarar = document.getElementById("mascarar");

const numero = new Intl.NumberFormat("pt-BR");

let worker = null;
let loteAtual = null;
let nomeArquivo = "";
let filtroAtual = "todas";

function mostrarMensagem(elemento, texto) {
  elemento.textContent = texto;
  elemento.hidden = false;
}

function limparMensagens() {
  erro.hidden = true;
  aviso.hidden = true;
}

// Critério 4.5: enquanto o lote roda, não dá para iniciar outro.
function emAndamento(ativo) {
  botaoProcessar.disabled = ativo;
  campoArquivo.disabled = ativo;
  progresso.hidden = !ativo;
}

function encerrarWorker() {
  worker?.terminate();
  worker = null;
  emAndamento(false);
}

function preencherLista(lista, itens) {
  lista.replaceChildren(
    ...itens.map(([rotulo, valor]) => {
      const item = document.createElement("div");
      const termo = document.createElement("dt");
      const descricao = document.createElement("dd");
      termo.textContent = rotulo;
      descricao.textContent = numero.format(valor);
      item.append(termo, descricao);
      return item;
    }),
  );
}

function celula(texto, classe) {
  const td = document.createElement("td");
  td.textContent = texto;
  if (classe) td.className = classe;
  return td;
}

function mostrarPrevia() {
  const { linhas, totalNoFiltro } = previa(loteAtual, filtroAtual);

  corpoPrevia.replaceChildren(
    ...linhas.map((linha) => {
      const tr = document.createElement("tr");
      const situacao = linha.valida ? (linha.duplicada ? "Válida · duplicada" : "Válida") : "Inválida";
      tr.append(
        celula(numero.format(linha.numero)),
        celula(linha.chave || "(vazia)", "mono"),
        celula(linha.tipoRotulo),
        celula(situacao, linha.valida ? "situacao--valida" : "situacao--invalida"),
        celula(linha.valida ? linha.formatada : linha.motivo, linha.valida ? "mono" : ""),
      );
      return tr;
    }),
  );

  legenda.textContent =
    totalNoFiltro === 0
      ? "Nenhuma linha neste filtro."
      : totalNoFiltro > linhasNaPrevia
        ? `Mostrando as primeiras ${linhasNaPrevia} de ${numero.format(totalNoFiltro)} linhas. As demais estão na planilha anotada.`
        : `Mostrando ${numero.format(totalNoFiltro)} ${totalNoFiltro === 1 ? "linha" : "linhas"}.`;
}

function mostrarLote(lote) {
  loteAtual = lote;
  const { totais, porTipo } = itensResumo(lote.resumo);
  preencherLista(resumoTotais, totais);
  preencherLista(resumoTipos, porTipo);
  selecionarFiltro("todas");
  resultado.hidden = false;
}

function selecionarFiltro(filtro) {
  filtroAtual = filtro;
  for (const botao of botoesFiltro) {
    botao.setAttribute("aria-pressed", String(botao.dataset.filtro === filtro));
  }
  mostrarPrevia();
}

function iniciar(arquivo) {
  limparMensagens();
  resultado.hidden = true;
  loteAtual = null;
  nomeArquivo = arquivo.name;

  barra.removeAttribute("value");
  textoProgresso.textContent = "Lendo a planilha…";
  emAndamento(true);

  worker = new Worker(new URL("./lote-worker.js", import.meta.url), { type: "module" });
  worker.addEventListener("message", ({ data }) => {
    if (data.tipo === "progresso") {
      const porcentagem = Math.floor((data.processadas / data.total) * 100);
      barra.value = porcentagem;
      textoProgresso.textContent = `${numero.format(data.processadas)} de ${numero.format(data.total)} linhas (${porcentagem}%)`;
    } else if (data.tipo === "concluido") {
      encerrarWorker();
      mostrarLote(data.lote);
    } else {
      encerrarWorker();
      mostrarMensagem(erro, `Não foi possível conferir a planilha: ${data.mensagem}.`);
    }
  });
  worker.addEventListener("error", () => {
    encerrarWorker();
    mostrarMensagem(erro, "Não foi possível conferir a planilha. Recarregue a página e tente de novo.");
  });
  worker.postMessage(arquivo);
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const [arquivo] = campoArquivo.files;
  if (!arquivo) {
    limparMensagens();
    mostrarMensagem(erro, "Escolha um arquivo CSV para conferir.");
    return;
  }
  iniciar(arquivo);
});

// Cancelar descarta o lote inteiro: nenhum resultado parcial é mostrado.
document.getElementById("cancelar-lote").addEventListener("click", () => {
  encerrarWorker();
  mostrarMensagem(aviso, "Conferência cancelada. Nenhum resultado foi gerado.");
  campoArquivo.focus();
});

for (const botao of botoesFiltro) {
  botao.addEventListener("click", () => selecionarFiltro(botao.dataset.filtro));
}

// O download é gerado na própria página, sem enviar nada a um servidor.
document.getElementById("baixar").addEventListener("click", () => {
  const { nome, conteudo } = arquivoParaBaixar(loteAtual, nomeArquivo, { mascarar: mascarar.checked });
  const url = URL.createObjectURL(new Blob([conteudo], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
});
