/* ═══ FLUXGK · JANELAS NO VISUAL DO SISTEMA (12/12/2026) ═══════════════
   Substitui as caixas nativas do navegador (alert / confirm / prompt), que
   apareciam com "fluxgk… diz", fora do tema escuro e travando a tela.
     FXD.aviso(texto, tipo, {campo, tempo})   -> mensagem discreta que some
         tipo: 'ok' | 'erro' | 'info'; campo: id do campo a destacar
     FXD.confirmar(texto, {titulo, ok, cancelar, perigo})  -> Promise<bool>
     FXD.perguntar(texto, valor, {titulo, ok, cancelar})   -> Promise<string|null>
   Teclado: Esc cancela, Enter confirma, Tab fica dentro da janela; ao
   fechar, o foco volta para onde estava. Usa as cores da base comum
   (fluxgk-tema.css) e tem reserva para paginas sem ela (quadra 3D). */
var FXD = (function(){
  function _tl(k, en, pt){
    var I = window.FluxGKI18n, v = I ? I.t(k, '\u0000') : '\u0000';
    if(v !== '\u0000') return v;
    var lg = (I && I.getLang) ? I.getLang() : String(document.documentElement.lang || '').slice(0, 2).toLowerCase();
    return lg === 'pt' ? pt : en;
  }
  function estilo(){
    if(document.getElementById('fxdCss')) return;
    var s = document.createElement('style'); s.id = 'fxdCss';
    s.textContent =
      '.fxd-fundo{position:fixed;inset:0;z-index:10060;background:var(--fx-scrim,rgba(0,0,0,.5));display:flex;align-items:center;justify-content:center;padding:16px;' +
      'animation:fxdFade .14s ease-out}' +
      '.fxd-jan{width:min(440px,100%);background:var(--fx-surface,#fff);color:var(--fx-text,#0f1115);border:1px solid var(--fx-line,#dcdfe3);' +
      'border-radius:var(--fx-r-lg,14px);box-shadow:0 24px 60px rgba(0,0,0,.32);padding:18px 20px 16px;font-family:var(--fx-font,system-ui,-apple-system,sans-serif);' +
      'animation:fxdSobe .16s cubic-bezier(.2,.8,.2,1)}' +
      '.fxd-jan.perigo{border-top:4px solid var(--fx-risk,#dc2626)}' +
      '.fxd-tit{font-weight:700;font-size:17px;line-height:1.3;margin:0 0 6px}' +
      '.fxd-txt{font-size:15px;line-height:1.5;color:var(--fx-text-2,#5f6570);white-space:pre-line;overflow-wrap:anywhere}' +
      '.fxd-tit+.fxd-txt{margin-top:2px}' +
      '.fxd-jan.semtit .fxd-txt{color:var(--fx-text,#0f1115);font-size:16px;font-weight:500}' +
      '.fxd-in{width:100%;margin-top:12px;min-height:44px;padding:0 12px;border-radius:var(--fx-r-md,10px);border:1px solid var(--fx-line,#dcdfe3);' +
      'background:var(--fx-surface-2,#f7f7f5);color:var(--fx-text,#0f1115);font:500 16px var(--fx-font,system-ui,sans-serif);box-sizing:border-box}' +
      '.fxd-in:focus{outline:2px solid var(--fx-club,#1E4FFF);outline-offset:1px}' +
      '.fxd-bts{display:flex;justify-content:flex-end;gap:8px;margin-top:18px;flex-wrap:wrap}' +
      '.fxd-bts button{min-height:44px;padding:0 18px;border-radius:var(--fx-r-md,10px);font:600 15px var(--fx-font,system-ui,sans-serif);cursor:pointer}' +
      '.fxd-sec{background:transparent;color:var(--fx-text,#0f1115);border:1px solid var(--fx-line,#dcdfe3)}' +
      '.fxd-pri{background:var(--fx-club,#1E4FFF);color:var(--fx-on-club,#fff);border:1px solid transparent}' +
      '.fxd-jan.perigo .fxd-pri{background:var(--fx-risk,#dc2626);color:#fff}' +
      '.fxd-bts button:focus-visible{outline:2px solid var(--fx-club,#1E4FFF);outline-offset:2px}' +
      '.fxd-avisos{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:10070;display:flex;flex-direction:column;gap:8px;align-items:center;' +
      'width:min(520px,calc(100vw - 24px));pointer-events:none}' +
      '.fxd-av{pointer-events:auto;display:flex;align-items:flex-start;gap:10px;width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;' +
      'background:var(--fx-surface,#fff);color:var(--fx-text,#0f1115);border:1px solid var(--fx-line,#dcdfe3);border-left:4px solid var(--fx-info,#64748b);' +
      'box-shadow:0 12px 34px rgba(0,0,0,.25);font:500 14px/1.45 var(--fx-font,system-ui,sans-serif);white-space:pre-line;animation:fxdSobe .18s cubic-bezier(.2,.8,.2,1)}' +
      '.fxd-av.ok{border-left-color:var(--fx-ok,#16a34a)}.fxd-av.erro{border-left-color:var(--fx-risk,#dc2626)}' +
      '.fxd-av span{flex:1}.fxd-av button{flex:none;background:none;border:0;color:var(--fx-text-2,#5f6570);font:600 18px/1 var(--fx-font,system-ui);cursor:pointer;padding:0 2px;min-width:24px;min-height:24px}' +
      '.fxd-av.sai{opacity:0;transform:translateY(6px);transition:opacity .2s,transform .2s}' +
      '.fxd-av .fxd-ok{flex:none;min-height:32px;padding:0 12px;border-radius:8px;border:0;background:var(--fx-club,#1E4FFF);color:var(--fx-on-club,#fff);font:600 13px var(--fx-font,system-ui,sans-serif);cursor:pointer;align-self:center}' +
      '.fxd-campo-erro{outline:2px solid var(--fx-risk,#dc2626)!important;outline-offset:2px;border-radius:8px}' +
      '@keyframes fxdFade{from{opacity:0}}@keyframes fxdSobe{from{opacity:0;transform:translateY(8px)}}' +
      '@media(prefers-reduced-motion:reduce){.fxd-fundo,.fxd-jan,.fxd-av{animation:none}.fxd-av.sai{transition:none}}';
    (document.head || document.documentElement).appendChild(s);
  }

  /* ── mensagem discreta ── */
  function aviso(texto, tipo, o){
    o = o || {}; tipo = tipo || 'info';
    try{ estilo(); }catch(e){}
    var pilha = document.querySelector('.fxd-avisos');
    if(!pilha){ pilha = document.createElement('div'); pilha.className = 'fxd-avisos'; pilha.setAttribute('aria-live', 'polite'); document.body.appendChild(pilha); }
    var el = document.createElement('div');
    el.className = 'fxd-av ' + tipo; el.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
    var sp = document.createElement('span'); sp.textContent = String(texto == null ? '' : texto);
    var x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', _tl('fxd.close', 'Close', 'Fechar'));
    el.appendChild(sp); el.appendChild(x); pilha.appendChild(el);
    while(pilha.children.length > 3) pilha.removeChild(pilha.firstChild);
    var fecha = function(){ if(!el.parentNode) return; el.classList.add('sai'); setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, 220); };
    x.onclick = fecha;
    var dur = o.tempo || (tipo === 'erro' ? 6000 : 4000) + Math.min(6000, String(texto || '').length * 30);
    setTimeout(fecha, dur);
    /* erro de preenchimento: leva ate o campo e destaca */
    if(o.campo){
      var c = typeof o.campo === 'string' ? document.getElementById(o.campo) : o.campo;
      if(c){
        try{ c.scrollIntoView({block:'center', behavior:'smooth'}); }catch(e){}
        try{ if(c.focus) c.focus({preventScroll:true}); }catch(e){}
        c.classList.add('fxd-campo-erro');
        setTimeout(function(){ c.classList.remove('fxd-campo-erro'); }, 2600);
      }
    }
    return el;
  }

  /* ── janela com botoes ── */
  function janela(texto, o, comCampo, valor){
    o = o || {};
    try{ estilo(); }catch(e){}
    return new Promise(function(resolve){
      var antes = document.activeElement;
      var fundo = document.createElement('div'); fundo.className = 'fxd-fundo';
      var jan = document.createElement('div'); jan.className = 'fxd-jan' + (o.perigo ? ' perigo' : '');
      jan.setAttribute('role', 'alertdialog'); jan.setAttribute('aria-modal', 'true');
      var idT = 'fxdT' + Date.now(), idD = 'fxdD' + Date.now();
      if(o.titulo){ var h = document.createElement('div'); h.className = 'fxd-tit'; h.id = idT; h.textContent = o.titulo; jan.appendChild(h); jan.setAttribute('aria-labelledby', idT); }
      var p = document.createElement('div'); p.className = 'fxd-txt'; p.id = idD; p.textContent = String(texto == null ? '' : texto);
      jan.appendChild(p); jan.setAttribute('aria-describedby', idD);
      if(!o.titulo){ jan.setAttribute('aria-labelledby', idD); jan.classList.add('semtit'); }
      var inp = null;
      if(comCampo){
        inp = document.createElement('input'); inp.className = 'fxd-in'; inp.type = 'text';
        inp.value = valor == null ? '' : String(valor); inp.setAttribute('aria-labelledby', o.titulo ? idT : idD);
        jan.appendChild(inp);
      }
      var bts = document.createElement('div'); bts.className = 'fxd-bts';
      var bc = document.createElement('button'); bc.type = 'button'; bc.className = 'fxd-sec';
      bc.textContent = o.cancelar || _tl('fxd.cancel', 'Cancel', 'Cancelar');
      var bo = document.createElement('button'); bo.type = 'button'; bo.className = 'fxd-pri';
      bo.textContent = o.ok || (comCampo ? _tl('fxd.save', 'Save', 'Salvar') : _tl('fxd.ok', 'Confirm', 'Confirmar'));
      if(!o.soOk) bts.appendChild(bc);
      bts.appendChild(bo); jan.appendChild(bts);
      fundo.appendChild(jan); document.body.appendChild(fundo);
      var feito = false;
      function fecha(res){
        if(feito) return; feito = true;
        document.removeEventListener('keydown', tecla, true);
        if(fundo.parentNode) fundo.parentNode.removeChild(fundo);
        try{ if(antes && antes.focus && document.contains(antes)) antes.focus(); }catch(e){}
        resolve(res);
      }
      var sim = function(){ fecha(comCampo ? inp.value : true); };
      var nao = function(){ fecha(comCampo ? null : false); };
      bo.onclick = sim; bc.onclick = nao;
      fundo.addEventListener('mousedown', function(e){ if(e.target === fundo) nao(); });
      function tecla(e){
        if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); nao(); }
        else if(e.key === 'Enter' && (document.activeElement === inp || document.activeElement === bo || !jan.contains(document.activeElement))){
          e.preventDefault(); e.stopPropagation(); sim();
        }
        else if(e.key === 'Tab'){
          var f = [inp, o.soOk ? null : bc, bo].filter(Boolean), i = f.indexOf(document.activeElement);
          e.preventDefault();
          var n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
          f[n].focus();
        }
      }
      document.addEventListener('keydown', tecla, true);
      setTimeout(function(){
        try{
          if(inp){ inp.focus(); inp.select(); }
          else (o.perigo ? bc : bo).focus();   /* em apagar, o foco comeca no Cancelar */
        }catch(e){}
      }, 20);
    });
  }
  /* dica de primeira vez: aparece uma vez por aparelho (fica guardado que ja foi vista) */
  function dica(id, texto, okTxt){
    var k = 'fluxgk_dica_' + id;
    try{ if(localStorage.getItem(k)) return null; }catch(e){ return null; }
    try{ estilo(); }catch(e){}
    var el = aviso(texto, 'info', {tempo: 600000});
    var b = document.createElement('button'); b.type = 'button'; b.className = 'fxd-ok';
    b.textContent = okTxt || _tl('tip.ok', 'Got it', 'Entendi');
    var fim = function(){ try{ localStorage.setItem(k, '1'); }catch(e){} if(el.parentNode) el.parentNode.removeChild(el); };
    b.onclick = fim; el.querySelector('button').onclick = fim;
    el.insertBefore(b, el.lastChild);
    return el;
  }
  function confirmar(texto, o){ return janela(texto, o, false); }
  function perguntar(texto, valor, o){ return janela(texto, o, true, valor); }
  return {aviso:aviso, confirmar:confirmar, perguntar:perguntar, dica:dica, _tl:_tl};
})();
