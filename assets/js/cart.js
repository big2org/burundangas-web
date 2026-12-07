/*! Burundangas prototype cart (vanilla JS). PROTOTYPE ONLY: no real sales, no payments, no network calls.
 *
 * PRODUCT DATA INTERFACE (what the PB-7 catalog should provide):
 *   window.BG_PRODUCTS = [ { id:'anthony-platanitos-verdes', name:'Platanitos verdes', brand:'Anthony',
 *       price:3.5,            // dollars, demo price. Anything < 2 is raised to 2.00 (MIN_PRICE).
 *       weightOz:3,           // per sellable unit (ounces). Missing -> DEFAULT_WEIGHT_OZ (flagged as estimated).
 *       img:'/assets/img/products/x.webp', variant:'12-pack' (optional), type:'item'|'box', pack:12 (optional),
 *       tiers:[{min:6,pct:10}]  // optional volume tiers: {min, pct} or {min, price}. Galletas Pascual 12-packs get the default tier.
 *   }, ... ]
 *   Or call BurundangasCart.registerProducts([...]) after load. Catalog entries override the small fallback set by id.
 *   Any element with data-product-id="ID" [data-qty="1"] adds to the cart when clicked.
 */
(function () {
  'use strict';
  if (window.BurundangasCart) return;

  // ---------- configuration (one place) ----------
  var CONFIG = {
    storageKey: 'bg-cart-v1',
    currency: 'USD',
    freeShipThreshold: 40,          // Rudy t98u: free shipping on orders of $40+ (merchandise, after discounts)
    minPrice: 2,                    // Rudy t98u: no item is priced under $2.00
    volumeTier: { min: 6, pct: 10 },// Rudy t97u: Pascual 12-packs, 6+ => 10% off (demo, change here)
    taxRate: 0.07,                  // demo estimate only (real: Stripe Tax)
    defaultWeightOz: 8,             // used when a product has no weightOz (shown as "est.")
    itemMaxOz: 80,                  // recommended max per sellable item: 5 lb (warns in console)
    pkgMaxOz: 320,                  // max per parcel: 20 lb of goods; above this the order is split into more packages
    pkgTareOz: 6,                   // box + filler per package
    orderMaxOz: 1600,               // max per order: 100 lb (5+ full parcels); UPS itself allows 150 lb per package
    promos: { QUEXOPA: { pct: 10 } },// demo promo code
    ups: [                          // DEMO rates: per package = base + perLb * ceil(lb)
      { id: 'ground', base: 7.95, perLb: 0.55, minDays: 3, maxDays: 5 },
      { id: '2day', base: 16.95, perLb: 1.05, minDays: 2, maxDays: 2 },
      { id: 'next', base: 29.95, perLb: 1.7, minDays: 1, maxDays: 1 }
    ],
    express: ['card', 'yappy', 'applepay', 'gpay', 'link'],
    paths: /^\/es(\/|$)/.test(location.pathname) ? { cart: '/es/carrito/', checkout: '/es/pagar/', home: '/es/' } : { cart: '/cart/', checkout: '/checkout/', home: '/' }
  };

  // ---------- i18n: en, es (neutral), es-PA (Panamanian slang, no comma before "mi fren") ----------
  var T = {
    en: {
      bag: 'Your cart', items1: '1 item', itemsN: '{n} items', close: 'Close cart', open: 'Open cart', add: 'Add to cart', added: 'Added to cart',
      shipAway: "You're <b>{x}</b> away from FREE shipping", shipOk: 'You unlocked <b>FREE shipping</b>!', shipBanner: 'Free shipping on orders of $40+',
      empty: 'Your cart is empty', emptyP: 'Pick a box or grab a few snacks and they will show up here.', shop: 'Start shopping', cont: 'Continue shopping',
      remove: 'Remove', qty: 'Quantity', dec: 'Decrease quantity', inc: 'Increase quantity', each: 'each',
      tierOn: 'Volume price applied: {pct}% off at {min}+', tierNext: 'Buy {k} more and save {pct}%', nudge: 'Buy {min}+ and save {pct}%',
      pack12: '12-pack', box: 'Box', also: 'You may also like', addShort: 'Add',
      itemsLbl: 'Items', subtotal: 'Subtotal', savings: 'You save', promo: 'Promo code', apply: 'Apply', promoOk: 'Code {c} applied: {pct}% off', promoBad: 'That code is not valid (demo code: QUEXOPA)',
      promoLine: 'Promo ({c})', finePage: 'Shipping and taxes are calculated at checkout.', checkout: 'Checkout', viewCart: 'View cart', or: 'or express checkout',
      applepay: 'Apple Pay', gpay: 'Google Pay', link: 'Link', card: 'Credit / Debit card', yappy: 'Yappy', weight: 'Order weight', pkgs1: '1 package', pkgsN: '{n} packages', est: 'est.',
      overw: 'This order is {w}, over our {m} per-order limit. Remove some items to continue.', stock: 'In stock', shipsBy: 'Ships by {d}', demoPrice: 'demo price',
      cartH: 'Your cart', cartSub: 'Review your items, then check out.', lineTotal: 'Line total', shipping: 'Shipping', tax: 'Estimated tax (demo {r}%)', total: 'Total', free: 'FREE', calcNext: 'Calculated at checkout',
      proto: 'PROTOTYPE ONLY. No payment is processed and no sales are real.',
      s1: 'Contact', s2: 'Shipping', s3: 'Delivery', s4: 'Payment', s5: 'Review', checkoutH: 'Checkout', secure: 'Demo checkout', edit: 'Edit',
      email: 'Email', phone: 'Phone (optional)', emailBad: 'Enter a valid email', news: 'Email me news and launch updates', cont2: 'Continue to shipping', back: 'Back',
      fname: 'First name', lname: 'Last name', addr1: 'Address', addr2: 'Apartment, suite, etc. (optional)', city: 'City', state: 'State', zip: 'ZIP code', country: 'Country', us: 'United States', req: 'Required', zipBad: 'Enter a 5-digit ZIP',
      useDemo: 'Fill with demo details', contDelivery: 'Continue to delivery', contPay: 'Continue to payment', contReview: 'Review order',
      shipMethod: 'Shipping method (UPS)', ships: 'Ships in {n} (max {m} per package)', upsground: 'UPS Ground', ups2day: 'UPS 2nd Day Air', upsnext: 'UPS Next Day Air', arrive: 'Arrives {d}',
      giftH: 'Send as a gift', giftShip: 'Ship to someone else', giftShipH: 'Recipient', giftFname: 'Recipient first name', giftLname: 'Recipient last name',
      giftMsg: 'Gift message (optional)', giftHide: 'Hide prices / gift receipt', giftDate: 'Preferred delivery date (optional note)', giftDateShort: 'Deliver around',
      giftDateHelp: 'Demo only — this is a note, not a scheduled delivery.', giftDemoNote: 'Gift details stay in this browser. Nothing is sent anywhere.',
      giftFromNote: 'You can order from anywhere, including Panamá. We only ship to a US address. Paying from Panamá? Use Yappy, Clave, Kuara or ACH Panamá at the payment step (demo).',
      giftTo: 'Gift to', giftReceiptOn: 'Gift receipt (prices hidden on the packing slip)', giftMsgLbl: 'Message', giftSlipH: 'Gift receipt preview (no prices)',
      giftDemoMsg: 'Happy birthday from all of us at Burundangas!',
      payg_cardlink: 'Card & Link', payg_us: 'US wallets', payg_pa: 'Panamá',
      pay_card: 'Card', pay_link: 'Stripe Link', pay_zelle: 'Zelle', pay_cashapp: 'Cash App', pay_venmo: 'Venmo',
      pay_yappy: 'Yappy', pay_clave: 'Clave', pay_kuara: 'Kuara', 'pay_ach-pa': 'ACH Panamá',
      payDemo: 'Demo — this payment method will be enabled at launch', payDemoShort: 'demo, not charged',
      payH: 'Payment', secured: 'Demo checkout', cardTab: 'Card', cardNo: 'Card number', exp: 'Expiration', cvc: 'CVC', cardName: 'Name on card', pzip: 'ZIP',
      payNote: 'Prototype: no payment is processed. Methods shown here will be enabled at launch.',
      expressNote: 'Demo only. Card and Yappy open checkout with that method preselected. Apple Pay, Google Pay and Link fill demo details and skip to review.', payBtn: 'Pay {t} (demo)', placing: 'Placing demo order…',
      ship2: 'Ship to', method: 'Method', payWith: 'Payment', payCard: 'Card (demo, not charged)', payExpress: '{m} (demo, not charged)', contact: 'Contact',
      confH: 'Thank you! This was a demo order', confProto: 'PROTOTYPE ONLY: no payment was processed, no sales are real.', confP: 'Nothing was charged and nothing will ship. Order number:', confBtn: 'Back to the boxes',
      summary: 'Order summary', showSum: 'Show order summary', hideSum: 'Hide order summary', empty2: 'Your cart is empty, so there is nothing to check out yet.', terms: 'I understand this is a prototype and no real order is placed.'
    },
    es: {
      bag: 'Tu carrito', items1: '1 artículo', itemsN: '{n} artículos', close: 'Cerrar carrito', open: 'Abrir carrito', add: 'Agregar al carrito', added: 'Agregado al carrito',
      shipAway: 'Te faltan <b>{x}</b> para el envío GRATIS', shipOk: '¡Desbloqueaste el <b>envío GRATIS</b>!', shipBanner: 'Envío gratis en órdenes de $40 o más',
      empty: 'Tu carrito está vacío', emptyP: 'Elige una caja o unos snacks y aparecerán aquí.', shop: 'Empezar a comprar', cont: 'Seguir comprando',
      remove: 'Quitar', qty: 'Cantidad', dec: 'Disminuir cantidad', inc: 'Aumentar cantidad', each: 'c/u',
      tierOn: 'Precio por volumen aplicado: {pct}% menos desde {min}', tierNext: 'Compra {k} más y ahorra {pct}%', nudge: 'Compra {min} o más y ahorra {pct}%',
      pack12: 'Paquete de 12', box: 'Caja', also: 'Quizás te guste', addShort: 'Agregar',
      itemsLbl: 'Items', itemsLbl: 'Artículos', subtotal: 'Subtotal', savings: 'Ahorras', promo: 'Código promocional', apply: 'Aplicar', promoOk: 'Código {c} aplicado: {pct}% menos', promoBad: 'Ese código no es válido (código demo: QUEXOPA)',
      promoLine: 'Promo ({c})', finePage: 'El envío y los impuestos se calculan al pagar.', checkout: 'Pagar', viewCart: 'Ver carrito', or: 'o pago exprés',
      applepay: 'Apple Pay', gpay: 'Google Pay', link: 'Link', card: 'Tarjeta de crédito / débito', yappy: 'Yappy', weight: 'Peso del pedido', pkgs1: '1 paquete', pkgsN: '{n} paquetes', est: 'est.',
      overw: 'Este pedido pesa {w}, más del límite de {m} por pedido. Quita algunos artículos para continuar.', stock: 'Disponible', shipsBy: 'Sale el {d}', demoPrice: 'precio demo',
      cartH: 'Tu carrito', cartSub: 'Revisa tus artículos y luego paga.', lineTotal: 'Total del artículo', shipping: 'Envío', tax: 'Impuesto estimado (demo {r}%)', total: 'Total', free: 'GRATIS', calcNext: 'Se calcula al pagar',
      proto: 'SOLO PROTOTIPO. No se procesa ningún pago y ninguna venta es real.',
      s1: 'Contacto', s2: 'Envío', s3: 'Entrega', s4: 'Pago', s5: 'Revisar', checkoutH: 'Pagar', secure: 'Pago de demostración', edit: 'Editar',
      email: 'Correo', phone: 'Teléfono (opcional)', emailBad: 'Escribe un correo válido', news: 'Quiero noticias y avisos del lanzamiento', cont2: 'Continuar al envío', back: 'Atrás',
      fname: 'Nombre', lname: 'Apellido', addr1: 'Dirección', addr2: 'Apartamento, suite, etc. (opcional)', city: 'Ciudad', state: 'Estado', zip: 'Código postal', country: 'País', us: 'Estados Unidos', req: 'Obligatorio', zipBad: 'Escribe un ZIP de 5 dígitos',
      useDemo: 'Llenar con datos demo', contDelivery: 'Continuar a la entrega', contPay: 'Continuar al pago', contReview: 'Revisar pedido',
      shipMethod: 'Método de envío (UPS)', ships: 'Sale en {n} (máx. {m} por paquete)', upsground: 'UPS Ground', ups2day: 'UPS 2nd Day Air', upsnext: 'UPS Next Day Air', arrive: 'Llega {d}',
      giftH: 'Enviar como regalo', giftShip: 'Enviar a otra persona', giftShipH: 'Destinatario', giftFname: 'Nombre del destinatario', giftLname: 'Apellido del destinatario',
      giftMsg: 'Mensaje de regalo (opcional)', giftHide: 'Ocultar precios / recibo de regalo', giftDate: 'Fecha de entrega preferida (nota opcional)', giftDateShort: 'Entregar cerca de',
      giftDateHelp: 'Solo demo — es una nota, no una entrega programada.', giftDemoNote: 'Los datos del regalo se quedan en este navegador. No se envía nada.',
      giftFromNote: 'Puedes pedir desde cualquier lugar, incluso desde Panamá. El envío es solo a una dirección en EE. UU. ¿Pagas desde Panamá? En el paso de pago están Yappy, Clave, Kuara y ACH Panamá (demo).',
      giftTo: 'Regalo para', giftReceiptOn: 'Recibo de regalo (sin precios en el empaque)', giftMsgLbl: 'Mensaje', giftSlipH: 'Vista previa del recibo de regalo (sin precios)',
      giftDemoMsg: '¡Feliz cumpleaños de parte de Burundangas!',
      payg_cardlink: 'Tarjeta y Link', payg_us: 'Billeteras de EE. UU.', payg_pa: 'Panamá',
      pay_card: 'Tarjeta', pay_link: 'Stripe Link', pay_zelle: 'Zelle', pay_cashapp: 'Cash App', pay_venmo: 'Venmo',
      pay_yappy: 'Yappy', pay_clave: 'Clave', pay_kuara: 'Kuara', 'pay_ach-pa': 'ACH Panamá',
      payDemo: 'Demo — este método de pago se habilitará en el lanzamiento', payDemoShort: 'demo, sin cargo',
      payH: 'Pago', secured: 'Pago de demostración', cardTab: 'Tarjeta', cardNo: 'Número de tarjeta', exp: 'Vencimiento', cvc: 'CVC', cardName: 'Nombre en la tarjeta', pzip: 'ZIP',
      payNote: 'Prototipo: no se procesa ningún pago. Estos métodos se habilitarán en el lanzamiento.',
      expressNote: 'Solo demo. Tarjeta y Yappy abren el pago con ese método ya elegido. Apple Pay, Google Pay y Link llenan datos de prueba y saltan a revisar.', payBtn: 'Pagar {t} (demo)', placing: 'Procesando pedido demo…',
      ship2: 'Enviar a', method: 'Método', payWith: 'Pago', payCard: 'Tarjeta (demo, sin cargo)', payExpress: '{m} (demo, sin cargo)', contact: 'Contacto',
      confH: '¡Gracias! Este fue un pedido demo', confProto: 'SOLO PROTOTIPO: no se procesó ningún pago, ninguna venta es real.', confP: 'No se cobró nada y no se enviará nada. Número de pedido:', confBtn: 'Volver a las cajas',
      summary: 'Resumen del pedido', showSum: 'Mostrar resumen del pedido', hideSum: 'Ocultar resumen del pedido', empty2: 'Tu carrito está vacío, no hay nada que pagar todavía.', terms: 'Entiendo que esto es un prototipo y no se hace ningún pedido real.'
    },
    'es-PA': {
      bag: 'Tu jaba', open: 'Abrir tu jaba', close: 'Cerrar tu jaba', added: 'Ya está en tu jaba',
      shipAway: "Te faltan <b>{x}</b> pa' el envío GRATIS mi fren", shipOk: '¡Envío <b>GRATIS</b> desbloqueado mi fren!', shipBanner: '¡Envío GRATIS en órdenes de más de $40 mi fren!',
      empty: 'Tu jaba está vacía', emptyP: 'Escoge una caja o unos snacks y aquí aparecen.', shop: 'A comprar se ha dicho', cont: 'Seguir comprando', add: 'Meter en la jaba', addShort: 'Meter',
      tierOn: '¡Precio por mayor aplicado: {pct}% menos desde {min}!', tierNext: 'Mete {k} más y ahorras {pct}%', nudge: 'Lleva {min} o más y ahorra {pct}%',
      also: 'Pa' + "'" + ' que no te quedes con las ganas', checkout: 'Pagar ya mi fren', viewCart: 'Ver mi jaba', or: 'o pago rapidito',
      cartH: 'Tu jaba', cartSub: 'Echa un ojo a lo que llevas y pagas.', finePage: 'El envío y los impuestos se calculan al pagar.',
      proto: 'SOLO PROTOTIPO. Aquí no se cobra nada y ninguna venta es real.',
      checkoutH: 'Pagar ya mi fren', contPay: 'Seguir al pago', empty2: 'Tu jaba está vacía, no hay nada que pagar todavía mi fren.',
      giftShip: 'Enviar a otra persona', giftDemoNote: 'Los datos del regalo se quedan en este navegador. No se envía nada mi fren',
      giftFromNote: 'Puedes pedir desde donde sea, incluso desde Panamá. El envío es solo a una dirección en EE. UU. ¿Pagas desde Panamá? En el paso de pago están Yappy, Clave, Kuara y ACH Panamá (demo) mi fren',
      giftDemoMsg: '¡Feliz cumpleaños de parte de Burundangas mi fren!',
      payDemo: 'Demo — este método de pago se habilita cuando abramos mi fren', payDemoShort: 'demo, sin cargo',
      payBtn: 'Pagar ya {t} mi fren (demo)', confH: '¡Gracias mi fren! Esto fue un pedido demo', confBtn: 'Volver a las cajas',
      confProto: 'SOLO PROTOTIPO: no se cobró nada, ninguna venta es real.'
    }
  };
  function langKey() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase();
    if (l.indexOf('es-pa') === 0) return 'es-PA';
    if (l.indexOf('es') === 0) return 'es';
    return 'en';
  }
  function t(key, vars) {
    var k = langKey(), s = (T[k] && T[k][key] != null) ? T[k][key] : (k === 'es-PA' && T.es[key] != null ? T.es[key] : (T.en[key] != null ? T.en[key] : key));
    if (vars) for (var v in vars) s = s.split('{' + v + '}').join(vars[v]);
    return s;
  }
  function isEs() { return langKey() !== 'en'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(c) { return '$' + (c / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function round(x) { return Math.round(x); }

  // ---------- catalog ----------
  var IMG = '/assets/img/';
  var FALLBACK = [
    { id: 'box-dulcesito', type: 'box', name: 'Dulcesito Box', brand: 'Burundangas', price: 34, weightOz: 40, img: IMG + 'box-dulce.webp', variant: 'Curated box' },
    { id: 'box-saladito', type: 'box', name: 'Salaíto Box', brand: 'Burundangas', price: 32, weightOz: 36, img: IMG + 'box-salado.webp', variant: 'Curated box' },
    { id: 'box-birthday', type: 'box', name: 'Birthday Gift Box', brand: 'Burundangas', price: 39.99, weightOz: 46, img: IMG + 'catalog/box-birthday.webp', variant: 'Gift box' },
    { id: 'box-christmas', type: 'box', name: 'Christmas Gift Box', brand: 'Burundangas', price: 42.99, weightOz: 48, img: IMG + 'catalog/box-christmas.webp', variant: 'Gift box' },
    { id: 'box-a-lo-loco', type: 'box', name: '“A-Lo-Loco” Box', brand: 'Burundangas', price: 36, weightOz: 42, img: IMG + 'box-loco.webp', variant: 'Curated box' },
    { id: 'pascual-sandwich-fiesta-12', type: 'item', name: 'Sandwich Fiesta', brand: 'Galletas Pascual', price: 26.4, weightOz: 36, pack: 12, img: IMG + 'cart/pascual-sandwich-fiesta.webp', variant: '12-pack' },
    { id: 'pascual-galletas-de-coco-12', type: 'item', name: 'Galletas de Coco', brand: 'Galletas Pascual', price: 26.4, weightOz: 36, pack: 12, img: IMG + 'cart/pascual-galletas-de-coco.webp', variant: '12-pack' },
    { id: 'pascual-choco-chips-12', type: 'item', name: 'Choco Chips', brand: 'Galletas Pascual', price: 28.8, weightOz: 38, pack: 12, img: IMG + 'cart/pascual-choco-chips.webp', variant: '12-pack' },
    { id: 'anthony-platanitos-verdes', type: 'item', name: 'Platanitos verdes', brand: 'Anthony', price: 3.5, weightOz: 3, img: IMG + 'products/anthony-platanitos-verdes.webp', variant: 'Bag' },
    { id: 'anthony-yuquitas', type: 'item', name: 'Yuquitas', brand: 'Anthony', price: 3.5, weightOz: 3, img: IMG + 'products/anthony-yuquitas.webp', variant: 'Bag' },
    { id: 'maggi-salsa-recao-verde', type: 'item', name: 'Salsa de recao verde', brand: 'Maggi', price: 4.25, weightOz: 8, img: IMG + 'products/maggi-salsa-recao-verde.webp', variant: 'Bottle' },
    { id: 'duran-official-con-leche', type: 'item', name: 'Café Durán con leche', brand: 'Café Durán', price: 6.5, weightOz: 5, img: IMG + 'products/duran-official-con-leche.webp', variant: 'Instant' }
  ];
  var catalog = {}, order = [];
  function isPascual12(p) { return p.pack === 12 && /pascual/i.test(p.brand || ''); }
  function normalize(p) {
    var q = {}; for (var k in p) q[k] = p[k];
    q.id = String(p.id);
    q.price = Math.max(CONFIG.minPrice, Number(p.price) || 0);                 // min item price rule
    q.cents = round(q.price * 100);
    q.weightEst = !(Number(p.weightOz) > 0) || p.weightEstimated === true;
    q.weightOz = Number(p.weightOz) > 0 ? Number(p.weightOz) : CONFIG.defaultWeightOz;
    if (q.weightOz > CONFIG.itemMaxOz && window.console) console.warn('[cart] item over recommended max weight', q.id, q.weightOz + 'oz');
    var tiers = p.tiers;
    if ((!tiers || !tiers.length) && isPascual12(q)) tiers = [{ min: CONFIG.volumeTier.min, pct: CONFIG.volumeTier.pct }];
    q.tiers = (tiers || []).map(function (x) {
      var unit = x.price != null ? Math.max(CONFIG.minPrice, Number(x.price)) : q.price * (1 - (Number(x.pct) || 0) / 100);
      unit = Math.max(CONFIG.minPrice, unit);
      return { min: Number(x.min), cents: round(unit * 100), pct: x.pct != null ? Number(x.pct) : Math.round((1 - unit / q.price) * 100) };
    }).sort(function (a, b) { return a.min - b.min; });
    return q;
  }
  function registerProducts(list) {
    (list || []).forEach(function (p) { if (!p || p.id == null) return; var n = normalize(p); if (!catalog[n.id]) order.push(n.id); catalog[n.id] = n; });
    emit();
  }
  function extList() {
    var ext = window.BG_PRODUCTS || (window.BG_CATALOG && (window.BG_CATALOG.products || window.BG_CATALOG));
    if (!ext) return null;
    if (!Array.isArray(ext)) ext = Object.keys(ext).map(function (k) { var o = ext[k]; o.id = o.id || k; return o; });
    return ext;
  }
  function loadCatalog() {
    catalog = {}; order = [];
    FALLBACK.forEach(function (p) { var n = normalize(p); catalog[n.id] = n; order.push(n.id); });
    var ext = extList(); if (ext) registerProducts(ext);
  }
  function product(id) { return catalog[id] || null; }
  // Pages without catalog.js (cart, checkout, /es/) fetch the shared catalog themselves when the cart holds ids we do not know yet.
  var CATALOG_URL = '/assets/data/products.json', readyP = null;
  function mapRaw(d) {
    var brands = {}; (d.brands || []).forEach(function (b) { brands[b.id] = b; });
    return (d.products || []).map(function (p) {
      var q = {}; for (var k in p) q[k] = p[k];
      q.brandId = p.brand; q.brand = (brands[p.brand] || {}).name || p.brand; q.img = p.image; q.variant = p.unit;
      q.type = p.category === 'box' ? 'box' : 'item'; if (p.unit === '12-pack') q.pack = 12;
      q.tiers = (p.tiers || []).map(function (x) { return { min: x.minQty, pct: x.discountPct }; });
      return q;
    });
  }
  function ensureCatalog() {
    if (readyP) return readyP;
    var missing = state.items.some(function (i) { return !catalog[i.id]; });
    if (!missing || !window.fetch) return (readyP = Promise.resolve());
    readyP = window.fetch(CATALOG_URL, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) { registerProducts(mapRaw(d)); }).catch(function () { });
    return readyP;
  }
  function tierFor(p, qty) { var cur = null; p.tiers.forEach(function (x) { if (qty >= x.min) cur = x; }); return cur; }
  function nextTier(p, qty) { for (var i = 0; i < p.tiers.length; i++) if (qty < p.tiers[i].min) return p.tiers[i]; return null; }

  // ---------- state ----------
  var state = { items: [], promo: '' };
  var listeners = [];
  function load() {
    try { var s = JSON.parse(localStorage.getItem(CONFIG.storageKey) || 'null'); if (s && Array.isArray(s.items)) { state.items = s.items.filter(function (i) { return i && i.id && i.qty > 0; }).map(function (i) { return { id: String(i.id), qty: Math.min(999, i.qty | 0) }; }); state.promo = s.promo || ''; } } catch (e) { }
  }
  function save() { try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(state)); } catch (e) { } }
  function emit() { listeners.forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } }); }
  function onChange(fn) { listeners.push(fn); }
  function find(id) { for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i]; return null; }
  function add(id, qty) {
    id = String(id); qty = Math.max(1, qty | 0 || 1);
    if (!product(id)) { if (window.console) console.warn('[cart] unknown product id', id); return false; }
    var it = find(id); if (it) it.qty = Math.min(999, it.qty + qty); else state.items.push({ id: id, qty: Math.min(999, qty) });
    save(); emit(); return true;
  }
  function setQty(id, qty) { var it = find(id); if (!it) return; qty = qty | 0; if (qty <= 0) state.items = state.items.filter(function (i) { return i !== it; }); else it.qty = Math.min(999, qty); save(); emit(); }
  function remove(id) { setQty(id, 0); }
  function clear() { state.items = []; state.promo = ''; save(); emit(); }
  function setPromo(code) {
    code = String(code || '').trim().toUpperCase();
    if (!code) { state.promo = ''; save(); emit(); return { ok: true, cleared: true }; }
    if (!CONFIG.promos[code]) return { ok: false };
    state.promo = code; save(); emit(); return { ok: true, code: code, pct: CONFIG.promos[code].pct };
  }
  function count() { return state.items.reduce(function (n, i) { return n + i.qty; }, 0); }

  // ---------- pricing, weight, packages, shipping ----------
  function lines() {
    return state.items.map(function (it) {
      var p = product(it.id); if (!p) return null;
      var tier = tierFor(p, it.qty), unit = tier ? tier.cents : p.cents;
      return { p: p, qty: it.qty, base: p.cents, unit: unit, total: unit * it.qty, baseTotal: p.cents * it.qty, tier: tier, next: nextTier(p, it.qty), weightOz: p.weightOz * it.qty };
    }).filter(Boolean);
  }
  function splitPackages(ls) {
    var cap = CONFIG.pkgMaxOz - CONFIG.pkgTareOz, units = [];
    ls.forEach(function (l) { for (var i = 0; i < l.qty; i++) units.push(l.p.weightOz); });
    units.sort(function (a, b) { return b - a; });
    var bins = [];
    units.forEach(function (w) {
      for (var i = 0; i < bins.length; i++) if (bins[i].oz + w <= cap) { bins[i].oz += w; bins[i].n++; return; }
      bins.push({ oz: w, n: 1 });
    });
    return bins.map(function (b) { return { goodsOz: b.oz, oz: b.oz + CONFIG.pkgTareOz, units: b.n }; });
  }
  function fmtWeight(oz) { var lb = Math.floor(oz / 16), o = Math.round(oz - lb * 16); if (o === 16) { lb++; o = 0; } return (lb ? lb + ' lb ' : '') + (o || !lb ? o + ' oz' : '').trim(); }
  function shipRates(pkgs, freeGround) {
    return CONFIG.ups.map(function (u) {
      var c = pkgs.reduce(function (s, p) { return s + round((u.base + u.perLb * Math.ceil(p.oz / 16)) * 100); }, 0);
      return { id: u.id, minDays: u.minDays, maxDays: u.maxDays, full: c, cents: (u.id === 'ground' && freeGround) ? 0 : c };
    });
  }
  function totals(opts) {
    opts = opts || {};
    var ls = lines(), base = 0, merch = 0, goodsOz = 0;
    ls.forEach(function (l) { base += l.baseTotal; merch += l.total; goodsOz += l.weightOz; });
    var tierSave = base - merch;
    var pr = state.promo && CONFIG.promos[state.promo] ? CONFIG.promos[state.promo] : null;
    var promoSave = pr ? round(merch * pr.pct / 100) : 0;
    var subtotal = merch - promoSave;
    var pkgs = ls.length ? splitPackages(ls) : [];
    var orderOz = pkgs.reduce(function (s, p) { return s + p.oz; }, 0);
    var free = subtotal >= CONFIG.freeShipThreshold * 100 && ls.length > 0;
    var rates = ls.length ? shipRates(pkgs, free) : [];
    var method = opts.method || 'ground', r = null;
    rates.forEach(function (x) { if (x.id === method) r = x; });
    var shipping = r ? r.cents : null;
    var tax = round(subtotal * CONFIG.taxRate);
    var overweight = orderOz > CONFIG.orderMaxOz;
    return { lines: ls, count: count(), base: base, tierSave: tierSave, promo: state.promo, promoPct: pr ? pr.pct : 0, promoSave: promoSave, subtotal: subtotal, totalSave: tierSave + promoSave,
      goodsOz: goodsOz, orderOz: orderOz, packages: pkgs, overweight: overweight, rates: rates, freeShip: free, shipping: shipping, tax: tax,
      total: subtotal + (shipping || 0) + tax, toFree: Math.max(0, CONFIG.freeShipThreshold * 100 - subtotal), pct: Math.min(100, subtotal / (CONFIG.freeShipThreshold * 100) * 100), estWeight: ls.some(function (l) { return l.p.weightEst; }) };
  }

  // ---------- shared renderers ----------
  var ICON_BAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
  function pname(p) { return (isEs() && p.name_es) ? p.name_es : p.name; }
  function unitLabel(p) { return p.pack === 12 ? t('pack12') : (p.type === 'box' ? t('box') : (p.variant || '')); }
  function stepperHTML(id, qty) {
    return '<div class="bgc-stepper" role="group" aria-label="' + esc(t('qty')) + '"><button type="button" data-bgc-dec="' + esc(id) + '" aria-label="' + esc(t('dec')) + '">&minus;</button><output aria-live="polite">' + qty + '</output><button type="button" data-bgc-inc="' + esc(id) + '" aria-label="' + esc(t('inc')) + '">+</button></div>';
  }
  function tierLineHTML(l) {
    if (l.tier) return '<p class="bgc-ltier">' + esc(t('tierOn', { pct: l.tier.pct, min: l.tier.min })) + '</p>';
    if (l.next) return '<p class="bgc-ltier nudge">' + esc(t('tierNext', { k: l.next.min - l.qty, pct: l.next.pct })) + '</p>';
    return '';
  }
  function priceHTML(l) { return '<div class="bgc-lprice">' + (l.tier ? '<s>' + money(l.baseTotal) + '</s>' : '') + money(l.total) + '</div>'; }
  function lineHTML(l, big) {
    var p = l.p;
    return '<li class="' + (big ? 'bgc-cartline' : 'bgc-line') + '" data-line="' + esc(p.id) + '"><div class="bgc-thumb"><img src="' + esc(p.img) + '" alt="" loading="lazy"></div><div>' +
      '<p class="bgc-lname">' + esc(pname(p)) + '</p><p class="bgc-lvar">' + esc(p.brand || '') + (unitLabel(p) ? ' · ' + esc(unitLabel(p)) : '') + ' · ' + money(l.unit) + ' ' + esc(t('each')) + '</p>' +
      tierLineHTML(l) + '<div class="bgc-lrow">' + stepperHTML(p.id, l.qty) + priceHTML(l) + '</div><button type="button" class="bgc-rm" data-bgc-rm="' + esc(p.id) + '">' + esc(t('remove')) + '</button></div></li>';
  }
  function upsellList(n) {
    var inCart = {}; state.items.forEach(function (i) { inCart[i.id] = 1; });
    var hasBox = state.items.some(function (i) { var p = product(i.id); return p && p.type === 'box'; });
    var cand = order.map(function (id) { return catalog[id]; }).filter(function (p) { return p && !inCart[p.id]; });
    cand.sort(function (a, b) { var sa = (a.type === 'item' ? 0 : 1) + (hasBox && a.type === 'box' ? 5 : 0), sb = (b.type === 'item' ? 0 : 1) + (hasBox && b.type === 'box' ? 5 : 0); return sa - sb; });
    // prefer small add-ons (snacks) so they fill the free-shipping gap
    var small = cand.filter(function (p) { return p.cents <= 1500; }), rest = cand.filter(function (p) { return p.cents > 1500; });
    return small.concat(rest).slice(0, n);
  }
  function upsellHTML(n) {
    var u = upsellList(n); if (!u.length) return '';
    return '<div class="bgc-ups"><h3>' + esc(t('also')) + '</h3>' + u.map(function (p) {
      return '<div class="bgc-up"><div class="bgc-thumb"><img src="' + esc(p.img) + '" alt="" loading="lazy"></div><div><b>' + esc(pname(p)) + '</b><small>' + esc(p.brand || '') + ' · ' + money(p.cents) + '</small></div><button type="button" class="bgc-btn sm ghost" data-product-id="' + esc(p.id) + '" data-bgc-upsell>' + esc(t('addShort')) + '</button></div>';
    }).join('') + '</div>';
  }
  function shipBarHTML(tt) {
    var ok = tt.freeShip;
    return '<div class="bgc-ship' + (ok ? ' ok' : '') + '"><p>' + (ok ? t('shipOk') : t('shipAway', { x: money(tt.toFree) })) + '</p><div class="bgc-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(tt.pct) + '"><i style="width:' + tt.pct.toFixed(0) + '%"></i></div></div>';
  }
  function weightLine(tt) {
    return t('weight') + ': ' + fmtWeight(tt.orderOz) + (tt.estWeight ? ' (' + t('est') + ')' : '') + ' · ' + (tt.packages.length === 1 ? t('pkgs1') : t('pkgsN', { n: tt.packages.length }));
  }
  function overweightHTML(tt) { return tt.overweight ? '<div class="bgc-warn" role="alert">' + esc(t('overw', { w: fmtWeight(tt.orderOz), m: fmtWeight(CONFIG.orderMaxOz) })) + '</div>' : ''; }
  var EXICON = {
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.2"/><path d="M2.5 9.5h19"/><path d="M6 15h4" stroke-linecap="round"/></svg>',
    yappy: '',
    applepay: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.4 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.8-3.5.8s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2.1-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-.9-2.5-3.8ZM14.1 5.9c.6-.8 1.1-1.8 1-2.9-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2-.5 2.7-1.3Z"/></svg>',
    gpay: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#4285F4"/><path d="M12 7.5v9M7.5 12h9" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12l5 5L19 7"/></svg>'
  };
  function expressHTML(attr) {
    return '<div class="bgc-express" role="group" aria-label="' + esc(t('or')) + '">' + CONFIG.express.map(function (m) {
      var cls = m === 'applepay' ? 'ap' : m === 'gpay' ? 'gp' : m === 'link' ? 'lk' : m === 'card' ? 'cc' : m === 'yappy' ? 'yp' : m;
      var label = m === 'yappy'
        ? '<span class="bgc-ex-word">Yappy</span>'
        : '<span>' + esc(t(m)) + '</span>';
      return '<button type="button" class="bgc-ex ' + cls + '" ' + attr + '="' + m + '" aria-label="' + esc(t(m) + ' (demo)') + '">' + (EXICON[m] || '') + label + '</button>';
    }).join('') + '</div>';
  }
  function promoHTML(tt) {
    var msg = '';
    if (tt.promo) msg = '<p class="bgc-promo-msg">' + esc(t('promoOk', { c: tt.promo, pct: tt.promoPct })) + '</p>';
    return '<form class="bgc-promo" data-bgc-promo-form><label class="bgc-vh" for="bgc-promo-in">' + esc(t('promo')) + '</label><input id="bgc-promo-in" name="code" placeholder="' + esc(t('promo')) + '" value="' + esc(tt.promo) + '" autocomplete="off"><button class="bgc-btn sm ghost" type="submit">' + esc(t('apply')) + '</button></form>' + msg + '<p class="bgc-promo-msg err" data-bgc-promo-err hidden>' + esc(t('promoBad')) + '</p>';
  }
  function totalsRowsHTML(tt, opts) {
    opts = opts || {};
    var h = '<div class="bgc-row"><span>' + esc(t('itemsLbl')) + '</span><span>' + money(tt.base) + '</span></div>';
    if (tt.tierSave > 0) h += '<div class="bgc-row save"><span>' + esc(t('savings')) + ' (' + esc(t('pack12').toLowerCase()) + ')</span><span>&minus;' + money(tt.tierSave) + '</span></div>';
    if (tt.promoSave > 0) h += '<div class="bgc-row save"><span>' + esc(t('promoLine', { c: tt.promo })) + '</span><span>&minus;' + money(tt.promoSave) + '</span></div>';
    if (opts.full) {
      h += '<div class="bgc-row"><span>' + esc(t('shipping')) + '</span><span>' + (tt.shipping == null ? esc(t('calcNext')) : (tt.shipping === 0 ? '<b style="color:var(--c-ok)">' + esc(t('free')) + '</b>' : money(tt.shipping))) + '</span></div>';
      h += '<div class="bgc-row"><span>' + esc(t('tax', { r: (CONFIG.taxRate * 100).toFixed(0) })) + '</span><span>' + money(tt.tax) + '</span></div>';
      h += '<div class="bgc-row total"><span>' + esc(t('total')) + '</span><span>' + money(tt.total) + '</span></div>';
    } else if (!opts.detailsOnly) {
      h += '<div class="bgc-row total"><span>' + esc(t('subtotal')) + '</span><span>' + money(tt.subtotal) + '</span></div>';
    }
    return h;
  }

  // ---------- drawer ----------
  var root, drawer, prevFocus, isOpen = false, iconEls = [];
  function buildDrawer() {
    if (root) return;
    root = document.createElement('div'); root.className = 'bgc-root'; root.id = 'bgc-root'; root.hidden = true;
    root.innerHTML = '<div class="bgc-backdrop" data-bgc-close></div><aside class="bgc-drawer" role="dialog" aria-modal="true" aria-labelledby="bgc-title" tabindex="-1"><div class="bgc-band" aria-hidden="true"></div><div class="bgc-dh"><h2 id="bgc-title"></h2><button type="button" class="bgc-x" data-bgc-close>&times;</button></div><div data-bgc-ship></div><div class="bgc-body" data-bgc-body></div><div class="bgc-df" data-bgc-foot></div></aside>';
    document.body.appendChild(root); drawer = root.querySelector('.bgc-drawer');
  }
  function renderDrawer() {
    if (!root) return;
    var tt = totals();
    root.querySelector('#bgc-title').innerHTML = esc(t('bag')) + ' <span>' + (tt.count === 1 ? esc(t('items1')) : esc(t('itemsN', { n: tt.count }))) + '</span>';
    root.querySelector('.bgc-x').setAttribute('aria-label', t('close'));
    var ship = root.querySelector('[data-bgc-ship]'), body = root.querySelector('[data-bgc-body]'), foot = root.querySelector('[data-bgc-foot]');
    var scroll = body.scrollTop;
    if (!tt.lines.length) {
      ship.innerHTML = ''; body.innerHTML = '<div class="bgc-empty"><h3>' + esc(t('empty')) + '</h3><p>' + esc(t('emptyP')) + '</p><a class="bgc-btn" href="' + CONFIG.paths.home + '#boxes" data-bgc-close>' + esc(t('shop')) + '</a></div>' + upsellHTML(3);
      foot.innerHTML = ''; foot.hidden = true; body.scrollTop = 0; return;
    }
    foot.hidden = false;
    ship.innerHTML = shipBarHTML(tt);
    body.innerHTML = '<ul class="bgc-lines">' + tt.lines.map(function (l) { return lineHTML(l); }).join('') + '</ul>' + upsellHTML(3) +
      '<div class="bgc-dextras">' + promoHTML(tt) + totalsRowsHTML(tt, { detailsOnly: true }) +
      '<p class="bgc-fine">' + esc(weightLine(tt)) + '. ' + esc(t('finePage')) + '</p>' + overweightHTML(tt) +
      '<div class="bgc-or">' + esc(t('or')) + '</div>' + expressHTML('data-bgc-express') +
      '<div class="bgc-links"><a class="bgc-link" href="' + CONFIG.paths.cart + '">' + esc(t('viewCart')) + '</a><button type="button" class="bgc-link" data-bgc-close>' + esc(t('cont')) + '</button></div></div>';
    body.scrollTop = scroll;
    foot.innerHTML = '<div class="bgc-row total"><span>' + esc(t('subtotal')) + '</span><span>' + money(tt.subtotal) + '</span></div>' +
      '<a class="bgc-btn block" href="' + CONFIG.paths.checkout + '"' + (tt.overweight ? ' aria-disabled="true" onclick="return false" style="opacity:.5"' : '') + '>' + esc(t('checkout')) + '</a>';
  }
  function focusables() { return Array.prototype.filter.call(drawer.querySelectorAll('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])'), function (e) { return e.offsetParent !== null; }); }
  function open() {
    buildDrawer(); renderDrawer(); if (isOpen) return; isOpen = true; prevFocus = document.activeElement;
    root.hidden = false; document.documentElement.classList.add('bgc-lock');
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('open'); drawer.focus(); }); });
  }
  function close() {
    if (!isOpen) return; isOpen = false; root.classList.remove('open'); document.documentElement.classList.remove('bgc-lock');
    setTimeout(function () { if (!isOpen) root.hidden = true; }, 300);
    if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) { }
  }

  // ---------- header icon, banner, injected buy rows ----------
  function mountIcons() {
    iconEls = [];
    var host = document.querySelector('header.site .controls');
    if (host && !host.querySelector('.bgc-icon')) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'bgc-icon'; b.setAttribute('data-bgc-open', '');
      b.innerHTML = ICON_BAG + '<span class="bgc-badge" hidden>0</span>';
      host.appendChild(b);
    }
    var sub = document.querySelector('header.site .subbar-cta') || document.querySelector('header.site .subbar');
    if (sub && !sub.querySelector('.bgc-icon')) {
      var b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'bgc-icon bgc-icon-sub'; b2.setAttribute('data-bgc-open', '');
      b2.innerHTML = ICON_BAG + '<span class="bgc-badge" hidden>0</span>'; sub.appendChild(b2);
      var hb = document.querySelector('header.site .controls .bgc-icon'); if (hb) hb.classList.add('bgc-icon-main');
    }
    iconEls = Array.prototype.slice.call(document.querySelectorAll('.bgc-icon'));
  }
  function refreshIcons(bump) {
    var n = count();
    iconEls.forEach(function (b) {
      b.setAttribute('aria-label', t('open') + (n ? ' (' + (n === 1 ? t('items1') : t('itemsN', { n: n })) + ')' : ''));
      var bd = b.querySelector('.bgc-badge'); bd.textContent = n > 99 ? '99+' : n; bd.hidden = !n;
      if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
    });
  }
  function mountBanner() {
    var tb = document.querySelector('.topbar'); if (!tb || document.querySelector('.ship-bar')) return; // another banner already promises free shipping
    var s = tb.querySelector('.bgc-banner'); if (!s) { s = document.createElement('span'); s.className = 'bgc-banner'; tb.appendChild(s); }
    s.textContent = ' · ' + t('shipBanner');
  }
  var BOXMAP = { dulce: 'box-dulcesito', salado: 'box-saladito', loco: 'box-a-lo-loco' };
  function mountBuyRows() {
    var own = !!document.querySelector('script[src*="catalog.js"]'); // catalog.js renders its own buttons
    if (!own) Array.prototype.forEach.call(document.querySelectorAll('article.card'), function (card) {
      if (card.querySelector('[data-product-id]') || card.classList.contains('is-soon')) return;
      var m = /\bc-(dulce|salado|loco)\b/.exec(card.className); if (!m) return;
      var p = product(BOXMAP[m[1]]); if (!p) return;
      var host = card.querySelector('.body') || card; var row = document.createElement('div'); row.className = 'bgc-buy'; row.setAttribute('data-bgc-injected', p.id);
      host.appendChild(row);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-bgc-injected]'), function (row) { renderBuyRow(row, row.getAttribute('data-bgc-injected')); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-bgc-nudge]'), function (el) {
      var p = product(el.getAttribute('data-bgc-nudge')); el.innerHTML = p && p.tiers.length ? '<p class="bgc-nudge">' + esc(t('nudge', { min: p.tiers[0].min, pct: p.tiers[0].pct })) + '</p>' : '';
    });
  }
  function nextBizDay(from, add) { var d = new Date(from); while (add > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) add--; } return d; }
  function fmtDate(d) { try { return d.toLocaleDateString(isEs() ? 'es-PA' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric' }); } catch (e) { return d.toDateString(); } }
  function renderBuyRow(row, id) {
    var p = product(id); if (!p) return;
    row.innerHTML = '<span class="bgc-price">' + money(p.cents) + '<small>' + esc(t('demoPrice')) + '</small></span><div class="bgc-stepper" data-bgc-q="1"><button type="button" data-bgc-qstep="-1" aria-label="' + esc(t('dec')) + '">&minus;</button><output aria-live="polite">1</output><button type="button" data-bgc-qstep="1" aria-label="' + esc(t('inc')) + '">+</button></div>' +
      '<button type="button" class="bgc-btn sm" data-product-id="' + esc(p.id) + '" data-bgc-qtyfrom>' + esc(t('add')) + '</button>' +
      (p.tiers.length ? '<p class="bgc-nudge">' + esc(t('nudge', { min: p.tiers[0].min, pct: p.tiers[0].pct })) + '</p>' : '') +
      '<p class="bgc-meta">' + esc(t('stock')) + ' · ' + esc(t('shipsBy', { d: fmtDate(nextBizDay(new Date(), 1)) })) + ' · UPS</p>';
  }

  // ---------- events ----------
  var toastT;
  function toast(msg) {
    var el = document.querySelector('.bgc-toast'); if (!el) { el = document.createElement('div'); el.className = 'bgc-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { el.hidden = true; }, 1800);
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target : e.target.parentNode, a;
    if ((a = el.closest('[data-bgc-open]'))) { e.preventDefault(); open(); return; }
    if ((a = el.closest('[data-bgc-close]'))) { if (a.tagName !== 'A') e.preventDefault(); close(); return; }
    if ((a = el.closest('[data-bgc-qstep]'))) { var o = a.parentNode.querySelector('output'); o.textContent = Math.max(1, Math.min(99, (parseInt(o.textContent, 10) || 1) + parseInt(a.getAttribute('data-bgc-qstep'), 10))); return; }
    if ((a = el.closest('[data-bgc-inc]'))) { var it = find(a.getAttribute('data-bgc-inc')); if (it) setQty(it.id, it.qty + 1); return; }
    if ((a = el.closest('[data-bgc-dec]'))) { var it2 = find(a.getAttribute('data-bgc-dec')); if (it2) setQty(it2.id, it2.qty - 1); return; }
    if ((a = el.closest('[data-bgc-rm]'))) { remove(a.getAttribute('data-bgc-rm')); return; }
    if ((a = el.closest('[data-bgc-express]'))) { location.href = CONFIG.paths.checkout + '?express=' + a.getAttribute('data-bgc-express'); return; }
    if ((a = el.closest('[data-product-id]'))) {
      if (a.hasAttribute('data-bgc-noadd')) return;
      e.preventDefault();
      var q = parseInt(a.getAttribute('data-qty'), 10) || 1;
      if (a.hasAttribute('data-bgc-qtyfrom')) { var out = a.parentNode.querySelector('[data-bgc-q] output'); if (out) q = parseInt(out.textContent, 10) || 1; }
      var id = a.getAttribute('data-product-id');
      if (add(id, q)) { refreshIcons(true); var upsell = a.hasAttribute('data-bgc-upsell'); if (!upsell && !(isOpen)) open(); else if (upsell) toast(t('added')); }
    }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest ? e.target.closest('[data-bgc-promo-form]') : null; if (!f) return;
    e.preventDefault(); var r = setPromo(f.code.value);
    if (!r.ok) { var er = f.parentNode.querySelector('[data-bgc-promo-err]'); if (er) er.hidden = false; }
  });
  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') { var f = focusables(); if (!f.length) return; var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === drawer)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
  });
  window.addEventListener('storage', function (e) { if (e.key === CONFIG.storageKey) { load(); emit(); } });

  function refreshAll() { refreshIcons(false); renderDrawer(); }
  function init() {
    mountIcons(); mountBanner(); mountBuyRows(); refreshIcons(false); ensureCatalog();
    onChange(function () { refreshIcons(false); renderDrawer(); });
    try { new MutationObserver(function () { mountBanner(); mountBuyRows(); refreshAll(); emit(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) { }
    if (/(?:^|[?&])cart=open(?:&|$)/.test(location.search)) open();
  }
  window.BurundangasCart = { config: CONFIG, t: t, esc: esc, money: money, fmtWeight: fmtWeight, fmtDate: fmtDate, nextBizDay: nextBizDay, langKey: langKey, isEs: isEs, product: product, products: function () { return order.map(function (i) { return catalog[i]; }); },
    registerProducts: registerProducts, ready: function () { return ensureCatalog(); }, pname: pname, add: add, setQty: setQty, remove: remove, clear: clear, setPromo: setPromo, totals: totals, open: open, close: close, onChange: onChange, count: count,
    html: { line: lineHTML, shipBar: shipBarHTML, totalsRows: totalsRowsHTML, express: expressHTML, upsell: upsellHTML, promo: promoHTML, overweight: overweightHTML, weightLine: weightLine, tierLine: tierLineHTML, stepper: stepperHTML }, refreshIcons: refreshIcons, remountBuyRows: mountBuyRows };
  load(); loadCatalog(); // data first, so page scripts that run before DOMContentLoaded can read it
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
