(function () {
  var errs = [];
  function note(t) { if (errs.length < 3) errs.push(t); }
  // Regista falhas de carregamento (ex.: ficheiro JS não encontrado) para o aviso abaixo
  window.addEventListener("error", function (e) {
    var t = e && e.target;
    if (t && t.tagName === "SCRIPT") note("Falha ao carregar " + (t.getAttribute("src") || "script"));
    else if (e && e.message) note(String(e.message).slice(0, 140));
  }, true);

  try {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      var el = document.getElementById("adx-boot-splash");
      if (el) el.className += " adx-splash-offline";
      var m = document.getElementById("adx-boot-msg");
      if (m) m.textContent = "Sem conexão com a internet";
    }
  } catch (e) {}

  // Watchdog: se o React não arrancou em 10 s, mostra erro + "Tentar novamente" (em vez de ficar preso)
  setTimeout(function () {
    var el = document.getElementById("adx-boot-splash");
    if (!el || window.__adxReact) return;
    var m = document.getElementById("adx-boot-msg");
    if (m) m.textContent = "Não foi possível iniciar o sistema";
    var bar = el.querySelector(".adx-splash-bar");
    if (bar) bar.style.display = "none";
    var body = el.querySelector(".adx-splash-body");
    if (!body) return;
    var wrap = document.createElement("div");
    wrap.className = "adx-splash-actions";
    if (errs.length) {
      var p = document.createElement("p");
      p.className = "adx-splash-hint";
      p.style.marginTop = "0";
      p.textContent = errs.join(" · ");
      wrap.appendChild(p);
    }
    var b = document.createElement("button");
    b.type = "button";
    b.className = "adx-splash-btn";
    b.textContent = "Tentar novamente";
    b.addEventListener("click", function () { location.reload(); });
    wrap.appendChild(b);
    body.appendChild(wrap);
  }, 10000);
})();
