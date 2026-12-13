/* ══════════════════════════════════════════════════════════════
   FluxGK · CADERNO DE FEEDBACK (13/12/2026)
   Base comum do Feedback e do Laboratório de Vídeo.

   Um caderno é um jogo, um treino ou as notas soltas de um mês. As notas
   entram aos poucos (escritas ou trechos curtos de voz) e ficam guardadas
   até o treinador pedir "Organizar com o agente" no Feedback.

   Firebase (escopo do hub: users/{uid}/data/{clube}/{temporada}):
     feedback/cadernos/{cid} = { id, tipo:'jogo'|'treino'|'avulso', titulo, data,
        criadoEm, atualizadoEm, status:'aberto'|'organizado', sessao,
        video:{ chave, nome },
        notas/{nid}: { id, criadoEm, tipo:'texto'|'voz', texto, dur, tv, gk:[ids],
                       estado:'ok'|'transcrevendo'|'erro', audio, mime, erro } }
   O áudio de uma nota de voz só fica guardado enquanto a transcrição não
   deu certo (para tentar de novo); depois de transcrita, ele é apagado.

   Uso:  FXC.iniciar({ db, base, api })      db = firebase.database() (compat)
         FXC.gravar({ onTick, onFim })      liga/desliga o microfone
         FXC.addNota(cid, nota)  ·  FXC.addVoz(cid, blob, dur, extra)
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var C = { db: null, base: null, api: '/fb', palavras: [], nomes: [] };
  var REC = { mr: null, partes: [], ini: 0, timer: null, stream: null, cb: null };

  function P(rel) { return C.base + '/feedback/cadernos' + (rel ? '/' + rel : ''); }
  function ref(p) { return C.db.ref(p); }
  function novoId(px) { return px + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function arr(v) { return Array.isArray(v) ? v.filter(function (x) { return x != null; }) : (v && typeof v === 'object' ? Object.keys(v).map(function (k) { return v[k]; }).filter(function (x) { return x != null; }) : []); }
  function tl(k, en, pt) {
    var v = (window.FluxGKI18n ? FluxGKI18n.t(k, '\u0000') : '\u0000');
    if (v !== '\u0000') return v;
    return (window.FluxGKI18n && FluxGKI18n.getLang() === 'pt') ? pt : en;
  }

  /* tempo do vídeo: 4:05 · 1:02:30 */
  function fmtT(s) {
    s = Math.max(0, Math.floor(+s || 0));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return (h ? h + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + x).slice(-2);
  }

  /* ── FILA LOCAL (13/12/2026) ─────────────────────────────────────
     Toda gravação passa por aqui. Ela vale na hora na tela (o Firebase
     aplica localmente) e fica numa fila guardada NESTE APARELHO até o
     servidor confirmar. Sem internet, a nota não se perde: ao abrir o
     Video Lab ou o Feedback de novo, a fila é reenviada sozinha.
     Cada nota mostra "enviando…" / "aguardando conexão" / "salvo".   */
  var FILA = { itens: {}, on: true, ouv: [], soMemoria: false, chave: null };
  function filaChave() { return 'fluxgk_cad_fila::' + C.base; }
  function filaGuarda() {
    if (!FILA.chave) return;
    try {
      var ks = Object.keys(FILA.itens);
      if (ks.length) localStorage.setItem(FILA.chave, JSON.stringify(FILA.itens)); else localStorage.removeItem(FILA.chave);
      FILA.soMemoria = false;
    } catch (e) { FILA.soMemoria = true; }
  }
  function estado() {
    var nids = {}, n = 0;
    Object.keys(FILA.itens).forEach(function (k) { n++; (FILA.itens[k].nids || []).forEach(function (x) { nids[x] = 1; }); });
    return { pendentes: n, notas: Object.keys(nids).length, nids: nids, conectado: FILA.on, soMemoria: FILA.soMemoria };
  }
  function avisa() {
    var e = estado();
    FILA.ouv.forEach(function (cb) { try { cb(e); } catch (x) {} });
    try { if (window.parent && window.parent !== window) window.parent.postMessage({ type: 'FLUXGK_CADERNO_PEND', n: e.pendentes, notas: e.notas }, '*'); } catch (x) {}
  }
  function aoMudar(cb) { FILA.ouv.push(cb); }
  function envia(id) {
    var it = FILA.itens[id]; if (!it || !C.db) return;
    ref('/').update(it.upd).then(function () {
      delete FILA.itens[id]; filaGuarda(); avisa();
    }, function (e) {
      /* recusado pelo servidor (permissão): não adianta tentar de novo */
      console.error('[FluxGK] caderno: gravação recusada', e);
      delete FILA.itens[id]; filaGuarda(); avisa();
      try { if (window.FXD) FXD.aviso(tl('fxc.recusado', 'The server refused to save a notebook change: ', 'O servidor recusou salvar uma alteração do caderno: ') + (e && e.message || e), 'erro'); } catch (x) {}
    });
  }
  /* grava: vale na tela já; o servidor confirma depois (a fila acompanha) */
  function escreve(upd, nids) {
    var id = novoId('w');
    FILA.itens[id] = { upd: upd, nids: nids || [], em: Date.now() };
    filaGuarda(); avisa(); envia(id);
    return Promise.resolve();
  }
  window.addEventListener('beforeunload', function (e) {
    if (!Object.keys(FILA.itens).length) return;
    e.preventDefault(); e.returnValue = '';
    return '';
  });

  function iniciar(o) {
    var mesmo = C.db === o.db && C.base === o.base;
    C.db = o.db; C.base = o.base;
    if (!mesmo && C.db && C.base) {
      FILA.chave = filaChave();
      /* reenvia o que ficou de uma vez anterior sem conexão */
      try { var v = JSON.parse(localStorage.getItem(FILA.chave) || 'null'); if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { if (!FILA.itens[k]) FILA.itens[k] = v[k]; }); } catch (e) {}
      Object.keys(FILA.itens).forEach(envia);
      try { ref('.info/connected').on('value', function (sn) { FILA.on = sn.val() !== false; avisa(); }); } catch (e) {}
      avisa();
    }
    if (o.api) C.api = o.api;
    if (o.palavras) C.palavras = o.palavras;
    /* endereço do serviço e vocabulário vêm dos Ajustes do Feedback */
    if (!o.api && C.db && C.base) {
      ref(C.base + '/feedback/config').once('value').then(function (sn) {
        var v = sn.val() || {};
        if (v.api) C.api = v.api;
        if (!o.palavras) C.palavras = arr(v.vocab);
      }).catch(function () {});
    }
  }
  function pronto() { return !!(C.db && C.base); }

  /* ── serviço (worker): só transcrição ── */
  function transcrever(blob, palavras) {
    var u = window.firebase && firebase.auth && firebase.auth().currentUser;
    if (!u) return Promise.reject(new Error('sem login'));
    return u.getIdToken().then(function (tok) {
      var f = new FormData();
      f.append('audio', blob, 'audio');
      f.append('palavras', JSON.stringify((palavras || C.nomes.concat(C.palavras || [])).slice(0, 100)));
      return fetch(String(C.api || '/fb').replace(/\/$/, '') + '/transcrever', { method: 'POST', headers: { authorization: 'Bearer ' + tok }, body: f });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error((j && j.erro) || ('HTTP ' + r.status));
        return j.texto || '';
      });
    });
  }

  /* ── microfone ── */
  function tipoGravacao() {
    var MR = window.MediaRecorder; if (!MR || !MR.isTypeSupported) return '';
    return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].filter(function (m) { return MR.isTypeSupported(m); })[0] || '';
  }
  function gravando() { return !!(REC.mr && REC.mr.state === 'recording'); }
  /* liga; chamado de novo, desliga e entrega o áudio em onFim(blob, segundos).
     Trava em max segundos (padrão 3 min: notas são curtas). */
  function gravar(o) {
    o = o || {};
    if (gravando()) { REC.mr.stop(); return Promise.resolve(false); }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return Promise.reject(new Error('sem microfone'));
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (st) {
      REC.stream = st; REC.cb = o;
      var tipo = tipoGravacao();
      REC.mr = new MediaRecorder(st, tipo ? { mimeType: tipo, audioBitsPerSecond: 48000 } : undefined);
      REC.partes = [];
      REC.mr.ondataavailable = function (e) { if (e.data && e.data.size) REC.partes.push(e.data); };
      REC.mr.onstop = function () {
        clearInterval(REC.timer);
        try { REC.stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
        var dur = (Date.now() - REC.ini) / 1000;
        var blob = new Blob(REC.partes, { type: (REC.mr.mimeType || tipo || 'audio/webm').split(';')[0] });
        var cb = REC.cb || {}; REC.mr = null; REC.cb = null;
        if (cb.onFim) cb.onFim(blob.size > 1500 ? blob : null, dur);
      };
      REC.mr.start(500); REC.ini = Date.now();
      var max = o.max || 180;
      REC.timer = setInterval(function () {
        var s = Math.floor((Date.now() - REC.ini) / 1000);
        if (o.onTick) o.onTick(s);
        if (s >= max && gravando()) REC.mr.stop();
      }, 250);
      if (o.onTick) o.onTick(0);
      return true;
    });
  }
  function cancelarGravacao() {
    if (!gravando()) return;
    if (REC.cb) REC.cb = { onFim: function () {} };
    REC.mr.stop();
  }

  /* ── cadernos ── */
  function criar(o) {
    var id = novoId('c'), agora = Date.now();
    var c = { id: id, tipo: o.tipo || 'jogo', titulo: String(o.titulo || '').slice(0, 90), data: o.data || hoje(), criadoEm: agora, atualizadoEm: agora, status: 'aberto' };
    if (o.video && o.video.chave) c.video = { chave: o.video.chave, nome: String(o.video.nome || '').slice(0, 120) };
    var u = {}; u[P(id)] = c;
    return escreve(u, []).then(function () { return c; });
  }
  function atualizar(cid, campos) {
    var u = {};
    Object.keys(campos).forEach(function (k) { u[P(cid + '/' + k)] = campos[k]; });
    u[P(cid + '/atualizadoEm')] = Date.now();
    return escreve(u, []);
  }
  function apagar(cid) { var u = {}; u[P(cid)] = null; return escreve(u, []); }
  function addNota(cid, n) {
    var id = novoId('n');
    var nota = { id: id, criadoEm: Date.now(), tipo: n.tipo || 'texto', texto: String(n.texto || '').slice(0, 4000), estado: n.estado || 'ok' };
    if (n.tv != null && isFinite(n.tv)) nota.tv = Math.round(n.tv * 10) / 10;
    if (n.gk && n.gk.length) nota.gk = n.gk.slice(0, 8);
    if (n.dur) nota.dur = Math.round(n.dur);
    if (n.audio) { nota.audio = n.audio; nota.mime = n.mime || ''; }
    var upd = {};
    upd[P(cid + '/notas/' + id)] = nota;
    upd[P(cid + '/atualizadoEm')] = Date.now();
    upd[P(cid + '/status')] = 'aberto';
    return escreve(upd, [id]).then(function () { return nota; });
  }
  function editarNota(cid, nid, campos) {
    var upd = {};
    Object.keys(campos).forEach(function (k) { upd[P(cid + '/notas/' + nid + '/' + k)] = campos[k]; });
    upd[P(cid + '/atualizadoEm')] = Date.now();
    return escreve(upd, [nid]);
  }
  function apagarNota(cid, nid) { var u = {}; u[P(cid + '/notas/' + nid)] = null; return escreve(u, []); }
  function blobParaDataURL(b) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(b); }); }
  /* nota de voz: entra na hora como "transcrevendo" (com o áudio guardado);
     quando o texto volta, o áudio sai. Se falhar, fica "erro" e dá para
     tentar de novo depois, sem perder o que foi falado. */
  function addVoz(cid, blob, dur, extra) {
    extra = extra || {};
    return blobParaDataURL(blob).then(function (url) {
      var guarda = url.length < 4e6 ? url : '';
      return addNota(cid, { tipo: 'voz', texto: '', dur: dur, tv: extra.tv, gk: extra.gk, estado: 'transcrevendo', audio: guarda, mime: blob.type || '' });
    }).then(function (nota) {
      return transcrever(blob, extra.palavras).then(function (txt) {
        return editarNota(cid, nota.id, { texto: txt || '', estado: 'ok', audio: null, mime: null, erro: null }).then(function () { nota.texto = txt; nota.estado = 'ok'; return nota; });
      }, function (e) {
        return editarNota(cid, nota.id, { estado: 'erro', erro: String(e.message || e).slice(0, 200) }).then(function () { nota.estado = 'erro'; throw e; });
      });
    });
  }
  function tentarDeNovo(cid, nota, palavras) {
    if (!nota || !nota.audio) return Promise.reject(new Error(tl('fxc.semAudio', 'The audio of this note is no longer saved.', 'O áudio desta nota não está mais guardado.')));
    return editarNota(cid, nota.id, { estado: 'transcrevendo', erro: null })
      .then(function () { return fetch(nota.audio); }).then(function (r) { return r.blob(); })
      .then(function (b) { return transcrever(b, palavras); })
      .then(function (txt) { return editarNota(cid, nota.id, { texto: txt || '', estado: 'ok', audio: null, mime: null }); },
        function (e) { return editarNota(cid, nota.id, { estado: 'erro', erro: String(e.message || e).slice(0, 200) }).then(function () { throw e; }); });
  }
  /* notas soltas do mês: um caderno "avulso" por mês, criado no 1º uso */
  function avulsoDoMes(lista) {
    var mes = hoje().slice(0, 7);
    var c = arr(lista).filter(function (x) { return x && x.tipo === 'avulso' && String(x.data || '').slice(0, 7) === mes; })[0];
    if (c) return Promise.resolve(c);
    var nm = new Date().toLocaleDateString((window.FluxGKI18n && FluxGKI18n.getLang() === 'pt') ? 'pt-BR' : 'en-GB', { month: 'long', year: 'numeric' });
    return criar({ tipo: 'avulso', titulo: nm.charAt(0).toUpperCase() + nm.slice(1), data: mes + '-01' });
  }
  function notasOrdenadas(c) {
    return arr(c && c.notas).sort(function (a, b) {
      if (a.tv != null && b.tv != null && c.video) return a.tv - b.tv;
      return (a.criadoEm || 0) - (b.criadoEm || 0);
    });
  }
  /* texto que o agente lê: uma linha por nota, com o tempo do vídeo e os
     goleiros marcados. As citações do agente saem destas linhas. */
  function compilar(c, nomeDe) {
    var tipoNome = { jogo: tl('fxc.tJogo', 'Game', 'Jogo'), treino: tl('fxc.tTreino', 'Training', 'Treino'), avulso: tl('fxc.tAvulso', 'Loose notes', 'Notas avulsas') }[c.tipo] || '';
    var cab = '[' + tipoNome + (c.titulo ? ': ' + c.titulo : '') + ']';
    var ls = notasOrdenadas(c).filter(function (n) { return n.estado !== 'transcrevendo' && String(n.texto || '').trim(); }).map(function (n) {
      var pre = [];
      if (n.tv != null) pre.push(fmtT(n.tv));
      var nomes = arr(n.gk).map(function (id) { return nomeDe ? nomeDe(id) : id; }).filter(Boolean);
      if (nomes.length) pre.push(nomes.join(', '));
      return (pre.length ? '(' + pre.join(' · ') + ') ' : '') + String(n.texto).trim();
    });
    return cab + '\n' + ls.join('\n');
  }
  /* liga cada item do agente à nota de onde a citação saiu (tempo do vídeo) */
  function notaDaCitacao(c, citacao) {
    var nz = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9º]+/g, ' ').trim(); };
    var q = nz(citacao); if (!q) return null;
    return notasOrdenadas(c).filter(function (n) { return nz(n.texto).indexOf(q) >= 0; })[0] || null;
  }

  /* elenco do Load Control sem as fotos (só nome, situação e cor) */
  function elenco(cb) {
    var base = C.base + '/load/players', E = {}, t = null;
    function aplica() { clearTimeout(t); t = setTimeout(function () { C.nomes = Object.keys(E).map(function (k) { return E[k] && E[k].name; }).filter(Boolean); cb(E); }, 60); }
    function completo() { ref(base).on('value', function (s) { var v = s.val() || {}; E = {}; Object.keys(v).forEach(function (k) { if (v[k] && v[k].name) E[k] = { name: v[k].name, status: v[k].status || 'ativo', cor: v[k].cor || '' }; }); aplica(); }); }
    try {
      var url = (firebase.app().options.databaseURL || '').replace(/\/$/, ''), u = firebase.auth().currentUser;
      if (!url || !u || !window.fetch) { completo(); return; }
      u.getIdToken().then(function (tk) { return fetch(url + '/' + base + '.json?shallow=true&auth=' + encodeURIComponent(tk)); })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (ch) {
          var ids = Object.keys(ch || {});
          if (!ids.length) { aplica(); return; }
          ids.forEach(function (id) { ['name', 'status', 'cor'].forEach(function (f) {
            ref(base + '/' + id + '/' + f).on('value', function (sn) { var v = sn.val(); E[id] = E[id] || {}; if (v == null) delete E[id][f]; else E[id][f] = v; aplica(); });
          }); });
        })
        .catch(function () { completo(); });
    } catch (e) { completo(); }
  }

  /* texto curto do estado de uma nota: '' (salva) · enviando · aguardando conexão */
  function estadoNota(nid) {
    var e = estado(); if (!e.nids[nid]) return 'salvo';
    return e.conectado ? 'enviando' : 'espera';
  }
  window.FXC = { estado: estado, estadoNota: estadoNota, aoMudar: aoMudar, iniciar: iniciar, pronto: pronto, fmtT: fmtT, hoje: hoje, arr: arr, transcrever: transcrever,
    gravar: gravar, gravando: gravando, cancelarGravacao: cancelarGravacao,
    criar: criar, atualizar: atualizar, apagar: apagar, addNota: addNota, addVoz: addVoz, editarNota: editarNota, apagarNota: apagarNota,
    tentarDeNovo: tentarDeNovo, avulsoDoMes: avulsoDoMes, notasOrdenadas: notasOrdenadas, compilar: compilar, notaDaCitacao: notaDaCitacao,
    elenco: elenco, caminho: function (rel) { return P(rel); }, _tl: tl };
})();
