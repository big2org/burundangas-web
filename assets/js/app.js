(function(){
  var d=document.documentElement, D=window.BG_I18N||{en:{},es:{}};
  function store(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function applyLang(l){
    var dict=D[l]||D.en;
    d.setAttribute('lang',l);
    document.querySelectorAll('[data-i18n]').forEach(function(el){var k=el.getAttribute('data-i18n');if(dict[k]!=null)el.textContent=dict[k].replace(/&amp;/g,'&');});
    document.querySelectorAll('[data-i18n-html]').forEach(function(el){var k=el.getAttribute('data-i18n-html');if(dict[k]!=null)el.innerHTML=dict[k];});
    ['placeholder','aria-label','alt','title'].forEach(function(a){
      document.querySelectorAll('[data-i18n-'+a+']').forEach(function(el){var k=el.getAttribute('data-i18n-'+a);if(dict[k]!=null)el.setAttribute(a,dict[k]);});
    });
    document.querySelectorAll('[data-set-lang]').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-set-lang')===l));});
    syncTheme();
    d.classList.remove('i18n-pending');
  }
  function applyStyle(s){
    d.setAttribute('data-style',s);
    document.querySelectorAll('[data-set-style]').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-set-style')===s));});
  }
  function syncTheme(){
    var t=d.getAttribute('data-theme'), dict=D[d.getAttribute('lang')]||D.en;
    document.querySelectorAll('[data-toggle-theme]').forEach(function(b){
      b.setAttribute('aria-pressed',String(t==='dark'));
      b.setAttribute('title', t==='dark'?dict['js.light']:dict['js.dark']);
    });
    var c={'1':['#F7F1E6','#15110D'],'2':['#F6F2EB','#141312'],'3':['#F3F0FA','#0B0B14']}[d.getAttribute('data-style')]||['#F7F1E6','#15110D'];
    document.querySelectorAll('meta[name="theme-color"]').forEach(function(x){x.setAttribute('content',t==='dark'?c[1]:c[0]);x.removeAttribute('media');});
  }
  function applyTheme(t){d.setAttribute('data-theme',t);syncTheme();}
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-set-style],[data-set-lang],[data-toggle-theme]'); if(!b)return;
    if(b.hasAttribute('data-set-style')){var s=b.getAttribute('data-set-style');applyStyle(s);store('bg-style-v3',s);syncTheme();}
    else if(b.hasAttribute('data-set-lang')){var l=b.getAttribute('data-set-lang');
      if(l==='es'&&!/^\/es(\/|$)/.test(location.pathname)){var pth=location.pathname,dest='/es/';if(/^\/gifts(\/|$)/.test(pth))dest='/es/regalos/';else if(/^\/cart(\/|$)/.test(pth))dest='/es/carrito/';else if(/^\/checkout(\/|$)/.test(pth))dest='/es/pagar/';store('bg-lang','es');location.href=dest;return;} // Spanish = the separate Panamanian site in /es/
      applyLang(l);store('bg-lang',l);}
    else {var t=d.getAttribute('data-theme')==='dark'?'light':'dark';applyTheme(t);store('bg-theme',t);}
  });

  // shop filters (categories) and quick-pick buttons
  document.addEventListener('click',function(e){
    var f=e.target.closest('[data-filter]');
    if(f){var k=f.getAttribute('data-filter');
      document.querySelectorAll('[data-filter]').forEach(function(b){b.setAttribute('aria-pressed',String(b===f));});
      document.querySelectorAll('.grid .card').forEach(function(c){c.hidden=!(k==='all'||c.getAttribute('data-cat')===k);});
      var fz=document.getElementById('frozen'); if(fz) fz.hidden=!(k==='all'||k==='comfort');
      return;}
    var p=e.target.closest('[data-pick]');
    if(p){var sel=document.getElementById('interest'); if(sel){sel.value=p.getAttribute('data-pick');}
      setTimeout(function(){var em=document.getElementById('email'); if(em) em.focus({preventScroll:true});},450);}
  });
  try{var mq=matchMedia('(prefers-color-scheme: dark)');var cb=function(ev){var saved=null;try{saved=localStorage.getItem('bg-theme')}catch(e){}if(!saved)applyTheme(ev.matches?'dark':'light');};mq.addEventListener?mq.addEventListener('change',cb):mq.addListener(cb);}catch(e){}
  if(/onrender\.com$/.test(location.hostname)){document.querySelectorAll('meta[name="robots"]').forEach(function(m){m.setAttribute('content','noindex,nofollow');});}
  applyStyle(d.getAttribute('data-style')||'1');
  applyLang(d.getAttribute('lang')==='es'?'es':'en');

  // Hero, waitlist and popup forms: remember a successful signup. Never auto-submits.
  document.querySelectorAll('form.wl-form, form.hero-form, form.pop-form').forEach(function(f){
    f.addEventListener('submit',function(){try{localStorage.setItem('bg-wl-joined','1')}catch(e){}});
  });

  // Disclaimer first (session-only), then centered email popup.
  (function(){
    var KEY_DISMISS='bg-pop-dismiss', KEY_SEEN='bg-pop-seen', KEY_JOINED='bg-wl-joined', KEY_DISC='bg-disc-ok';
    var DAY=14*24*60*60*1000;
    var root=document.getElementById('email-pop');
    var disc=document.getElementById('disc-pop');
    var forced=false;
    try{forced=/(?:^|[?&])popup=1(?:&|$)/.test(location.search)}catch(e){}

    function discAccepted(){try{return sessionStorage.getItem(KEY_DISC)==='1'}catch(e){return false}}

    var discOpen=false, discPrev=null;
    function discDialog(){return disc ? disc.querySelector('.disc-dialog') : null}
    function discFocusables(){
      var d=discDialog();
      if(!d) return [];
      return Array.prototype.filter.call(d.querySelectorAll('button:not([disabled]),[tabindex]:not([tabindex="-1"])'), function(el){
        return el.getAttribute('aria-hidden')!=='true';
      });
    }
    function openDisc(){
      if(!disc || discOpen) return;
      discOpen=true;
      discPrev=document.activeElement;
      disc.hidden=false;
      disc.setAttribute('aria-hidden','false');
      document.documentElement.classList.add('pop-lock');
      requestAnimationFrame(function(){requestAnimationFrame(function(){disc.classList.add('is-open');});});
      setTimeout(function(){
        var btn=disc.querySelector('[data-disc-accept]');
        try{(btn||discDialog()).focus()}catch(e){}
      },40);
    }
    function closeDisc(){
      if(!disc || !discOpen) return;
      discOpen=false;
      disc.classList.remove('is-open');
      disc.setAttribute('aria-hidden','true');
      document.documentElement.classList.remove('pop-lock');
      var reduce=false;try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
      var hide=function(){if(!discOpen) disc.hidden=true;};
      if(reduce) hide(); else setTimeout(hide,280);
    }
    if(disc){
      disc.addEventListener('click',function(e){
        if(!e.target.closest('[data-disc-accept]')) return;
        try{sessionStorage.setItem(KEY_DISC,'1')}catch(err){}
        closeDisc();
        maybeEmail(true);
      });
      document.addEventListener('keydown',function(e){
        if(!discOpen) return;
        if(e.key==='Escape'){e.preventDefault();return;}
        if(e.key!=='Tab') return;
        var list=discFocusables();
        if(!list.length){e.preventDefault();var d=discDialog();if(d) d.focus();return;}
        var i=list.indexOf(document.activeElement);
        if(e.shiftKey){if(i<=0){e.preventDefault();list[list.length-1].focus();}}
        else if(i===list.length-1 || i===-1){e.preventDefault();list[0].focus();}
      });
    }

    var opened=false, prevFocus=null, dialog=null;
    function joined(){try{return localStorage.getItem(KEY_JOINED)==='1'}catch(e){return false}}
    function dismissed(){
      try{var t=parseInt(localStorage.getItem(KEY_DISMISS)||'0',10);return t && (Date.now()-t)<DAY;}catch(e){return false}
    }
    function seenSession(){try{return sessionStorage.getItem(KEY_SEEN)==='1'}catch(e){return false}}
    function canAuto(){return !joined() && !dismissed() && !seenSession()}

    function focusables(){
      if(!dialog) return [];
      return Array.prototype.filter.call(dialog.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]):not(.hp),select,textarea,[tabindex]:not([tabindex="-1"])'), function(el){
        return el.getAttribute('aria-hidden')!=='true';
      });
    }

    function openPop(){
      if(!root || opened) return;
      opened=true;
      if(!forced){try{sessionStorage.setItem(KEY_SEEN,'1')}catch(e){}}
      prevFocus=document.activeElement;
      root.hidden=false;
      root.setAttribute('aria-hidden','false');
      document.documentElement.classList.add('pop-lock');
      requestAnimationFrame(function(){requestAnimationFrame(function(){root.classList.add('is-open');});});
      setTimeout(function(){
        var em=document.getElementById('pop-email');
        try{(em||dialog).focus()}catch(e){}
      },40);
    }
    function closePop(fromDismiss){
      if(!opened) return;
      opened=false;
      root.classList.remove('is-open');
      root.setAttribute('aria-hidden','true');
      document.documentElement.classList.remove('pop-lock');
      if(fromDismiss && !forced){try{localStorage.setItem(KEY_DISMISS,String(Date.now()))}catch(e){}}
      var reduce=false;try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
      var hide=function(){if(!opened) root.hidden=true;};
      if(reduce) hide(); else setTimeout(hide,280);
      if(prevFocus && prevFocus.focus){try{prevFocus.focus()}catch(e){}}
    }

    if(root){
      dialog=root.querySelector('.pop-dialog');
      root.addEventListener('click',function(e){if(e.target.closest('[data-pop-dismiss]')) closePop(true);});
      document.addEventListener('keydown',function(e){
        if(!opened || discOpen) return;
        if(e.key==='Escape'){e.preventDefault();closePop(true);return;}
        if(e.key!=='Tab') return;
        var list=focusables();
        if(!list.length){e.preventDefault();dialog.focus();return;}
        var i=list.indexOf(document.activeElement);
        if(e.shiftKey){if(i<=0){e.preventDefault();list[list.length-1].focus();}}
        else if(i===list.length-1 || i===-1){e.preventDefault();list[0].focus();}
      });
    }

    function maybeEmail(afterAccept){
      if(!root) return;
      if(forced){openPop();return;}
      if(!canAuto()) return;
      var delay=afterAccept?400:700;
      setTimeout(function(){if(canAuto()) openPop();},delay);
    }

    if(!discAccepted() && disc){
      setTimeout(openDisc, 350);
    } else {
      maybeEmail(false);
    }
  })();

  // Reviews carousel
  (function(){
    var root=document.getElementById('reviews');
    if(!root) return;
    var track=root.querySelector('.rev-track');
    if(!track) return;
    function go(dir){
      var card=track.querySelector('.rev-card');
      if(!card) return;
      var w=card.getBoundingClientRect().width+16;
      var reduce=false;try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
      track.scrollBy({left:dir*w,behavior:reduce?'auto':'smooth'});
    }
    var prev=root.querySelector('[data-rev-prev]'), next=root.querySelector('[data-rev-next]');
    if(prev) prev.addEventListener('click',function(){go(-1)});
    if(next) next.addEventListener('click',function(){go(1)});
  })();

})();

// In-page smooth scroll for "send to a friend" (and same-page hash targets),
  // offset so the sticky proto bar + header do not cover the section title.
  (function(){
    function reduceMotion(){
      try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; }
    }
    function stickyOffset(){
      var h = 0;
      ['.proto-bar', 'header.site'].forEach(function(sel){
        var el = document.querySelector(sel);
        if(!el) return;
        var cs = getComputedStyle(el);
        if(cs.display === 'none' || cs.visibility === 'hidden') return;
        h += el.getBoundingClientRect().height;
      });
      return Math.round(h + 8);
    }
    function syncScrollPad(){
      document.documentElement.style.scrollPaddingTop = stickyOffset() + 'px';
    }
    function scrollToEl(el){
      var offset = stickyOffset();
      document.documentElement.style.scrollPaddingTop = offset + 'px';
      var se = document.scrollingElement || document.documentElement;
      var y = el.getBoundingClientRect().top + se.scrollTop - offset;
      se.scrollTo({ top: Math.max(0, y), behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
    function targetFromHash(hash){
      var id = String(hash || '').replace(/^#/, '');
      return id ? document.getElementById(id) : null;
    }
    syncScrollPad();
    window.addEventListener('resize', syncScrollPad, { passive: true });
    if(location.hash){
      var start = targetFromHash(location.hash);
      if(start) setTimeout(function(){ scrollToEl(start); }, 0);
    }
    document.addEventListener('click', function(e){
      if(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a.btn.send-friend, a.send-friend');
      if(!a) return;
      var href = a.getAttribute('href');
      if(!href) return;
      var url;
      try { url = new URL(href, location.href); } catch(err){ return; }
      var el = targetFromHash(url.hash);
      if(!el) return; // section not on this page: let the browser go to home#anchor
      e.preventDefault();
      scrollToEl(el);
      try { history.replaceState(null, '', location.pathname + location.search + url.hash); } catch(err){}
    });
  })();
