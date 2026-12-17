/*
 * "Achados" (variação A do plano): busca os cards na API e monta a lista.
 * Estados: carregando -> lista | vazia | falha (CS20 a CS23).
 * Filtro por categoria no botão "Filtros", grupo "Tipo" (US11; CS08, CS06 a CS05).
 * Tudo é montado com textContent, nunca com HTML vindo dos dados.
 */
(function () {
  "use strict";

  // Textos da spec (iguais a desapega/dominio/mensagens.py).
  var CARREGANDO = "Carregando produtos...";
  var LISTA_VAZIA = "Ainda não há produtos por aqui.";
  var FALHA = "Não foi possível carregar os produtos.";
  var TENTAR_NOVAMENTE = "Tentar novamente";
  var NADA_COM_FILTROS = "Nada por aqui com esses filtros";
  var LIMPAR_FILTROS = "Limpar filtros";

  var RESERVADOS = 8; // espaços reservados enquanto carrega
  var TONS = ["lilac", "lime", "butter", "pink"];

  var lista = document.getElementById("lista");
  var aviso = document.getElementById("aviso");
  var contagem = document.getElementById("contagem");
  var ativos = document.getElementById("filtros-ativos");
  var categoria = ""; // filtro aplicado; "" é "Tudo"
  var rascunho = "";  // escolha no menu, antes de "Aplicar filtros"
  var todos = null;   // lista completa, para contar os resultados no menu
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

  // CS20: mensagem e espaços reservados no lugar dos cards.
  function mostrarCarregando() {
    mostrarAviso(CARREGANDO);
    contagem.textContent = "";
    limpar(lista);
    lista.setAttribute("aria-busy", "true");
    for (var i = 0; i < RESERVADOS; i++) {
      var item = el("li", "reservado");
      item.setAttribute("aria-hidden", "true");
      item.appendChild(el("i"));
      item.appendChild(el("i"));
      item.appendChild(el("i"));
      lista.appendChild(item);
    }
  }

  // CS22 e CS23: mensagem de falha e botão que busca de novo, sem recarregar a página.
  function mostrarFalha() {
    lista.removeAttribute("aria-busy");
    limpar(lista);
    contagem.textContent = "";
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

  // CS12 a CS15: foto, condição no canto da foto, nome, preço (ou "Doação") e local.
  // CS03 e CS25: o card é um link que o teclado aciona.
  function criarCard(produto, favorito) {
    var card = el("a", "da-card");
    card.href = "/produto/" + encodeURIComponent(produto.id);

    var midia = el("div", "da-card-media da-bg-" + tom(produto.id));
    var foto = el("img");
    foto.src = "/" + produto.foto;
    foto.alt = "";
    midia.appendChild(foto);
    var condicao = el("span", "da-card-cond", produto.condicao);
    condicao.setAttribute("data-cond", String(produto.condicao || "").toLowerCase());
    midia.appendChild(condicao);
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
    item.appendChild(criarCoracao(favorito));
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
      svg.setAttribute("fill", ligado ? "currentColor" : "none");
    }
    pintar(!!marcado);
    botao.addEventListener("click", function () {
      var ligar = botao.getAttribute("aria-pressed") !== "true";
      pintar(ligar);
      // O vermelho nasce no centro e cresce até preencher o círculo (só ao marcar).
      botao.classList.add("tocado");
      botao.classList.remove("enchendo");
      if (ligar) { void botao.offsetWidth; botao.classList.add("enchendo"); }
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

    // Como no protótipo: a régua persegue a rolagem quadro a quadro (suave), o coração gira
    // enquanto a faixa anda e, quando ela para, completa a volta e fica em pé.
    var alvo = 0, alvoOnda = 0;                  // para onde a régua vai
    var atual = 0, atualOnda = 0, giro = 0;      // onde a régua está agora
    var segurando = false, quadro = 0;

    function maximo() { return Math.max(0, faixa.scrollWidth - faixa.clientWidth); }
    function pintar() {
      var posicao = "calc(14px + (100% - 28px) * " + atual.toFixed(4) + ")";
      bolinha.style.left = posicao;
      preenchido.style.width = posicao;
      var desloca = atualOnda.toFixed(1) + "px 50%";
      onda.style.webkitMaskPosition = desloca;
      onda.style.maskPosition = desloca;
      coracao.style.transform = "rotate(" + Math.round(giro) + "deg)";
      bolinha.style.transform = segurando ? "scale(1.25)" : "";
    }
    function passo() {
      atual += (alvo - atual) * 0.2;
      atualOnda += (alvoOnda - atualOnda) * 0.2;
      var bruto = -atualOnda * 1.5;
      var andando = segurando || Math.abs(alvo - atual) > 0.002;
      var giroAlvo = andando ? bruto : Math.round(bruto / 360) * 360;
      giro += (giroAlvo - giro) * 0.18;
      var parou = !segurando && Math.abs(alvo - atual) < 0.0008 &&
        Math.abs(alvoOnda - atualOnda) < 0.3 && Math.abs(giroAlvo - giro) < 0.5;
      if (parou) { atual = alvo; atualOnda = alvoOnda; giro = giroAlvo; }
      pintar();
      quadro = parou ? 0 : requestAnimationFrame(passo);
    }
    function animar() { if (!quadro) quadro = requestAnimationFrame(passo); }
    function atualizar() {
      alvo = maximo() ? Math.min(1, Math.max(0, faixa.scrollLeft / maximo())) : 0;
      alvoOnda = -faixa.scrollLeft * 0.35;
      Array.prototype.forEach.call(botoesRolar, function (botao) {
        var fim = botao.getAttribute("data-rolar") === "1" ? alvo > 0.995 : alvo < 0.005;
        botao.classList.toggle("no-fim", fim);
      });
      animar();
    }
    function segurar(sim) { segurando = sim; animar(); }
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
        if (!moveu && Math.abs(e.clientX - x0) > 4) { moveu = true; faixa.classList.add("arrastando"); segurar(true); }
        if (moveu) faixa.scrollLeft = inicio - (e.clientX - x0);
      }
      function soltar() {
        window.removeEventListener("pointermove", mover);
        window.removeEventListener("pointerup", soltar);
        faixa.classList.remove("arrastando");
        if (moveu) segurar(false);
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
      faixa.classList.add("arrastando");   // sem encaixe nos cards enquanto arrasta o coração
      segurar(true);
      function irPara(e) {
        var caixa = trilho.getBoundingClientRect();
        var fracao = Math.min(1, Math.max(0, (e.clientX - caixa.left - 14) / (caixa.width - 28)));
        faixa.scrollLeft = fracao * maximo();
      }
      function soltar() {
        trilho.classList.remove("pegando");
        faixa.classList.remove("arrastando");
        segurar(false);
        window.removeEventListener("pointermove", irPara);
        window.removeEventListener("pointerup", soltar);
      }
      irPara(evento);
      window.addEventListener("pointermove", irPara);
      window.addEventListener("pointerup", soltar);
    });
    atualizar();
  }

  function rotuloProdutos(n) {
    return n === 1 ? "1 produto" : n + " produtos";
  }

  function mostrarLista(produtos) {
    lista.removeAttribute("aria-busy");
    limpar(lista);
    if (!categoria) {
      todos = produtos;
      mostrarImperdiveis(produtos); // a faixa usa a lista completa, sem filtro
    }
    if (produtos.length === 0) {
      contagem.textContent = "";
      if (categoria) {
        // CS11: a categoria não tem nenhum produto.
        mostrarAviso(NADA_COM_FILTROS);
        var botao = el("button", "da-btn da-btn-brand", LIMPAR_FILTROS);
        botao.type = "button";
        botao.addEventListener("click", function () { aplicar(""); });
        aviso.appendChild(botao);
      } else {
        mostrarAviso(LISTA_VAZIA); // CS21
      }
      return;
    }
    limpar(aviso);
    contagem.textContent = rotuloProdutos(produtos.length); // CS05
    produtos.forEach(function (produto, i) {
      var item = criarCard(produto);
      item.firstChild.style.setProperty("--da-delay", Math.min(i, 11) * 50 + "ms"); // entrada em cascata
      lista.appendChild(item);
    });
  }

  function endereco() {
    var url = "/api/achados";
    return categoria ? url + "?categoria=" + encodeURIComponent(categoria) : url;
  }

  function carregar() {
    var pedido = ++pedidoAtual;
    mostrarCarregando();
    fetch(endereco(), { headers: { Accept: "application/json" } })
      .then(function (resposta) {
        if (resposta.status === 401) {
          window.location.assign("/entrar"); // CS02: a sessão acabou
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

  // ---- Menu lateral "Filtros", só com o grupo "Tipo" (US11, variante A) ----
  var botaoFiltros = document.getElementById("abrir-filtros");
  var selo = document.getElementById("filtros-selo");
  var menu = document.getElementById("menu-filtros");
  var opcoes = menu.querySelectorAll("[data-tipo]");
  var resultados = document.getElementById("filtros-resultados");

  // CS07: o rodapé conta os resultados da escolha, antes de aplicar.
  function pintarRascunho() {
    Array.prototype.forEach.call(opcoes, function (opcao) {
      opcao.setAttribute("aria-pressed", opcao.getAttribute("data-tipo") === rascunho ? "true" : "false");
    });
    if (!todos) {
      resultados.textContent = "";
      return;
    }
    var n = rascunho
      ? todos.filter(function (produto) { return produto.categoria === rascunho; }).length
      : todos.length;
    resultados.textContent = n === 1 ? "1 resultado" : n + " resultados";
  }

  // CS08 e CS10: a categoria aplicada vira etiqueta removível, e o botão mostra quantos filtros estão ativos.
  function pintarAtivos() {
    limpar(ativos);
    selo.hidden = !categoria;
    selo.textContent = categoria ? "1" : "";
    botaoFiltros.setAttribute("aria-label", categoria ? "Filtros, 1 ativo" : "Filtros");
    if (!categoria) return;
    var etiqueta = el("span", "fchip", categoria);
    var tirar = el("button", "xb", "×");
    tirar.type = "button";
    tirar.setAttribute("aria-label", "Tirar filtro " + categoria);
    tirar.addEventListener("click", function () { aplicar(""); botaoFiltros.focus(); });
    etiqueta.appendChild(tirar);
    ativos.appendChild(etiqueta);
    var limparTudo = el("button", "linkbtn", LIMPAR_FILTROS);
    limparTudo.type = "button";
    limparTudo.addEventListener("click", function () { aplicar(""); botaoFiltros.focus(); });
    ativos.appendChild(limparTudo);
  }

  function aplicar(novaCategoria) {
    categoria = novaCategoria;
    pintarAtivos();
    carregar();
  }

  botaoFiltros.addEventListener("click", function () {
    rascunho = categoria; // CS06: abre com o filtro que está valendo marcado
    pintarRascunho();
    menu.showModal();
  });
  Array.prototype.forEach.call(opcoes, function (opcao) {
    opcao.addEventListener("click", function () {
      rascunho = opcao.getAttribute("data-tipo");
      pintarRascunho();
    });
  });
  document.getElementById("filtros-limpar-tudo").addEventListener("click", function () {
    rascunho = "";
    pintarRascunho();
  });
  document.getElementById("filtros-fechar").addEventListener("click", function () {
    menu.close(); // CS09: fechar sem aplicar não muda a lista
  });
  menu.addEventListener("click", function (evento) {
    if (evento.target === menu) menu.close(); // clique no fundo escuro
  });
  document.getElementById("filtros-aplicar").addEventListener("click", function () {
    menu.close();
    if (rascunho !== categoria) aplicar(rascunho);
  });

  carregar();
})();
