/*! Burundangas prototype: cart page + checkout (contact / shipping / delivery / payment / review / confirmation).
 *  PROTOTYPE ONLY. No card data is collected, nothing is sent over the network, no Stripe keys.
 *
 *  ===== REAL STRIPE LATER: ONE FUNCTION HOOK =====
 *  Define window.BG_PAYMENT_HANDLER(order) BEFORE this script loads (or edit the default below). `order` has
 *  { items:[{id,name,qty,unitCents}], contact, shipTo, method, paymentMethod, payment, gift, totals:{...}, packages:[...] }.
 *  It must return a Promise. Resolve {id:'cs_...'} to show the confirmation, or navigate away (Stripe Checkout redirect):
 *    window.BG_PAYMENT_HANDLER = function(order){
 *      return fetch('/api/create-checkout-session', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(order)})
 *        .then(function(r){return r.json()}).then(function(s){ location.href = s.url; return new Promise(function(){}); });
 *    };
 *  (needs a small server/serverless function holding the Stripe secret key; the publishable key alone is not enough for Checkout Sessions.)
 */
(function () {
  'use strict';
  var C = window.BurundangasCart; if (!C) return;
  var t = C.t, esc = C.esc, money = C.money, H = C.html;
  var host = document.getElementById('bgc-page'); if (!host) return;
  var page = host.getAttribute('data-page');
  var SK = 'bg-checkout-v1', OK = 'bg-last-order-v1';

  window.BG_PAYMENT_HANDLER = window.BG_PAYMENT_HANDLER || function (order) {
    // DEMO: no network, no card data. Resolves a fake id after a short pause.
    return new Promise(function (res) { setTimeout(function () { res({ demo: true, id: 'BG-DEMO-' + Math.random().toString(36).slice(2, 7).toUpperCase() }); }, 900); });
  };

  var STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
  var DEMO = { contact: { email: 'demo.customer@example.com', phone: '', news: false }, ship: { fname: 'Demo', lname: 'Customer', addr1: '123 Demo Street', addr2: '', city: 'Brooklyn', state: 'NY', zip: '11201' }, giftShip: { fname: 'Alex', lname: 'Rivera', addr1: '456 Maple Avenue', addr2: '', city: 'Miami', state: 'FL', zip: '33101' } };
  var S = { step: 1, contact: { email: '', phone: '', news: false }, ship: { fname: '', lname: '', addr1: '', addr2: '', city: '', state: '', zip: '' }, method: 'ground', pay: 'card', errors: {}, gift: { on: false, message: '', hidePrices: false, deliverOn: '' } };
  try { var sv = JSON.parse(sessionStorage.getItem(SK) || 'null'); if (sv) for (var k in sv) S[k] = sv[k]; } catch (e) { }
  if (!S.gift) S.gift = { on: false, message: '', hidePrices: false, deliverOn: '' };
  S.gift.on = !!S.gift.on; S.gift.hidePrices = !!S.gift.hidePrices; S.gift.message = S.gift.message || ''; S.gift.deliverOn = S.gift.deliverOn || '';
  function persist() { try { sessionStorage.setItem(SK, JSON.stringify(S)); } catch (e) { } }

  function giftOn() { return !!(S.gift && S.gift.on); }
  function giftToggleHTML() {
    return '<label class="bgc-chk bgc-gift-toggle"><input type="checkbox" data-k="gift.on"' + (giftOn() ? ' checked' : '') + '><span>' + esc(t('giftShip')) + '</span></label><p class="bgc-fine gift-from">' + esc(t('giftFromNote')) + '</p><p class="bgc-fine gift-demo">' + esc(t('giftDemoNote')) + '</p>';
  }
  function giftExtrasHTML() {
    if (!giftOn()) return '';
    return fld('gift.message', t('giftMsg'), { area: 1 }) +
      '<label class="bgc-chk"><input type="checkbox" data-k="gift.hidePrices"' + (S.gift.hidePrices ? ' checked' : '') + '><span>' + esc(t('giftHide')) + '</span></label>' +
      fld('gift.deliverOn', t('giftDate'), { type: 'date' }) +
      '<p class="bgc-fine">' + esc(t('giftDateHelp')) + '</p>';
  }
  function giftSummaryBody() {
    var body = shipToText();
    if (!giftOn()) return body;
    body = '<b>' + esc(t('giftTo')) + '</b><br>' + body;
    if (S.gift.message) body += '<br>' + esc(t('giftMsgLbl')) + ': \u201c' + esc(S.gift.message) + '\u201d';
    if (S.gift.hidePrices) body += '<br>' + esc(t('giftReceiptOn'));
    if (S.gift.deliverOn) body += '<br>' + esc(t('giftDateShort')) + ': ' + esc(S.gift.deliverOn);
    return body;
  }
  function giftOrder() {
    if (!giftOn()) return { enabled: false };
    return { enabled: true, message: S.gift.message || '', hidePrices: !!S.gift.hidePrices, deliverOn: S.gift.deliverOn || '' };
  }
  function giftPanelCart() {
    var h = '<div class="bgc-card bgc-gift" style="margin-top:20px"><h2>' + esc(t('giftH')) + '</h2>' + giftToggleHTML();
    if (giftOn()) {
      h += '<div class="bgc-f two">' + fld('ship.fname', t('giftFname'), { ac: 'given-name', req: 1 }) + fld('ship.lname', t('giftLname'), { ac: 'family-name', req: 1 }) + '</div>' +
        fld('ship.addr1', t('addr1'), { ac: 'address-line1', req: 1 }) + fld('ship.addr2', t('addr2'), { ac: 'address-line2' }) +
        '<div class="bgc-f three">' + fld('ship.city', t('city'), { ac: 'address-level2', req: 1 }) + fld('ship.state', t('state'), { select: 1, ac: 'address-level1' }) + fld('ship.zip', t('zip'), { ac: 'postal-code', inputmode: 'numeric' }) + '</div>' +
        '<div class="bgc-fld"><label>' + esc(t('country')) + '</label><input value="' + esc(t('us')) + '" disabled></div>' +
        giftExtrasHTML();
    }
    return h + '</div>';
  }


  var PAY_GROUPS = [
    { id: 'cardlink', methods: ['card', 'link'] },
    { id: 'us', methods: ['zelle', 'cashapp', 'venmo'] },
    { id: 'pa', methods: ['yappy', 'clave', 'kuara', 'ach-pa'] }
  ];
  function payName(id) { return t('pay_' + id) || id; }
  function paySummary() { return payName(S.pay) + ' — ' + t('payDemoShort'); }
  function payStepHTML() {
    var html = '<div class="bgc-card"><div class="bgc-pay-h"><h2 style="margin:0">' + esc(t('payH')) + '</h2><span class="bgc-stripe">' + esc(t('secure')) + '</span></div>';
    html += '<form data-bgc-form="4" class="bgc-payform"><div class="bgc-paygroups" role="radiogroup" aria-label="' + esc(t('payH')) + '">';
    PAY_GROUPS.forEach(function (g) {
      html += '<fieldset class="bgc-paygroup"><legend>' + esc(t('payg_' + g.id)) + '</legend><div class="bgc-paytiles">';
      g.methods.forEach(function (id) {
        var on = S.pay === id;
        html += '<label class="bgc-paytile' + (on ? ' is-on' : '') + '"><input type="radio" name="pay" value="' + id + '"' + (on ? ' checked' : '') + '><span class="bgc-payname pay-' + id + '">' + esc(payName(id)) + '</span></label>';
      });
      html += '</div></fieldset>';
    });
    html += '</div><p class="bgc-paydemo" role="note">' + esc(t('payDemo')) + '</p>';
    html += '<div class="bgc-actions"><button class="bgc-btn" type="submit">' + esc(t('contReview')) + '</button><button type="button" class="bgc-link" data-bgc-goto="3">' + esc(t('back')) + '</button></div></form></div>';
    return html;
  }


  function head(title, sub) { return '<h1>' + esc(title) + '</h1>' + (sub ? '<p class="bgc-sub">' + esc(sub) + '</p>' : ''); }
  function protoBanner() { return '<div class="bgc-protobanner" role="note">' + esc(t('proto')) + '</div>'; }

  // ---------------- cart page ----------------
  function renderCartPage() {
    var tt = C.totals();
    if (!tt.lines.length) { host.innerHTML = head(t('cartH')) + '<div class="bgc-card bgc-empty"><h3>' + esc(t('empty')) + '</h3><p>' + esc(t('emptyP')) + '</p><a class="bgc-btn" href="/#boxes">' + esc(t('shop')) + '</a></div>'; return; }
    host.innerHTML = protoBanner() + head(t('cartH'), t('cartSub')) +
      '<div class="bgc-grid"><div><div class="bgc-card">' + H.shipBar(tt) + '<ul class="bgc-lines">' + tt.lines.map(function (l) { return H.line(l, true); }).join('') + '</ul></div>' + giftPanelCart() + '<div class="bgc-card" style="margin-top:20px">' + H.upsell(3) + '</div></div>' +
      '<aside class="bgc-card sticky"><h2>' + esc(t('summary')) + '</h2>' + H.promo(tt) + H.totalsRows(tt) + '<p class="bgc-fine">' + esc(H.weightLine(tt)) + '. ' + esc(t('finePage')) + '</p>' + H.overweight(tt) +
      '<a class="bgc-btn block" href="/checkout/"' + (tt.overweight ? ' aria-disabled="true" onclick="return false" style="opacity:.5"' : '') + '>' + esc(t('checkout')) + '</a><div class="bgc-or">' + esc(t('or')) + '</div>' + H.express('data-bgc-express') + '<div class="bgc-links"><a class="bgc-link" href="/#boxes">' + esc(t('cont')) + '</a></div></aside></div>';
    // cart page links must follow the language-specific paths
    Array.prototype.forEach.call(host.querySelectorAll('a[href="/checkout/"]'), function (a) { a.setAttribute('href', C.config.paths.checkout); });
    Array.prototype.forEach.call(host.querySelectorAll('a[href="/#boxes"]'), function (a) { a.setAttribute('href', C.config.paths.home + '#boxes'); });
  }

  // ---------------- checkout ----------------
  var STEPS = ['s1', 's2', 's3', 's4', 's5'];
  function selectedRate(tt) { var r = null; tt.rates.forEach(function (x) { if (x.id === S.method) r = x; }); return r; }
  function sumHTML(tt) {
    var lines = tt.lines.map(function (l) {
      return '<div class="bgc-sumline"><div class="bgc-thumb"><img src="' + esc(l.p.img) + '" alt=""><span class="q">' + l.qty + '</span></div><div><b>' + esc(C.pname(l.p)) + '</b><small>' + esc(l.p.brand || '') + (l.tier ? ' · ' + esc(t('tierOn', { pct: l.tier.pct, min: l.tier.min })) : '') + '</small></div><b>' + money(l.total) + '</b></div>';
    }).join('');
    return '<aside class="bgc-card sticky"><button type="button" class="bgc-sumtoggle" data-bgc-sumtoggle aria-expanded="false"><span>' + esc(t('showSum')) + '</span><span>' + money(tt.total) + '</span></button>' +
      '<div class="bgc-sumbody closed" data-sumbody><h2 style="margin-top:0">' + esc(t('summary')) + '</h2>' + lines + '<div style="margin-top:10px;border-top:1.5px solid var(--c-line);padding-top:10px">' + H.shipBar(tt) + H.totalsRows(tt, { full: true }) + '</div>' + '<p class="bgc-fine" style="margin-top:10px">' + esc(H.weightLine(tt)) + '</p>' + H.overweight(tt) + '</div></aside>';
  }
  function stepsNav() {
    return '<ol class="bgc-steps" aria-label="' + esc(t('checkoutH')) + '">' + STEPS.map(function (k, i) {
      var n = i + 1, cls = n < S.step ? 'done' : n === S.step ? 'cur' : '';
      return '<li class="' + cls + '"' + (n < S.step ? ' data-bgc-goto="' + n + '" tabindex="0" role="button"' : '') + (n === S.step ? ' aria-current="step"' : '') + '><b>' + (n < S.step ? '&#10003;' : n) + '</b><span>' + esc(t(k)) + '</span></li>';
    }).join('') + '</ol>';
  }
  function fld(key, label, opts) {
    opts = opts || {}; var parts = key.split('.'), v = S[parts[0]][parts[1]] || '', bad = S.errors[key];
    var input;
    if (opts.select) input = '<select id="f-' + key + '" data-k="' + key + '" autocomplete="' + (opts.ac || 'off') + '"><option value="">&mdash;</option>' + STATES.map(function (s) { return '<option' + (s === v ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>';
    else if (opts.area) input = '<textarea id="f-' + key + '" data-k="' + key + '" rows="3" maxlength="240">' + esc(v) + '</textarea>';
    else input = '<input id="f-' + key + '" data-k="' + key + '" type="' + (opts.type || 'text') + '" value="' + esc(v) + '" autocomplete="' + (opts.ac || 'off') + '"' + (opts.inputmode ? ' inputmode="' + opts.inputmode + '"' : '') + (opts.req ? ' required' : '') + '>';
    return '<div class="bgc-fld' + (bad ? ' bad' : '') + '"><label for="f-' + key + '">' + esc(label) + '</label>' + input + '<span class="bgc-err">' + esc(bad || '') + '</span></div>';
  }
  function doneBlock(label, body, step) { return '<div class="bgc-done"><div><small>' + esc(label) + '</small>' + body + '</div><button type="button" class="bgc-link" data-bgc-goto="' + step + '">' + esc(t('edit')) + '</button></div>'; }
  function shipToText() { var s = S.ship; return esc(s.fname + ' ' + s.lname) + '<br>' + esc(s.addr1 + (s.addr2 ? ', ' + s.addr2 : '')) + '<br>' + esc(s.city + ', ' + s.state + ' ' + s.zip); }
  function methodName(id) { return t('ups' + id); }
  function arrival(r) { var a = C.nextBizDay(new Date(), 1 + r.minDays), b = C.nextBizDay(new Date(), 1 + r.maxDays); return r.minDays === r.maxDays ? C.fmtDate(a) : C.fmtDate(a) + ' – ' + C.fmtDate(b); }

  function stepHTML(tt) {
    var h = '';
    if (S.step > 1) h += doneBlock(t('contact'), esc(S.contact.email), 1);
    if (S.step > 2) h += doneBlock(t('ship2'), giftSummaryBody(), 2);
    if (S.step > 3) { var r = selectedRate(tt); h += doneBlock(t('method'), esc(methodName(S.method)) + ' · ' + (r.cents === 0 ? esc(t('free')) : money(r.cents)), 3); }
    if (S.step > 4) h += doneBlock(t('payWith'), esc(paySummary()), 4);
    if (S.step === 1) {
      h += '<div class="bgc-card"><h2>' + esc(t('s1')) + '</h2>' + H.express('data-bgc-express') + '<div class="bgc-or">' + esc(t('or')) + '</div><p class="bgc-fine" style="margin-top:-4px">' + esc(t('expressNote')) + '</p><form data-bgc-form="1" novalidate class="bgc-f">' +
        fld('contact.email', t('email'), { type: 'email', ac: 'email', req: 1 }) + fld('contact.phone', t('phone'), { type: 'tel', ac: 'tel' }) +
        '<label class="bgc-chk"><input type="checkbox" data-k="contact.news"' + (S.contact.news ? ' checked' : '') + '><span>' + esc(t('news')) + '</span></label>' +
        '<div class="bgc-actions"><button class="bgc-btn" type="submit">' + esc(t('cont2')) + '</button><a class="bgc-link" href="' + C.config.paths.cart + '">' + esc(t('viewCart')) + '</a></div></form></div>';
    } else if (S.step === 2) {
      h += '<div class="bgc-card bgc-gift"><h2>' + esc(giftOn() ? t('giftShipH') : t('s2')) + '</h2><form data-bgc-form="2" novalidate class="bgc-f">' + giftToggleHTML() +
        '<div class="bgc-f two">' + fld('ship.fname', giftOn() ? t('giftFname') : t('fname'), { ac: 'given-name', req: 1 }) + fld('ship.lname', giftOn() ? t('giftLname') : t('lname'), { ac: 'family-name', req: 1 }) + '</div>' +
        fld('ship.addr1', t('addr1'), { ac: 'address-line1', req: 1 }) + fld('ship.addr2', t('addr2'), { ac: 'address-line2' }) +
        '<div class="bgc-f three">' + fld('ship.city', t('city'), { ac: 'address-level2', req: 1 }) + fld('ship.state', t('state'), { select: 1, ac: 'address-level1' }) + fld('ship.zip', t('zip'), { ac: 'postal-code', inputmode: 'numeric' }) + '</div>' +
        '<div class="bgc-fld"><label>' + esc(t('country')) + '</label><input value="' + esc(t('us')) + '" disabled></div>' +
        giftExtrasHTML() +
        '<div class="bgc-actions"><button class="bgc-btn" type="submit">' + esc(t('contDelivery')) + '</button><button type="button" class="bgc-link" data-bgc-demofill>' + esc(t('useDemo')) + '</button><button type="button" class="bgc-link" data-bgc-goto="1">' + esc(t('back')) + '</button></div></form></div>';
    } else if (S.step === 3) {
      h += '<div class="bgc-card"><h2>' + esc(t('shipMethod')) + '</h2><p class="bgc-pkgs">' + esc(t('ships', { n: tt.packages.length === 1 ? t('pkgs1') : t('pkgsN', { n: tt.packages.length }), m: C.fmtWeight(C.config.pkgMaxOz) })) + ' · <b>' + esc(H.weightLine(tt)) + '</b></p><form data-bgc-form="3">' +
        tt.rates.map(function (r) {
          var sel = r.id === S.method;
          return '<label class="bgc-opt' + (sel ? ' sel' : '') + '"><input type="radio" name="method" value="' + r.id + '"' + (sel ? ' checked' : '') + '><span><b>' + esc(methodName(r.id)) + '</b><small>' + esc(t('arrive', { d: arrival(r) })) + '</small></span><span class="pr">' + (r.cents === 0 ? '<em>' + esc(t('free')) + '</em>' : money(r.cents)) + (r.id === 'ground' && r.cents === 0 ? '<br><small style="font-weight:600;color:var(--c-muted);text-decoration:line-through">' + money(r.full) + '</small>' : '') + '</span></label>';
        }).join('') + '<div class="bgc-actions"><button class="bgc-btn" type="submit">' + esc(t('contPay')) + '</button><button type="button" class="bgc-link" data-bgc-goto="2">' + esc(t('back')) + '</button></div></form></div>';
    } else if (S.step === 4) {
      h += payStepHTML();
    } else if (S.step === 5) {
      h += '<div class="bgc-card"><h2>' + esc(t('s5')) + '</h2>' + protoBanner() + '<ul class="bgc-lines">' + tt.lines.map(function (l) { return H.line(l, false).replace(/<button type="button" class="bgc-rm".*?<\/button>/, ''); }).join('') + '</ul>' +
        (giftOn() && S.gift.hidePrices ? '<div class="bgc-gift-slip"><h3>' + esc(t('giftSlipH')) + '</h3><ul>' + tt.lines.map(function (l) { return '<li>' + esc(l.p.name) + ' \u00d7 ' + l.qty + '</li>'; }).join('') + '</ul>' + (S.gift.message ? '<p>' + esc(S.gift.message) + '</p>' : '') + '</div>' : '') +
        '<form data-bgc-form="5"><label class="bgc-chk"><input type="checkbox" data-bgc-terms required><span>' + esc(t('terms')) + '</span></label><div class="bgc-actions"><button class="bgc-btn big" type="submit" data-bgc-pay' + (tt.overweight ? ' disabled' : '') + '>' + esc(t('payBtn', { t: money(tt.total) })) + '</button><button type="button" class="bgc-link" data-bgc-goto="4">' + esc(t('back')) + '</button></div></form></div>';
    }
    return h;
  }

  function renderCheckout() {
    var rec = null; try { rec = JSON.parse(sessionStorage.getItem(OK) || 'null'); } catch (e) { }
    var tt = C.totals({ method: S.method });
    if (!tt.lines.length) {
      if (rec) { renderConfirmation(rec); return; }
      host.innerHTML = head(t('checkoutH')) + '<div class="bgc-card bgc-empty"><h3>' + esc(t('empty')) + '</h3><p>' + esc(t('empty2')) + '</p><a class="bgc-btn" href="' + C.config.paths.home + '#boxes">' + esc(t('shop')) + '</a></div>'; return;
    }
    if (rec) { try { sessionStorage.removeItem(OK); } catch (e) { } }
    host.innerHTML = protoBanner() + head(t('checkoutH')) + stepsNav() + '<div class="bgc-grid"><div>' + stepHTML(tt) + '</div>' + sumHTML(tt) + '</div>';
  }

  function renderConfirmation(rec) {
    var rows = rec.items.map(function (i) { return '<div class="bgc-sumline"><div class="bgc-thumb"><img src="' + esc(i.img) + '" alt=""><span class="q">' + i.qty + '</span></div><div><b>' + esc(i.name) + '</b></div><b>' + money(i.unitCents * i.qty) + '</b></div>'; }).join('');
    host.innerHTML = protoBanner() + '<div class="bgc-card bgc-conf"><p class="bgc-conf-proto" role="alert">' + esc(t('confProto')) + '</p><h1>' + esc(t('confH')) + '</h1><p>' + esc(t('confP')) + '</p><span class="bgc-ordno">' + esc(rec.id) + '</span>' +
      '<div style="max-width:520px;margin:0 auto;text-align:left">' + rows + '<div style="border-top:1.5px solid var(--c-line);margin-top:10px;padding-top:10px">' +
      '<div class="bgc-row"><span>' + esc(t('subtotal')) + '</span><span>' + money(rec.totals.subtotal) + '</span></div><div class="bgc-row"><span>' + esc(t('shipping')) + ' (' + esc(methodName(rec.method)) + ')</span><span>' + (rec.totals.shipping === 0 ? esc(t('free')) : money(rec.totals.shipping)) + '</span></div><div class="bgc-row"><span>' + esc(t('tax', { r: (C.config.taxRate * 100).toFixed(0) })) + '</span><span>' + money(rec.totals.tax) + '</span></div><div class="bgc-row total"><span>' + esc(t('total')) + '</span><span>' + money(rec.totals.total) + '</span></div></div>' +
      '<p class="bgc-fine" style="margin-top:12px">' + esc(t('ship2')) + ': ' + rec.shipTo + '</p>' + (rec.gift && rec.gift.enabled ? '<p class="bgc-fine">' + esc(t('giftTo')) + (rec.gift.hidePrices ? ' · ' + esc(t('giftReceiptOn')) : '') + (rec.gift.deliverOn ? ' · ' + esc(rec.gift.deliverOn) : '') + (rec.gift.message ? '<br>' + esc(rec.gift.message) : '') + '</p>' : '') + '</div><div class="bgc-actions" style="justify-content:center"><a class="bgc-btn" href="' + C.config.paths.home + '#boxes">' + esc(t('confBtn')) + '</a></div></div>';
    window.scrollTo(0, 0);
  }

  function validate(step) {
    var e = {}, c = S.contact, s = S.ship;
    if (step === 1 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email || '')) e['contact.email'] = t('emailBad');
    if (step === 2) {
      ['fname', 'lname', 'addr1', 'city', 'state'].forEach(function (k) { if (!String(s[k] || '').trim()) e['ship.' + k] = t('req'); });
      if (!/^\d{5}$/.test(String(s.zip || '').trim())) e['ship.zip'] = t('zipBad');
    }
    S.errors = e; return !Object.keys(e).length;
  }
  function go(n) { S.step = n; S.errors = {}; persist(); renderCheckout(); var h = host.querySelector('.bgc-steps'); if (h && h.scrollIntoView) h.scrollIntoView({ block: 'start', behavior: 'smooth' }); }

  function expressFill(m) {
    if (m === 'card' || m === 'yappy') {
      S.pay = m; S.errors = {}; S.step = 4; persist(); renderCheckout();
      return;
    }
    S.contact = JSON.parse(JSON.stringify(DEMO.contact)); S.ship = JSON.parse(JSON.stringify(DEMO.ship)); S.method = 'ground'; S.pay = m; S.errors = {}; S.step = 5; persist(); renderCheckout();
  }

  function placeOrder(btn) {
    var tt = C.totals({ method: S.method }); if (tt.overweight) return;
    btn.disabled = true; btn.textContent = t('placing');
    var order = { items: tt.lines.map(function (l) { return { id: l.p.id, name: l.p.name, img: l.p.img, qty: l.qty, unitCents: l.unit }; }), contact: S.contact, shipTo: S.ship, method: S.method, payment: S.pay, paymentMethod: S.pay, gift: giftOrder(), totals: { subtotal: tt.subtotal, shipping: tt.shipping, tax: tt.tax, total: tt.total, weightOz: tt.orderOz }, packages: tt.packages };
    Promise.resolve(window.BG_PAYMENT_HANDLER(order)).then(function (res) {
      var rec = { id: (res && res.id) || 'BG-DEMO-00000', items: order.items, totals: order.totals, method: S.method, shipTo: shipToText(), gift: order.gift };
      try { sessionStorage.setItem(OK, JSON.stringify(rec)); } catch (e) { }
      C.clear(); S.step = 1; persist(); renderConfirmation(rec);
    }).catch(function () { btn.disabled = false; btn.textContent = t('payBtn', { t: money(tt.total) }); });
  }

  // events (page-level)
  host.addEventListener('input', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (!k) return;
    var p = k.split('.'); if (!S[p[0]]) S[p[0]] = {}; S[p[0]][p[1]] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; persist();
  });
  host.addEventListener('change', function (e) {
    if (e.target.name === 'method') { S.method = e.target.value; persist(); renderCheckout(); var r = host.querySelector('input[name=method]:checked'); if (r) r.focus(); return; }
    if (e.target.name === 'pay') { S.pay = e.target.value; persist(); renderCheckout(); var r = host.querySelector('input[name=pay]:checked'); if (r) r.focus(); return; }
    var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (k) { var p = k.split('.'); if (!S[p[0]]) S[p[0]] = {}; S[p[0]][p[1]] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; persist(); if (k === 'gift.on') render(); return; }
  });
  host.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-bgc-form]'); if (!f) return; e.preventDefault();
    var n = parseInt(f.getAttribute('data-bgc-form'), 10);
    if (n === 5) { placeOrder(f.querySelector('[data-bgc-pay]')); return; }
    if (!validate(n)) { renderCheckout(); var bad = host.querySelector('.bgc-fld.bad input,.bgc-fld.bad select'); if (bad) bad.focus(); return; }
    go(n + 1);
  });
  host.addEventListener('click', function (e) {
    var a;
    if ((a = e.target.closest('[data-bgc-goto]'))) { go(parseInt(a.getAttribute('data-bgc-goto'), 10)); return; }
    if ((a = e.target.closest('[data-bgc-demofill]'))) { S.ship = JSON.parse(JSON.stringify(giftOn() ? DEMO.giftShip : DEMO.ship)); if (giftOn()) { S.gift.message = S.gift.message || t('giftDemoMsg'); } S.errors = {}; persist(); renderCheckout(); return; }
    if ((a = e.target.closest('[data-bgc-sumtoggle]'))) { var b = host.querySelector('[data-sumbody]'), cl = b.classList.toggle('closed'); a.setAttribute('aria-expanded', String(!cl)); a.firstChild.textContent = t(cl ? 'showSum' : 'hideSum'); return; }
  });
  host.addEventListener('keydown', function (e) { var li = e.target.closest && e.target.closest('li[data-bgc-goto]'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(parseInt(li.getAttribute('data-bgc-goto'), 10)); } });
  // express buttons on this page (delegated at document level in cart.js navigates; on checkout we handle in place)
  if (page === 'checkout') document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-bgc-express]'); if (a && host.contains(a)) { e.stopImmediatePropagation(); e.preventDefault(); expressFill(a.getAttribute('data-bgc-express')); } }, true);

  function render() { if (page === 'cart') renderCartPage(); else renderCheckout(); }
  C.ready().then(function () {
  C.onChange(function () { if (page === 'cart') renderCartPage(); });
  try { new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) { }
  if (page === 'checkout') { var m = /[?&]express=(applepay|gpay|link|card|yappy)/.exec(location.search); if (m && C.totals().lines.length) { expressFill(m[1]); try { history.replaceState(null, '', location.pathname); } catch (e) { } return; } }
  render();
  });
})();
