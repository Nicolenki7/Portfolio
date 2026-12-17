/* site.js — sin dependencias. Todo con APIs nativas. */
(function () {
  "use strict";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- 1. barra de progreso + nav ---------- */
  var bar = $("#progress"), nav = $(".nav");
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    if (nav) nav.classList.toggle("is-stuck", h.scrollTop > 12);
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 2. reveal al entrar en viewport ---------- */
  var targets = $$(".reveal, .lang");
  if (!("IntersectionObserver" in window) || reduce) {
    targets.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        var d = el.dataset.delay || 0;
        setTimeout(function () { el.classList.add("is-in"); }, d);
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    targets.forEach(function (el, i) {
      if (!el.dataset.delay) el.dataset.delay = (i % 6) * 70;
      io.observe(el);
    });
  }

  /* ---------- 3. rotador de roles ---------- */
  var rot = $("#rotator");
  if (rot) {
    var roles = JSON.parse(rot.dataset.roles || "[]");
    var b = rot.querySelector("b"), i = 0;
    if (roles.length > 1 && !reduce) {
      setInterval(function () {
        i = (i + 1) % roles.length;
        b.style.opacity = 0;
        setTimeout(function () {
          b.textContent = roles[i];
          b.style.transition = "opacity .35s";
          b.style.opacity = 1;
        }, 220);
      }, 3200);
    }
  }

  /* ---------- 4. contadores ---------- */
  function count(el) {
    var to = parseFloat(el.dataset.count), dec = (el.dataset.count.split(".")[1] || "").length;
    if (reduce || !to) { el.textContent = to.toFixed(dec); return; }
    var t0 = performance.now(), dur = 1100;
    function step(t) {
      var p = Math.min(1, (t - t0) / dur), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (to * eased).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { count(e.target); io2.unobserve(e.target); } });
    }, { threshold: 0.5 });
    $$("[data-count]").forEach(function (el) { io2.observe(el); });
  }

  /* ---------- 5. filtros de proyectos ---------- */
  var filters = $$(".filter"), cards = $$(".card[data-cat]");
  filters.forEach(function (f) {
    f.addEventListener("click", function () {
      var cat = f.dataset.filter;
      filters.forEach(function (o) { o.classList.toggle("is-on", o === f); });
      cards.forEach(function (c) {
        var cats = (c.dataset.cat || "").split(" ");
        var show = cat === "all" || cats.indexOf(cat) > -1;
        c.classList.toggle("is-hidden", !show);
      });
    });
  });

  /* ---------- 6. brillo que sigue al cursor ---------- */
  if (!reduce && matchMedia("(hover:hover)").matches) {
    cards.forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
        c.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
      });
    });
  }

  /* ---------- 6b. credencial DP-600 (primera del carrusel) ---------- */
  /* Se inyecta antes del bloque 7 porque ese bloque recoge las tarjetas ya
     presentes en el DOM para abrirlas en el modal. */
  var certs = $(".certs");
  if (certs && !certs.querySelector("[data-cert-dp600]")) {
    var dp600 = document.createElement("button");
    dp600.className = "cert";
    dp600.type = "button";
    dp600.setAttribute("data-cert-dp600", "");
    dp600.setAttribute("aria-label", "Ampliar certificado DP-600");
    dp600.setAttribute("data-i18n-aria", "aria.dp600");
    dp600.innerHTML = '<img src="img/certs/dp-600.webp" alt="Microsoft Certified: Fabric Analytics Engineer Associate (DP-600)" loading="lazy" width="190" height="132"><span><i>Microsoft</i> DP-600</span>';
    certs.insertBefore(dp600, certs.firstChild);
  }
  /* Recuento de credenciales: 15 + DP-600 = 16, en los dos idiomas. */
  var SUB16 = {
    es: "Credenciales destacadas: Microsoft Certified: Fabric Analytics Engineer Associate (DP-600, vigente hasta febrero de 2028), Microsoft Certified: Azure AI Fundamentals (AI-900) y Google Data Analytics Professional Certificate, dentro de dieciséis credenciales, más la formación en curso y dos diplomas de 2026. Clic en una credencial para ampliarla.",
    en: "Featured credentials: Microsoft Certified: Fabric Analytics Engineer Associate (DP-600, valid to February 2028), Microsoft Certified: Azure AI Fundamentals (AI-900) and Google Data Analytics Professional Certificate, among sixteen credentials, plus current studies and two 2026 diplomas. Click a credential to enlarge it."
  };
  if (window.I18N) {
    Object.keys(SUB16).forEach(function (lang) {
      var d = window.I18N[lang];
      if (d && /^(Quince|Fifteen) cred/.test(d["cr.sub"] || "")) d["cr.sub"] = SUB16[lang];
    });
  }
  var crSub = $('[data-i18n="cr.sub"]');
  if (crSub && /^(Quince|Fifteen) cred/.test(crSub.textContent.trim())) {
    crSub.textContent = SUB16[document.documentElement.lang === "en" ? "en" : "es"];
  }

  /* ---------- 7. modal de certificados ---------- */
  var modal = $("#modal"), modalImg = $("#modalImg");
  $$(".cert").forEach(function (c) {
    c.addEventListener("click", function () {
      var img = c.querySelector("img");
      if (!modal || !img) return;
      modalImg.src = img.currentSrc || img.src;
      modalImg.alt = img.alt || (document.documentElement.lang === "en" ? "Enlarged certificate" : "Certificado ampliado");
      modal.classList.add("is-open");
      modal.focus();
    });
  });
  function closeModal() { if (modal) modal.classList.remove("is-open"); }
  if (modal) {
    modal.addEventListener("click", closeModal);
    addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });
  }

  /* ---------- 8. marquee infinito (duplica sin coste extra en HTML) ---------- */
  var track = $(".marquee__track");
  if (track) track.innerHTML += track.innerHTML;

  /* ---------- 9. scrollspy ---------- */
  var links = $$(".nav__link[href^='#']");
  var sections = links.map(function (l) { return $(l.getAttribute("href")); }).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    var io3 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (l) {
          l.classList.toggle("is-active", l.getAttribute("href") === "#" + e.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { io3.observe(s); });
  }

  /* ---------- 10. año ---------- */
  var y = $("#year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- 11. notebooks: abrir en Colab ---------- */
  /* Solo los proyectos con notebook versionado. Colab abre el archivo tal como
     está en el repo: sin instalar nada y sin datos que no existan. */
  var COLAB = {
    "Crypto_Medallion_Analytics": "notebooks/crypto_medallion_colab.ipynb",
    "Tech_GlobalStore_Retail_Analysis-Fabric": "notebooks/globalstore_retail_colab.ipynb",
    "ETFbook-data-analytics-case-study": "notebooks/etfbook_flows_colab.ipynb",
    "ETL_Egatur_INE_Esp": "Egatur_Power_BI_project.ipynb",
    "Customer-Churn-Project": "Customer_Churn_Python%2BSQlite.ipynb",
    "Customer-Sentiment-Analysis-Product-Improvement-Drivers": "Sentiment_Analysis_and_Satisfaction_Drivers_in_E_commerce_Reviews.ipynb",
    "Online-Retail-Business-Analysis": "Online_Retail_Analysis.ipynb",
    "German_Credit_Scoring_Data": "German_Credit_Data.ipynb"
  };
  $$(".card").forEach(function (card) {
    var row = card.querySelector(".card__links");
    if (!row || row.querySelector('a[href*="colab.research.google.com"]')) return;
    /* el primer enlace a GitHub del repo no siempre es el del repo: muchas
       tarjetas empiezan por el informe (…/blob/main/docs/report.html). */
    var links = row.querySelectorAll('a[href^="https://github.com/Nicolenki7/"]');
    var repo = null;
    for (var k = 0; k < links.length; k++) {
      var seg = links[k].getAttribute("href")
        .replace(/^https:\/\/github\.com\/Nicolenki7\//, "").replace(/\/$/, "");
      if (seg && seg.indexOf("/") === -1) { repo = seg; break; }
    }
    var nb = repo && COLAB[repo];
    if (!nb) return;
    var a = document.createElement("a");
    a.className = "card__link";
    a.href = "https://colab.research.google.com/github/Nicolenki7/" + repo + "/blob/main/" + nb;
    a.target = "_blank";
    a.rel = "noopener";
    a.title = document.documentElement.lang === "en" ? "Open in Colab" : "Abrir en Colab";
    a.setAttribute("data-i18n-title", "lk.colab");
    a.textContent = "Colab";
    a.appendChild(document.createTextNode(" ↗"));
    row.appendChild(a);
  });

  /* ---------- 11b. páginas de caso propias ---------- */
  /* La tarjeta ya enlaza al repo, al plan, al informe y al cuaderno. Cuando el
     proyecto tiene una página de caso en este sitio, el enlace se agrega acá:
     una lista repo -> página en vez de tocar la tarjeta en el HTML. */
  var CASO = {
    "Tech_GlobalStore_Retail_Analysis-Fabric": "proyectos/globalstore.html",
    "Crypto_Medallion_Analytics": "proyectos/crypto-medallion.html"
  };
  $$(".card").forEach(function (card) {
    var row = card.querySelector(".card__links");
    if (!row || row.querySelector("a[data-caso]")) return;
    var links = row.querySelectorAll('a[href^="https://github.com/Nicolenki7/"]');
    for (var m = 0; m < links.length; m++) {
      var seg = links[m].getAttribute("href")
        .replace(/^https:\/\/github\.com\/Nicolenki7\//, "").replace(/\/$/, "");
      if (!seg || seg.indexOf("/") !== -1 || !CASO[seg]) continue;
      var dict = (window.I18N && window.I18N[document.documentElement.lang || "es"]) || null;
      var a = document.createElement("a");
      a.className = "card__link card__link--muted";
      a.setAttribute("data-caso", "");
      a.setAttribute("data-i18n", "lk.case");
      a.href = CASO[seg];
      a.textContent = (dict && dict["lk.case"]) || "Caso completo";
      row.appendChild(a);
      break;
    }
  });

  /* ---------- 11c. inventario de repositorios ---------- */
  /* La página con los gráficos se calcula desde assets/data/repos.csv; acá
     solo se enlaza desde la cabecera de proyectos. */
  var headProy = $("#proyectos .section__head");
  if (headProy && !headProy.querySelector("[data-inventario]")) {
    var inv = document.createElement("a");
    inv.className = "card__link";
    inv.setAttribute("data-inventario", "");
    inv.href = "proyectos/repositorios.html";
    inv.style.marginTop = "14px";
    inv.setAttribute("data-i18n", "lk.inventory");
    inv.textContent = document.documentElement.lang === "en"
      ? "See the repository inventory in numbers →"
      : "Ver el inventario de repositorios, en números →";
    headProy.appendChild(inv);
  }

  /* ---------- 12. datos desactualizados en el HTML ---------- */
  /* Se corrigen aquí mientras el HTML del repo no esté actualizado; cuando lo
     esté, estos selectores no encuentran nada y la sección no hace nada. */
  var kaggle = $('.social[href*="kaggle.com"]');
  if (kaggle) kaggle.remove();
  /* Repos: 15 activos (HTML/diccionarios). Informes: 11. Sin reescrituras. */

  /* ---------- 12b. galería de informes ---------- */
  /* Una sola lista manda: repositorio -> claves de texto en los diccionarios.
     Se pinta desde acá para que añadir un informe más sea una línea y
     no una edición a mano de once enlaces. Todas las tarjetas apuntan a la
     página publicada en GitHub Pages, no al blob del repo (que muestra el
     HTML como código fuente). */
  var INFORMES = [
    { repo: "Customer-Churn-Project", slug: "churn-telco", t: "rp1", s: "rp1s" },
    { repo: "Customer-Sentiment-Analysis-Product-Improvement-Drivers", slug: "resenas-sentimiento", t: "rp2", s: "rp2s" },
    { repo: "ETL_Egatur_INE_Esp", slug: "egatur-turismo", t: "rp3", s: "rp3s" },
    { repo: "Tech_GlobalStore_Retail_Analysis-Fabric", slug: "global-store", t: "rp4", s: "rp4s" },
    { repo: "Crypto_Medallion_Analytics", slug: "crypto-retornos", t: "rp5", s: "rp5s" },
    { repo: "ETFbook-data-analytics-case-study", slug: "etfbook-flujos", t: "rp6", s: "rp6s" },
    { repo: "Online-Retail-Business-Analysis", slug: "retail-rfm", t: "rp7", s: "rp7s" },
    { repo: "German_Credit_Scoring_Data", slug: "german-credit", t: "rp8", s: "rp8s" },
    { repo: "AdTech-Fraud-Detection-Platform", slug: "adtech-fraude", t: "rp9", s: "rp9s" },
    { repo: "Olist_E-commerce-Microsoft-Fabric-Project", slug: "olist-ecommerce", t: "rp10", s: "rp10s" },
    { repo: "etf-market-terminal", slug: "etf-terminal", t: "rp11", s: "rp11s" }
  ];
  var reports = $(".reports");
  if (reports) {
    var dLang = document.documentElement.lang === "en" ? "en" : "es";
    var dI18n = (window.I18N && window.I18N[dLang]) || {};
    reports.innerHTML = "";
    INFORMES.forEach(function (it) {
      var a = document.createElement("a");
      /* is-in directo: el observer del bloque 2 ya pasó y no vería estas. */
      a.className = "report reveal is-in";
      a.href = "informes/" + it.slug + "/report.html";
      a.target = "_blank";
      a.rel = "noopener";
      var tb = document.createElement("b");
      tb.setAttribute("data-i18n", it.t);
      tb.textContent = dI18n[it.t] || it.repo;
      var sm = document.createElement("small");
      sm.setAttribute("data-i18n", it.s);
      sm.textContent = dI18n[it.s] || "";
      a.appendChild(tb);
      a.appendChild(sm);
      reports.appendChild(a);
    });
  }

  /* ---------- 12c. informes de las tarjetas -> Pages ---------- */
  /* Los enlaces a docs/report.html en el blob abren código fuente. Se reescriben
     a la URL publicada, y se añade el enlace donde la tarjeta no lo tenía. */
  var SLUG = {
    "Customer-Churn-Project": "churn-telco",
    "Customer-Sentiment-Analysis-Product-Improvement-Drivers": "resenas-sentimiento",
    "ETL_Egatur_INE_Esp": "egatur-turismo",
    "Tech_GlobalStore_Retail_Analysis-Fabric": "global-store",
    "Crypto_Medallion_Analytics": "crypto-retornos",
    "ETFbook-data-analytics-case-study": "etfbook-flujos",
    "Online-Retail-Business-Analysis": "retail-rfm",
    "German_Credit_Scoring_Data": "german-credit",
    "AdTech-Fraud-Detection-Platform": "adtech-fraude",
    "Olist_E-commerce-Microsoft-Fabric-Project": "olist-ecommerce",
    "etf-market-terminal": "etf-terminal"
  };
  $$('a[href*="/blob/main/docs/report.html"]').forEach(function (a) {
    var m = a.href.match(/^https:\/\/github\.com\/Nicolenki7\/([^\/]+)\/blob\/main\/docs\/report\.html$/);
    if (m && SLUG[m[1]]) a.href = "informes/" + SLUG[m[1]] + "/report.html";
  });
  var REPORTS_EXTRA = {
    "AdTech-Fraud-Detection-Platform": 1,
    "Olist_E-commerce-Microsoft-Fabric-Project": 1,
    "etf-market-terminal": 1
  };
  $$(".card").forEach(function (card) {
    var row = card.querySelector(".card__links");
    if (!row || row.querySelector('a[href*="informes/"]')) return;
    var links = row.querySelectorAll('a[href^="https://github.com/Nicolenki7/"]');
    for (var n = 0; n < links.length; n++) {
      var seg = links[n].getAttribute("href")
        .replace(/^https:\/\/github\.com\/Nicolenki7\//, "").replace(/\/$/, "");
      if (!seg || seg.indexOf("/") !== -1 || !REPORTS_EXTRA[seg]) continue;
      var dict2 = (window.I18N && window.I18N[document.documentElement.lang || "es"]) || null;
      var ra = document.createElement("a");
      ra.className = "card__link";
      ra.setAttribute("data-report", "");
      ra.href = "informes/" + SLUG[seg] + "/report.html";
      ra.target = "_blank";
      ra.rel = "noopener";
      var rsp = document.createElement("span");
      rsp.setAttribute("data-i18n", "lk.report");
      rsp.textContent = (dict2 && dict2["lk.report"]) || "Informe";
      ra.appendChild(rsp);
      ra.appendChild(document.createTextNode(" ↗"));
      row.insertBefore(ra, row.firstChild);
      break;
    }
  });
})();
