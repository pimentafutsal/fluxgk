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

  /* ══════════ ETAPA 4 (07/12/2026): toques modernos, comuns a todos os módulos ══════════ */
  function reduz() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function tx(k, f) { try { var t = window.TX ? TX(k) : null; return (t && t !== k) ? t : f; } catch (e) { return f; } }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* 1. Carregando: linhas-esqueleto para listas (no lugar de "Carregando…") */
  function esqueleto(n) {
    var s = '<div class="fx-esq" aria-busy="true" role="status" aria-label="' + esc(tx('common.loading', 'Loading…')) + '">';
    for (var i = 0; i < (n || 3); i++) s += '<div class="fx-esq-l"><div class="fx-skel" style="width:46px"></div><div class="fx-skel" style="flex:1;max-width:' + (70 - i * 12) + '%"></div><div class="fx-skel" style="width:38px;margin-left:auto"></div></div>';
    return s + '</div>';
  }
  /* tela-esqueleto ao abrir o módulo: some quando o módulo avisa (FXT.pronto) ou logo depois de chegar o contexto do hub */
  var _esqT = null;
  function _esqTela() {
    var r = document.documentElement;
    if (!r.hasAttribute('data-fx-esqueleto') || document.getElementById('fxEsqTela') || _esqPronto) return;
    var d = document.createElement('div'); d.id = 'fxEsqTela'; d.className = 'fx-esq-tela'; d.setAttribute('aria-hidden', 'true');
    var cards = ''; for (var i = 0; i < 3; i++) cards += '<div class="fx-esq-c"><div class="fx-skel" style="height:22px;width:45%"></div><div class="fx-skel" style="height:10px;width:70%;margin-top:12px"></div></div>';
    d.innerHTML = '<div class="fx-esq-tit"><div class="fx-skel" style="height:24px;width:180px"></div><div class="fx-skel" style="height:11px;width:260px;margin-top:10px"></div></div><div class="fx-esq-cs">' + cards + '</div>' + esqueleto(4);
    document.body.appendChild(d);
    _esqT = setTimeout(pronto, 6000);
  }
  var _esqPronto = false;
  function pronto() {
    _esqPronto = true; clearTimeout(_esqT);
    var d = document.getElementById('fxEsqTela'); if (!d || d._sai) return; d._sai = 1;
    if (reduz()) { d.remove(); return; }
    d.classList.add('sai'); setTimeout(function () { if (d.parentNode) d.remove(); }, 260);
  }
  if (document.body) _esqTela(); else document.addEventListener('DOMContentLoaded', _esqTela);
  window.addEventListener('message', function (e) { var d = e.data; if (d && d.type === 'FLUXGK_CONTEXT') setTimeout(pronto, 900); });

  /* 2. Tela vazia com ação: FXT.vazio({icone, titulo, texto, acao:{rotulo, js}, acao2:{...}}) */
  function vazio(o) {
    o = o || {};
    var ic = window.FXI ? FXI.ico(o.icone || 'info') : '';
    var bt = function (a, pri) { return a ? '<button type="button" class="fx-btn' + (pri ? ' pri' : '') + '" onclick="' + esc(a.js) + '">' + (pri && window.FXI ? FXI.ico(a.icone || 'plus', 'sm') : '') + esc(a.rotulo) + '</button>' : ''; };
    return '<div class="fx-vz">' + (ic ? '<div class="fx-vz-ic">' + ic + '</div>' : '') + '<b>' + esc(o.titulo) + '</b>' + (o.texto ? '<p>' + esc(o.texto) + '</p>' : '')
      + ((o.acao || o.acao2) ? '<div class="fx-vz-ac">' + bt(o.acao, true) + bt(o.acao2, false) + '</div>' : '') + '</div>';
  }

  /* 4. Celular: abas principais fixas embaixo + "Mais".
     FXT.abasCelular({cont:'.nav', btn:'.nav-btn', ativo:'active', fixas:[0,1,4,5], icones:{0:'chart',...}, curtos:{1:['fx.ab.lances','Shots']}}) */
  function abasCelular(o) {
    var LARG = 600, nav, folha, scrim, cont = null;
    function orig() { cont = cont && cont.isConnected ? cont : document.querySelector(o.cont); return cont ? Array.prototype.slice.call(cont.querySelectorAll(o.btn)) : []; }
    function rot(i, b) { var c = o.curtos && o.curtos[i]; return c ? tx(c[0], c[1]) : (b.textContent || '').trim(); }
    function ico(i) { return window.FXI ? FXI.ico((o.icones && o.icones[i]) || 'list') : ''; }
    function monta() {
      var bs = orig(); if (!bs.length || !nav) return;
      var mais = []; bs.forEach(function (b, i) { if (o.fixas.indexOf(i) < 0) mais.push(i); });
      nav.innerHTML = o.fixas.map(function (i) { return bs[i] ? '<button type="button" data-i="' + i + '">' + ico(i) + '<span>' + esc(rot(i, bs[i])) + '</span></button>' : ''; }).join('')
        + (mais.length ? '<button type="button" data-mais="1">' + (window.FXI ? FXI.ico('list') : '') + '<span>' + esc(tx('fx.ab.mais', 'More')) + '</span></button>' : '');
      folha.innerHTML = '<div class="fx-folha-alca"></div>' + mais.map(function (i) { return '<button type="button" data-i="' + i + '">' + ico(i) + '<span>' + esc(rot(i, bs[i])) + '</span></button>'; }).join('');
      marca();
    }
    function marca() {
      var bs = orig(), at = -1; bs.forEach(function (b, i) { if (b.classList.contains(o.ativo)) at = i; });
      Array.prototype.forEach.call(nav.querySelectorAll('button[data-i]'), function (x) { x.classList.toggle('on', +x.getAttribute('data-i') === at); });
      var m = nav.querySelector('[data-mais]'); if (m) m.classList.toggle('on', at >= 0 && o.fixas.indexOf(at) < 0);
    }
    function abre(v) { folha.classList.toggle('ab', v); scrim.classList.toggle('ab', v); }
    function clica(e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-mais')) { abre(!folha.classList.contains('ab')); return; }
      var i = +b.getAttribute('data-i'), x = orig()[i]; abre(false); if (x) x.click(); setTimeout(marca, 30);
    }
    function liga() {
      if (nav) return;
      nav = document.createElement('nav'); nav.className = 'fx-bnav'; nav.setAttribute('aria-label', 'Tabs');
      folha = document.createElement('div'); folha.className = 'fx-folha';
      scrim = document.createElement('div'); scrim.className = 'fx-folha-scrim';
      document.body.appendChild(scrim); document.body.appendChild(folha); document.body.appendChild(nav);
      nav.addEventListener('click', clica); folha.addEventListener('click', clica); scrim.addEventListener('click', function () { abre(false); });
      monta();
      var obs = new MutationObserver(function (ms) { var refaz = ms.some(function (m) { return m.type === 'childList'; }); if (refaz) monta(); else marca(); });
      var c = document.querySelector(o.cont); if (c) obs.observe(c, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      document.addEventListener('fluxgk:lang', monta);
    }
    function ajusta() {
      var cel = window.innerWidth <= LARG;
      document.documentElement.classList.toggle('fx-cel', cel);
      if (cel) liga();
      if (o.cont) { var c = document.querySelector(o.cont); if (c) c.setAttribute('data-fx-abas-orig', ''); }
    }
    if (document.body) ajusta(); else document.addEventListener('DOMContentLoaded', ajusta);
    window.addEventListener('resize', ajusta);
    return { refaz: function () { if (nav) monta(); } };
  }


  /* ═══ ESC FECHA A JANELA ABERTA (12/12/2026) ══════════════════════
     Nos modulos (html com data-fx-grupo), Esc fecha a janela/painel de
     cima: aperta o botao de fechar dela (✕, Cancelar, Fechar...) ou, se
     nao houver, clica no fundo escuro (o que ja fechava com o mouse).
     Se o proprio modulo ja fechou com o Esc, nao faz nada. Ao fechar, o
     foco volta para o botao que abriu. O Video Lab tem atalhos proprios
     (html data-fx-esc="proprio") e fica de fora. */
  (function escFecha() {
    var JAN = '.overlay,.st-ov,.pm-ov,.ap-ov,.lib-ov,.modal-bg,[role="dialog"],[aria-modal="true"],.fx-folha.ab';
    var volta = null;
    function visivel(el) {
      if (!el || !el.isConnected) return false;
      var cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0' && (el.offsetWidth > 0 || el.offsetHeight > 0 || cs.position === 'fixed');
    }
    function topo() {
      var l = Array.prototype.filter.call(document.querySelectorAll(JAN), function (el) {
        return !el.closest('.fxd-fundo') && visivel(el);
      });
      if (!l.length) return null;
      l.sort(function (a, b) { return (parseInt(getComputedStyle(a).zIndex, 10) || 0) - (parseInt(getComputedStyle(b).zIndex, 10) || 0); });
      return l[l.length - 1];
    }
    function botaoFechar(j) {
      var bs = j.querySelectorAll('button,[role="button"],a.modal-close,.modal-close');
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i]; if (!visivel(b) || b.disabled) continue;
        var tx = (b.textContent || '').replace(/\s+/g, ' ').trim();
        var rot = ((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '') + ' ' + (b.id || '') + ' ' + (b.className && b.className.baseVal === undefined ? b.className : '')).toLowerCase();
        if (/^[✕×✖xX]$/.test(tx) || /^(cancelar|cancel|fechar|close)$/i.test(tx) || /(^|[\s_-])(close|fechar|cancel)/.test(rot)) return b;
      }
      return null;
    }
    function dentroDeJanela(el) { return el && el.closest && el.closest(JAN + ',.fxd-fundo'); }
    document.addEventListener('focusin', function (e) { if (!dentroDeJanela(e.target)) volta = e.target; }, true);
    document.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest('button,a,[role="button"],[tabindex]'); if (b && !dentroDeJanela(b)) volta = b; }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var h = document.documentElement;
      if (!h.hasAttribute('data-fx-grupo') || h.getAttribute('data-fx-esc') === 'proprio') return;
      if (document.querySelector('.fxd-fundo')) return;                 /* janela do FXD cuida do proprio Esc */
      var j = topo(); if (!j) return;
      setTimeout(function () {                                          /* o modulo ja fechou? entao nada */
        if (!visivel(j) || (j.classList.contains('fx-folha') && !j.classList.contains('ab'))) return;
        if (j.classList.contains('fx-folha')) { var s = document.querySelector('.fx-folha-scrim'); if (s) s.click(); }
        else {
          var b = botaoFechar(j);
          if (b) b.click();
          else j.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));   /* fecha pelo fundo */
        }
        setTimeout(function () {
          var a = document.activeElement;
          if ((!a || a === document.body || !visivel(a)) && volta && volta.isConnected && visivel(volta)) { try { volta.focus(); } catch (er) {} }
        }, 30);
      }, 0);
    });
  })();


  /* ═══ COR DO GOLEIRO (12/12/2026) ═══════════════════════════════
     A cor fica no cadastro do goleiro (load/players/{id}/cor). Quem
     ainda nao tem cor recebe uma da paleta que nenhum outro usa, pela
     ordem alfabetica dos nomes (o Load Control grava essa cor na
     primeira abertura, para ela nao mudar depois). */
  var PAL_GK = ['#1D9E75', '#7F77DD', '#D85A30', '#378ADD', '#D4537E', '#BA7517', '#0E7490', '#888780'];
  function _lowN(s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').toLowerCase(); }
  function _corOk(c) { return typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c); }
  function corGoleiro(nome, lista) {
    var n = _lowN(nome);
    lista = (lista || []).filter(function (p) { return p && p.name; });
    var p = lista.filter(function (x) { return _lowN(x.name) === n; })[0];
    if (p && _corOk(p.cor)) return p.cor;
    var usadas = lista.filter(function (x) { return _corOk(x.cor); }).map(function (x) { return x.cor.toLowerCase(); });
    var livres = PAL_GK.filter(function (c) { return usadas.indexOf(c.toLowerCase()) < 0; });
    if (!livres.length) livres = PAL_GK;
    var sem = lista.filter(function (x) { return !_corOk(x.cor); }).map(function (x) { return _lowN(x.name); }).sort();
    var i = sem.indexOf(n);
    if (i < 0) { var h = 0; for (var k = 0; k < n.length; k++) h = (h * 31 + n.charCodeAt(k)) % 9973; i = h; }
    return livres[i % livres.length];
  }
  function _escH(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function gkTag(nome, lista, rotulo, classe) {
    return '<span class="fx-gktag' + (classe ? ' ' + classe : '') + '" style="--gkc:' + corGoleiro(nome, lista) + '"><i aria-hidden="true"></i>' + _escH(rotulo == null ? nome : rotulo) + '</span>';
  }
  /* ═══ FILTROS RESUMIDOS (12/12/2026) ════════════════════════════
     Os seletores somem atras de uma linha com o que esta filtrado
     ("Temporada 26/27 · Ali") e um botao "Filtros (n)". */
  function _fxT(k, en, pt) {
    var I = window.FluxGKI18n, v = I ? I.t(k, '\u0000') : '\u0000';
    if (v !== '\u0000') return v;
    var lg = (I && I.getLang) ? I.getLang() : String(document.documentElement.lang || '').slice(0, 2);
    return lg === 'pt' ? pt : en;
  }
  function filtrosCompactos(painel) {
    if (!painel || painel.getAttribute('data-fx-fl')) return null;
    painel.setAttribute('data-fx-fl', '1');
    var sels = Array.prototype.slice.call(painel.querySelectorAll('select'));
    var linha = document.createElement('div'); linha.className = 'fx-fl';
    painel.parentNode.insertBefore(linha, painel);
    painel.parentNode.style.flexWrap = 'wrap';
    painel.classList.add('fx-fl-painel');
    function pinta() {
      var ativos = 0, partes = [];
      sels.forEach(function (s, i) {
        var o = s.options[s.selectedIndex], t = o ? o.textContent.trim() : '';
        if (s.value) { ativos++; partes.push('<b>' + _escH(t) + '</b>'); }
        else if (i === 0 && t) partes.push(_escH(t));
      });
      var ab = painel.classList.contains('ab');
      linha.innerHTML = partes.join('<span class="fx-fl-sep" aria-hidden="true">·</span>') +
        '<button type="button" class="fx-fbt" aria-expanded="' + ab + '">' + _escH(_fxT('fx.filters', 'Filters', 'Filtros')) + (ativos ? '<span>' + ativos + '</span>' : '') + '</button>';
      linha.querySelector('button').onclick = function () { painel.classList.toggle('ab'); pinta(); if (painel.classList.contains('ab') && sels[0]) { try { sels[0].focus(); } catch (e) {} } };
    }
    sels.forEach(function (s) {
      s.addEventListener('change', pinta);
      try { new MutationObserver(pinta).observe(s, { childList: true }); } catch (e) {}
    });
    document.addEventListener('fluxgk:lang', pinta);
    pinta();
    return { pinta: pinta };
  }

  window.FXT = { tons: tons, acento: acento, aplicar: aplicar, estado: function () { return { tema: estado.tema, cor: estado.cor }; },
    esqueleto: esqueleto, pronto: pronto, vazio: vazio, abasCelular: abasCelular, reduz: reduz,
    corGoleiro: corGoleiro, paletaGoleiro: PAL_GK.slice(), gkTag: gkTag, filtrosCompactos: filtrosCompactos };
})();
