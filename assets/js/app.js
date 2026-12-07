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
    var c={'1':['#F7F1E6','#15110D'],'2':['#F6F2EB','#141312'],'3':['#F3F0FA','#0B0B14'],'4':['#F6F2EB','#1C1B1A']}[d.getAttribute('data-style')]||['#F7F1E6','#15110D'];
    document.querySelectorAll('meta[name="theme-color"]').forEach(function(x){x.setAttribute('content',t==='dark'?c[1]:c[0]);x.removeAttribute('media');});
  }
  function applyTheme(t){d.setAttribute('data-theme',t);syncTheme();}
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-set-style],[data-set-lang],[data-toggle-theme]'); if(!b)return;
    if(b.hasAttribute('data-set-style')){var s=b.getAttribute('data-set-style');applyStyle(s);store('bg-style-v3',s);syncTheme();}
    else if(b.hasAttribute('data-set-lang')){var l=b.getAttribute('data-set-lang');applyLang(l);store('bg-lang',l);}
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

  // Hero + waitlist forms: remember a successful signup. Never auto-submits.
  document.querySelectorAll('form.wl-form, form.hero-form').forEach(function(f){
    f.addEventListener('submit',function(){try{localStorage.setItem('bg-wl-joined','1')}catch(e){}});
  });

})();
