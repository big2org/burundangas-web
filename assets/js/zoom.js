/* A closer look: hover lens (desktop 2.5x) + fullscreen lightbox with pinch/swipe. */
(function(){
  var D=document, H=D.documentElement;
  function lang(){return (H.getAttribute('lang')||'en').toLowerCase().indexOf('es')===0?'es':'en'}
  var T={en:{title:'A closer look',close:'Close',prev:'Previous photo',next:'Next photo',hint:'Drag to pan · pinch to zoom'},
         es:{title:'Échale un ojo',close:'Cerrar',prev:'Foto anterior',next:'Foto siguiente',hint:'Arrastra para mover · pellizca para acercar'}};
  function t(k){return T[lang()][k]}
  var lens, look, stage, imgEl, capEl, titleEl, items=[], idx=0, scale=1, tx=0, ty=0;
  function ensure(){
    if(lens) return;
    lens=D.createElement('div'); lens.className='bgk-lens'; lens.setAttribute('aria-hidden','true'); D.body.appendChild(lens);
    look=D.createElement('div'); look.className='bgk-look'; look.hidden=true; look.setAttribute('role','dialog'); look.setAttribute('aria-modal','true');
    look.innerHTML='<div class="bgk-look-bg" data-look-close></div>'+
      '<div class="bgk-look-bar"><p class="bgk-look-title"></p><button type="button" class="bgk-look-x" data-look-close aria-label=""></button></div>'+
      '<button type="button" class="bgk-look-nav prev" data-look-prev></button>'+
      '<button type="button" class="bgk-look-nav next" data-look-next></button>'+
      '<div class="bgk-look-stage"><img alt=""></div>'+
      '<p class="bgk-look-cap"></p><p class="bgk-look-hint"></p>';
    D.body.appendChild(look);
    stage=look.querySelector('.bgk-look-stage'); imgEl=stage.querySelector('img'); capEl=look.querySelector('.bgk-look-cap'); titleEl=look.querySelector('.bgk-look-title');
    look.addEventListener('click',function(e){
      if(e.target.closest('[data-look-close]')) close();
      else if(e.target.closest('[data-look-prev]')) step(-1);
      else if(e.target.closest('[data-look-next]')) step(1);
    });
    bindPinch();
  }
  function collect(from){
    var root=from.closest('.bgk-pgrid, .bgk-modal, .bgk-win, .rev-photos, .rev-card, main, body')||D;
    var nodes=[].slice.call(root.querySelectorAll('[data-zoom-src]'));
    if(!nodes.length) nodes=[from];
    return nodes.map(function(n){
      var im=n.matches('img')?n:n.querySelector('img');
      return {src:n.getAttribute('data-zoom-src')||(im&&im.currentSrc)||(im&&im.src), alt:(im&&im.alt)||'', cap:n.getAttribute('data-zoom-cap')||(im&&im.alt)||''};
    });
  }
  function hostOf(e){
    return e.closest('.bgk-ph, [data-zoom-src], .rev-thumb, .rev-strip-item');
  }
  /* ---- desktop lens ---- */
  var fine=window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches;
  var over=null;
  function moveLens(e){
    if(!fine||!over) return;
    var ph=over, im=ph.querySelector('img'); if(!im) return;
    var r=im.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){ lens.classList.remove('is-on'); return; }
    var hi=ph.getAttribute('data-zoom-src')||im.currentSrc||im.src;
    var z=2.5, size=180;
    var nx=(e.clientX-r.left)/r.width, ny=(e.clientY-r.top)/r.height;
    var lx=e.clientX+28, ly=e.clientY-size-12;
    if(lx+size>innerWidth-8) lx=e.clientX-size-28;
    if(ly<8) ly=e.clientY+24;
    lens.style.width=size+'px'; lens.style.height=size+'px';
    lens.style.left=lx+'px'; lens.style.top=ly+'px';
    lens.style.backgroundImage='url("'+hi.replace(/"/g,'')+'")';
    lens.style.backgroundRepeat='no-repeat';
    lens.style.backgroundSize=(r.width*z)+'px '+(r.height*z)+'px';
    lens.style.backgroundPosition=(-nx*r.width*z+size/2)+'px '+(-ny*r.height*z+size/2)+'px';
    lens.classList.add('is-on');
  }
  D.addEventListener('pointerover',function(e){
    if(!fine) return;
    var h=hostOf(e.target); if(!h||!h.classList.contains('bgk-ph')) return;
    ensure(); over=h; 
  });
  D.addEventListener('pointermove',moveLens);
  D.addEventListener('pointerout',function(e){
    if(!over) return;
    if(e.relatedTarget&&over.contains(e.relatedTarget)) return;
    over=null; if(lens) lens.classList.remove('is-on');
  });
  D.addEventListener('click',function(e){
    var btn=e.target.closest('[data-look], .bgk-loupe, .rev-thumb, .rev-strip-item');
    var ph=e.target.closest('.bgk-ph[data-zoom-src], [data-zoom-src]');
    var host=btn||ph;
    if(!host) return;
    if(e.target.closest('a, .bgk-add, [data-add-to-cart]')) return;
    e.preventDefault(); e.stopPropagation();
    var srcHost=host.closest('[data-zoom-src]')||host.querySelector('[data-zoom-src]')||host;
    openAt(srcHost);
  });
  function openAt(host){
    ensure();
    items=collect(host);
    var src=host.getAttribute('data-zoom-src')||'';
    idx=0; items.forEach(function(it,i){if(it.src===src) idx=i});
    show(idx); open();
  }
  function applyTx(){ imgEl.style.transform='translate('+tx+'px,'+ty+'px) scale('+scale+')'; }
  function show(i){
    if(!items.length) return;
    idx=(i+items.length)%items.length;
    var it=items[idx];
    scale=1; tx=0; ty=0;
    imgEl.style.transform='none';
    imgEl.src=it.src; imgEl.alt=it.alt||'';
    capEl.textContent=it.cap||'';
    titleEl.textContent=t('title');
    look.querySelector('.bgk-look-x').setAttribute('aria-label',t('close'));
    look.querySelector('.bgk-look-x').textContent='×';
    look.querySelector('[data-look-prev]').setAttribute('aria-label',t('prev'));
    look.querySelector('[data-look-next]').setAttribute('aria-label',t('next'));
    look.querySelector('.bgk-look-hint').textContent=t('hint');
    look.querySelector('[data-look-prev]').hidden=items.length<2;
    look.querySelector('[data-look-next]').hidden=items.length<2;
  }
  function open(){ look.hidden=false; D.documentElement.classList.add('bgk-look-open'); look.querySelector('.bgk-look-x').focus(); if(lens) lens.classList.remove('is-on'); }
  function close(){ look.hidden=true; D.documentElement.classList.remove('bgk-look-open'); scale=1; tx=0; ty=0; }
  function step(d){ show(idx+d); }
  D.addEventListener('keydown',function(e){
    if(!look||look.hidden) return;
    if(e.key==='Escape'){ e.preventDefault(); close(); }
    if(e.key==='ArrowLeft') step(-1);
    if(e.key==='ArrowRight') step(1);
  });
  function bindPinch(){
    var p0=null, startScale=1, startTx=0, startTy=0, lastTap=0;
    function pts(ev){ return [].map.call(ev.touches,function(t){return {x:t.clientX,y:t.clientY};}); }
    function dist(a,b){ var dx=a.x-b.x,dy=a.y-b.y; return Math.sqrt(dx*dx+dy*dy); }
    function mid(a,b){ return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}; }
    stage.addEventListener('touchstart',function(ev){
      if(look.hidden) return;
      if(ev.touches.length===1){
        p0=pts(ev)[0]; startTx=tx; startTy=ty; startScale=scale;
        var now=Date.now(); if(now-lastTap<280){ scale=scale>1?1:2.4; tx=0; ty=0; applyTx(); lastTap=0; ev.preventDefault(); }
        else lastTap=now;
      } else if(ev.touches.length===2){
        var p=pts(ev); p0={d:dist(p[0],p[1]), m:mid(p[0],p[1])}; startScale=scale; startTx=tx; startTy=ty; ev.preventDefault();
      }
    },{passive:false});
    stage.addEventListener('touchmove',function(ev){
      if(look.hidden) return;
      if(ev.touches.length===2){
        var p=pts(ev); var d=dist(p[0],p[1]); var m=mid(p[0],p[1]);
        scale=Math.max(1, Math.min(5, startScale * d/(p0.d||d)));
        tx=startTx+(m.x-p0.m.x); ty=startTy+(m.y-p0.m.y);
        applyTx(); ev.preventDefault();
      } else if(ev.touches.length===1 && scale>1){
        var p=pts(ev)[0]; tx=startTx+(p.x-p0.x); ty=startTy+(p.y-p0.y); applyTx(); ev.preventDefault();
      } else if(ev.touches.length===1 && scale===1){
        var p=pts(ev)[0]; if(p0 && Math.abs(p.x-p0.x)>40 && Math.abs(p.x-p0.x)>Math.abs(p.y-p0.y)*1.4){ ev.preventDefault(); }
      }
    },{passive:false});
    stage.addEventListener('touchend',function(ev){
      if(look.hidden) return;
      if(scale===1 && ev.changedTouches.length===1 && p0){
        var p={x:ev.changedTouches[0].clientX,y:ev.changedTouches[0].clientY};
        var dx=p.x-p0.x;
        if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(p.y-p0.y)) step(dx<0?1:-1);
      }
      if(!ev.touches.length) p0=null;
    });
    // desktop drag to pan when zoomed (wheel to zoom)
    var dragging=false, dx0, dy0;
    stage.addEventListener('wheel',function(ev){
      if(look.hidden) return;
      ev.preventDefault();
      var next=scale*(ev.deltaY<0?1.12:0.9);
      scale=Math.max(1,Math.min(5,next)); if(scale===1){tx=0;ty=0;} applyTx();
    },{passive:false});
    stage.addEventListener('pointerdown',function(ev){ if(ev.pointerType==='touch'||look.hidden) return; dragging=true; dx0=ev.clientX-tx; dy0=ev.clientY-ty; stage.setPointerCapture(ev.pointerId); });
    stage.addEventListener('pointermove',function(ev){ if(!dragging) return; tx=ev.clientX-dx0; ty=ev.clientY-dy0; applyTx(); });
    stage.addEventListener('pointerup',function(){ dragging=false; });
  }
  window.BG_look=function(list,i){ ensure(); items=list; show(i||0); open(); };
})();
