/* ═══ RASCUNHO DA COLETA + ENVIO PENDENTE (12/12/2026) ═════════════════
   Parte comum aos modulos de coleta (Estatisticas GK + xG e Minutagem).
   - A coleta em andamento e copiada para o aparelho a cada 2 s e sempre
     que o app sai da tela. Ao abrir, se houver coleta nao salva, aparece
     o cartao "Continuar coleta".
   - Jogo salvo sem conexao fica guardado no aparelho como "pendente" e e
     reenviado sozinho na proxima abertura (ate o servidor confirmar).
   - Avisa o hub se ha coleta em andamento (o hub nao recarrega para
     atualizar a versao no meio dela) e quando o rascunho foi salvo.
   Cada modulo informa: nome, chave(), tem(), foto(), aplicar(f), resumo(f),
   igualAoSalvo(f), norm(jogo), enviar(jogo) -> Promise, salvos() -> jogos. */
var RASC = (function(){
  var M = null, ult = '', hora = 0, pronto = false, avisado = null, timer = null;
  function _tl(k, en, pt){
    var I = window.FluxGKI18n, v = I ? I.t(k, '\u0000') : '\u0000';
    if(v !== '\u0000') return v;
    return (I && I.getLang && I.getLang() === 'pt') ? pt : en;
  }
  /* forma comparavel de um jogo: sem null/indefinido/listas e objetos vazios,
     chaves em ordem (e assim que o Firebase devolve) */
  function limpo(v){
    if(v === null || v === undefined) return undefined;
    if(Array.isArray(v)){ var a = v.map(limpo).filter(function(x){ return x !== undefined; }); return a.length ? a : undefined; }
    if(typeof v === 'object'){
      var o = {}, ks = Object.keys(v).sort(), n = 0;
      ks.forEach(function(k){ var x = limpo(v[k]); if(x !== undefined){ o[k] = x; n++; } });
      return n ? o : undefined;
    }
    if(typeof v === 'number' && !isFinite(v)) return undefined;
    return v;
  }
  function ls(){ try{ return window.localStorage; }catch(e){ return null; } }
  function ler(k){ var s = ls(); if(!s) return null; try{ return JSON.parse(s.getItem(k) || 'null'); }catch(e){ return null; } }
  function gravar(k, v){ var s = ls(); if(!s) return false; try{ s.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } }
  function tirar(k){ var s = ls(); if(s) try{ s.removeItem(k); }catch(e){} }

  function avisaHub(ativa){
    var est = ativa ? ('1:' + hora) : '0';
    if(est === avisado) return;
    avisado = est;
    try{ if(window.parent && window.parent !== window)
      window.parent.postMessage({type:'FLUXGK_COLETA', modulo:M.nome, ativa:!!ativa, salvoEm:ativa ? hora : 0}, '*'); }catch(e){}
  }
  /* copia a coleta para o aparelho (so quando mudou) */
  function tick(){
    if(!M || !pronto) return;
    var k = M.chave(); if(!k) return;
    var tem = false;
    try{ tem = !!M.tem(); }catch(e){ tem = false; }
    if(tem){
      var f = M.foto(), sem = JSON.stringify(f);
      if(sem !== ult){
        if(gravar(k, {v:1, t:Date.now(), foto:f})){ ult = sem; hora = Date.now(); }
      }
    } else if(ult !== '' || ler(k)){
      tirar(k); ult = ''; hora = 0;
    }
    avisaHub(tem);
  }
  /* limpa ja (depois de salvar ou descartar), sem esperar o proximo ciclo */
  function limpar(){
    if(!M) return;
    var k = M.chave(); if(k) tirar(k);
    ult = ''; hora = 0; avisaHub(false);
  }

  /* ── jogos pendentes (salvos sem confirmacao do servidor) ── */
  function chavePend(){ var k = M && M.chave(); return k ? k + '::pend' : null; }
  function pendentes(){ var k = chavePend(); return (k && ler(k)) || {}; }
  function guardaPend(lista){ var k = chavePend(); if(!k) return; if(Object.keys(lista).length) gravar(k, lista); else tirar(k); }
  /* envia um jogo guardando antes uma copia; a copia sai quando o servidor confirma */
  function enviar(jogo){
    var p = pendentes(); p[String(jogo.id)] = {t:Date.now(), jogo:jogo}; guardaPend(p);
    var pr;
    try{ pr = Promise.resolve(M.enviar(jogo)); }catch(e){ pr = Promise.reject(e); }
    pr.then(function(){ var q = pendentes(); delete q[String(jogo.id)]; guardaPend(q); })
      .catch(function(e){ try{ console.warn('[FluxGK] envio pendente:', e); }catch(_){} });
    return pr;
  }
  function reenviarPendentes(){
    var p = pendentes(), ids = Object.keys(p);
    if(!ids.length) return 0;
    var salvos = []; try{ salvos = M.salvos() || []; }catch(e){}
    ids.forEach(function(id){
      var item = p[id]; if(!item || !item.jogo) return;
      var noServ = salvos.filter(function(g){ return String(g.id) === String(id); })[0];
      if(noServ && JSON.stringify(limpo(M.norm(noServ))) === JSON.stringify(limpo(M.norm(item.jogo)))){
        var q = pendentes(); delete q[id]; guardaPend(q); return;
      }
      enviar(item.jogo);
    });
    return ids.length;
  }

  /* ── cartao "continuar coleta" ── */
  function cartao(d){
    var velho = document.getElementById('rascCard'); if(velho) velho.remove();
    var el = document.createElement('div');
    el.id = 'rascCard'; el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-labelledby', 'rascT'); el.setAttribute('aria-describedby', 'rascD');
    var quando = new Date(d.t || Date.now());
    var hh = ('0' + quando.getHours()).slice(-2) + ':' + ('0' + quando.getMinutes()).slice(-2);
    var dia = ('0' + quando.getDate()).slice(-2) + '/' + ('0' + (quando.getMonth() + 1)).slice(-2);
    var res = ''; try{ res = M.resumo(d.foto) || ''; }catch(e){}
    el.innerHTML =
      '<div class="rc-t" id="rascT">' + _tl('rasc.title', 'Unsaved collection found', 'Coleta não salva encontrada') + '</div>' +
      '<div class="rc-d" id="rascD"><b></b><span></span></div>' +
      '<div class="rc-a">' +
        '<button type="button" class="rc-sec" data-a="desc">' + _tl('rasc.discard', 'Discard', 'Descartar') + '</button>' +
        '<button type="button" class="rc-pri" data-a="cont">' + _tl('rasc.continue', 'Continue collection', 'Continuar coleta') + '</button>' +
      '</div>';
    el.querySelector('.rc-d b').textContent = res;
    el.querySelector('.rc-d span').textContent = _tl('rasc.lastChange', 'Last change', 'Última alteração') + ' ' + dia + ' ' + hh;
    var bDesc = el.querySelector('[data-a="desc"]'), bCont = el.querySelector('[data-a="cont"]'), conf = false;
    bCont.onclick = function(){
      el.remove(); pronto = true;
      try{ M.aplicar(d.foto); }catch(e){ console.error('[FluxGK] restaurar coleta:', e); }
      ult = ''; tick();
    };
    bDesc.onclick = function(){
      /* descartar pede um segundo toque: a coleta some de vez */
      if(!conf){ conf = true; bDesc.textContent = _tl('rasc.discardSure', 'Tap again to discard', 'Toque de novo para descartar'); bDesc.classList.add('rc-perigo'); return; }
      el.remove(); limpar(); pronto = true;
    };
    el.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ e.preventDefault(); bCont.focus(); } });
    document.body.appendChild(el);
    setTimeout(function(){ try{ bCont.focus(); }catch(e){} }, 30);
  }
  function estilo(){
    if(document.getElementById('rascCss')) return;
    var s = document.createElement('style'); s.id = 'rascCss';
    s.textContent =
      '#rascCard{position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:10050;width:min(440px,calc(100vw - 24px));' +
      'background:var(--fx-surface,#fff);color:var(--fx-text,#0f1115);border:1px solid var(--fx-line,#dcdfe3);border-left:4px solid var(--fx-warn,#d97706);' +
      'border-radius:var(--fx-r-lg,14px);box-shadow:0 18px 50px rgba(0,0,0,.28);padding:16px 18px 14px;font-family:var(--fx-font,system-ui,sans-serif)}' +
      '#rascCard .rc-t{font-weight:700;font-size:16px;line-height:1.3}' +
      '#rascCard .rc-d{margin-top:6px;font-size:14px;line-height:1.45;color:var(--fx-text-2,#5f6570);display:flex;flex-direction:column;gap:2px}' +
      '#rascCard .rc-d b{color:var(--fx-text,#0f1115);font-weight:600}' +
      '#rascCard .rc-a{display:flex;justify-content:flex-end;gap:8px;margin-top:14px;flex-wrap:wrap}' +
      '#rascCard button{min-height:40px;padding:0 16px;border-radius:var(--fx-r-md,10px);font:600 14px var(--fx-font,system-ui,sans-serif);cursor:pointer}' +
      '#rascCard .rc-pri{background:var(--fx-club,#1E4FFF);color:var(--fx-on-club,#fff);border:1px solid transparent}' +
      '#rascCard .rc-sec{background:transparent;color:var(--fx-text,#0f1115);border:1px solid var(--fx-line,#dcdfe3)}' +
      '#rascCard .rc-sec.rc-perigo{border-color:var(--fx-risk,#dc2626);color:var(--fx-risk,#dc2626)}' +
      '#rascCard button:focus-visible{outline:2px solid var(--fx-club,#1E4FFF);outline-offset:2px}';
    document.head.appendChild(s);
  }

  /* chamado pelo modulo quando os jogos ja chegaram do servidor */
  function iniciar(mod){
    M = mod;
    if(timer) return;
    var go = function(){
      var k = M.chave();
      if(!k){ setTimeout(go, 400); return; }
      try{ reenviarPendentes(); }catch(e){ console.warn('[FluxGK] pendentes:', e); }
      var d = ler(k);
      if(d && d.foto){
        var igual = false; try{ igual = !!M.igualAoSalvo(d.foto); }catch(e){}
        if(igual){ tirar(k); d = null; }
      }
      if(d && d.foto){ estilo(); cartao(d); } else pronto = true;
      timer = setInterval(tick, 2000);
      document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden') tick(); });
      window.addEventListener('pagehide', tick);
    };
    go();
  }
  return {iniciar:iniciar, tick:tick, limpar:limpar, enviar:enviar, _tl:_tl, limpo:limpo,
          igual:function(a,b){ return JSON.stringify(limpo(a)) === JSON.stringify(limpo(b)); },
          _estado:function(){ return {pronto:pronto, ult:ult, hora:hora}; }};
})();
