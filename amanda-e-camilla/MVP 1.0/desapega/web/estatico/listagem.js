/*
 * Listagem de produtos (variação A do plano): busca os cards na API e monta a lista.
 * Estados: carregando -> lista | vazia | falha (CS19 a CS22).
 * Tudo é montado com textContent, nunca com HTML vindo dos dados.
 */
(function () {
  "use strict";

  // Textos da spec (iguais a desapega/dominio/mensagens.py).
  var CARREGANDO = "Carregando produtos...";
  var LISTA_VAZIA = "Ainda não há produtos por aqui.";
  var FALHA = "Não foi possível carregar os produtos.";
  var TENTAR_NOVAMENTE = "Tentar novamente";

  var LIMITE_VITRINE = 8;
  var TONS = ["lilac", "lime", "butter", "pink"];

  var lista = document.getElementById("lista");
  var aviso = document.getElementById("aviso");
  var modo = lista.getAttribute("data-modo"); // "vitrine" ou "achados"
  var categoria = "";
  var pedidoAtual = 0;

  function el(tag, classe, texto) {
    var elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  }

  function limpar(elemento) {
    while (elemento.firstChild) elemento.removeChild(elemento.firstChild);
  }

  function mostrarAviso(texto) {
    limpar(aviso);
    aviso.appendChild(el("p", null, texto));
  }

  // CS19: mensagem e espaços reservados no lugar dos cards.
  function mostrarCarregando() {
    mostrarAviso(CARREGANDO);
    limpar(lista);
    lista.setAttribute("aria-busy", "true");
    for (var i = 0; i < LIMITE_VITRINE; i++) {
      var item = el("li", "reservado");
      item.setAttribute("aria-hidden", "true");
      item.appendChild(el("i"));
      item.appendChild(el("i"));
      item.appendChild(el("i"));
      lista.appendChild(item);
    }
  }

  // CS21 e CS22: mensagem de falha e botão que busca de novo, sem recarregar a página.
  function mostrarFalha() {
    lista.removeAttribute("aria-busy");
    limpar(lista);
    mostrarAviso(FALHA);
    var botao = el("button", "da-btn da-btn-primary", TENTAR_NOVAMENTE);
    botao.type = "button";
    botao.addEventListener("click", carregar);
    aviso.appendChild(botao);
  }

  function tom(id) {
    var soma = 0;
    for (var i = 0; i < id.length; i++) soma += id.charCodeAt(i);
    return TONS[soma % TONS.length];
  }

  // CS11 a CS14: foto, condição no canto da foto, nome, preço (ou "Doação") e local.
  // CS06: na vitrine o card não é link. CS09 e CS24: em "Achados", é um link que o teclado aciona.
  function criarCard(produto) {
    var card;
    if (modo === "achados") {
      card = el("a", "da-card");
      card.href = "/produto/" + encodeURIComponent(produto.id);
    } else {
      card = el("article", "da-card");
    }

    var midia = el("div", "da-card-media da-bg-" + tom(produto.id));
    var foto = el("img");
    foto.src = "/" + produto.foto;
    foto.alt = "";
    midia.appendChild(foto);
    midia.appendChild(el("span", "da-card-cond", produto.condicao));
    card.appendChild(midia);

    var corpo = el("div", "da-card-body");
    corpo.appendChild(el("h3", "da-card-title", produto.titulo));
    var linha = el("div", "da-card-row");
    var doacao = produto.preco === "Doação";
    var etiqueta = el("span", "da-tag da-tag-sm " + (doacao ? "da-tag-sun" : "da-tag-orange"));
    etiqueta.appendChild(el("span", "da-tag-hole"));
    etiqueta.appendChild(document.createTextNode(produto.preco));
    if (produto.preco_anterior) {
      etiqueta.appendChild(el("span", "da-sr", ", antes "));
      etiqueta.appendChild(el("s", "da-tag-was preco-anterior", produto.preco_anterior));
    }
    linha.appendChild(etiqueta);
    linha.appendChild(el("span", "da-card-loc", produto.local));
    corpo.appendChild(linha);
    card.appendChild(corpo);

    var item = el("li");
    item.appendChild(card);
    return item;
  }

  function mostrarLista(produtos) {
    lista.removeAttribute("aria-busy");
    limpar(lista);
    if (produtos.length === 0) {
      mostrarAviso(LISTA_VAZIA); // CS20
      return;
    }
    limpar(aviso);
    produtos.forEach(function (produto) {
      lista.appendChild(criarCard(produto));
    });
  }

  function endereco() {
    if (modo === "achados") return "/api/achados";
    var url = "/api/vitrine";
    return categoria ? url + "?categoria=" + encodeURIComponent(categoria) : url;
  }

  function carregar() {
    var pedido = ++pedidoAtual;
    mostrarCarregando();
    fetch(endereco(), { headers: { Accept: "application/json" } })
      .then(function (resposta) {
        if (resposta.status === 401) {
          window.location.assign("/entrar"); // CS08: a sessão acabou
          return new Promise(function () {});
        }
        if (!resposta.ok) throw new Error("HTTP " + resposta.status);
        return resposta.json();
      })
      .then(function (dados) {
        if (pedido === pedidoAtual) mostrarLista(dados.produtos);
      })
      .catch(function () {
        if (pedido === pedidoAtual) mostrarFalha();
      });
  }

  // CS04, CS05 e CS24: categorias como botões com aria-pressed.
  var botoes = document.querySelectorAll("[data-categoria]");
  Array.prototype.forEach.call(botoes, function (botao) {
    botao.addEventListener("click", function () {
      Array.prototype.forEach.call(botoes, function (outro) {
        var ativo = outro === botao;
        outro.setAttribute("aria-pressed", ativo ? "true" : "false");
        outro.classList.toggle("da-chip-on", ativo);
      });
      categoria = botao.getAttribute("data-categoria");
      carregar();
    });
  });

  carregar();
})();
