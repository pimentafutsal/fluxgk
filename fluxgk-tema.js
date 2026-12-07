/* ══════════════════════════════════════════════════════════════
   FluxGK · TEMA (base comum, etapa 1 — 07/12/2026)
   Junto com fluxgk-tema.css, dá a todos os módulos a mesma base:
   tema claro/escuro, cor do clube e cores dos grupos.

   Cores dos grupos = tons da cor do clube (decisão do Lucas, 07/12):
     Treino = tom claro · Jogo = tom médio · Goleiro = tom escuro
   Elas não usam verde/âmbar/vermelho, que ficam só para situação.

   Uso num módulo (no <head>, antes do CSS do módulo):
     <html data-fx-grupo="jogo" data-fx-escuro>   ← data-fx-escuro só quando
                                                      o módulo já tiver modo escuro
     <link rel="stylesheet" href="fluxgk-tema.css">
     <script src="fluxgk-tema.js"></script>
   O tema e a cor chegam sozinhos pelo contexto do hub (FLUXGK_CONTEXT).
   Módulo sem data-fx-escuro fica sempre claro, mesmo com o hub no escuro.
   ══════════════════════════════════════════════════════════════ */
(function () {
  if (window.FXT) return;
  var AMBAR = '#E8901A';

  function hexOk(c) { return /^#[0-9a-f]{6}$/i.test(c || ''); }
  function rgb(c) { return [parseInt(c.substr(1, 2), 16) / 255, parseInt(c.substr(3, 2), 16) / 255, parseInt(c.substr(5, 2), 16) / 255]; }
  function lum(c) { var x = rgb(c); return .2126 * x[0] + .7152 * x[1] + .0722 * x[2]; }
  function hsl(c) {
    var x = rgb(c), r = x[0], g = x[1], b = x[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) {
      var d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6;
    }
    return [h, s, l];
  }
  function hex(h, s, l) {
    function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
    var r, g, b;
    if (!s) { r = g = b = l; } else { var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; r = f(p, q, h + 1 / 3); g = f(p, q, h); b = f(p, q, h - 1 / 3); }
    return '#' + [r, g, b].map(function (v) { return ('0' + Math.round(v * 255).toString(16)).slice(-2); }).join('');
  }

  /* cor do clube pronta para o tema: escura demais no escuro (ou clara demais no claro) vira o âmbar do FluxGK / preto */
  function acento(cor, tema) {
    if (!hexOk(cor)) cor = AMBAR;
    if (tema !== 'claro' && lum(cor) < .12) cor = AMBAR;
    if (tema === 'claro' && lum(cor) > .85) cor = '#0a0a0a';
    return cor.toLowerCase();
  }
  /* tons dos grupos: claro, médio e escuro da cor do clube, ajustados para ler bem em cada tema */
  function tons(cor, tema) {
    var c = acento(cor, tema), x = hsl(c), h = x[0], s = x[1], l = x[2];
    var L = tema === 'claro'
      ? { treino: .50, jogo: .38, gk: .26 }
      : { treino: .74, jogo: Math.min(.60, Math.max(.45, l)), gk: .34 };
    return {
      club: c,
      onClub: lum(c) > .55 ? '#0a0a0a' : '#ffffff',
      treino: hex(h, s, L.treino), jogo: hex(h, s, L.jogo), gk: hex(h, s, L.gk)
    };
  }

  var estado = { tema: 'escuro', cor: '' };
  function aplicar(o) {
    o = o || {};
    if (o.tema) estado.tema = o.tema === 'claro' ? 'claro' : 'escuro';
    if (o.cor) estado.cor = o.cor;
    var r = document.documentElement;
    /* modulo que ainda nao tem modo escuro fica claro */
    var tema = r.hasAttribute('data-fx-escuro') || r.getAttribute('data-fx-hub') != null ? estado.tema : 'claro';
    r.setAttribute('data-fx-tema', tema);
    var t = tons(estado.cor, tema), st = r.style;
    st.setProperty('--fx-club', t.club); st.setProperty('--fx-on-club', t.onClub);
    st.setProperty('--fx-club-bg', t.club + '24');
    ['treino', 'jogo', 'gk'].forEach(function (g) { st.setProperty('--fx-g-' + g, t[g]); st.setProperty('--fx-g-' + g + '-bg', t[g] + '29'); });
    var grp = r.getAttribute('data-fx-grupo');
    if (grp && t[grp]) { st.setProperty('--fx-grp', t[grp]); st.setProperty('--fx-grp-bg', t[grp] + '29'); }
    return t;
  }

  /* primeira pintura: o tema guardado pelo hub (mesmo site) evita piscar */
  try { estado.tema = localStorage.getItem('fluxgk_hub_tema') === 'claro' ? 'claro' : 'escuro'; } catch (e) {}
  aplicar({});

  /* o hub manda tema e cor do clube junto com o contexto */
  window.addEventListener('message', function (e) {
    var d = e.data; if (!d || d.type !== 'FLUXGK_CONTEXT') return;
    aplicar({ tema: d.tema, cor: d.club && d.club.color });
  });

  window.FXT = { tons: tons, acento: acento, aplicar: aplicar, estado: function () { return { tema: estado.tema, cor: estado.cor }; } };
})();
