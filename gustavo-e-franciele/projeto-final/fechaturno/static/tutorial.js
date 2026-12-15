// Tutorial guiado (revisão D22): destaca um ponto por vez nas telas de verdade.
//
// Como as telas marcam os passos:
//   data-tour="1"              ordem do passo na tela
//   data-tour-titulo / -texto  o que aparece na caixa
//   data-tour-proxima="/x"     depois que a pessoa salvar, o tutorial segue para /x
//   data-tour-proxima="enviar" o próximo passo vem da tela que abre depois do envio
//   data-tour-fim              último passo do tutorial inteiro
//
// O tutorial começa com ?tutorial=1 na URL e fica ligado (sessionStorage) até a
// pessoa concluir ou pular. Sem JavaScript, o app funciona igual, só sem o tutorial.
(function () {
  "use strict";

  var LIGADO = "fechaturno-tutorial";
  var SEGUE = "fechaturno-tutorial-segue";

  function guardar(chave, valor) {
    try {
      if (valor === null) sessionStorage.removeItem(chave);
      else sessionStorage.setItem(chave, valor);
    } catch (e) { /* navegação privada sem storage: o tutorial só dura esta tela */ }
  }

  function ler(chave) {
    try { return sessionStorage.getItem(chave); } catch (e) { return null; }
  }

  if (new URLSearchParams(location.search).get("tutorial") === "1") guardar(LIGADO, "1");
  if (ler(LIGADO) !== "1") return;

  // Com o tutorial rodando, o convite para começá-lo não precisa aparecer.
  document.querySelectorAll(".convite-tutorial").forEach(function (convite) { convite.hidden = true; });

  var passos = Array.prototype.slice.call(document.querySelectorAll("[data-tour]"))
    .sort(function (a, b) { return Number(a.dataset.tour) - Number(b.dataset.tour); });
  var temErro = document.querySelector("main .erro") !== null;

  // Montagem da caixa (fica presa embaixo, acima das abas)
  var caixa = document.createElement("section");
  caixa.className = "tutorial-caixa";
  caixa.setAttribute("role", "dialog");
  caixa.setAttribute("aria-live", "polite");
  caixa.setAttribute("aria-label", "Tutorial");
  caixa.innerHTML =
    '<p class="tutorial-contagem"></p><h2 class="tutorial-titulo"></h2><p class="tutorial-texto"></p>' +
    '<div class="tutorial-botoes"><button type="button" class="tutorial-pular">Sair do tutorial</button>' +
    '<button type="button" class="botao tutorial-seguir"></button></div>';
  document.body.appendChild(caixa);
  var contagem = caixa.querySelector(".tutorial-contagem");
  var titulo = caixa.querySelector(".tutorial-titulo");
  var texto = caixa.querySelector(".tutorial-texto");
  var seguir = caixa.querySelector(".tutorial-seguir");
  var pular = caixa.querySelector(".tutorial-pular");
  var atual = null;
  var acaoDoBotao = null;

  function limparDestaque() {
    if (atual) atual.classList.remove("tutorial-alvo");
    atual = null;
  }

  function mostrar(conteudo) {
    contagem.textContent = conteudo.contagem || "";
    titulo.textContent = conteudo.titulo;
    texto.textContent = conteudo.texto;
    seguir.textContent = conteudo.botao;
    acaoDoBotao = conteudo.acao;
    caixa.hidden = false;
    document.body.classList.add("com-tutorial");
    seguir.focus({ preventScroll: true });
  }

  function encerrar() {
    guardar(LIGADO, null);
    guardar(SEGUE, null);
    limparDestaque();
    caixa.remove();
    document.body.classList.remove("com-tutorial");
  }

  function esconder() {
    limparDestaque();
    caixa.hidden = true;
    document.body.classList.remove("com-tutorial");
  }

  function passo(indice) {
    var alvo = passos[indice];
    limparDestaque();
    atual = alvo;
    alvo.classList.add("tutorial-alvo");
    alvo.scrollIntoView({ block: "center", behavior: "smooth" });
    var ultimo = indice === passos.length - 1;
    var proxima = alvo.dataset.tourProxima;
    var conteudo = {
      contagem: "Passo " + (indice + 1) + " de " + passos.length + " nesta tela",
      titulo: alvo.dataset.tourTitulo || "",
      texto: alvo.dataset.tourTexto || "",
      botao: "Próximo",
      acao: function () { passo(indice + 1); }
    };
    if (ultimo && alvo.hasAttribute("data-tour-fim")) {
      conteudo.botao = "Concluir";
      conteudo.acao = function () {
        encerrar();
      };
    } else if (ultimo && proxima) {
      // O próximo passo depende de a pessoa salvar ou enviar o formulário.
      conteudo.botao = "Entendi";
      conteudo.acao = esconder;
      var formulario = alvo.closest("form") || document.querySelector("main form.formulario");
      if (formulario) {
        formulario.addEventListener("submit", function () { guardar(SEGUE, proxima); }, { once: true });
      }
    } else if (ultimo) {
      conteudo.botao = "Entendi";
      conteudo.acao = esconder;
    }
    mostrar(conteudo);
  }

  seguir.addEventListener("click", function () { if (acaoDoBotao) acaoDoBotao(); });
  pular.addEventListener("click", encerrar);
  document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape" && !caixa.hidden) esconder();
  });

  var segue = ler(SEGUE);
  if (segue && !temErro) {
    guardar(SEGUE, null);
    if (segue !== "enviar" && segue !== location.pathname) {
      // Voltou da gravação para a mesma tela: oferece ir para a próxima.
      var nomes = { "/manutencao": "a manutenção", "/turnos/novo": "fechar o primeiro turno" };
      mostrar({
        contagem: "Salvo",
        titulo: "Pronto, guardado",
        texto: "Agora vamos para " + (nomes[segue] || "a próxima tela") + ".",
        botao: "Continuar",
        acao: function () { location.href = segue; }
      });
      return;
    }
  }
  if (passos.length) passo(0);  // tela sem passos: o tutorial só espera a próxima
})();
