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
  function criarCard(produto, favorito) {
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
    if (modo === "achados") item.appendChild(criarCoracao(favorito));
    return item;
  }

  // Favoritar (US16) é de outra spec: o coração só muda na tela, nada é salvo.
  function criarCoracao(marcado) {
    var botao = el("button", "fav");
    botao.type = "button";
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", "20");
    svg.setAttribute("height", "20");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.25");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    var caminho = document.createElementNS(ns, "path");
    caminho.setAttribute("d", "M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z");
    svg.appendChild(caminho);
    botao.appendChild(svg);
    function pintar(ligado) {
      botao.setAttribute("aria-pressed", ligado ? "true" : "false");
      botao.setAttribute("aria-label", ligado ? "Tirar dos favoritos" : "Salvar nos favoritos");
      botao.style.background = ligado ? "var(--orange-deep)" : "var(--surface-raised)";
      botao.style.color = ligado ? "var(--on-orange-deep)" : "var(--ink)";
      svg.setAttribute("fill", ligado ? "currentColor" : "none");
    }
    pintar(!!marcado);
    botao.addEventListener("click", function () {
      pintar(botao.getAttribute("aria-pressed") !== "true");
    });
    return botao;
  }

  function centavos(texto) {
    var digitos = String(texto || "").replace(/\D/g, "");
    return digitos ? parseInt(digitos, 10) : 0;
  }

  // Faixa "Imperdíveis pra você": os que baixaram de preço, com o selo do desconto.
  function mostrarImperdiveis(produtos) {
    var faixa = document.getElementById("imperdiveis");
    if (!faixa) return;
    limpar(faixa);
    produtos.filter(function (produto) { return produto.preco_anterior; }).forEach(function (produto) {
      var item = criarCard(produto, true);
      var antes = centavos(produto.preco_anterior);
      var agora = centavos(produto.preco);
      var selo = el("span", "da-sticker da-sticker-sm da-sticker-pink",
        antes > agora ? "-" + Math.round((1 - agora / antes) * 100) + "%" : "Baixou!");
      selo.setAttribute("aria-hidden", "true");
      item.appendChild(selo);
      Array.prototype.forEach.call(item.querySelectorAll("a, button"), function (alvo) {
        alvo.tabIndex = -1; // a faixa é aria-hidden: nada nela recebe foco
      });
      faixa.appendChild(item);
    });
    iniciarRolagem(faixa);
  }

  // Régua de onda com o coração: acompanha a rolagem, rola pelos botões e pode ser arrastada.
  function iniciarRolagem(faixa) {
    var trilho = document.querySelector(".wtrack");
    if (!trilho || faixa.dataset.pronto) return;
    faixa.dataset.pronto = "1";
    var onda = trilho.querySelector(".wwave");
    var preenchido = trilho.querySelector(".wfill");
    var bolinha = trilho.querySelector(".wknob");
    var coracao = bolinha.querySelector("svg");
    var botoesRolar = document.querySelectorAll("[data-rolar]");

    function maximo() { return Math.max(0, faixa.scrollWidth - faixa.clientWidth); }
    function atualizar() {
      var fracao = maximo() ? Math.min(1, Math.max(0, faixa.scrollLeft / maximo())) : 0;
      var posicao = "calc(14px + (100% - 28px) * " + fracao.toFixed(4) + ")";
      bolinha.style.left = posicao;
      preenchido.style.width = posicao;
      var desloca = (-faixa.scrollLeft * 0.35).toFixed(1) + "px 50%";
      onda.style.webkitMaskPosition = desloca;
      onda.style.maskPosition = desloca;
      coracao.style.transform = "rotate(" + Math.round(faixa.scrollLeft * 0.5) + "deg)";
      Array.prototype.forEach.call(botoesRolar, function (botao) {
        var fim = botao.getAttribute("data-rolar") === "1" ? fracao > 0.995 : fracao < 0.005;
        botao.classList.toggle("no-fim", fim);
      });
    }
    faixa.addEventListener("scroll", atualizar, { passive: true });
    window.addEventListener("resize", atualizar);
    Array.prototype.forEach.call(botoesRolar, function (botao) {
      botao.addEventListener("click", function () {
        faixa.scrollBy({ left: Number(botao.getAttribute("data-rolar")) * 576, behavior: "smooth" });
      });
    });

    // Arrastar a faixa com o mouse (no toque, a rolagem já é nativa).
    faixa.addEventListener("pointerdown", function (evento) {
      if (evento.button !== 0 || evento.pointerType === "touch") return;
      var x0 = evento.clientX, inicio = faixa.scrollLeft, moveu = false;
      function mover(e) {
        if (Math.abs(e.clientX - x0) > 4) { moveu = true; faixa.classList.add("arrastando"); }
        if (moveu) faixa.scrollLeft = inicio - (e.clientX - x0);
      }
      function soltar() {
        window.removeEventListener("pointermove", mover);
        window.removeEventListener("pointerup", soltar);
        faixa.classList.remove("arrastando");
        if (moveu) faixa.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true });
      }
      window.addEventListener("pointermove", mover);
      window.addEventListener("pointerup", soltar);
    });

    // Arrastar o coração pela régua.
    trilho.addEventListener("pointerdown", function (evento) {
      if (evento.button !== 0) return;
      evento.preventDefault();
      trilho.classList.add("pegando");
      function irPara(e) {
        var caixa = trilho.getBoundingClientRect();
        var fracao = Math.min(1, Math.max(0, (e.clientX - caixa.left - 14) / (caixa.width - 28)));
        faixa.scrollLeft = fracao * maximo();
      }
      function soltar() {
        trilho.classList.remove("pegando");
        window.removeEventListener("pointermove", irPara);
        window.removeEventListener("pointerup", soltar);
      }
      irPara(evento);
      window.addEventListener("pointermove", irPara);
      window.addEventListener("pointerup", soltar);
    });
    atualizar();
  }

  function mostrarLista(produtos) {
    lista.removeAttribute("aria-busy");
    limpar(lista);
    var destaques = document.getElementById("destaques");
    if (destaques && !categoria) {
      limpar(destaques);
      produtos.slice(0, 2).forEach(function (produto) {
        destaques.appendChild(criarCard(produto));
      });
      destaques.hidden = produtos.length === 0;
    }
    if (produtos.length === 0) {
      mostrarAviso(LISTA_VAZIA); // CS20
      return;
    }
    limpar(aviso);
    if (modo === "achados") mostrarImperdiveis(produtos);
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
