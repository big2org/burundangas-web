/* Burundangas catalog: brands, brand pages (modal), boxes, showcase windows.
   Reads /assets/data/products.json. Renders "Add to cart" buttons with data-product-id;
   cart logic lives in cart.js (separate). PROTOTYPE: prices are demo placeholders. */
(function(){
  var D=document, H=D.documentElement, DATA=null, PRODUCTS={}, BRANDS={};
  var SLANG=H.getAttribute('data-voice')==='slang';
  function lang(){return (H.getAttribute('lang')||'en').toLowerCase().indexOf('es')===0?'es':'en'}
  var T={
    en:{add:'Add to cart',demo:'demo price',inside:'What\u2019s inside',items:'items',couldbe:'Could be\u2026',withx:'with',andx:'and',shuffle:'Another combo',launch:'Launch box',soon:'Coming soon',close:'Close',products:'products',all:'All',concept:'Concept render',bb:'By Burundangas',imp:'US import check',emerging:'New find',view:'See products',pack12:'Sold by the 12-pack \u00b7 10% off when you buy 6+',est:'est.',pick:'Join the waitlist',brandsNote:'Tap a brand to see its products.',per:'per',cold:'Ships cold',look:'A closer look',photos:'Customer photos',cats:{cookies:'Cookies',crackers:'Crackers',candy:'Candy',nuts:'Nuts & seeds',snacks:'Snacks',drinks:'Drinks',sweets:'Sweets',dairy:'Dairy',meat:'Chorizos',frozen:'Frozen',pantry:'Pantry',sauces:'Hot sauces',coffee:'Coffee','plant-based':'Plant-based',box:'Boxes',pods:'Pods',bags:'Bags'}},
    es:{add:'Agregar al carrito',demo:'precio demo',inside:'Qu\u00e9 trae',items:'productos',couldbe:'Podr\u00eda ser\u2026',withx:'con',andx:'y',shuffle:'Otra combinaci\u00f3n',launch:'Caja de lanzamiento',soon:'Muy pronto',close:'Cerrar',products:'productos',all:'Todo',concept:'Render de concepto',bb:'By Burundangas',imp:'Revisi\u00f3n de importaci\u00f3n a EE. UU.',emerging:'Nuevo hallazgo',view:'Ver productos',pack12:'Se vende por paquete de 12 \u00b7 10% menos comprando 6+',est:'aprox.',pick:'\u00danete a la lista',brandsNote:'Toca una marca para ver sus productos.',per:'por',cold:'Viaja fr\u00edo',look:'\u00c9chale un ojo',photos:'Fotos de clientes',cats:{cookies:'Galletas',crackers:'Galletas saladas',candy:'Caramelos',nuts:'Semillas',snacks:'Snacks',drinks:'Bebidas',sweets:'Dulces',dairy:'L\u00e1cteos',meat:'Chorizos',frozen:'Congelados',pantry:'Despensa',sauces:'Picantes',coffee:'Caf\u00e9','plant-based':'A base de plantas',box:'Cajas'}}
  };
  if(SLANG){T.es.add='Pa\u2019l carrito';T.es.shuffle='\u00a1Otra mi fren!';T.es.couldbe='Puede que te salga\u2026';T.es.emerging='Nuevito';T.es.brandsNote='Dale a una marca y mira lo que trae.';T.es.look='\u00c9chale un ojo';}
  function t(k){return T[lang()][k]}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function pname(p){return lang()==='es'?(p.name_es||p.name):p.name}
  function money(n){return '$'+Number(n).toFixed(2)}
  /* ---------- copy for boxes ---------- */
  var BOX=[
    {id:'box-dulcesito',k:'dulce',cat:'sweet',no:'01',st:'launch',ribbon:'#D7262E',items:['hermin-cocada-colores','hermin-cocada-morena','hermin-manjar','pascual-galleta-maria','mayamei-1','duran-con-leche'],
      en:['Dulcesito Box','Sweet tooth, Panam\u00e1 style.','Cocadas, manjar blanco, Mar\u00eda cookies, farm-to-bar chocolate and caf\u00e9 con leche.'],
      es:['Caja Dulcesito','Para el diente dulce, estilo Panam\u00e1.','Cocadas, manjar blanco, galletas Mar\u00eda, chocolate de finca y caf\u00e9 con leche.'],
      sl:['Caja Dulcesito','Pa\u2019 los golosos, \u00a1ayala vida!','Cocadas, manjar blanco, galletas Mar\u00eda, chocolatito de Bocas y cafecito con leche.']},
    {id:'box-saladito',k:'salado',cat:'savory',no:'02',st:'launch',ribbon:'#F07C1E',items:['anthony-platanitos-verdes','anthony-yuquitas','trop-limon','pascual-chicharron-picante','pascual-mani-japones','pascual-patacones-original'],
      en:['Sala\u00edto Box','Salty, crunchy, gone in minutes.','Platanitos, yuquitas, patacones, chicharr\u00f3n and man\u00ed japon\u00e9s.'],
      es:['Caja Sala\u00edto','Salado, crujiente, se acaba en minutos.','Platanitos, yuquitas, patacones, chicharr\u00f3n y man\u00ed japon\u00e9s.'],
      sl:['Caja Sala\u00edto','Crujiente y se acaba en dos patadas.','Platanitos, yuquitas, patacones, chicharr\u00f3n y man\u00ed japon\u00e9s pa\u2019 picar.']},
    {id:'box-a-lo-loco',k:'loco',cat:'spicy',no:'03',st:'launch',ribbon:'#14A3A0',loco:[['delidas-habanero','anthony-mafa','tio-pretty-5'],['tio-afro-5','trop-picante','pascual-mani-chile-limon'],['delidas-verde','maggi-recao','pascual-chicharron-limon-y-pimienta'],['delidas-rojo-pulpa','pascual-papas-artesanal-limon','hermin-cocada-colores'],['bb-chorizo-tableno','delidas-agridulce','pascual-saltines-cocktail']],
      en:['\u201cA-Lo-Loco\u201d Box','Open it a-lo-loco. Hold on tight.','A surprise every time: no two boxes are the same.'],
      es:['Caja \u201cA lo loco\u201d','\u00c1brela a lo loco. Ag\u00e1rrate.','Sorpresa cada vez: ninguna caja sale igual.'],
      sl:['Caja \u201cA lo loco\u201d','\u00c1brela a lo loco y ag\u00e1rrate, loco.','Cada caja es una vaina distinta. Ni nosotros sabemos.']},
    {id:'box-buenos-dias',k:'buenos',cat:'coffee',no:'04',st:'soon',ribbon:'#6A4BA0',cold:true,items:['duran-legado','unido-house','mayamei-5','rimith-hojaldres','rimith-carimanolas','rimith-salchicha-guisada'],
      en:['Buenos D\u00edas Box','Wake up in Panam\u00e1.','Coffee, drinking chocolate, hojaldra, carima\u00f1ola and stewed salchichitas with culantro.'],
      es:['Caja Buenos D\u00edas','Despierta en Panam\u00e1.','Caf\u00e9, chocolate de taza, hojaldra, carima\u00f1ola y salchichitas guisadas con culantro.'],
      sl:['Caja Buenos D\u00edas','Pa\u2019 levantarse como en Panam\u00e1.','Cafecito, chocolate de taza, hojaldra, carima\u00f1ola y salchichitas guisadas con culantro.']},
    {id:'box-fogon',k:'fogon',cat:'comfort',no:'05',st:'soon',ribbon:'#1A1A1A',cold:true,items:['rimith-hojaldres','rimith-carimanolas','rimith-tortillas-tipica','rimith-tortillas-prefritas','rimith-patacones-prefritos','rimith-empanada-queso-asar'],
      en:['Fritanga Box','The street-stall fry-up, freezer-ready.','Hojaldras, carima\u00f1olas, corn tortillas, pre-fried tortillas, patacones and cheese empanadas.'],
      es:['Caja Fritanga','La fritanga de la esquina, lista pa\u2019 la freidora.','Hojaldras, carima\u00f1olas, tortillas de ma\u00edz, tortillas prefritas, patacones y empanadas de queso.'],
      sl:['Caja Fritanga','La fritanga de la esquina, lista pa\u2019 la freidora.','Hojaldras, carima\u00f1olas, tortillas de ma\u00edz, tortillas prefritas, patacones y empanadas de queso.']}
  ];

  var GIFT=[
    {id:'box-birthday',k:'bday',cat:'gift',no:'G1',st:'launch',ribbon:'#E23B70',illus:'kraft-box-birthday.svg',items:['hermin-cocada-colores','pascual-osito-bum-surtido','pascual-pin-pon-surtidos','pascual-sandwich-fiesta','mayamei-1','pascual-choco-chips'],
      en:['Birthday Gift Box','A party in a kraft box.','Colorful cocadas, Osito Bum, Pin Pop, Sandwich Fiesta, farm-to-bar chocolate and Choco Chips.'],
      es:['Caja de Cumplea\u00f1os','Una fiesta en caja kraft.','Cocadas de colores, Osito Bum, Pin Pop, Sandwich Fiesta, chocolate de finca y Choco Chips.'],
      sl:['Caja de Cumplea\u00f1os','Una fiestita en caja kraft.','Cocadas de colores, Osito Bum, Pin Pop, Sandwich Fiesta, chocolate de finca y Choco Chips.']},
    {id:'box-christmas',k:'xmas',cat:'gift',no:'G2',st:'launch',ribbon:'#C41E3A',illus:'kraft-box-christmas.svg',items:['pascual-galleta-de-leche-navidad','pascual-galletas-de-jengibre','hermin-cocada-morena','mayamei-5','duran-con-leche','hermin-manjar'],
      en:['Christmas Gift Box','Panam\u00e1 under the tree.','Navidad milk cookies, ginger cookies, brown-sugar cocadas, drinking chocolate, caf\u00e9 con leche and manjar blanco.'],
      es:['Caja de Navidad','Un pedacito de Panam\u00e1 bajo el \u00e1rbol.','Galletas de leche Navidad, galletas de jengibre, cocadas morenas, chocolate de taza, caf\u00e9 con leche y manjar blanco.'],
      sl:['Caja de Navidad','Un pedacito de Panam\u00e1 bajo el arbolito.','Galletas de leche Navidad, galletas de jengibre, cocadas morenas, chocolate de taza, cafecito con leche y manjar blanco.']}
  ];
  function bcopy(b){return SLANG&&lang()==='es'?b.sl:b[lang()]}
  function pimg(p,badges){
    var hi=p.imageHi||p.image, src=p.image||hi;
    var srcset=src+' 640w'+(hi&&hi!==src?', '+hi+' 1200w':'');
    return '<div class="bgk-ph" data-zoom-src="'+esc(hi)+'">'+
      '<img src="'+esc(src)+'" srcset="'+esc(srcset)+'" sizes="(max-width:560px) 44vw, (max-width:960px) 28vw, 260px" alt="'+esc(pname(p))+'" loading="lazy" width="640" height="640">'+
      '<button type="button" class="bgk-loupe" data-look aria-label="'+esc(t('look'))+'"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>'+
      (badges||'')+'</div>';
  }
  /* ---------- product card ---------- */
  function pcard(p,opt){
    opt=opt||{};
    var badges='';
    var isPod=(p.tags||[]).indexOf('pods')>=0;
    if(p.privateLabel) badges+='<span class="bgk-badge bb">'+esc(t('bb'))+'</span>';
    if(p.concept&&!isPod) badges+='<span class="bgk-badge cc">'+esc(t('concept'))+'</span>';
    var size=(p.sizes&&p.sizes[0])?p.sizes[0]:'';
    var w=p.weightOz?(p.weightOz+' oz'+(p.weightEstimated?' '+t('est'):'')):'';
    return '<article class="bgk-p'+(p.concept&&!isPod?' is-concept':'')+'" data-cat="'+esc(p.category)+'" data-pods="'+(isPod?'1':'0')+'">'+
      pimg(p,badges)+
      '<div class="bgk-pb"><span class="bgk-brand">'+esc((BRANDS[p.brand]||{}).name||'')+'</span>'+
      '<h4>'+esc(pname(p))+'</h4>'+
      '<span class="bgk-meta">'+esc([p.unit,size&&size!==p.unit?size:'',w].filter(Boolean).join(' \u00b7 '))+'</span>'+
      (p.importFlag?'<span class="bgk-imp" title="'+esc(p.importFlag)+'">\u26a0 '+esc(t('imp'))+'</span>':'')+
      '<div class="bgk-buy"><span class="bgk-price">'+money(p.price)+' <small>'+esc(t('demo'))+'</small></span>'+
      '<button type="button" class="bgk-add" data-product-id="'+esc(p.id)+'" data-add-to-cart>'+esc(t('add'))+'</button></div>'+
      '</div></article>';
  }
  /* ---------- brands strip ---------- */
  var ORDER=['by-burundangas','pascual','maggi','rimith','anthony','cafe-duran','cafe-unido','tropicales','delidas','tio-ivan','quesos-chela','cocos-jonel','my-way','porcofino','sambu','planticeria','don-hermin','talos','cacao-las-minas','cafe-rogusta','mayamei','melo'];
  function renderBrands(){
    D.querySelectorAll('[data-bg-brands]').forEach(function(ul){
      ul.innerHTML=ORDER.map(function(id){var b=BRANDS[id];if(!b)return'';
        var img=b.logo_dark?'<img class="lg-l" src="'+esc(b.logo)+'" alt="'+esc(b.name)+'"><img class="lg-d" src="'+esc(b.logo_dark)+'" alt="" aria-hidden="true">':'<img src="'+esc(b.logo)+'" alt="'+esc(b.name)+'">';
        return '<li class="bgk-brand-tile'+(id==='by-burundangas'?' is-bb':'')+'"><button type="button" data-brand="'+esc(id)+'" aria-label="'+esc(b.name+' \u00b7 '+t('view'))+'">'+img+'<span class="nm">'+esc(b.name)+'</span><span class="ct">'+b.productCount+' '+esc(t('products'))+'</span>'+(b.emerging?'<span class="bgk-new">'+esc(t('emerging'))+'</span>':'')+'</button></li>';}).join('');
    });
    D.querySelectorAll('[data-bg-brands-note]').forEach(function(n){n.textContent=t('brandsNote')});
  }
  /* ---------- brand modal ---------- */
  var modal=null,lastFocus=null;
  function ensureModal(){
    if(modal) return modal;
    modal=D.createElement('div');modal.className='bgk-modal';modal.hidden=true;
    modal.innerHTML='<div class="bgk-scrim" data-close></div><div class="bgk-dialog" role="dialog" aria-modal="true" aria-labelledby="bgk-mh" tabindex="-1"><button type="button" class="bgk-x" data-close aria-label="Close">\u00d7</button><div class="bgk-mbody"></div></div>';
    D.body.appendChild(modal);
    modal.addEventListener('click',function(e){if(e.target.closest('[data-close]'))closeBrand();var c=e.target.closest('[data-chip]');if(c){var k=c.getAttribute('data-chip');modal.querySelectorAll('[data-chip]').forEach(function(x){x.setAttribute('aria-pressed',String(x===c))});modal.querySelectorAll('.bgk-p').forEach(function(p){var pod=p.getAttribute('data-pods')==='1';p.hidden=!(k==='all'||(k==='pods'&&pod)||(k==='coffee-bags'&&!pod)||(k!=='pods'&&k!=='coffee-bags'&&p.getAttribute('data-cat')===k));});}});
    D.addEventListener('keydown',function(e){if(e.key==='Escape'&&!modal.hidden)closeBrand();});
    return modal;
  }
  function openBrand(id,push){
    var b=BRANDS[id];if(!b)return;ensureModal();lastFocus=D.activeElement;
    var ps=DATA.products.filter(function(p){return p.brand===id});
    var cats=[];ps.forEach(function(p){if(cats.indexOf(p.category)<0)cats.push(p.category)});
    var nPods=ps.filter(function(p){return (p.tags||[]).indexOf('pods')>=0}).length, nBags=ps.length-nPods, hasPods=nPods>0;
    var chips='';
    if(cats.length>1||hasPods){
      chips='<div class="bgk-chips" role="group"><button type="button" data-chip="all" aria-pressed="true">'+esc(t('all'))+' ('+ps.length+')</button>';
      if(hasPods){
        if(nBags) chips+='<button type="button" data-chip="coffee-bags" aria-pressed="false">'+esc(T[lang()].cats.bags||T[lang()].bags||'Bags')+' ('+nBags+')</button>';
        chips+='<button type="button" data-chip="pods" aria-pressed="false">'+esc(T[lang()].cats.pods||T[lang()].pods||'Pods')+' ('+nPods+')</button>';
      }
      cats.forEach(function(c){ if(hasPods&&c==='coffee')return; chips+='<button type="button" data-chip="'+esc(c)+'" aria-pressed="false">'+esc(T[lang()].cats[c]||c)+' ('+ps.filter(function(p){return p.category===c}).length+')</button>'; });
      chips+='</div>';
    }
    var logo=b.logo_dark?'<img class="lg-l" src="'+esc(b.logo)+'" alt=""><img class="lg-d" src="'+esc(b.logo_dark)+'" alt="">':'<img src="'+esc(b.logo)+'" alt="">';
    modal.querySelector('.bgk-x').setAttribute('aria-label',t('close'));
    modal.querySelector('.bgk-mbody').innerHTML='<header class="bgk-mh'+(id==='by-burundangas'?' is-bb':'')+'"><div class="bgk-mlogo">'+logo+'</div><div><span class="kick">'+esc(b.origin)+'</span><h3 id="bgk-mh">'+esc(b.name)+'</h3><p>'+esc(lang()==='es'?b.blurb_es:b.blurb_en)+'</p>'+(id==='pascual'?'<p class="bgk-tier">'+esc(t('pack12'))+'</p>':'')+'</div></header>'+chips+'<div class="bgk-pgrid">'+ps.map(function(p){return pcard(p,{src:true})}).join('')+'</div>';
    modal.hidden=false;D.body.classList.add('bgk-lock');
    requestAnimationFrame(function(){modal.classList.add('is-open');modal.querySelector('.bgk-dialog').focus();modal.querySelector('.bgk-dialog').scrollTop=0;});
    if(push!==false){try{history.replaceState(null,'','#brand-'+id)}catch(e){}}
    D.dispatchEvent(new CustomEvent('bg:catalog-render',{detail:{scope:'brand',brand:id}}));
  }
  function closeBrand(){if(!modal||modal.hidden)return;modal.classList.remove('is-open');modal.hidden=true;D.body.classList.remove('bgk-lock');if(/^#brand-/.test(location.hash)){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}if(lastFocus&&lastFocus.focus)lastFocus.focus();}
  D.addEventListener('click',function(e){var b=e.target.closest('[data-brand]');if(b){e.preventDefault();openBrand(b.getAttribute('data-brand'));}
    var s=e.target.closest('[data-shuffle]');if(s){var card=s.closest('[data-box]');var i=(+card.getAttribute('data-combo')+1)%BOX[2].loco.length;card.setAttribute('data-combo',i);card.querySelector('.bgk-combo').outerHTML=combo(BOX[2].loco[i]);}});
  /* ---------- boxes ---------- */
  function thumbs(ids){return '<ul class="bgk-inside">'+ids.map(function(id){var p=PRODUCTS[id];if(!p)return'';return '<li><img src="'+esc(p.image)+'" alt="" loading="lazy"><span><b>'+esc((BRANDS[p.brand]||{}).name)+'</b> '+esc(pname(p))+'</span></li>'}).join('')+'</ul>'}
  function combo(ids){var ps=ids.map(function(i){return PRODUCTS[i]}).filter(Boolean);
    return '<div class="bgk-combo" aria-live="polite"><p class="bgk-could">'+esc(t('couldbe'))+'</p><div class="bgk-cgrid">'+ps.map(function(p,i){return (i===1?'<span class="bgk-j">'+esc(t('withx'))+'</span>':i===2?'<span class="bgk-j">'+esc(t('andx'))+'</span>':'')+'<figure><img src="'+esc(p.image)+'" alt="" loading="lazy"><figcaption>'+esc(pname(p))+'</figcaption></figure>'}).join('')+'</div></div>'}
  function renderBoxes(){
    D.querySelectorAll('[data-bg-boxes]').forEach(function(g){
      g.innerHTML=BOX.map(function(b,ix){var c=bcopy(b),p=PRODUCTS[b.id]||{price:0,weightOz:0};
        var burst=(b.items||b.loco[0]).slice(0,3).map(function(id,i){var q=PRODUCTS[id];return q?'<img class="p p'+(i+1)+'" src="'+esc(q.image)+'" alt="">':''}).join('');
        return '<article class="card bgk-box c-'+b.k+(b.st==='soon'?' is-soon':'')+'" data-cat="'+b.cat+'" data-box="'+b.id+'" data-combo="0" style="--ribbon:'+b.ribbon+'">'+
          '<div class="ph bgk-bph"><span class="badge'+(b.st==='soon'?' b-soon':'')+'">'+esc(t(b.st==='soon'?'soon':'launch'))+'</span>'+(b.cold?'<span class="bgk-cold">\u2744 '+esc(t('cold'))+'</span>':'')+
          '<img class="kraft-box" src="/assets/img/illus/'+(b.illus||((ix%2===0?'kraft-box-flag':'kraft-box')+'.svg'))+'?v=16" alt="'+esc(c[0])+'" width="280" height="236" loading="lazy"><div class="burst" aria-hidden="true">'+burst+'</div><span class="bgk-ribbon">No. '+b.no+'</span></div>'+
          '<div class="body"><span class="maker">Burundangas \u00b7 '+esc(T[lang()].cats.box)+'</span><h3>'+esc(c[0])+'</h3><div class="tag">'+esc(c[1])+'</div><p>'+esc(c[2])+'</p>'+
          (b.loco?combo(b.loco[0])+'<button type="button" class="bgk-shuffle" data-shuffle>\u21bb '+esc(t('shuffle'))+'</button>':'<p class="bgk-ih">'+esc(t('inside'))+' \u00b7 '+b.items.length+' '+esc(t('items'))+'</p>'+thumbs(b.items))+
          '<div class="bgk-buy"><span class="bgk-price">'+money(p.price)+' <small>'+esc(t('demo'))+'</small></span><button type="button" class="bgk-add" data-product-id="'+b.id+'" data-add-to-cart>'+esc(t('add'))+'</button></div>'+
          '<a class="bgk-pick" href="#waitlist" data-pick="'+esc(BOX[ix].en[0])+'">'+esc(t('pick'))+'</a></div></article>';}).join('');
    });
  }
  /* ---------- windows ---------- */
  var WIN={
    chela:{ids:['chela-canasta','chela-doble-crema','chela-mozzarella','chela-bocconcini','chela-griego','chela-yogurt-chicheme','rimith-chicheme','ladona-chicheme','molino-chicheme','jagasa-chicheme','jonel-agua-pipa','myway-agua-pipa-lata','myway-agua-coco-pulpa','myway-agua-coco-1l'],box:'box-chela-chicheme'},
    cocina:{ids:['rimith-hojaldres','rimith-carimanolas','rimith-tortillas-tipica','rimith-tortillas-prefritas','rimith-patacones-prefritos','rimith-salchicha-guisada','bb-chorizo-tableno','bb-bollo-rebanadas','bb-pesada-nance-cups','rimith-empanada-queso-asar','rimith-empanada-queso-blanco','rimith-torrejitas-maiz','rimith-torrejitas-queso','rimith-bollo-mantequilla','melo-bollo','rimith-chorizo-culantro','sambu-chorizo-criollo-4c','porcofino-mediterraneo','rimith-pesada-nance','hermin-manjar','rimith-manjar','hermin-cocada-colores','interior-cocada','talos-codorniz-vinagre','delidas-habanero']}
  };
  function renderWindows(){
    D.querySelectorAll('[data-bg-window]').forEach(function(w){var k=w.getAttribute('data-bg-window'),cfg=WIN[k];if(!cfg)return;
      var box=w.querySelector('[data-bg-wbox]');
      if(box&&cfg.box){var p=PRODUCTS[cfg.box];box.innerHTML='<div class="bgk-buy"><span class="bgk-price">'+money(p.price)+' <small>'+esc(t('demo'))+'</small></span><button type="button" class="bgk-add" data-product-id="'+cfg.box+'" data-add-to-cart>'+esc(t('add'))+'</button></div>';}
      var g=w.querySelector('[data-bg-wgrid]');if(g)g.innerHTML=cfg.ids.map(function(id){return PRODUCTS[id]?pcard(PRODUCTS[id]):''}).join('');
    });
  }
  function renderGifts(){
    D.querySelectorAll('[data-bg-gifts]').forEach(function(g){
      g.innerHTML=GIFT.map(function(b,ix){var c=bcopy(b),p=PRODUCTS[b.id]||{price:0,weightOz:0};
        var burst=(b.items||[]).slice(0,3).map(function(id,i){var q=PRODUCTS[id];return q?'<img class="p p'+(i+1)+'" src="'+esc(q.image)+'" alt="">':''}).join('');
        return '<article class="card bgk-box c-'+b.k+(b.st==='soon'?' is-soon':'')+'" data-cat="'+b.cat+'" data-box="'+b.id+'" style="--ribbon:'+b.ribbon+'">'+          '<div class="ph bgk-bph"><span class="badge">'+esc(t(b.st==='soon'?'soon':'launch'))+'</span>'+
          '<img class="kraft-box" src="/assets/img/illus/'+(b.illus||'kraft-box-flag.svg')+'?v=16" alt="'+esc(c[0])+'" width="280" height="236" loading="lazy"><div class="burst" aria-hidden="true">'+burst+'</div><span class="bgk-ribbon">'+esc(b.no)+'</span></div>'+
          '<div class="body"><span class="maker">Burundangas \u00b7 '+esc(T[lang()].cats.box)+'</span><h3>'+esc(c[0])+'</h3><div class="tag">'+esc(c[1])+'</div><p>'+esc(c[2])+'</p>'+
          '<p class="bgk-ih">'+esc(t('inside'))+' \u00b7 '+b.items.length+' '+esc(t('items'))+'</p>'+thumbs(b.items)+
          '<div class="bgk-buy"><span class="bgk-price">'+money(p.price)+' <small>'+esc(t('demo'))+'</small></span><button type="button" class="bgk-add" data-product-id="'+b.id+'" data-add-to-cart>'+esc(t('add'))+'</button></div></div></article>';}).join('');
    });
  }
  function renderAll(){if(!DATA)return;renderBrands();renderBoxes();renderGifts();renderWindows();
    D.querySelectorAll('[data-bg-shipbar]').forEach(function(n){n.textContent=DATA.freeShippingText[lang()]});
    D.dispatchEvent(new CustomEvent('bg:catalog-render',{detail:{scope:'page'}}));}
  var ready=fetch('/assets/data/products.json?v=21',{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(d){
    DATA=d;d.products.forEach(function(p){PRODUCTS[p.id]=p});d.brands.forEach(function(b){BRANDS[b.id]=b});
    window.BG_CATALOG=d;
    /* cart.js bridge: BG_PRODUCTS (array) in the field names cart.js reads */
    window.BG_PRODUCTS=d.products.map(function(p){var q={};for(var k in p)q[k]=p[k];q.brand=(BRANDS[p.brand]||{}).name||p.brand;q.brandId=p.brand;q.img=p.image;q.variant=p.unit;q.type=p.category==='box'?'box':'item';if(p.unit==='12-pack')q.pack=12;q.tiers=(p.tiers||[]).map(function(x){return{min:x.minQty,pct:x.discountPct}});return q;});
    if(window.BurundangasCart&&window.BurundangasCart.registerProducts){try{window.BurundangasCart.registerProducts(window.BG_PRODUCTS)}catch(e){}}
    renderAll();
    var m=/^#brand-([a-z0-9-]+)/.exec(location.hash);if(m)openBrand(m[1],false);
    D.dispatchEvent(new CustomEvent('bg:catalog-ready',{detail:d}));return d;});
  window.BG_CATALOG_READY=ready;
  window.BG_openBrand=function(id){ready.then(function(){openBrand(id)})};
  window.addEventListener('hashchange',function(){var m=/^#brand-([a-z0-9-]+)/.exec(location.hash);if(m&&DATA)openBrand(m[1],false);});
  try{new MutationObserver(function(){renderAll();if(modal&&!modal.hidden){var m=/^#brand-([a-z0-9-]+)/.exec(location.hash);if(m)openBrand(m[1],false);}}).observe(H,{attributes:true,attributeFilter:['lang']});}catch(e){}
})();
