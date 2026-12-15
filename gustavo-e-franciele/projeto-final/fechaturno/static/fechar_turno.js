// Tela de fechar turno: extras que só deixam o preenchimento mais rápido.
// Sem este arquivo tudo continua funcionando (o servidor valida e soma).
(function () {
  "use strict";

  function numero(texto) {
    var limpo = (texto || "").trim().replace(/\./g, "").replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(limpo)) return null;
    return parseFloat(limpo);
  }

  function reais(valor) {
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  // Revisão D18: "Outro aplicativo" cria mais uma linha; a soma aparece embaixo.
  var lista = document.querySelector("[data-linhas-app]");
  var botaoMais = document.querySelector("[data-mais-app]");
  var soma = document.querySelector("[data-soma-apps]");
  if (lista && botaoMais && soma) {
    botaoMais.hidden = false;
    botaoMais.addEventListener("click", function () {
      var linhas = lista.querySelectorAll(".linha-app");
      var nova = linhas[linhas.length - 1].cloneNode(true);
      var n = linhas.length + 1;
      nova.querySelectorAll("input").forEach(function (campo) {
        var base = campo.name;
        campo.value = "";
        campo.id = base + n;
        nova.querySelector('label[for^="' + base + '"]').htmlFor = base + n;
      });
      lista.appendChild(nova);
      nova.querySelector("input").focus();
    });

    var atualizar = function () {
      var total = 0;
      var preenchidos = 0;
      lista.querySelectorAll('input[name="valor_app"]').forEach(function (campo) {
        var valor = numero(campo.value);
        if (valor !== null) { total += valor; preenchidos += 1; }
      });
      soma.textContent = preenchidos ? "Total do turno: " + reais(total) : "";
    };
    lista.addEventListener("input", atualizar);
    atualizar();
  }

  // Revisão D19: tocar num turno do dia preenche início e fim na hora, sem recarregar.
  var inicio = document.getElementById("inicio");
  var fim = document.getElementById("fim");
  document.querySelectorAll("button.periodo").forEach(function (botao) {
    botao.addEventListener("click", function (evento) {
      if (!inicio || !fim) return;
      evento.preventDefault();
      inicio.value = botao.dataset.inicio;
      fim.value = botao.dataset.fim;
      document.querySelectorAll("button.periodo").forEach(function (outro) {
        outro.classList.toggle("escolhido", outro === botao);
        outro.setAttribute("aria-pressed", outro === botao ? "true" : "false");
      });
    });
  });
})();
