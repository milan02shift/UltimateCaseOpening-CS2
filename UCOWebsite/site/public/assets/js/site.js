/* UCO website - own script, no libraries. Author: mln&Clody */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SIDE_NAME = { t: 'Terrorist', ct: 'Counter-Terrorist' };   // shown translated (i18n-keys-begin 'Terrorist', 'Counter-Terrorist' i18n-keys-end)
  var SIDE_SHORT = { t: 'T', ct: 'CT' };
  /* ucs_equip slots */
  var SLOT = { zeus: 31, knife: 500, gloves: 5000, agent: 4000, coin: 6000, music: 7000, spray: 8000 };
  var T = { SKIN: 0, GLOVE: 1, AGENT: 2, STICKER: 3, MUSIC: 4, COIN: 5, PATCH: 6, GRAFFITI: 7, CASE: 8, KEYCHAIN: 9, TOOL: 10 };

  /* ---------- website languages ----------
     L('English text', {name: value}) = the page language's text (window.UCO_L from /i18n/<code>, English when missing);
     values go in as they are (esc() them for HTML). LN takes n, the one form and the other form (with {n}) = plural: the
     translation holds the language's forms joined with | (I18n::form order). Item names are never translated. */
  var LD = window.UCO_L || {};
  var LANG = document.documentElement.getAttribute('data-lang') || 'en';
  function lfill(s, v) {
    return v ? s.replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(v, k) ? String(v[k]) : m; }) : s;
  }
  function L(en, v) { return lfill(Object.prototype.hasOwnProperty.call(LD, en) ? LD[en] : en, v); }
  function lform(n) {
    n = Math.abs(n); var m10 = n % 10, m100 = n % 100;
    switch (LANG) {
      case 'fr': return n <= 1 ? 0 : 1;
      case 'balkan': case 'ru': case 'ua': return m10 === 1 && m100 !== 11 ? 0 : (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 1 : 2);
      case 'pl': return n === 1 ? 0 : (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 1 : 2);
      case 'cze': case 'sk': return n === 1 ? 0 : (n >= 2 && n <= 4 ? 1 : 2);
      case 'ro': return n === 1 ? 0 : (n === 0 || (m100 >= 2 && m100 <= 19) ? 1 : 2);
      default: return n === 1 ? 0 : 1;
    }
  }
  function LN(n, one, other, v) {
    var key = one + '|' + other, has = Object.prototype.hasOwnProperty.call(LD, key);
    var forms = has ? LD[key].split('|') : [one, other];
    var s = forms[Math.min(has ? lform(n) : (n === 1 ? 0 : 1), forms.length - 1)];
    return lfill(s, Object.assign({ n: Number(n).toLocaleString('en-US') }, v || {}));
  }
  /* the flag menu: the pick is kept a year (cookie uco_lang, PHP reads it) */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lang-pick]');
    if (!b) return;
    document.cookie = 'uco_lang=' + b.getAttribute('data-lang-pick') + '; path=/; max-age=31536000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    location.reload();
  });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(html, isErr) {
    var t = $('#toast');
    if (!t) return;
    t.innerHTML = html;
    t.classList.toggle('is-err', !!isErr);
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, isErr ? 5200 : 2600);
  }

  /* ---------- live socket (tools/push_server.py) for the whole site: one per page ----------
     topics: "trade" (trade page looks again), "note" (a note for this player: sold, trade invite / done, gift) */
  var Live = (function () {
    var ws = null, ok = false, wait = 2000, subs = {}, cfg = null;
    function emit(t) { (subs[t] || []).forEach(function (f) { try { f(); } catch (e) { /* one handler never stops the others */ } }); }
    function open() {
      var u = cfg.url || ((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
      try { ws = new WebSocket(u + '?t=' + encodeURIComponent(cfg.token)); } catch (e) { ws = null; return; }
      ws.onopen = function () { ok = true; wait = 2000; emit('open'); };
      ws.onmessage = function (e) { emit(String(e.data)); };
      ws.onclose = function () {
        ok = false;
        ws = null;
        setTimeout(open, wait);
        wait = Math.min(wait * 2, 30000);
      };
    }
    return {
      on: function (t, f) { (subs[t] = subs[t] || []).push(f); },
      ok: function () { return ok; },
      start: function (c) { if (cfg || !c || !c.token || !window.WebSocket) return; cfg = c; open(); }
    };
  })();

  /* notes in the corner - any page of a signed-in player */
  function notesInit() {
    if (!document.querySelector('.tb-me[data-pop]')) return;   // not signed in
    var last = -1, busy = false, again = false, box = null;
    function show(n) {
      if (!box) { box = document.createElement('div'); box.className = 'notes'; document.body.appendChild(box); }
      var el = document.createElement('a');
      el.className = 'note note-' + n.kind;
      if (n.kind === 'tradeinv') setTradeDot(2);
      el.href = n.url || '#';
      el.innerHTML = '<span>' + n.text + '</span><i aria-label="' + esc(L('Close')) + '">&times;</i>';
      el.addEventListener('click', function (e) { if (e.target.tagName === 'I') { e.preventDefault(); el.remove(); } });
      box.appendChild(el);
      setTimeout(function () { el.classList.add('is-on'); }, 20);
      setTimeout(function () { el.classList.remove('is-on'); setTimeout(function () { el.remove(); }, 400); }, 9000);
    }
    function look() {
      if (last < 0) return;
      if (busy) { again = true; return; }
      busy = true;
      fetch('/act/notes?after=' + last, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
        if (!res || !res.ok) return;
        last = Math.max(last, res.last | 0);
        res.notes.forEach(show);
        if (res.invdot !== undefined) setInvDot(!!res.invdot);
        if (res.tradedot !== undefined) setTradeDot(res.tradedot | 0);
        if (res.notes.length) { lastState = 0; refreshState(); }   // sold / traded / a gift: money + items now
      }).catch(function () {}).then(function () {
        busy = false;
        if (again) { again = false; look(); }
      });
    }
    fetch('/act/notes', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
      if (!res || !res.ok) return;
      last = res.last | 0;
      Live.on('note', look);
      Live.on('open', look);   // back after a lost connection: what came meanwhile
      Live.start(res.push);
      // look every 10 s while the tab is shown, socket or not: the socket brings notes at once, but a new item from the
      // game (drops) has no push without the group worker, so the Inventory / Trade dots come from this look
      setInterval(function () { if (!document.hidden) look(); }, 10000);
    }).catch(function () {});
  }

  /* ---------- popovers / context menu closing ---------- */
  function closePops(except) {
    $$('.pop').forEach(function (p) { if (p !== except) p.hidden = true; });
  }
  $$('[data-pop]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var p = document.getElementById(b.getAttribute('data-pop'));
      if (!p) return;
      var show = p.hidden;
      closePops(p);
      p.hidden = !show;
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.pop')) closePops(null);
    if (!e.target.closest('.dd')) $$('.dd.is-open').forEach(function (d) { d.classList.remove('is-open'); });
    if (!e.target.closest('.ctx') && !e.target.closest('.tile')) hideCtx();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closePops(null); hideCtx(); $$('.dd.is-open').forEach(function (d) { d.classList.remove('is-open'); }); }
  });

  /* ---------- dropdowns ---------- */
  /* remember = keep the pick for this tab until the site is closed (sessionStorage, see savedPick) */
  /* a menu entry's own name (inventory groups also carry their item count in span.dd-n) */
  function liName(li) { var n = $('.dd-name', li); return (n || li).textContent; }
  function dropdown(id, onChange, remember) {
    var dd = document.getElementById(id);
    if (!dd) return;
    $('.dd-btn', dd).addEventListener('click', function (e) {
      e.stopPropagation();
      var open = dd.classList.contains('is-open');
      $$('.dd.is-open').forEach(function (d) { d.classList.remove('is-open'); });
      dd.classList.toggle('is-open', !open);
    });
    $$('.dd-menu li', dd).forEach(function (li) {
      li.addEventListener('click', function () {
        $$('.dd-menu li', dd).forEach(function (x) { x.classList.remove('is-active'); });
        li.classList.add('is-active');
        $('.dd-label', dd).textContent = liName(li);
        dd.classList.remove('is-open');
        if (remember) try { sessionStorage.setItem('dd_' + id, li.getAttribute('data-v')); } catch (e) { /* private mode */ }
        onChange(li.getAttribute('data-v'));
      });
    });
  }

  /* the sort a player picked stays on every page load (other page, refresh, loadout tab) until the site is closed -
     sessionStorage of this tab. Returns the saved value when that menu still has it (and shows it in the menu), else
     def. */
  function savedPick(id, def) {
    var dd = document.getElementById(id), v = null;
    if (!dd) return def;
    try { v = sessionStorage.getItem('dd_' + id); } catch (e) { /* private mode */ }
    var li = v ? $$('.dd-menu li', dd).filter(function (x) { return x.getAttribute('data-v') === v; })[0] : null;
    if (!li) return def;
    $$('.dd-menu li', dd).forEach(function (x) { x.classList.toggle('is-active', x === li); });
    $('.dd-label', dd).textContent = liName(li);
    return v;
  }

  /* ---------- page data ---------- */
  var dataEl = document.getElementById('page-data');
  var D = dataEl ? JSON.parse(dataEl.textContent) : null;
  /* a page without page-data (home, activity, cases ...) is still signed in: the layout puts the csrf on <body>, so the
     drop window and the home Discord / friend code buttons can post() there too */
  var BODY_CSRF = document.body.getAttribute('data-csrf') || '';
  function me() { return D || (BODY_CSRF ? { signedIn: true, csrf: BODY_CSRF } : null); }
  var NOD = {};   // sticker / patch names of a window opened on such a page (the drop window: its own kits)
  var invHooks = [];        // pages that redraw when the inventory comes back from the site
  var BUY_MAX = 1000;       // most cases in one buy = Econ::BUY_MAX

  function rc(r) { return (D && D.grades && D.grades[r]) || '#b0c3d9'; }
  /* USD with cents, a debt is shown as $0.00 (UCO: negative balance = debt, shown 0) */
  function money(v) {
    v = Math.max(0, +v || 0);
    return '$' + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function cents(c) { return money(c / 100); }
  /* unix time -> "15/01/2027 23:59" on this browser's clock */
  function dayTime(t) {
    var d = new Date(t * 1000), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function setWallet(v) {
    if (v == null) return;
    if (D) D.balance = v;
    var w = $('#wallet');
    if (!w) return;
    w.textContent = money(v);
    w.classList.toggle('is-debt', v < 0);
    var full = !!(D && D.balanceMax && v >= D.balanceMax);   // the wallet is full: the most a player can have
    if (full !== w.classList.contains('is-full')) {
      w.classList.toggle('is-full', full);
      w.setAttribute('data-tip', full ? L('Your wallet is full ({max}) - money over that is lost, spend some', { max: money(D.balanceMax) })
        : L('Your balance - click to enter a coupon'));
    }
  }
  /* on the game server or not - the bar on top and the dot next to the avatar follow it */
  function setOnline(on) {
    if (!me()) return;
    if (D) D.online = !!on;
    var dot = $('.tb-me .rail-dot');
    if (dot) dot.classList.toggle('is-on', !!on);
    var bar = $('#offline-bar');
    if (bar) bar.hidden = !!on;
  }
  /* the trade icon's dot: 1 = a trade offer the player answered !yes in the game (red, look at it now),
     2 = an offer waiting for an answer (yellow), 0 = none */
  function setTradeDot(n) {
    var b = $('.tb-btn[href="/trade"]');
    if (!b) return;
    var d = $('.tb-dot', b);
    if (!n) { if (d) d.remove(); return; }
    if (!d) { d = document.createElement('i'); d.className = 'tb-dot'; b.appendChild(d); }
    d.classList.toggle('is-yes', n === 1);
  }
  /* the Inventory icon's dot: the player's items changed since the last look at the Inventory page. The server decides
     (/act/state invdot); never on the player's own open Inventory page (that page tells the server it was seen). */
  var OWN_INV = !!(D && D.items && !D.readOnly && document.getElementById('inv-grid'));
  function setInvDot(on) {
    var b = $('.tb-btn[href="/inventory"]');
    if (!b) return;
    var d = $('.tb-dot', b);
    if (!on || OWN_INV) { if (d) d.remove(); return; }
    if (!d) { d = document.createElement('i'); d.className = 'tb-dot is-inv'; b.appendChild(d); }
  }
  function mergeKits(k) {
    var o = D || NOD;
    o.kits = o.kits && !Array.isArray(o.kits) ? o.kits : {};
    Object.keys(k || {}).forEach(function (x) { o.kits[x] = k[x]; });
  }
  function useInventory(res) {
    if (!D || !res || !res.items || D.readOnly) return;   // admin panel: HIS inventory stays on screen
    D.items = res.items;
    D.slots = res.slots;
    if (res.chg) D.chg = res.chg;
    mergeKits(res.kits);
    invHooks.forEach(function (f) { f(); });
  }
  /* the steam://connect link itself, not /play: the Steam overlay browser does not follow a redirect to steam:// */
  var PLAY = esc((D && D.play) || '/play');
  var ERRORS = {
    offline: L('You are not on the server. <a href="{url}">Join it</a> first - looking works without it.', { url: PLAY }),
    money: L('Not enough money.'),
    gone: L('That item is not in your inventory any more.'),
    care_gone: L('That Care Package was already claimed.'),
    on_market: L('That item is on the market - take it off first.'),
    in_trade: L('That item is in a trade right now.'),
    not_fit: L('That item does not fit there.'),
    no_case: L('Unknown case.'),
    too_fast: L('Slow down a little.'),
    buying_off: L('Buying cases is turned off - open the ones you own.'),
    terminal_busy: L('You already have an unsealed terminal - buy its item or decline its offer first.'),
    no_offer: L('That terminal offer is gone.'),
    offer_changed: L('That offer changed in another window - open the terminal again.'),
    terminal_open: L('A terminal is not opened like a case - unseal it and the Arms Dealer offers you items one by one.'),
    empty: L('Nothing can come out of that case.'),
    full: L('Your inventory is full.'),
    no_tag: L('Only weapons and knives get a name tag.'),
    tag_fixed: L('That name tag can not be changed.'),
    no_places: L('That item has no sticker places.'),
    souvenir_stk: L('A souvenir keeps its tournament stickers - nothing can be put on it or taken off.'),
    place_used: L('That place already has something on it.'),
    place_empty: L('That place is empty.'),
    scrape_back: L('A scraped sticker can not be made new again.'),
    scrape_bad: L('Scraped: a whole number from 0 to 99.'),
    no_charm: L('A charm hangs only on a gun or the Zeus x27, never on a knife.'),
    bad: L('That did not work - reload the page.'),
    swap_bad: L('StatTrak™ Swap needs two StatTrak™ items of the same weapon.'),
    tu_bad: L('Those items can not go into one contract: same grade, all StatTrak™ or none.'),
    tu_count: L('Wrong number of items for a contract.'),
    price: L('That price is not allowed.'),
    not_marketable: L('That item can not be sold on the market.'),
    listing_gone: L('That listing is gone - somebody was faster.'),
    own: L('That is your own listing.'),
    price_changed: L('The price changed - look again.'),
    db: L('The site can not reach its database - try again in a moment.'),
    not_tradable: L('That item can not be traded.'),
    trade_off: L('Trading is turned off on this server.'),
    trade_target: L('Pick another player.'),
    trade_target_gone: L('That player is not on your server any more.'),
    trade_busy: L('You have a trade offer open already.'),
    trade_invite_pending: L('Somebody else invited that player - wait until he answers.'),
    trade_gone: L('That trade or invite is over.'),
    trade_partner_gone: L('The other player left the server - the trade ended.'),
    trade_locked: L('You are Ready - your offer is locked.'),
    trade_changed: L('The other offer just changed - look at it again.'),
    trade_empty: L('Pick at least one item.'),
    trade_target_busy: L('That player has another trade offer open - try again in a moment.'),
    trade_his_gone: L('One of his items is not his any more - pick again.'),
    trade_his_changed: L('One of his items changed just now (stickers, charm or name tag) - look again.'),
    trade_his_locked: L('One of his items is on the market, in a storage unit or in a trade - pick again.'),
    trade_private: L('That player\'s inventory is private - he gets no trade offers.'),
    ref_off: L('Invite codes are turned off.'),
    ref_code: L('There is no such code - check it.'),
    ref_self: L('You can not use your own code or the code of a player you invited.'),
    ref_done: L('You already used a friend\'s code.'),
    ref_discord: L('You were already invited with a friend\'s Discord link - one invite per player (website or Discord).'),
    dc_code: L('That code is wrong or older than 10 minutes - make a new one.'),
    dc_code_side: L('That is your own website code - it goes into Discord (/verify CODE). Here goes the code Discord gave you.'),
    dc_same: L('You are already linked.'),
    dc_linked: L('Your Discord is already linked.'),
    dc_acc_taken: L('Your game account is already linked to another Discord account.'),
    dc_dc_taken: L('That Discord account is already linked to another game account.'),
    dc_token: L('That does not look like a Discord bot token (Developer Portal -> your app -> Bot -> Reset Token).'),
    dc_id: L('Server / channel = the number Discord shows with "Copy ID" (or empty = automatic).'),
    skey_form: L('That does not look like a Steam Web API key (32 letters and numbers).'),
    skey_bad: L('Steam refused that key - check it on steamcommunity.com/dev/apikey.'),
    skey_steam: L('Steam did not answer - try again in a minute.'),
    skey_save: L('The key could not be saved on the server.'),
    skey_config: L('The key is in config.php - change it there.'),
    ref_newer: L('That player is newer here than you - only a player who was here before you can invite you.'),
    privacy_admin: L('An admin made your inventory private - you can not change it.'),
    trade_admin_lock: L('An admin locked your inventory for trading - the market and everything else still work.'),
    trade_said_yes: L('He said !yes and is looking at your offer - you can not take it back now.'),
    trade_say_yes: L('Say !yes in the game (or press Look at it) first.'),
    trade_no_cash: L('Money can not be traded on this server.'),
    cash_bad: L('That is not an amount of money.'),
    gifts_off: L('Gifts are turned off on this server.'),
    gift_pool: L('No skins can be gifted right now.'),
    gift_match: L('The server has not started its match yet - try again in a minute.'),
    gift_sent: L('You already sent a gift this match.'),
    gift_nobody: L('Nobody could get a gift - you paid nothing.'),
    what: L('Unknown action - reload the page.'),
    admin: L('Your rank can not do this.'),
    adm_gone: L('That item is not in his inventory any more.'),
    adm_no_wear: L('That item has no float / pattern.'),
    adm_wear_bad: L('Float: a number from 0 to 1, like 0.041169.'),
    adm_seed_bad: L('Pattern: a whole number from 0 to 1000.'),
    adm_no_st: L('That item can not be StatTrak\u2122.'),
    adm_st_souvenir: L('A Souvenir item can not be StatTrak\u2122.'),
    adm_tag_bad: L('That text can not be a name tag.'),
    adm_nothing: L('Nothing to change.'),
    adm_casket_full: L('That Storage Unit has items in it - it can not be deleted.'),
    nobody: L('Nobody knows that player.'),
    adm_who_n: L('How many players: 1 or more.'),
    adm_who_none: L('Nobody got it: that player is not on the server any more (or nobody is).'),
    adm_who_team: L('Nobody plays in T or CT right now - nobody got it.'),
    in_storage: L('That item is in a Storage Unit - take it out first.'),
    casket_name: L('Give the Storage Unit a name first.'),
    casket_in: L('A Storage Unit can not go into a Storage Unit.'),
    casket_not_empty: L('Take everything out of the Storage Unit first.'),
    no_slab: L('Only a sticker can be sealed in a Sticker Slab.'),
    cpn_code: L('There is no such coupon - check the code.'),
    cpn_over: L('That coupon has ended.'),
    cpn_done: L('You already used that coupon.'),
    cpn_full: L('That coupon is used up - nobody else can use it.'),
    cpn_range: L('Random: the second amount must be bigger than the first.'),
    cpn_time: L('Pick when it starts and ends: the end after the start and in the future, at most 3 years.'),
    cpn_gone: L('That coupon is over already.'),
    slow: L('Too fast - wait a few seconds and try again.')
  };
  function errorText(res) {
    var i = res.info || {};
    switch (res.error) {
      case 'money': return L('Not enough money: you need {need}, you have {have}.', { need: money(i.need), have: money(i.have) });
      case 'ref_old': return L('A friend\'s code works only in your first {h} hours here.', { h: i.h | 0 });
      case 'price': return L('Price between {min} and {max}.', { min: cents(i.min), max: cents(i.max) });
      case 'tu_count': return L('A contract needs exactly {n} items.', { n: i.need | 0 });
      case 'care_pick': return L('Pick {n} items.', { n: i.n | 0 });
      case 'casket_full': return L('A Storage Unit holds {max} items - there is room for {room} more.', { max: i.max | 0, room: i.room | 0 });
      case 'trade_wait': return L('He said no - you can ask him again in {n} min.', { n: Math.ceil((i.secs | 0) / 60) });
      case 'trade_full': return L('At most {n} items on each side.', { n: i.max | 0 });
      case 'trade_look': return L('The other offer just changed - look at it again.');
      case 'gift_players': return L('Gifts need {need} players on a team on your server - now there are {have}.', { need: i.need | 0, have: i.have | 0 });
      case 'gift_match_full': return L('No more gifts this match (at most {n}).', { n: i.max | 0 });
      case 'money_bad': return L('Money from $0.00 to {max}.', { max: money(i.max) });
      case 'cpn_soon': return L('That coupon starts on {date}.', { date: dayTime(i.t | 0) });
      case 'cpn_wait': return L('Too many wrong codes - try again in {n} s.', { n: i.secs | 0 });
      case 'cpn_money': return L('Money from $0.01 to {max}.', { max: money(i.max) });
      case 'cpn_pct': return L('Growth: a percent above 0, at most {max}%.', { max: i.max | 0 });
      case 'cpn_uses': return L('Players: 0 (no limit) up to {max}.', { max: i.max | 0 });
      case 'group_url': return L('That is not a Steam group link (https://steamcommunity.com/groups/...).');
      case 'group_pay': return L('Money every match from $0.00 to {max}.', { max: money(i.max) });
      case 'ntv_long': return L('Too long: the name text at most {name} letters, the clan tag at most {tag}.', { name: i.name | 0, tag: i.tag | 0 });
      case 'rank_many': return L('At most {n} ranks.', { n: i.max | 0 });
      case 'rank_key': return L('Pick a rank in every row (another one: #group or @permission).');
      case 'rank_x': return L('Multiplier: a number above 1, at most {max} (for example 1.5).', { max: i.max | 0 });
      case 'own_id': return L('That is not a Steam ID (7656119..., STEAM_1:0:... or the link of his Steam profile).');
      case 'own_time': return L('How long: a whole number, at most {n} days.', { n: i.max | 0 });
      case 'own_many': return L('At most {n} players at once.', { n: i.max | 0 });
      case 'rank_twice': return L('The same rank is in the list twice.');
      case 'dc_hook': return L('That is not a Discord webhook link (https://discord.com/api/webhooks/...).');
      case 'dc_min': return L('The minimum for case openings is a number of dollars (0 = every opening).');
      case 'dc_avatar': return L('The bot picture must be a https:// link (or empty).');
      case 'dc_save': return L('The settings file could not be written on the server.');
      case 'dc_nohook': return L('Save a webhook link first.');
      case 'dc_nopics': return L('The picture list (app/data/netpics.php) is missing on the server.');
    }
    return ERRORS[res.error] || esc(L('That did not work ({why}).', { why: res.error }));
  }
  function signInFirst() {
    toast(L('<a href="{url}">Sign in through Steam</a> first.', { url: '/login?back=' + encodeURIComponent(location.pathname) }), true);
  }
  /* POST JSON to /act/...; the answer always carries balance + online (+ inventory for item actions).
     ok -> resolve(res); refused -> toast + resolve(null) */
  function post(url, body, anyPage) {   // anyPage: admin money also on a look-only inventory
    var M = me();
    if (!M || !M.signedIn) { signInFirst(); return Promise.resolve(null); }
    if (M.readOnly && !anyPage) { toast(L('Look only - nothing can be changed in somebody else\'s inventory.'), true); return Promise.resolve(null); }
    return fetch(url, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF': M.csrf },
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.json().catch(function () { return { ok: false, error: 'http' + r.status }; }); })
      .then(function (res) {
        if (res.balance !== undefined && res.balance !== null) setWallet(res.balance);
        if (res.online !== undefined) setOnline(res.online);
        useInventory(res);
        if (!res.ok) {
          if (res.error === 'signin' || res.error === 'csrf') {
            toast(L('Your session ended. <a href="{url}">Sign in again</a>.', { url: '/login?back=' + encodeURIComponent(location.pathname) }), true);
          } else {
            toast(errorText(res), true);
          }
          return null;
        }
        return res;
      }).catch(function () { toast(L('The site did not answer - try again.'), true); return null; });
  }

  /* ---------- modal ---------- */
  var modalEl = $('#modal');
  function closeModal() { v3hide(); if (modalEl) { modalEl.hidden = true; modalEl.innerHTML = ''; } }
  function openModal(html, cls) {
    v3hide();
    if (!modalEl) return null;
    modalEl.innerHTML = '<div class="modal-box' + (cls ? ' ' + cls : '') + '" role="dialog" aria-modal="true">' +
      '<button type="button" class="modal-x" aria-label="' + esc(L('Close')) + '">&times;</button>' + html + '</div>';
    modalEl.hidden = false;
    $('.modal-x', modalEl).addEventListener('click', closeModal);
    $$('[data-close]', modalEl).forEach(function (b) { b.addEventListener('click', closeModal); });
    return $('.modal-box', modalEl);
  }
  /* right click on an item tile = left click (its menu / window), on every page */
  document.addEventListener('contextmenu', function (e) {
    e.preventDefault();   // the browser's own right-click menu never shows anywhere on the site
    var t = e.target.closest && e.target.closest('.tile:not(.is-static)');
    if (!t) return;
    if (D && D.readOnly && D.viewOf && t.closest('#inv-grid')) {   // admin panel, a player's inventory: the admin menu
      var av = byUid(+t.getAttribute('data-id'));
      if (av) adminCtx(av, e.clientX, e.clientY);
      return;
    }
    e.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: e.clientX, clientY: e.clientY }));
  });
  // a picture dragged while clicking (fast clicks move the mouse a bit) became a browser drag and ate the click;
  // the site has no drag and drop, so nothing drags (pictures, links, names - everything)
  document.addEventListener('dragstart', function (e) { e.preventDefault(); });
  /* middle-click autoscroll of the inner lists: the page itself never scrolls (body overflow hidden), so the
     browser's own autoscroll shows its icon but has nothing to move. Click = sticky until the next click,
     hold + drag = until the button is let go. */
  (function () {
    var box = null, y0 = 0, dy = 0, moved = false, raf = 0, mark = null;
    function scroller(el) {
      for (; el && el !== document.body; el = el.parentElement) {
        var o = getComputedStyle(el).overflowY;
        if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight) return el;
      }
      return null;
    }
    function mv(e) { dy = e.clientY - y0; if (Math.abs(dy) > 6) moved = true; }
    function stop() {
      box = null;
      cancelAnimationFrame(raf);
      if (mark) mark.hidden = true;
      document.removeEventListener('mousemove', mv);
    }
    function tick() {
      if (!box) return;
      var a = Math.abs(dy) - 12;   // dead zone around the starting point
      if (a > 0) box.scrollTop += (dy > 0 ? 1 : -1) * Math.min(60, a * a / 1500 + a / 12);
      raf = requestAnimationFrame(tick);
    }
    // like the browser's own autoscroll, the click that ends it only ends it - it opens nothing
    var eat = false;
    ['click', 'auxclick', 'contextmenu'].forEach(function (t) {
      window.addEventListener(t, function (e) { if (eat) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    });
    window.addEventListener('mouseup', function () { if (eat) setTimeout(function () { eat = false; }); }, true);
    document.addEventListener('mousedown', function (e) {
      if (box) { e.preventDefault(); stop(); eat = true; return; }
      if (e.button !== 1 || e.target.closest('a, input, textarea, select')) return;
      var s = scroller(e.target);
      if (!s) return;
      e.preventDefault();
      box = s; y0 = e.clientY; dy = 0; moved = false;
      if (!mark) { mark = document.createElement('div'); mark.className = 'autoscroll-mark'; document.body.appendChild(mark); }
      var z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;   // same page zoom as showCtx
      mark.style.left = e.clientX / z + 'px';
      mark.style.top = e.clientY / z + 'px';
      mark.hidden = false;
      document.addEventListener('mousemove', mv);
      raf = requestAnimationFrame(tick);
    });
    document.addEventListener('mouseup', function (e) { if (box && e.button === 1 && moved) stop(); });
    document.addEventListener('keydown', function (e) { if (box && e.key === 'Escape') stop(); });
    document.addEventListener('wheel', function () { if (box) stop(); }, { passive: true });
    window.addEventListener('blur', stop);
  })();
  if (modalEl) {
    modalEl.addEventListener('click', function (e) { if (e.target === modalEl) closeModal(); });
    // Enter in a field of a window (sell price, how many, name tag ...) = its green button
    modalEl.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.defaultPrevented || e.isComposing || e.target.tagName !== 'INPUT') return;
      var go = $('.modal-btns .btn-green:not(:disabled)', modalEl);
      if (!go) return;
      e.preventDefault();
      go.click();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modalEl.hidden) closeModal(); });
  }

  /* ---------- items ---------- */
  function hasST(v) { return v.st >= 0 && (v.t === T.SKIN || v.t === T.MUSIC); }
  /* souvenir: "Souvenir " + yellow name like the game, never StatTrak */
  function displayName(v) { return (v.sv ? 'Souvenir ' : (hasST(v) ? 'StatTrak™ ' : '')) + v.name; }
  function nameCls(v) { return v.sv ? ' tile-sv' : (hasST(v) ? ' tile-st' : ''); }
  function fullName(v) { return displayName(v) + (v.sub ? ' | ' + v.sub : ''); }
  function byUid(uid) {
    if (!D || !D.items) return null;
    for (var i = 0; i < D.items.length; i++) if (D.items[i].uid === uid) return D.items[i];
    return null;
  }
  function kitOf(v, kit) { return ((D || NOD).kits || {})[(v.t === T.AGENT ? 'p' : 's') + kit] || { name: '#' + kit, img: '' }; }
  function placesUsed(v) {
    var n = 0;
    (v.stk || []).forEach(function (s) { if (s[0] >= 0) n++; });
    return n;
  }
  /* 3D icons: a painted gun / knife picture is swapped for its own render - this item's pattern and float - once it
     comes into view (window.Gun3D = an optional renderer, not part of this package: without it CS2's icon stays). Made-up skins keep the Rare Special
     Item picture */
  /* wait: ms the picture stays hidden while its icon is still being drawn (result windows: no 2D picture first that
     changes to the 3D one a second later) */
  function g3dAttr(v, wait) {
    return window.Gun3D && v.t === T.SKIN && v.def && v.k && !v.madeup ? ' data-g3d="' + esc([v.def, v.k, v.wear, v.seed].join('|')) + '"' +
      (wait ? ' data-g3d-wait="' + wait + '"' : '') : '';
  }
  /* draw the icon of an item that is about to be shown (case result: while the reel spins), so the window has it at once */
  function g3dWarm(v) {
    if (!g3dAttr(v)) return;
    var a = [v.def, v.k, v.wear, v.seed].join('|').split('|');   // same strings as the data-g3d path = same cache key
    window.Gun3D.icon({ def: a[0], k: a[1], wear: a[2], seed: a[3] });
  }
  /* with html.g3d-on a painted picture stays HIDDEN until its 3D icon is there (kept icons come from the cache in a few
     ms); the 2D picture is shown only when the icon has to be drawn first (first visit), there is none, or after 0.4 s
     at the latest */
  function iconsInit() {
    if (!window.Gun3D || !window.IntersectionObserver || !window.MutationObserver) return;
    document.documentElement.classList.add('g3d-on');
    function show(img) { img.setAttribute('data-g3d-ok', ''); }
    function item(img) { var a = img.getAttribute('data-g3d').split('|'); return { def: a[0], k: a[1], wear: a[2], seed: a[3] }; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var img = e.target, it = item(img), wait = +img.getAttribute('data-g3d-wait') || 400;
        var t = setTimeout(function () { show(img); }, wait);
        io.unobserve(img);
        it.onDraw = function () { if (wait <= 400) show(img); };   // result windows: no 2D while it is drawn
        window.Gun3D.icon(it).then(function (u) {
          clearTimeout(t);
          if (!u) { show(img); return; }
          img.addEventListener('load', function () { show(img); }, { once: true });
          img.addEventListener('error', function () { show(img); }, { once: true });
          img.src = u;
        });
      });
    }, { rootMargin: '300px' });
    function seen(i) {
      if (i.__g3d) return;
      i.__g3d = 1;
      var u = window.Gun3D.iconNow && window.Gun3D.iconNow(item(i));
      if (u) {   // this page drew it already: at once, no waiting - shown when the new picture is in (never a 2D frame)
        i.addEventListener('load', function () { show(i); }, { once: true });
        i.addEventListener('error', function () { show(i); }, { once: true });
        i.src = u;
        return;
      }
      if (u === null) { show(i); return; }      // no icon for it
      io.observe(i);
    }
    function scan(n) { if (n.matches('img[data-g3d]')) seen(n); else $$('img[data-g3d]', n).forEach(seen); }
    scan(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) scan(n); }); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  function tileHtml(v, opts) {
    opts = opts || {};
    var dots = '';
    (opts.dots || v.eq || []).forEach(function (s) { dots += '<span class="dot dot-' + s + '" title="' + esc(L('Equipped: {side}', { side: L(SIDE_NAME[s]) })) + '"></span>'; });   // i18n-var
    var sub = toolSub(v) || (v.sub ? esc(v.sub) : (v.tag ? '“' + esc(v.tag) + '”' : (v.label || '')));
    var stk = '';
    (v.stk || []).forEach(function (s) {
      if (s[0] < 0) return;
      var k = kitOf(v, s[0]);
      if (k.img) stk += '<img src="' + esc(k.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">';
    });
    return '<div class="tile' + (opts.sel ? ' is-sel' : '') + (opts.off ? ' is-off' : '') + '" data-id="' + esc(opts.id != null ? opts.id : v.uid) + '"' +
      (v.tag ? ' title="“' + esc(v.tag) + '”"' : '') + ' style="animation-delay:' + (opts.delay || 0) + 'ms">' +
      '<div class="tile-pic" style="--rc:' + esc(rc(v.r)) + '">' +
      '<img src="' + esc(v.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer"' + g3dAttr(v, opts.wait) + '>' +
      (v.slab ? '<img class="tile-slab" src="' + esc(v.slab) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '') +
      (dots ? '<div class="dots">' + dots + '</div>' : '') +
      (stk ? '<div class="tile-stk">' + stk + '</div>' : '') +
      (v.locked && !opts.nolock ? '<span class="tag-listed">' + (v.locked === 1 ? L('On market') : (v.locked === 3 ? L('In storage') : L('In trade'))) + '</span>' : '') +
      (opts.price != null ? '<span class="tag-price">' + cents(opts.price) + '</span>' : '') +
      (opts.count ? '<span class="case-owned">' + opts.count + '</span>' : '') +
      '</div>' +
      '<div class="tile-name' + nameCls(v) + '">' + esc(displayName(v)) + '</div>' +
      (sub ? '<div class="tile-skin">' + sub + '</div>' : '') +
      '</div>';
  }
  /* picture + name + quality / wear / float / pattern / StatTrak / name tag / stickers / value */
  /* draws a list of tiles but KEEPS every tile that did not change: only the first drawing fades in, later only new
     tiles appear. htmls = one html string per child (tileHtml without delay, group headers ...). */
  function paintGrid(el, htmls) {
    if (!el.__painted) {
      el.__painted = true;
      el.innerHTML = htmls.map(function (h, i) { return h.replace('animation-delay:0ms', 'animation-delay:' + Math.min(i, 30) * 12 + 'ms'); }).join('');
      Array.prototype.forEach.call(el.children, function (n, i) { n.__h = htmls[i]; });
      return;
    }
    var pool = {}, tmp = document.createElement('div');
    Array.prototype.forEach.call(el.children, function (n) { (pool[n.__h] = pool[n.__h] || []).push(n); });
    htmls.forEach(function (h, i) {
      var n = pool[h] && pool[h].shift();
      if (n) n.style.animation = 'none';
      else { tmp.innerHTML = h; n = tmp.firstElementChild; if (!n) return; n.__h = h; }
      var at = el.children[i];
      if (at !== n) el.insertBefore(n, at || null);
    });
    while (el.children.length > htmls.length) el.removeChild(el.lastElementChild);
  }
  function detailHtml(v, extra, wait) {
    var rows = '';
    var row = function (k, val) { rows += '<div class="dt-row"><span>' + k + '</span><b>' + val + '</b></div>'; };
    if (v.label) row(L('Quality'), '<i style="color:' + esc(rc(v.r)) + '">' + esc(v.label) + '</i>');
    if (v.sv) row(L('Souvenir'), '<i class="tile-sv">' + esc(v.svname || L('Tournament')) + '</i>');
    if (v.grade) {
      row(L('Exterior'), esc(v.grade));
      row(L('Float'), (+v.wear).toFixed(6));
      row(L('Pattern'), String(v.seed));
    }
    if (hasST(v)) row('StatTrak™', v.t === T.MUSIC ? L('{n} MVPs', { n: String(v.st) }) : LN(v.st, '1 kill', '{n} kills'));
    if (v.tag) row(L('Name tag'), '“' + esc(v.tag) + '”' + (v.tagfixed ? ' <i class="muted">' + L('(fixed)') + '</i>' : ''));
    if (v.places) {
      var s = '';
      v.stk.forEach(function (x, i) {
        if (x[0] < 0) return;
        var k = kitOf(v, x[0]);
        s += '<span class="dt-stk" title="' + esc(k.name + ' - ' + (v.places[i] || L('place {n}', { n: i + 1 }))) + '">' +
          (k.img ? '<img src="' + esc(k.img) + '" alt="" referrerpolicy="no-referrer">' : '') + '</span>';
      });
      if (s) row(v.t === T.AGENT ? L('Patches') : L('Stickers'), s);
    }
    if (v.tool === 'casket') row(L('Storage Unit'), (v.tag ? '“' + esc(v.tag) + '” &middot; ' : L('No name yet') + ' &middot; ') + L('{n} / {max} items', { n: v.inside | 0, max: 1000 }));
    if (v.tool === 'detach_pack') row(L('Charges left'), String(v.charges | 0));
    if (v.value != null) row(L('Value'), money(v.value));
    return '<div class="dt"><div class="dt-pic" style="--rc:' + esc(rc(v.r)) + '"><img src="' + esc(v.img) + '" alt="" referrerpolicy="no-referrer"' + g3dAttr(v, wait) + '>' +
      (v.slab ? '<img class="dt-slab" src="' + esc(v.slab) + '" alt="" referrerpolicy="no-referrer">' : '') + '</div>' +
      '<div class="dt-name' + nameCls(v) + '">' + esc(displayName(v)) + '</div>' +
      (v.sub ? '<div class="dt-skin">' + esc(v.sub) + '</div>' : '') +
      '<div class="dt-rows">' + rows + (extra || '') + '</div></div>';
  }

  /* ---------- item actions ---------- */
  function sideList(sides) { return sides.map(function (s) { return SIDE_SHORT[s]; }).join(' + '); }
  function equip(v, side, done, fail) {
    post('/act/equip', { uid: v.uid, side: side }).then(function (res) {
      if (!res) { if (fail) fail(); return; }
      toast(L('Equipped <b>{name}</b> &middot; {sides}. In game from your next spawn.', { name: esc(displayName(v)), sides: sideList(res.sides || []) }));
      if (done) done(res);
    });
  }
  function unequip(v, side, done) {
    post('/act/unequip', { uid: v.uid, side: side }).then(function (res) {
      if (!res) return;
      toast(L('Taken off.'));
      if (done) done();
    });
  }
  /* a new item (case result, trade up result) can be worn from the same window; a sticker goes on a weapon, a patch on
     an agent */
  function gotRows(v) {
    if (!v || v.locked) return [];
    // Equip T + Equip CT side by side, "both teams" under them
    var h = '', sides = v.sides || [], rows = [];
    sides.forEach(function (sd) {
      h += '<button type="button" class="btn btn-ghost btn-eqr" data-eqr="' + sd + '"><span class="dot dot-' + sd + '"></span>' + L('Equip') + ' &middot; ' + SIDE_SHORT[sd] + '</button>';
    });
    if (v.t === T.STICKER) h += '<button type="button" class="btn btn-green btn-eqr" data-put="1">' + L('Place on a weapon') + '</button>';
    if (v.t === T.PATCH) h += '<button type="button" class="btn btn-green btn-eqr" data-put="1">' + L('Place on an agent') + '</button>';
    // a charm (from a case): hang it on a gun from here too
    if (v.t === T.KEYCHAIN) h += '<button type="button" class="btn btn-green btn-eqr" data-hang="1">' + L('Attach to a weapon') + '</button>';
    if (h) rows.push(h);
    if (sides.length === 2) rows.push('<button type="button" class="btn btn-green btn-eqr btn-eqboth" data-eqr="both"><span class="dot dot-t"></span><span class="dot dot-ct"></span>' + L('Equip for both teams') + '</button>');
    return rows;
  }
  function gotHook(box, v) {
    var worn = [];
    function mark() {
      $$('[data-eqr]', box).forEach(function (x) {
        var sd = x.getAttribute('data-eqr');
        var on = sd === 'both' ? worn.indexOf('t') >= 0 && worn.indexOf('ct') >= 0 : worn.indexOf(sd) >= 0;
        x.disabled = on;
        x.classList.toggle('is-done', on);
        if (on && sd !== 'both') x.lastChild.textContent = L('Equipped') + ' · ' + SIDE_SHORT[sd];
        if (on && sd === 'both') x.lastChild.textContent = L('Equipped for both teams');
      });
    }
    $$('[data-eqr]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-eqr]', box).forEach(function (x) { x.disabled = true; });
        equip(v, b.getAttribute('data-eqr'), function (res) {
          (res.sides || []).forEach(function (sd) { if (worn.indexOf(sd) < 0) worn.push(sd); });
          mark();
        }, mark);
      });
    });
    var put = $('[data-put]', box);
    if (put) put.addEventListener('click', function () { placeOn(v.uid); });
    var hang = $('[data-hang]', box);
    if (hang) hang.addEventListener('click', function () {
      withInv(v.uid, function () {
        var c = byUid(v.uid);
        if (!c || c.locked) { toast(ERRORS.gone, true); return; }
        charmModal(null, c);
      });
    });
  }
  var ICO_MARKET = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2.5 3.5h2.6c.5 0 .9.3 1 .8l.4 1.7h14.1c.7 0 1.1.6 1 1.2l-1.5 6.4c-.1.5-.5.8-1 .8H8.3l.4 1.6h10.6v1.8H7.9c-.5 0-.9-.3-1-.8L4.3 5.3H2.5z"/><circle cx="9.3" cy="20" r="1.5" fill="currentColor"/><circle cx="17.3" cy="20" r="1.5" fill="currentColor"/></svg>';
  var ICO_STICKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 3.5h13a2 2 0 0 1 2 2V14l-6.5 6.5H5.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M20.5 14H16a2 2 0 0 0-2 2v4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="9.2" cy="9.4" r="1.2" fill="currentColor"/><circle cx="14.8" cy="9.4" r="1.2" fill="currentColor"/><path d="M8.4 12.9c1.9 1.7 5.3 1.7 7.2 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  var ICO_PATCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l7.6 3v6.1c0 4.4-3.1 7.7-7.6 9.3-4.5-1.6-7.6-4.9-7.6-9.3V5.8z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 5.6l5 2v4.3c0 3-2 5.3-5 6.6-3-1.3-5-3.6-5-6.6V7.6z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="1.6 1.4"/><path d="M12 8.6l1.1 2.2 2.4.3-1.8 1.6.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z" fill="currentColor"/></svg>';
  var ICO_TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.5h15M9.5 6.5v-2h5v2M6.5 6.5l1 13.1a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4l1-13.1M10 10.5v6.5M14 10.5v6.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICO_TRADEUP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 2.8h8l4.3 4.3v12.6a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 19.7V4.3a1.5 1.5 0 0 1 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M14.3 2.8v4.5h4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 18v-7.5m-3.2 3.2L12 10.5l3.2 3.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* the bottom of a result window: one centred column - equip rows, a line, the window's own buttons (mid), all the same
     width; under them the icons (place on a weapon / agent, Trade Up, market, delete last) in one centred row.
     noTu = no Trade Up icon (the Trade Up result has its own "New contract"). */
  function resFoot(v, mid, noTu) {
    var ok = v && !v.locked, agent = v && v.t === T.AGENT;
    function ico(on, act, title, svg) {
      if (!on) return '';
      return '<button type="button" class="res-ico' + (act === 'del' ? ' res-ico-del' : '') + '" data-res="' + act +
        '" title="' + esc(title) + '" aria-label="' + esc(title) + '">' + svg + '</button>';
    }
    var h = '<div class="res-foot">';
    gotRows(v).forEach(function (r) { h += '<div class="res-row">' + r + '</div>'; });
    h += '<div class="res-row res-main">' + mid + '</div>';
    var icos = ico(ok && v.places && v.places.length && !v.sv, 'stk', agent ? L('Patches - put them on it now') : L('Stickers - put them on it now'), agent ? ICO_PATCH : ICO_STICKER) +
      ico(ok && v.tu && !noTu, 'tu', L('Trade Up Contract - this item goes in first'), ICO_TRADEUP) +
      ico(ok, 'sell', L('Sell on the market'), ICO_MARKET) +
      ico(ok, 'del', L('Delete'), ICO_TRASH);
    if (icos) h += '<div class="res-icos">' + icos + '</div>';
    return h + '</div>';
  }
  function resLastHook(box, v) {
    var sell = $('[data-res="sell"]', box), stk = $('[data-res="stk"]', box), del = $('[data-res="del"]', box), tu = $('[data-res="tu"]', box);
    if (sell) sell.addEventListener('click', function () { sellModal(v); });
    if (stk) stk.addEventListener('click', function () { withInv(v.uid, function () { stickersModal(v.uid); }); });
    if (del) del.addEventListener('click', function () { deleteModal(v); });
    if (tu) tu.addEventListener('click', function () { location.href = '/tradeup#add-' + v.uid; });
  }
  /* the case page has no inventory loaded: fetch it once, then go on */
  function withInv(uid, fn) {
    if (byUid(uid)) { fn(); return; }
    fetch('/act/state', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
      if (!res.ok) { toast(errorText(res), true); return; }
      useInventory(res);
      fn();
    }).catch(function () { toast(L('The site did not answer - try again.'), true); });
  }
  function placeOn(uid) {
    withInv(uid, function () {
      var v = byUid(uid);
      if (!v || v.locked) { toast(ERRORS.gone, true); return; }
      placeModal(v);
    });
  }
  /* pick the gun (sticker) / agent (patch), then the place in the sticker editor; worn ones first, full ones grey */
  function placeModal(v) {
    var patch = v.t === T.PATCH;
    var list = D.items.filter(function (x) {
      return x.places && x.places.length && !x.locked && !x.sv && (patch ? x.t === T.AGENT : x.t === T.SKIN);
    });
    list.sort(function (a, b) { return (b.eq.length > 0) - (a.eq.length > 0) || b.acq - a.acq || b.uid - a.uid; });
    var h = '<h3 class="res-head">' + esc(displayName(v)) + ' &middot; ' + (patch ? L('pick an agent') : L('pick a weapon')) + '</h3>';
    if (!list.length) {
      h += '<p class="muted center">' + (patch ? L('You have no agent with patch places. They come from cases on the <a href="{url}">Cases</a> page.', { url: '/cases' })
        : L('You have no weapon with sticker places. They come from cases on the <a href="{url}">Cases</a> page.', { url: '/cases' })) + '</p>';
    } else {
      h += '<div class="grid grid-pick">';
      list.forEach(function (x, i) { h += tileHtml(x, { delay: Math.min(i, 30) * 10, off: placesUsed(x) >= x.places.length }); });
      h += '</div><p class="muted">' + L('Equipped ones are first. Grey ones have no free place. Then you pick the place.') + '</p>';
    }
    h += '<div class="modal-btns"><button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div>';
    var box = openModal(h, 'modal-wide');
    if (!box) return;
    $$('.tile', box).forEach(function (t) {
      if (t.classList.contains('is-off')) return;
      t.addEventListener('click', function () { stickersModal(+t.getAttribute('data-id'), v.uid); });
    });
  }
  /* CS2 charm: gun given -> pick one of your charms; charm given -> pick a gun with no charm.
     The charm leaves the inventory while it hangs on the gun; "Take the charm off" brings it back. */
  function charmModal(gun, charm) {
    var list = D.items.filter(function (x) {
      if (x.locked) return false;
      return gun ? x.t === T.KEYCHAIN : (x.ch && !x.charm);
    });
    list.sort(function (a, b) { return (b.eq.length > 0) - (a.eq.length > 0) || b.acq - a.acq || b.uid - a.uid; });
    var h = '<h3 class="res-head">' + esc(displayName(gun || charm)) + ' &middot; ' + (gun ? L('pick a charm') : L('pick a weapon')) + '</h3>';
    if (!list.length) {
      h += '<p class="muted center">' + (gun ? L('You have no charms. They come from charm capsules on the <a href="{url}">Cases</a> page.', { url: '/cases' })
        : L('You have no gun without a charm. Guns come from cases on the <a href="{url}">Cases</a> page.', { url: '/cases' })) + '</p>';
    } else {
      h += '<div class="grid grid-pick">';
      list.forEach(function (x, i) { h += tileHtml(x, { delay: Math.min(i, 30) * 10 }); });
      h += '</div><p class="muted">' + (gun ? '' : L('Equipped ones are first.') + ' ') + L('Taking the charm off later uses a Charm Detachment (Store &rsaquo; Tools).') + '</p>';
    }
    h += '<div class="modal-btns"><button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div>';
    var box = openModal(h, 'modal-wide');
    if (!box) return;
    $$('.tile', box).forEach(function (t) {
      t.addEventListener('click', function () {
        var id = +t.getAttribute('data-id');
        post('/act/charm', { what: 'apply', uid: gun ? gun.uid : id, charm: gun ? id : charm.uid }).then(function (res) {
          if (!res) return;
          closeModal();
          toast(L('The charm is on.'));
        });
      });
    });
  }
  /* ---------- CS2 3D inspect = ChainSkins cs2-3d-viewer embed (MIT, https://3d.chainskins.net) ----------
     Guns, knives, Zeus and gloves go as a CS2 inspect link made here (defindex, paint, float, pattern, StatTrak,
     name tag, stickers, charm); agents with their patches, charms and patches on their own.
     Pins, coins and medals = the picture only.
     Anything it can not show (a sticker on its own, music kits, graffiti, cases, an item it does not know) keeps its
     picture. */
  /* our own copy of the viewer at /3d; the hosted ChainSkins embed (with its badge) when ours does not start on this
     visit */
  var CS3D_THEIRS = 'https://3d.chainskins.net';
  var cs3dOwn = (function () { try { return sessionStorage.getItem('uco3dTheirs2') !== '1'; } catch (e) { return true; } })();
  function cs3dOrigin() { return cs3dOwn ? location.origin : CS3D_THEIRS; }
  function cs3dPage() { return cs3dOwn ? location.origin + '/3d' : CS3D_THEIRS + '/embed'; }
  var KUKRI_KIT = { 1478: 5, 1479: 12, 1480: 42, 1481: 43, 1482: 44, 1483: 77 };
  var CRC = null;
  function crc32(bytes) {
    if (!CRC) {
      CRC = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        CRC[n] = c >>> 0;
      }
    }
    var x = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) x = CRC[(x ^ bytes[i]) & 0xFF] ^ (x >>> 8);
    return (x ^ 0xFFFFFFFF) >>> 0;
  }
  /* protobuf CEconItemPreviewDataBlock (CS2 cstrike15_gcmessages) */
  function pbVarint(out, n) {
    n = n >>> 0;
    while (n > 127) { out.push((n & 127) | 128); n >>>= 7; }
    out.push(n);
  }
  function pbFloat(out, f) {
    var d = new DataView(new ArrayBuffer(4));
    d.setFloat32(0, f, true);
    for (var i = 0; i < 4; i++) out.push(d.getUint8(i));
  }
  function floatBits(f) {
    var d = new DataView(new ArrayBuffer(4));
    d.setFloat32(0, f, true);
    return d.getUint32(0, true);
  }
  /* Sticker: 1 slot, 2 sticker_id, 3 wear, 5 rotation, 7/8/9 offset x/y/z, 10 pattern (CS2 free place: in the viewer
     x / y move the sticker from its place's own spot, 0.1 = about a tenth of an M4) */
  function pbSticker(fields) {
    var b = [];
    b.push(1 << 3); pbVarint(b, fields.slot || 0);
    b.push(2 << 3); pbVarint(b, fields.id);
    if (fields.wear) { b.push((3 << 3) | 5); pbFloat(b, fields.wear); }
    if (fields.rot) { b.push((5 << 3) | 5); pbFloat(b, fields.rot); }
    (fields.off || []).forEach(function (f, i) { b.push(((7 + i) << 3) | 5); pbFloat(b, +f || 0); });
    if (fields.pattern) { b.push(10 << 3); pbVarint(b, fields.pattern); }
    if (fields.wrapped) { b.push(12 << 3); pbVarint(b, fields.wrapped); }   // Sticker Slab: the sticker sealed in charm 37
    return b;
  }
  function inspectHex(v) {
    var b = [];
    function u(f, n) { if (n) { pbVarint(b, f << 3); pbVarint(b, n); } }
    function msg(f, m) { pbVarint(b, (f << 3) | 2); pbVarint(b, m.length); b.push.apply(b, m); }
    u(3, v.def);
    /* the Kukri's CS2 copies of six old finishes (1478-1483): the viewer knows them by the old kit */
    u(4, v.def === 526 && KUKRI_KIT[v.paint] ? KUKRI_KIT[v.paint] : v.paint);
    u(5, Math.max(1, Math.min(7, v.r || 1)));
    u(6, v.st >= 0 ? 9 : (v.sv ? 12 : (v.cat === 'knives' || v.t === T.GLOVE ? 3 : 4)));
    u(7, floatBits(+v.wear || 0));
    u(8, v.seed || 0);
    if (v.st >= 0) { pbVarint(b, 9 << 3); pbVarint(b, 0); u(10, v.st); }
    if (v.tag) {
      var t = Array.prototype.slice.call(new TextEncoder().encode(v.tag));
      pbVarint(b, (11 << 3) | 2); pbVarint(b, t.length); b.push.apply(b, t);
    }
    (v.stk || []).forEach(function (s, i) {
      if (s && s[0] >= 0) msg(12, pbSticker({ slot: i, id: s[0], wear: +s[1] || 0, rot: +s[2] || 0,
        off: (+s[3] || +s[4]) ? [+s[3] || 0, +s[4] || 0] : null }));
    });
    if (v.charm && /^\d+$/.test(v.charm.k)) msg(20, pbSticker({ slot: 0, id: +v.charm.k, pattern: v.charm.seed, off: v.charm.pos || null }));
    else if (v.charm && v.charm.wrapped) msg(20, pbSticker({ slot: 0, id: 37, pattern: v.charm.seed, off: v.charm.pos || null, wrapped: v.charm.wrapped }));
    return pbHex(b);
  }
  function pbHex(b) {
    var all = [0].concat(b);   // key byte 0 = not encrypted
    var crc = crc32(all);
    var sum = (((crc & 0xFFFF) ^ (b.length * crc)) >>> 0);
    all.push((sum >>> 24) & 255, (sum >>> 16) & 255, (sum >>> 8) & 255, sum & 255);
    return all.map(function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('').toUpperCase();
  }
  /* a Sticker Slab on its own = the game's keychain item (def 1355) holding charm 37 with the sticker (field 12) */
  function slabHex(v) {
    var b = [], m = pbSticker({ slot: 0, id: 37, pattern: v.seed || 0, wrapped: v.wrapped });
    pbVarint(b, 3 << 3); pbVarint(b, 1355);
    pbVarint(b, (20 << 3) | 2); pbVarint(b, m.length); b.push.apply(b, m);
    return pbHex(b);
  }
  /* the gloves worn on a side */
  function glovesOn(side) {
    var u = ((D && D.slots || {})[side] || {})[SLOT.gloves];
    var g = typeof u === 'number' ? byUid(u) : null;
    return g && g.gk ? g : null;
  }
  /* the embed's address for an item, '' = no 3D. Paint 0 = a vanilla knife: the viewer does not support them -> never
     asked, the picture stays */
  function cs3dSrc(v) {
    var q = null;
    if ((v.t === T.SKIN || v.t === T.GLOVE) && v.def && v.paint > 0) q = 'inspect=' + inspectHex(v);
    else if (v.t === T.AGENT && v.code) {
      q = 'character=' + encodeURIComponent(v.code);
      var p = (v.stk || []).map(function (s) { return s && s[0] >= 0 ? String(s[0]) : ''; }).join(',');
      if (/\d/.test(p)) q += '&agent_patches=' + encodeURIComponent(p);
      var gl = glovesOn(v.team);
      if (gl) q += '&loadout_gloves=' + encodeURIComponent(gl.gk) + '&loadout_gloves_float=' + (+gl.wear || 0) + '&loadout_gloves_seed=' + (gl.seed || 1);
    } else if (v.t === T.KEYCHAIN && v.wrapped) q = 'inspect=' + slabHex(v);
    else if (v.t === T.KEYCHAIN && v.code) q = 'charm=' + encodeURIComponent(v.code) + (v.seed ? '&charm_pattern=' + v.seed : '');
    else if (v.t === T.PATCH) q = 'patch=' + encodeURIComponent(v.k);
    return q === null ? '' : cs3dPage() + '?' + q + '&map=' + (v.t === T.SKIN || v.t === T.GLOVE ? 'de_mirage' : 'studio');
  }
  /* the same item as a message to a viewer that is already running (cs3d:load), with its map */
  function cs3dMsg(v) {
    var gun = v.t === T.SKIN || v.t === T.GLOVE, m = null;
    if (gun && v.def && v.paint > 0) m = { target: { inspect: 'steam://run/730//+csgo_econ_action_preview%20' + inspectHex(v) } };
    else if (v.t === T.AGENT && v.code) {
      var p = (v.stk || []).map(function (s) { return s && s[0] >= 0 ? String(s[0]) : ''; }).join(',');
      m = { target: { character: v.code }, options: /\d/.test(p) ? { agent_patches: p } : {} };
      var gl = glovesOn(v.team);
      if (gl) { m.options.loadout_gloves = gl.gk; m.options.loadout_gloves_float = +gl.wear || 0; m.options.loadout_gloves_seed = gl.seed || 1; }
    } else if (v.t === T.KEYCHAIN && v.wrapped) m = { target: { inspect: 'steam://run/730//+csgo_econ_action_preview%20' + slabHex(v) } };
    else if (v.t === T.KEYCHAIN && v.code) m = { target: { charm: v.code }, options: v.seed ? { charm_pattern: v.seed } : {} };
    else if (v.t === T.PATCH) m = { target: { patch: String(v.k) } };
    if (m) m.map = gun ? 'de_mirage' : 'studio';
    return m;
  }
  function cs3dOk(v) { return !(v.madeup && !(v.def && v.paint)) && cs3dSrc(v) !== ''; }

  /* ONE 3D viewer for the whole page: started once and kept (hidden) between inspects, so only the item itself loads
     (measured: the viewer start + map cost 0.5-2.5 s, every item 3-5 s from the ChainSkins asset server). An item starts
     loading only on Inspect (see v3load). While it loads, the inspect window shows the item's picture + "Loading 3D";
     the viewer is put over that place only when it says the item is loaded; on an error the picture stays.
     Our copy (/3d) draws no chainskins.net mark; the hosted embed always does (see their README). */
  var V3 = null;
  function v3make(src, key, map, phase) {
    var host = document.createElement('div');
    host.className = 'cs3d-host is-off';
    var f = document.createElement('iframe');
    f.className = 'cs3d';
    f.src = src;
    f.allow = 'fullscreen';
    f.title = L('3D inspect - drag to turn, scroll to zoom');
    f.setAttribute('referrerpolicy', 'no-referrer');
    host.appendChild(f);
    document.body.appendChild(host);
    V3 = { host: host, f: f, key: key, map: map, ready: false, phase: phase, failed: '', want: null, slot: null, raf: 0, at: '',
      own: cs3dOwn, okOnce: false, lastItem: null, bootT: 0, live: false, base: '', slots: null, sid: 0,
      askBase: '', slotsCb: null };
    // our copy must say "ready" within 12 s, else the hosted embed takes over (an old copy after a ChainSkins change, ...)
    if (V3.own) V3.bootT = setTimeout(function () { if (V3 && V3.own && !V3.ready) v3fallback('no start in 12 s'); }, 12000);
  }
  /* our copy failed: the hosted embed from now on (this visit), with the item that was loading, in the same place */
  function v3fallback(why) {
    if (!V3 || !V3.own) return;
    var slot = V3.slot, last = V3.lastItem;
    clearTimeout(V3.bootT);
    clearTimeout(V3.fade);
    if (V3.raf) cancelAnimationFrame(V3.raf);
    V3.host.remove();
    V3 = null;
    cs3dOwn = false;
    try { sessionStorage.setItem('uco3dTheirs2', '1'); } catch (e) { /* private mode */ }
    if (window.console) console.warn('3D: our viewer copy failed (' + why + ') - using 3d.chainskins.net');
    if (!last) return;
    v3load(last);
    if (V3) { V3.slot = slot && slot.isConnected ? slot : null; v3state(); }
  }
  /* the 3D starts ONLY on Inspect, in every browser: the viewer runs inside this page, so loading an item early (the
     mouse resting on a tile, an open item menu, an empty start after the inventory) froze the page for a second or more.
     Never load it early. */
  /* the loading bar, 0-100 %: our viewer copy says how much of the item it has ({type:'cs3d:progress', got, total} =
     bytes downloaded + unpacked); its own start = the first 20 %, painting the item = the last few. The hosted embed
     (fallback) says nothing: a bar by time. It never goes back. */
  var barRaf = 0;
  /* what an item usually weighs, in bytes (measured: guns 32-56 MB, gloves 16, knives 10, the rest 1; an agent 65, but
     it is shown after about 30): the viewer learns its files one after another - before it knows most of them the bar
     must not run ahead and then stand */
  function v3size(v) {
    return (!v ? 1 : v.t === T.SKIN ? (v.cat === 'knives' ? 10 : 42) : v.t === T.AGENT ? 30 : v.t === T.GLOVE ? 16 : 1) * 1e6;
  }
  function v3start() { V3.t0 = V3.barAt = performance.now(); V3.pct = V3.prog = V3.prog0 = 0; V3.b0 = V3.ready && V3.okOnce ? 0 : 20; }
  function v3waitHtml(v) {
    return '<span class="cs3d-wait"><span>' + (v.t === T.SKIN || v.t === T.GLOVE ? L('Loading skin…') : L('Loading 3D…')) +
      ' <b>0%</b></span><span class="cs3d-bar"><i></i></span></span>';
  }
  function v3bar() {
    barRaf = 0;
    var el = V3 && V3.slot && V3.slot.isConnected ? $('.cs3d-wait', V3.slot) : null;
    if (!el) return;
    var now = performance.now(), t = now - V3.t0, dt = Math.min(250, now - V3.barAt), done = V3.phase === 'loaded', to;
    V3.barAt = now;
    if (done) V3.pct = 100;
    else {
      if (V3.own && V3.phase === 'sent') to = V3.b0 * Math.max(V3.prog0, 1 - Math.exp(-t / 2500));
      else if (V3.own) to = Math.max(V3.b0 + (95 - V3.b0) * V3.prog, V3.b0 + 6 * (1 - Math.exp(-t / 3000)));
      else to = 92 * (1 - Math.exp(-t / 4000));
      if (to > V3.pct) V3.pct += (to - V3.pct) * (1 - Math.exp(-dt / 160));
      if (V3.prog > 0.97) V3.pct = Math.min(99, V3.pct + dt / 250);
    }
    var n = String(Math.floor(V3.pct));
    if (el.getAttribute('data-n') !== n) {
      el.setAttribute('data-n', n);
      $('b', el).textContent = n + '%';
      $('i', el).style.transform = 'scaleX(' + n / 100 + ')';
    }
    if (!done) barRaf = requestAnimationFrame(v3bar);
  }
  function v3load(v) {
    var key = cs3dSrc(v);
    if (!key) return;
    var base = v3base(v);
    if (!V3) {
      v3make(key, key, (cs3dMsg(v) || {}).map, 'sent');
      v3start();
      V3.lastItem = v;
      V3.base = base;
      return;
    }
    V3.lastItem = v;
    if (V3.key === key && V3.failed !== key) return;
    // the same gun with other stickers (place, move, turn) = only its stickers change in our viewer copy, the gun is not
    // loaded again
    if (base && V3.live && V3.ready && V3.phase === 'loaded' && V3.base === base && V3.failed !== V3.key) {
      V3.key = key;
      v3stk(v);
      return;
    }
    // the same gun is still loading and only its stickers changed (admin Add item, sticker page): no new full load -
    // the newest stickers go on when it says loaded (cs3d:loaded -> v3stk(V3.lastItem))
    if (base && V3.live && V3.ready && (V3.phase === 'sent' || V3.phase === 'loading') && V3.base === base && !V3.failed) {
      V3.key = key;
      return;
    }
    V3.key = key;
    V3.base = base;
    V3.slots = null;
    V3.failed = '';
    V3.phase = 'sent';
    v3start();
    if (!V3.ready) {   // not started yet: start it with this item (its first item would else show for a moment)
      V3.f.src = key;
      V3.map = (cs3dMsg(v) || {}).map;
    } else {   // running: the item goes as a message
      V3.want = cs3dMsg(v);
      v3send();
    }
    v3state();
  }
  /* a gun's look without its stickers ('' = not a gun): two looks with the same base differ only in stickers */
  function v3base(v) { return v.t === T.SKIN && v.def && v.paint > 0 ? cs3dSrc(Object.assign({}, v, { stk: [] })) : ''; }
  /* our viewer copy: put these stickers on the shown gun; it answers with the model's sticker places (cs3d:stickers) */
  function v3stk(v) {
    var list = [];
    (v.stk || []).forEach(function (s, i) {
      if (s && s[0] >= 0) list.push({ kit: s[0], slot: i, wear: +s[1] || 0, rot: +s[2] || 0, x: +s[3] || 0, y: +s[4] || 0 });
    });
    V3.askBase = V3.base;
    V3.f.contentWindow.postMessage({ type: 'cs3d:stickers', id: ++V3.sid, list: list }, cs3dOrigin());
  }
  /* CS2 5th sticker: many gun models (AK-47, AWP, Glock, C4 ...) have only 4 sticker spots - a sticker on a place past
     them sits on the last spot (the viewer, like the game) and covers it. Such a place gets a free spot: the middle of
     the widest gap between two spots of one row, else next to the row's end; as the offset from the last spot.
     null = the place has its own spot (or the spots are not known yet). */
  function freeSpot(v, place) {
    var sl = V3 && V3.slots && V3.base === v3base(v) ? V3.slots : null;
    if (!sl || !sl.length || place < sl.length) return null;
    var last = sl[sl.length - 1], pts = sl.slice().sort(function (a, b) { return a[0] - b[0]; }), best = null, gap = 0.12;
    for (var i = 1; i < pts.length; i++) {
      var g = pts[i][0] - pts[i - 1][0];
      if (g >= gap && Math.abs(pts[i][1] - pts[i - 1][1]) < 0.06) { gap = g; best = [(pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2]; }
    }
    if (!best) { var z = pts[pts.length - 1]; best = z[0] + 0.09 <= 0.45 ? [z[0] + 0.09, z[1]] : [pts[0][0] - 0.09, pts[0][1]]; }
    var r4 = function (f) { return Math.round(Math.max(-0.4, Math.min(0.4, f)) * 10000) / 10000; };
    return { x: r4(best[0] - last[0]), y: r4(best[1] - last[1]), rot: 0 };
  }
  function v3send() {
    var m = V3.want;
    V3.want = null;
    if (!m) return;
    var w = V3.f.contentWindow;
    if (m.map !== V3.map) { w.postMessage({ type: 'cs3d:setMap', map: m.map }, cs3dOrigin()); V3.map = m.map; }
    w.postMessage({ type: 'cs3d:load', target: m.target, options: m.options || {} }, cs3dOrigin());
  }
  window.addEventListener('message', function (e) {
    if (!V3 || e.origin !== cs3dOrigin() || e.source !== V3.f.contentWindow || !e.data) return;
    var t = e.data.type;
    if (t === 'cs3d:ready') { V3.ready = true; V3.live = !!e.data.uco; clearTimeout(V3.bootT); v3send(); }
    else if (t === 'cs3d:loading') { if (V3.phase === 'sent') { V3.phase = 'loading'; V3.prog = 0; } }
    else if (t === 'cs3d:progress') {
      var got = +e.data.got || 0, all = +e.data.total || 1, size = v3size(V3.lastItem);
      if (V3.phase === 'loading') V3.prog = Math.max(V3.prog, Math.min(1, got / (all > size * 0.6 && !(V3.lastItem && V3.lastItem.t === T.AGENT) ? all : size)));
      else if (V3.phase === 'sent') V3.prog0 = Math.min(1, got / all);   // the viewer's own lists, before the item
    }
    else if (t === 'cs3d:loaded') {   // an older item's "loaded" is not ours
      V3.okOnce = true;
      if (V3.phase === 'loading') { V3.phase = 'loaded'; v3state(); if (V3.live && V3.base && V3.lastItem) v3stk(V3.lastItem); }
    }
    else if (t === 'cs3d:stickers') {   // the shown gun model's sticker spots
      if (e.data.id !== V3.sid || V3.askBase !== V3.base) return;
      V3.slots = Array.isArray(e.data.slots) ? e.data.slots : [];
      if (V3.slotsCb) V3.slotsCb();
    }
    // only a broken copy moves to the hosted embed (it has the chainskins.net mark); an item the viewer does not know is
    // the same there (same item lists) -> its picture
    else if (t === 'cs3d:error' && V3.own && !V3.okOnce && !/supported yet|^Unknown |no skin with paint kit|has no charm/.test(String(e.data.message || ''))) v3fallback('error: ' + String(e.data.message || '').slice(0, 80));   // ours never showed anything
    else if (t === 'cs3d:error') { V3.failed = V3.key; V3.phase = 'failed'; v3state(); }
    else if (t === 'cs3d:key' && e.data.key === 'Escape' && modalEl && !modalEl.hidden) closeModal();
  });
  /* a live place (sticker / patch / charm windows) keeps the viewer shown while the item's next look loads */
  function v3on(slot) {
    return !!slot && slot.isConnected && (V3.phase === 'loaded' ||
      (V3.phase !== 'failed' && slot.classList.contains('is-live') && slot.classList.contains('was-ready')));
  }
  /* the inspect window's place for the 3D: show the viewer there when it is loaded, else the picture + Loading 3D */
  function v3state() {
    if (!V3) return;
    var slot = V3.slot && V3.slot.isConnected ? V3.slot : null;
    if (slot && V3.failed === V3.key) {   // the viewer can not show it: back to the plain picture
      var pic = slot.nextElementSibling, add = slot.closest('.add-form');
      if (add) add.classList.remove('has-3d');   // the admin's Add item hides the tile's picture while it has a 3D
      slot.remove();
      if (pic) pic.hidden = false;
      slot = V3.slot = null;
    }
    if (slot && V3.phase === 'loaded') slot.classList.add('was-ready');
    var on = v3on(slot);
    if (slot) {
      slot.classList.toggle('is-ready', on);
      if (slot._stat) slot._stat.textContent = on && V3.phase !== 'loaded' ? L('Updating the 3D…') + ' ' : '';
    }
    if (slot && !barRaf) v3bar();
    if (on && !V3.raf) v3place();
    if (!on) { V3.host.classList.add('is-off'); V3.at = ''; }
  }
  /* big screens zoom the page (site.css html zoom). Chrome 128+ gives getBoundingClientRect in screen pixels and then
     multiplies a fixed element's left / width by the zoom again; the Steam browser (older Chromium) does not -> measured,
     not guessed */
  var v3k = 0;
  function v3zoom() {
    if (!v3k) {
      var p = document.createElement('div');
      p.style.cssText = 'position:fixed;left:0;top:0;width:100px;height:1px;visibility:hidden;pointer-events:none';
      document.body.appendChild(p);
      v3k = p.getBoundingClientRect().width / 100 || 1;
      p.remove();
    }
    return v3k;
  }
  window.addEventListener('resize', function () { v3k = 0; if (V3) V3.at = ''; });
  /* the viewer is fixed on the page, put over the window's place every frame (moving an iframe in the page would
     restart it); clipped to the window when the window scrolls */
  function v3place() {
    V3.raf = 0;
    var slot = V3.slot;
    if (!v3on(slot)) { V3.host.classList.add('is-off'); V3.at = ''; return; }
    var r = slot.getBoundingClientRect(), bx = slot.closest('.modal-box'), b = bx ? bx.getBoundingClientRect() : r, k = v3zoom();
    var at = [r.left, r.top, r.width, r.height, Math.max(0, b.top - r.top), Math.max(0, r.right - b.right),
      Math.max(0, r.bottom - b.bottom), Math.max(0, b.left - r.left)].map(function (x) { return Math.round(x / k); }).join(',');
    if (at !== V3.at) {
      var a = at.split(','), st = V3.host.style;
      st.left = a[0] + 'px'; st.top = a[1] + 'px'; st.width = a[2] + 'px'; st.height = a[3] + 'px';
      st.clipPath = 'inset(' + a[4] + 'px ' + a[5] + 'px ' + a[6] + 'px ' + a[7] + 'px round 10px)';
      if (V3.host.classList.contains('is-off')) {
        // the viewer draws nothing while parked: show it see-through for a moment, then fade in (no black frame)
        V3.host.classList.add('is-fade');
        clearTimeout(V3.fade);
        V3.fade = setTimeout(function () { V3.host.classList.remove('is-fade'); }, 450);
      }
      V3.at = at;
      V3.host.classList.remove('is-off');
    }
    V3.raf = requestAnimationFrame(v3place);
  }
  function v3hide() {
    if (!V3) return;
    V3.slot = null;
    v3state();
  }
  function inspectModal(v) {
    var ok = cs3dOk(v);
    var box = openModal(detailHtml(v) + '<div class="modal-btns"><button type="button" class="btn btn-ghost" data-close>' + L('Close') + '</button></div>',
      'modal-item' + (ok ? ' modal-inspect' : ''));
    if (!box || !ok) return;
    var pic = $('.dt-pic', box);
    if (!pic) return;
    var slot = document.createElement('div');
    slot.className = 'cs3d cs3d-slot';
    slot.style.setProperty('--rc', rc(v.r));
    slot.innerHTML = '<img src="' + esc(v.img) + '" alt="" referrerpolicy="no-referrer">' + v3waitHtml(v);
    pic.hidden = true;
    pic.parentNode.insertBefore(slot, pic);
    v3load(v);
    V3.slot = slot;
    v3state();
  }
  /* the stickers / patches on an item, for the 3D view: [{kit, img, wear} | null] per place */
  function stickersOn(v) {
    return (v.places || []).map(function (p, i) {
      var s = (v.stk || [])[i];
      return s && s[0] >= 0 ? { kit: s[0], img: kitOf(v, s[0]).img, wear: +s[1] || 0 } : null;
    });
  }

  /* sell: price with the fee (market: whole cents, fee floored min 1 cent, seller keeps >= 1 cent) */
  function payout(c) {
    var fee = D.market.fee;
    if (fee <= 0 || c <= 1) return c;
    var f = Math.floor(c * fee + 0.0001);
    f = Math.max(1, Math.min(c - 1, f));
    return c - f;
  }
  function parseCents(s) {
    s = String(s == null ? '' : s).replace(/[\s$]/g, '');   // the same rules as Money::parse: $1,234.56 = thousands
    if (/^\d{1,3}(,\d{3})+(\.\d{0,2})?$/.test(s)) s = s.replace(/,/g, '');
    var m = /^(\d{1,9})(?:[.,](\d{0,2}))?$/.exec(s);
    if (!m) return -1;
    return (+m[1]) * 100 + (m[2] ? +(m[2] + '0').slice(0, 2) : 0);
  }
  function sellModal(v, done) {
    var start = Math.max(D.market.min, Math.round((v.value || 0) * 100));
    var box = openModal(detailHtml(v) +
      '<div class="mk-form"><label>' + L('Price buyers pay') + ' <span class="money-in">$<input type="text" inputmode="decimal" id="sell-price" value="' + (start / 100).toFixed(2) + '" maxlength="12"></span></label>' +
      '<div class="mk-calc" id="sell-calc"></div>' +
      '<p class="muted">' + L('A listed item is taken off your loadout for good (also when you take it back). You get the money at once when it sells, even when you are offline.') + '</p>' +
      '<div class="modal-btns"><button type="button" class="btn btn-green" id="sell-go">' + L('List on the market') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div></div>', 'modal-item');
    if (!box) return;
    var inp = $('#sell-price', box), calc = $('#sell-calc', box), go = $('#sell-go', box);
    function upd() {
      var c = parseCents(inp.value);
      var ok = c >= D.market.min && c <= D.market.max;
      go.disabled = !ok;
      calc.innerHTML = ok ? L('Market fee {fee} &middot; you receive <b>{get}</b>', { fee: cents(c - payout(c)), get: cents(payout(c)) })
        : '<span class="err">' + L('Price between {min} and {max}.', { min: cents(D.market.min), max: cents(D.market.max) }) + '</span>';
    }
    inp.addEventListener('input', upd);
    upd();
    inp.focus(); inp.select();
    go.addEventListener('click', function () {
      var c = parseCents(inp.value);
      go.disabled = true;
      post('/act/market/list', { uid: v.uid, price: (c / 100).toFixed(2) }).then(function (res) {
        if (!res) { go.disabled = false; return; }
        closeModal();
        toast(L('Listed <b>{name}</b> for {money}.', { name: esc(displayName(v)), money: cents(c) }));
        if (done) done(res);
      });
    });
  }
  function deleteModal(v, done) {
    var box = openModal(detailHtml(v) + '<p class="warn">' + L('Delete this item for good? You get nothing back and it can not be undone.') + '</p>' +
      '<div class="modal-btns"><button type="button" class="btn btn-red" id="del-go">' + L('Delete') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Keep it') + '</button></div>', 'modal-item');
    if (!box) return;
    $('#del-go', box).addEventListener('click', function () {
      this.disabled = true;
      post('/act/delete', { uid: v.uid }).then(function (res) {
        if (!res) return;
        closeModal();
        toast(L('Deleted.'));
        if (done) done();
      });
    });
  }
  /* name tag: letters, digits, single spaces, max 20; a new tag costs, removing is free */
  function cleanTag(s) { return s.replace(/[^A-Za-z0-9 ]/g, '').replace(/ {2,}/g, ' ').replace(/^ +/, '').slice(0, 20); }
  function nameTagModal(v) {
    var box = openModal(detailHtml(v) +
      '<div class="mk-form"><label>' + L('Name tag') + ' <input type="text" id="tag-in" maxlength="20" placeholder="' + esc(L('Letters, digits and spaces')) + '" value="' + esc(v.tag) + '"></label>' +
      '<div class="mk-calc">' + L('A new name:') + ' ' + toolNote('tag') + ' ' + L('Removing it is free. It stays on the item when you sell it.') + '</div>' +
      '<div class="modal-btns"><button type="button" class="btn btn-green" id="tag-go">' + L('Put the name tag on') + '</button>' +
      (v.tag ? '<button type="button" class="btn btn-ghost" id="tag-off">' + L('Remove') + '</button>' : '') +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div></div>', 'modal-item');
    if (!box) return;
    var inp = $('#tag-in', box), go = $('#tag-go', box);
    function upd() {
      var c = cleanTag(inp.value);
      if (c !== inp.value) inp.value = c;
      go.disabled = c.trim() === '' || c.trim() === v.tag;
    }
    inp.addEventListener('input', upd);
    upd();
    inp.focus();
    function send(text) {
      go.disabled = true;
      post('/act/nametag', { uid: v.uid, text: text }).then(function (res) {
        if (!res) { upd(); return; }
        closeModal();
        toast(res.tag ? L('Name tag “{tag}” is on', { tag: esc(res.tag) }) + paidText('tag', res.price) + '.' : L('Name tag removed.'));
      });
    }
    go.addEventListener('click', function () { send(inp.value.trim()); });
    var off = $('#tag-off', box);
    if (off) off.addEventListener('click', function () { send(''); });
  }
  /* stickers on guns / patches on agents: apply an owned one to an empty place; move, scrape to a %, remove */
  /* where a sticker / patch place is on the item picture, in % of the picture. Guns: the game pictures point the muzzle
     LEFT, so Rear is on the right. Agents: the pictures show head + chest + arms; places you can not see (back, legs)
     sit on the edge. */
  var GUN_X = { 'rear': 74, 'rear middle': 61, 'middle': 52, 'front middle': 45, 'front': 31 };
  var AGENT_AT = {
    'chest': [50, 76], 'chest 2': [55, 88], 'left arm': [81, 72], 'right arm': [22, 74], 'right side': [26, 92],
    'right pocket': [38, 94], 'right leg': [40, 97], 'left leg': [60, 97], 'back': [91, 12], 'back 2': [91, 26]
  };
  /* a place's name in the page language: catalog names are "Slot 1".."Slot 5" (guns) / "Patch 1".."Patch 3" (agents) */
  function pName(p, i) {
    var m = /^(Slot|Patch) (\d+)$/.exec(String(p || ''));
    if (m) return m[1] === 'Slot' ? L('Slot {n}', { n: m[2] }) : L('Patch {n}', { n: m[2] });
    return p ? String(p) : L('Place {n}', { n: i + 1 });
  }
  function placeAt(v, name, i, n) {
    var k = String(name || '').toLowerCase();
    if (v.t === T.AGENT) {
      var a = AGENT_AT[k];
      return a ? { x: a[0], y: a[1], hidden: /back|leg|pocket/.test(k) } : { x: 20 + 60 * (n > 1 ? i / (n - 1) : 0.5), y: 80 };
    }
    var x = GUN_X[k];
    return { x: x != null ? x : 74 - 43 * (n > 1 ? i / (n - 1) : 0.5), y: 40 };
  }
  function placesView(v) {
    if (!v.img) return '';
    var n = v.places.length, h = '<div class="stk-view' + (v.t === T.AGENT ? ' is-agent' : '') + '"><img src="' + esc(v.img) + '" alt="" referrerpolicy="no-referrer">';
    v.places.forEach(function (pname, i) {
      var at = placeAt(v, pname, i, n), used = v.stk[i] && v.stk[i][0] >= 0;
      h += '<span class="stk-mark' + (used ? ' is-used' : '') + (at.hidden ? ' is-hidden' : '') + '" data-m="' + i + '" style="left:' + at.x + '%;top:' + at.y + '%" title="' +
        esc(pName(pname, i)) + '">' + (i + 1) + (at.hidden ? '<i>' + esc(pName(pname, i)) + '</i>' : '') + '</span>';
    });
    return h + '</div><p class="muted center stk-about">' + L('About where each place is - the numbers match the places below.') + '</p>';
  }
  /* the 3D view = the ChainSkins viewer: the gun with its stickers / the agent with its patches and gloves;
     the 2D picture with numbers stays where 3D can not run. put = sticker row to place (preview on the chosen place,
     Apply to confirm, like the game); at = the place to start on; back = what Back opens */
  function stickersModal(uid, put, at, back) {
    var v = byUid(uid);
    if (!v || !v.places) { closeModal(); return; }
    var agent = v.t === T.AGENT;
    var what = agent ? 'patch' : 'sticker';
    var pv = put ? byUid(put) : null;   // placeModal: the sticker / patch to put on it
    if (pv && (pv.locked || pv.t !== (agent ? T.PATCH : T.STICKER))) pv = null;
    var free = function (i) { return !(v.stk[i] && v.stk[i][0] >= 0); };
    var sel = at != null && at >= 0 ? at : -1;
    if (pv && (sel < 0 || !free(sel))) sel = v.places.findIndex(function (p, i) { return free(i); });
    var use3d = cs3dOk(v);
    var worn = (v.eq || []).length > 0;
    // no 360 on the web: the game is the 360 - the loader puts it on the gun / agent live
    var hint = agent
      ? '<div class="stk-hint"><kbd>360</kbd><span>' + (worn ? L('Patches show on your agent in game within a few seconds.')
        : L('Equip this agent to see the patches on him in game.')) + '</span></div>'
      : '<div class="stk-hint"><kbd>F</kbd><span>' + (worn
        ? L('See it in 360 in game: hold this gun on the server - the sticker is on it within a few seconds - and press <b>F</b>.')
        : L('See it in 360 in game: equip this gun, hold it on the server and press <b>F</b>. Stickers show within a few seconds.')) + '</span></div>';
    if (pv) {
      hint = '<div class="stk-put">' + (pv.img ? '<img src="' + esc(pv.img) + '" alt="" referrerpolicy="no-referrer">' : '') +
        '<span>' + L('Pick a place for <b>{name}</b>', { name: esc(displayName(pv)) }) + '</span></div>' + hint;
    }
    var moveNew = !!pv && use3d && !agent;   // CS2: the new sticker is moved + turned before it is applied
    var view = use3d
      ? v3SlotHtml(v, 'stk-3d') + '<div class="stk-2d" hidden>' + placesView(v) + '</div>' +
        '<p class="muted center stk-about"><span class="v3-stat"></span>' + L('Drag to turn &middot; scroll to zoom') +
        (pv ? ' &middot; ' + (agent ? L('the new patch shows on the place you pick') : L('the new sticker shows on the place you pick')) : '') + '</p>'
      : placesView(v);
    if (moveNew) view += mvHtml({ x: 0, y: 0, rot: 0 });
    var h = '<h3 class="res-head">' + esc(fullName(v)) + '</h3>' + view + hint + '<div class="stk-places">';
    v.places.forEach(function (pname, i) {
      var s = v.stk[i];
      var used = s && s[0] >= 0;
      var k = used ? kitOf(v, s[0]) : null;
      h += '<div class="stk-place' + (used ? ' is-used' : '') + '" data-p="' + i + '"><span class="stk-num">' + (i + 1) + '</span>' +
        '<div class="stk-pic">' + (used && k.img ? '<img src="' + esc(k.img) + '" alt="" referrerpolicy="no-referrer" style="opacity:' + (1 - Math.min(0.9, +s[1] || 0)) + '">' : '<span class="stk-plus">+</span>') + '</div>' +
        '<div class="stk-name">' + esc(used ? k.name : L('Empty')) + '</div>' +
        '<div class="stk-sub muted">' + esc(pName(pname, i)) + (used && !agent ? ' &middot; ' + L('wear {pct}%', { pct: Math.round((+s[1] || 0) * 100) }) +
          (+s[2] || +s[3] || +s[4] ? ' &middot; moved' : '') : '') + '</div>' +
        '<div class="stk-btns">' + (used ? (agent ? '' : '<button type="button" class="btn btn-ghost btn-s" data-a="move">' + L('Move') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-s" data-a="scrape">' + L('Scrape') + '</button>') +   // CS2: move + turn anywhere
          '<button type="button" class="btn btn-red btn-s" data-a="remove">' + L('Remove') + '</button>'
          : (pv ? '<button type="button" class="btn btn-green btn-s" data-a="put">' + L('Put it here') + '</button>'
            : '<button type="button" class="btn btn-green btn-s" data-a="pick">' + (agent ? L('Apply a patch') : L('Apply a sticker')) + '</button>')) + '</div></div>';
    });
    h += '</div><p class="muted">' + (agent ? L('A removed patch is gone for good.') : L('Scrape = you pick how much of the sticker is scraped off and see it in 3D first. It can not be undone. A removed sticker is gone for good.')) + '</p>' +
      '<div class="modal-btns">' + (pv ? '<button type="button" class="btn btn-ghost" id="stk-back">' + L('Back') + '</button>' : '') +
      '<button type="button" class="btn btn-ghost" data-close>' + (pv ? L('Cancel') : L('Done')) + '</button>' +
      (pv && use3d ? '<button type="button" class="btn btn-green" id="stk-apply">' + (agent ? L('Apply patch') : L('Apply sticker')) + '</button>' : '') + '</div>';
    var box = openModal(h, 'modal-stk');
    if (!box) return;
    var slot3 = use3d ? $('.stk-3d', box) : null;
    if (slot3) slot3._stat = $('.v3-stat', box);
    var pos = { x: 0, y: 0, rot: 0 }, posFor = -1, touched = false, tm = 0;
    var mv = moveNew ? mvBind(box, function (p) { pos = p; touched = true; clearTimeout(tm); tm = setTimeout(show, mvWait()); }) : null;
    function show() {
      if (!slot3) return;
      var stk = (v.stk || []).map(function (s) { return s ? s.slice() : s; });
      if (pv && sel >= 0 && free(sel)) stk[sel] = [+pv.k, 0, pos.rot, pos.x, pos.y];
      v3show(slot3, Object.assign({}, v, { stk: stk }));
    }
    // a new place: the new sticker starts on its own spot (or the free spot of a place the gun has none for)
    function startPos(i) {
      if (!mv) return;
      pos = freeSpot(v, i) || { x: 0, y: 0, rot: 0 };
      posFor = i;
      touched = false;
      mv.set(pos);
    }
    // the chosen place: lit card + number; the 3D shows the new sticker / patch there
    function choose(i) {
      sel = i;
      $$('.stk-place', box).forEach(function (e) { e.classList.toggle('is-sel', +e.getAttribute('data-p') === i); });
      var ap = $('#stk-apply', box);
      if (ap) ap.disabled = !(i >= 0 && free(i));
      if (mv) mv.box.hidden = !(i >= 0 && free(i));
      if (posFor !== i) startPos(i);
      show();
    }
    // places past the gun model's own spots (known once the 3D is up): a note on the card
    function freeNotes() {
      if (!box.isConnected || agent) return;
      $$('.stk-place', box).forEach(function (e) {
        var i = +e.getAttribute('data-p'), sp = freeSpot(v, i);
        if (!sp || $('.stk-free', e)) return;
        var s = v.stk[i], used = s && s[0] >= 0, moved = used && (+s[2] || +s[3] || +s[4]);
        e.insertAdjacentHTML('beforeend', '<div class="stk-free">' + (used && !moved
          ? L('This gun has no own spot for place {n} - it covers place {m}. Use Move.', { n: i + 1, m: i })
          : L('Free place: this gun has no own spot here - you pick it.')) + '</div>');
      });
    }
    // pointing at a place lights its number on the picture (and the other way round); 3D: turns to it
    function lit(i, on) {
      $$('[data-m="' + i + '"], .stk-place[data-p="' + i + '"]', box).forEach(function (e) { e.classList.toggle('is-lit', on); });
    }
    $$('.stk-place, .stk-mark', box).forEach(function (e) {
      var i = e.getAttribute('data-p') || e.getAttribute('data-m');
      e.addEventListener('mouseenter', function () { lit(i, true); });
      e.addEventListener('mouseleave', function () { lit(i, false); });
    });
    $$('.stk-place', box).forEach(function (e) {
      e.addEventListener('click', function (ev) { if (!ev.target.closest('button')) choose(+e.getAttribute('data-p')); });
    });
    choose(sel, false);
    freeNotes();
    if (V3) V3.slotsCb = function () {
      if (!box.isConnected) return;
      freeNotes();
      if (mv && !touched && sel >= 0 && free(sel)) { startPos(sel); show(); }
    };
    function apply(place, b) {
      b.disabled = true;
      var q = { what: 'apply', uid: uid, place: place, sticker: pv.uid };
      if (mv && place === posFor) { q.x = pos.x; q.y = pos.y; q.rot = pos.rot; }
      post('/act/sticker', q).then(function (res) {
        if (res) toast(L('Applied.'));
        stickersModal(uid, 0, place);
      });
    }
    $$('[data-a]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var place = +b.closest('.stk-place').getAttribute('data-p');
        var a = b.getAttribute('data-a');
        if (a === 'pick') { pickStickerModal(uid, place); return; }
        if (a === 'move') { stickerMoveModal(uid, place); return; }
        if (a === 'scrape') { stickerScrapeModal(uid, place); return; }
        if (a === 'put') {
          if (slot3 && sel !== place) { choose(place); return; }   // 3D: first see it there, the next click applies
          apply(place, b);
          return;
        }
        if (a === 'remove' && !confirm(L('Remove it for good?'))) return;
        b.disabled = true;
        post('/act/sticker', { what: a, uid: uid, place: place }).then(function () {
          stickersModal(uid, pv ? pv.uid : 0, place, back);
        });
      });
    });
    var ap = $('#stk-apply', box);
    if (ap) ap.addEventListener('click', function () { if (sel >= 0 && free(sel)) apply(sel, ap); });
    var bk = $('#stk-back', box);
    if (bk) bk.addEventListener('click', function () { if (back) back(); else placeModal(pv); });
  }
  /* a 3D place in a window (live: the viewer stays while the next look loads) + the 2D picture if 3D can not run */
  function v3SlotHtml(v, cls) {
    return '<div class="cs3d cs3d-slot is-live ' + cls + '" style="--rc:' + rc(v.r) + '"><img src="' + esc(v.img) +
      '" alt="" referrerpolicy="no-referrer">' + v3waitHtml(v) + '</div>';
  }
  function v3show(slot, look) {
    if (!slot.isConnected) return;
    v3load(look);
    if (!V3) return;
    V3.slot = slot;
    v3state();
  }
  function mvRow(name, label, min, max, step, val) {
    return '<label class="mv-row"><span>' + label + '</span><input type="range" data-mv="' + name + '" min="' + min + '" max="' + max +
      '" step="' + step + '" value="' + val + '"><b data-mvv="' + name + '"></b></label>';
  }
  /* Left / right, Down / up, Turn of a sticker (p = {x, y, rot}; slider up = y down on the gun's sticker map) */
  function mvHtml(p) {
    return '<div class="mv-form">' + mvRow('x', L('Left / right'), -0.4, 0.4, 0.005, p.x) + mvRow('y', L('Down / up'), -0.4, 0.4, 0.005, -p.y) +
      mvRow('rot', L('Turn'), -180, 180, 1, p.rot) + '</div>';
  }
  /* the sliders of mvHtml in box: change(p) on every move; set(p) puts them; box = the sliders' block */
  function mvBind(box, change) {
    var inp = {}, form = $('.mv-form', box);
    $$('[data-mv]', form).forEach(function (e) { inp[e.getAttribute('data-mv')] = e; });
    function val() { return { x: +inp.x.value, y: -inp.y.value, rot: +inp.rot.value }; }
    function labels() {
      $('[data-mvv="x"]', form).textContent = Math.round(inp.x.value * 250);
      $('[data-mvv="y"]', form).textContent = Math.round(inp.y.value * 250);
      $('[data-mvv="rot"]', form).textContent = Math.round(inp.rot.value) + '\u00b0';
    }
    Object.keys(inp).forEach(function (n) { inp[n].addEventListener('input', function () { labels(); change(val()); }); });
    labels();
    return { box: form, val: val, set: function (p) { inp.x.value = p.x; inp.y.value = -p.y; inp.rot.value = p.rot; labels(); } };
  }
  /* live stickers (our viewer copy) follow the sliders at once; a whole new load waits for the slider to rest */
  function mvWait() { return V3 && V3.live ? 30 : 350; }
  /* CS2 free sticker place: move a sticker from its place's own spot and turn it; the 3D shows it, Save keeps it, the
     loader puts it so on the gun in game. Sliders: right = right / up on the gun as the 3D first shows it. */
  function stickerMoveModal(uid, place) {
    var v = byUid(uid);
    var s = v && v.stk ? v.stk[place] : null;
    if (!v || !s || s[0] < 0 || v.t === T.AGENT || !cs3dOk(v)) { if (v) stickersModal(uid, 0, place); return; }
    var k = kitOf(v, s[0]);
    var h = '<h3 class="res-head">' + esc(k.name) + ' &middot; ' + esc(fullName(v)) + '</h3>' +
      v3SlotHtml(v, 'mv-3d') + '<div class="stk-2d" hidden><img class="mv-pic" src="' + esc(v.img) + '" alt="" referrerpolicy="no-referrer"></div>' +
      '<p class="muted center stk-about"><span class="v3-stat"></span>' + L('Drag to turn &middot; scroll to zoom') + '</p>' +
      mvHtml({ x: +s[3] || 0, y: +s[4] || 0, rot: +s[2] || 0 }) +
      '<p class="muted">' + L('Like CS2: the sticker can go anywhere on the gun and be turned. In game it shows so within a few seconds.') + '</p>' +
      '<div class="modal-btns"><button type="button" class="btn btn-ghost" id="mv-reset">' + L('Back to its place') + '</button>' +
      '<button type="button" class="btn btn-ghost" id="mv-back">' + L('Cancel') + '</button><button type="button" class="btn btn-green" id="mv-save">' + L('Save') + '</button></div>';
    var box = openModal(h, 'modal-stk');
    if (!box) return;
    var slot = $('.mv-3d', box);
    slot._stat = $('.v3-stat', box);
    var tm = 0, touched = false;
    var mv = mvBind(box, function () { touched = true; later(); });
    var val = mv.val;
    function look() {
      var p = val(), stk = v.stk.map(function (t) { return t ? t.slice() : t; });
      stk[place] = [s[0], s[1], p.rot, p.x, p.y];
      return Object.assign({}, v, { stk: stk });
    }
    function later() { clearTimeout(tm); tm = setTimeout(function () { v3show(slot, look()); }, mvWait()); }
    // moved / turned before: the sliders start where it is (starting at 0 looks like "not saved"); never moved, on a
    // place the gun model has no spot for: it covers the last spot - start on a free spot
    function home() {
      return +s[2] || +s[3] || +s[4] ? { x: +s[3] || 0, y: +s[4] || 0, rot: +s[2] || 0 } : freeSpot(v, place) || { x: 0, y: 0, rot: 0 };
    }
    mv.set(home());
    v3show(slot, look());
    if (V3) V3.slotsCb = function () { if (box.isConnected && !touched) { mv.set(home()); later(); } };
    $('#mv-reset', box).addEventListener('click', function () { mv.set(freeSpot(v, place) || { x: 0, y: 0, rot: 0 }); touched = true; later(); });
    $('#mv-back', box).addEventListener('click', function () { stickersModal(uid, 0, place); });
    $('#mv-save', box).addEventListener('click', function () {
      var b = this, p = val();
      b.disabled = true;
      post('/act/sticker', { what: 'move', uid: uid, place: place, x: p.x, y: p.y, rot: p.rot }).then(function (res) {
        if (!res) { b.disabled = false; return; }
        toast(L('Saved.'));
        stickersModal(uid, 0, place);
      });
    });
  }
  /* scrape TO a %: no step by step scraping - type the % or pull the slider, the 3D shows it, Save keeps it (never back,
     at most 99) */
  var SCRAPE_MAX = 99;   // = Inv::SCRAPE_MAX
  function stickerScrapeModal(uid, place) {
    var v = byUid(uid);
    var s = v && v.stk ? v.stk[place] : null;
    if (!v || !s || s[0] < 0 || v.t === T.AGENT) { if (v) stickersModal(uid, 0, place); return; }
    var k = kitOf(v, s[0]), from = Math.min(SCRAPE_MAX, Math.round((+s[1] || 0) * 100)), use3d = cs3dOk(v);
    var h = '<h3 class="res-head">' + esc(k.name) + ' &middot; ' + esc(fullName(v)) + '</h3>' +
      (use3d ? v3SlotHtml(v, 'mv-3d') + '<div class="stk-2d" hidden><img class="mv-pic" src="' + esc(v.img) + '" alt="" referrerpolicy="no-referrer"></div>' +
        '<p class="muted center stk-about"><span class="v3-stat"></span>' + L('Drag to turn &middot; scroll to zoom') + '</p>'
        : '<div class="scr-pic"><img src="' + esc(k.img || v.img) + '" alt="" referrerpolicy="no-referrer"></div>') +
      '<div class="mv-form"><label class="mv-row is-scr"><span>' + L('Scraped') + '</span><input type="range" id="scr-r" min="0" max="' + SCRAPE_MAX + '" step="1" value="' + from + '">' +
      '<span class="scr-num"><input type="text" id="scr-n" inputmode="numeric" maxlength="2" autocomplete="off" value="' + from + '"><b>%</b></span></label></div>' +
      '<p class="muted center" id="scr-x"></p>' +
      '<div class="modal-btns"><button type="button" class="btn btn-ghost" id="scr-back">' + L('Cancel') + '</button><button type="button" class="btn btn-green" id="scr-save">' + L('Save') + '</button></div>';
    var box = openModal(h, 'modal-stk');
    if (!box) return;
    var slot = use3d ? $('.mv-3d', box) : null, rg = $('#scr-r', box), num = $('#scr-n', box), save = $('#scr-save', box), tm = 0, pct = from;
    if (slot) slot._stat = $('.v3-stat', box);
    function show() {
      if (!slot) { $('.scr-pic img', box).style.opacity = 1 - Math.min(0.9, pct / 100); return; }
      var stk = v.stk.map(function (t) { return t ? t.slice() : t; });
      stk[place][1] = pct / 100;
      v3show(slot, Object.assign({}, v, { stk: stk }));
    }
    function upd() {
      save.disabled = pct <= from;
      num.classList.toggle('is-bad', pct < from);
      $('#scr-x', box).textContent = from > 0 ? L('It is scraped {pct}% now - it can only go up.', { pct: from }) : L('0% = new, {max}% = almost gone. It can not be undone.', { max: SCRAPE_MAX });
      clearTimeout(tm);
      tm = setTimeout(show, mvWait());
    }
    rg.addEventListener('input', function () { pct = Math.max(from, +rg.value); rg.value = pct; num.value = pct; upd(); });
    num.addEventListener('input', function () { num.value = num.value.replace(/\D/g, ''); pct = +num.value || 0; rg.value = Math.max(from, pct); upd(); });
    num.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !save.disabled) save.click(); });
    upd();
    num.focus();
    num.select();
    $('#scr-back', box).addEventListener('click', function () { stickersModal(uid, 0, place); });
    save.addEventListener('click', function () {
      save.disabled = true;
      post('/act/sticker', { what: 'scrape', uid: uid, place: place, pct: pct }).then(function (res) {
        if (!res) { upd(); return; }
        toast(L('Saved.'));
        stickersModal(uid, 0, place);
      });
    });
  }
  /* CS2 charm place: along the gun + up / down = the game's keychain offset x / z (the gun's model space). No offset =
     the gun's own charm spot. Every model has its own 0 (M4A4: 0 = the back end, 38 = the muzzle; Deagle: 2 = the
     trigger guard, 12 = the muzzle); the viewer keeps the charm on the gun. Rough ranges per class. */
  var PISTOL_DEFS = [1, 2, 3, 4, 30, 32, 36, 61, 63, 64], SMG_DEFS = [17, 19, 23, 24, 26, 33, 34];
  function charmLen(v) {   // [back, front]
    return v.def === 31 ? [-6, 10] : PISTOL_DEFS.indexOf(v.def) >= 0 ? [-8, 14] : SMG_DEFS.indexOf(v.def) >= 0 ? [-14, 28] : [-20, 44];
  }
  function charmMoveModal(uid) {
    var v = byUid(uid);
    if (!v || !v.charm) return;
    if (!cs3dOk(v)) { toast(L('This item has no 3D view.')); return; }
    var len = charmLen(v), p = v.charm.pos, moved = false, home = !p;
    var h = '<h3 class="res-head">' + esc(v.charm.name) + ' &middot; ' + esc(fullName(v)) + '</h3>' +
      v3SlotHtml(v, 'mv-3d') + '<div class="stk-2d" hidden><img class="mv-pic" src="' + esc(v.img) + '" alt="" referrerpolicy="no-referrer"></div>' +
      '<p class="muted center stk-about"><span class="v3-stat"></span>' + L('Drag to turn &middot; scroll to zoom') + '</p>' +
      '<div class="mv-form">' + mvRow('x', L('Back to front'), len[0], len[1], 0.5, p ? +p[0] : Math.round(len[1] * 0.4)) +
      mvRow('z', L('Down / up'), -4, 4, 0.1, p ? +p[2] : 0) + '</div>' +
      '<p class="muted">' + L('Like CS2: the charm can hang anywhere along the gun. In game it shows so within a few seconds.') + '</p>' +
      '<div class="modal-btns"><button type="button" class="btn btn-ghost" id="mv-reset">' + L('The gun\'s own spot') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button><button type="button" class="btn btn-green" id="mv-save">' + L('Save') + '</button></div>';
    var box = openModal(h, 'modal-stk');
    if (!box) return;
    var slot = $('.mv-3d', box);
    slot._stat = $('.v3-stat', box);
    var ix = $('[data-mv="x"]', box), iz = $('[data-mv="z"]', box), tm = 0;
    function pos() { return home ? null : [+ix.value, 0, +iz.value]; }
    function look() { return Object.assign({}, v, { charm: Object.assign({}, v.charm, { pos: pos() }) }); }
    function labels() {
      $('[data-mvv="x"]', box).textContent = home ? '-' : (+ix.value).toFixed(1);
      $('[data-mvv="z"]', box).textContent = home ? '-' : (+iz.value).toFixed(1);
    }
    function later() { moved = true; home = false; labels(); clearTimeout(tm); tm = setTimeout(function () { v3show(slot, look()); }, 350); }
    ix.addEventListener('input', later);
    iz.addEventListener('input', later);
    labels();
    v3show(slot, look());
    $('#mv-reset', box).addEventListener('click', function () { home = true; moved = true; labels(); clearTimeout(tm); v3show(slot, look()); });
    $('#mv-save', box).addEventListener('click', function () {
      if (!moved) { closeModal(); return; }
      var b = this, q = pos();
      b.disabled = true;
      post('/act/charm', q ? { what: 'move', uid: uid, x: q[0], y: 0, z: q[2] } : { what: 'move', uid: uid, home: 1 }).then(function (res) {
        if (!res) { b.disabled = false; return; }
        closeModal();
        toast(L('Saved.'));
      });
    });
  }
  function pickStickerModal(uid, place) {
    var v = byUid(uid);
    if (!v) return;
    var need = v.t === T.AGENT ? T.PATCH : T.STICKER;
    var list = D.items.filter(function (x) { return x.t === need && !x.locked; });
    var h = '<h3 class="res-head">' + (need === T.PATCH ? L('Pick a patch') : L('Pick a sticker')) + ' &middot; ' + esc(pName(v.places[place], place)) + '</h3>';
    if (!list.length) {
      h += '<p class="muted center">' + (need === T.PATCH ? L('You have no patches. They come from capsules on the <a href="{url}">Cases</a> page.', { url: '/cases' })
        : L('You have no stickers. They come from capsules on the <a href="{url}">Cases</a> page.', { url: '/cases' })) + '</p>';
    } else {
      h += '<div class="grid grid-pick">';
      list.forEach(function (x, i) { h += tileHtml(x, { delay: Math.min(i, 30) * 10 }); });
      h += '</div><p class="muted">' + (need === T.PATCH ? L('The patch is used up when you apply it.') : L('The sticker is used up when you apply it.')) + '</p>';
    }
    h += '<div class="modal-btns"><button type="button" class="btn btn-ghost" id="pick-back">' + L('Back') + '</button></div>';
    var box = openModal(h, 'modal-wide');
    if (!box) return;
    $('#pick-back', box).addEventListener('click', function () { stickersModal(uid); });
    $$('.tile', box).forEach(function (t) {
      t.addEventListener('click', function () {
        var sid = +t.getAttribute('data-id');
        // see it on the gun / agent first (Apply confirms there), like the game; no 3D here: applied at once
        if (cs3dOk(v)) { stickersModal(uid, sid, place, function () { pickStickerModal(uid, place); }); return; }
        post('/act/sticker', { what: 'apply', uid: uid, place: place, sticker: sid }).then(function (res) {
          if (res) toast(L('Applied.'));
          stickersModal(uid);
        });
      });
    });
  }
  /* StatTrak Swap Tool: two StatTrak rows of the same gun exchange their counters; uses up one StatTrak Swap Tool
     (CS2 Store > Tools) */
  function swapModal(v) {
    var list = D.items.filter(function (x) { return x.uid !== v.uid && x.t === T.SKIN && x.def === v.def && x.st >= 0 && !x.locked; });
    var h = '<h3 class="res-head">StatTrak™ Swap Tool</h3><p class="muted center">' + L('{name} ({n} kills) swaps its counter with:', { name: esc(fullName(v)), n: v.st }) + '</p>';
    if (!list.length) {
      h += '<p class="muted center">' + L('You have no other StatTrak™ {name}.', { name: esc(v.name) }) + '</p>';
    } else {
      h += '<div class="grid grid-pick">';
      list.forEach(function (x, i) { h += tileHtml(x, { delay: Math.min(i, 30) * 10 }); });
      h += '</div>';
    }
    h += '<div class="modal-btns"><button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div>';
    var box = openModal(h, 'modal-wide');
    if (!box) return;
    $$('.tile', box).forEach(function (t) {
      t.addEventListener('click', function () {
        var o = byUid(+t.getAttribute('data-id'));
        if (!o) return;
        var b2 = openModal('<h3 class="res-head">StatTrak™ Swap</h3>' +
          '<div class="swap-row"><div>' + tileHtml(v, { id: 'a' }) + '<b>' + v.st + ' &rarr; ' + o.st + '</b></div>' +
          '<div>' + tileHtml(o, { id: 'b' }) + '<b>' + o.st + ' &rarr; ' + v.st + '</b></div></div>' +
          '<div class="mk-calc center">' + toolNote('stswap') + '</div>' +
          '<div class="modal-btns"><button type="button" class="btn btn-green" id="swap-go">' + L('Swap') + '</button>' +
          '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div>', 'modal-wide');
        $('#swap-go', b2).addEventListener('click', function () {
          this.disabled = true;
          post('/act/stswap', { a: v.uid, b: o.uid }).then(function (res) {
            if (!res) return;
            closeModal();
            toast(L('Swapped') + paidText('stswap', res.price) + '.');
          });
        });
      });
    });
  }

  /* ---------- CS2 STORE > TOOLS ----------
     Storage Unit, Name Tag, Sticker Slab, StatTrak Swap Tool, Charm Detachment Pack (X3) are items (type 10). Using one
     the player does not own buys it at its Store price in the same step (D.tools = the prices). */
  var TOOL_NAME = { casket: 'Storage Unit', tag: 'Name Tag', slab: 'Sticker Slab', stswap: 'StatTrak™ Swap Tool', detach_pack: 'Charm Detachment Pack (X3)' };
  var TOOL_USE = {   // shown translated - i18n-keys-begin
    casket: 'Open the Storage Unit', tag: 'Use: name a weapon', slab: 'Use: seal a sticker', stswap: 'Use: swap StatTrak™ counters',
    detach_pack: 'Use: take a charm off' };   // i18n-keys-end
  /* the player's free tools of a kind (Charm Detachment Pack = charges left) */
  function toolHave(key) {
    var n = 0;
    ((D && (D.items || D.sell)) || []).forEach(function (x) {
      if (x.tool === key && !x.locked) n += key === 'detach_pack' ? (x.charges | 0) : 1;
    });
    return n;
  }
  function toolNote(key) {
    var have = toolHave(key), p = ((D && D.tools) || {})[key] || 0;
    if (key === 'detach_pack') {
      return have > 0 ? L('Uses 1 Charm Detachment (you have {n} left).', { n: have })
        : L('You have no Charm Detachment: a Charm Detachment Pack (X3) is bought from the Store for <b>{money}</b> - one is used now, 2 stay for later.', { money: money(p) });
    }
    return have > 0 ? L('Uses 1 {tool} (you have {n}).', { tool: TOOL_NAME[key], n: have })
      : L('You have no {tool}: one is bought from the Store for <b>{money}</b>.', { tool: TOOL_NAME[key], money: money(p) });
  }
  function paidText(key, price) {
    if (key === 'detach_pack') return ' ' + (price > 0 ? L('(Charm Detachment Pack (X3) bought for {money}, 2 charges left)', { money: money(price) }) : L('(1 Charm Detachment used)'));
    return ' ' + (price > 0 ? L('({tool} bought for {money})', { tool: TOOL_NAME[key], money: money(price) }) : L('(1 {tool} used)', { tool: TOOL_NAME[key] }));
  }
  /* the second line of a tool tile */
  function toolSub(v) {
    if (v.tool === 'casket') return (v.tag ? '“' + esc(v.tag) + '” &middot; ' : L('No name') + ' &middot; ') + LN(v.inside | 0, '1 item', '{n} items');
    if (v.tool === 'detach_pack') return LN(v.charges | 0, '1 charge left', '{n} charges left');
    return '';
  }
  /* pick one of the player's items for a tool (worn ones first) */
  function pickModal(title, list, empty, fn, note) {
    list.sort(function (a, b) { return ((b.eq || []).length > 0) - ((a.eq || []).length > 0) || b.acq - a.acq || b.uid - a.uid; });
    var h = '<h3 class="res-head">' + title + '</h3>';
    if (!list.length) {
      h += '<p class="muted center">' + empty + '</p>';
    } else {
      h += '<div class="grid grid-pick">';
      list.forEach(function (x, i) { h += tileHtml(x, { delay: Math.min(i, 30) * 10 }); });
      h += '</div>' + (note ? '<p class="muted">' + note + '</p>' : '');
    }
    h += '<div class="modal-btns"><button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div>';
    var box = openModal(h, 'modal-wide');
    if (!box) return;
    $$('.tile', box).forEach(function (t) {
      t.addEventListener('click', function () { var x = byUid(+t.getAttribute('data-id')); if (x) fn(x); });
    });
  }
  function toolUse(v) {
    var free = function (x) { return !x.locked; };
    if (v.tool === 'casket') casketModal(v.uid);
    if (v.tool === 'tag') pickModal('Name Tag &middot; ' + L('pick a weapon'), D.items.filter(function (x) { return free(x) && x.t === T.SKIN && !x.tagfixed; }),
      L('You have no weapon or knife to name.'), nameTagModal);
    if (v.tool === 'stswap') pickModal('StatTrak™ Swap Tool &middot; ' + L('pick a StatTrak™ weapon'), D.items.filter(function (x) { return free(x) && x.t === T.SKIN && x.st >= 0; }),
      L('You have no StatTrak™ weapon.'), swapModal, L('Then you pick the second StatTrak™ of the same weapon.'));
    if (v.tool === 'slab') pickModal('Sticker Slab &middot; ' + L('pick a sticker'), D.items.filter(function (x) { return free(x) && x.t === T.STICKER; }),
      L('You have no sticker.'), slabSealModal);
    if (v.tool === 'detach_pack') pickModal('Charm Detachment &middot; ' + L('pick a weapon'), D.items.filter(function (x) { return free(x) && x.charm; }),
      L('You have no weapon with a charm.'), charmOffModal);
  }
  /* take the charm off a gun = 1 Charm Detachment (CS2 Store > Tools) */
  function charmOffModal(v) {
    var c = v.charm;
    if (!c) return;
    var box = openModal('<h3 class="res-head">' + L('Take the charm off') + '</h3><div class="dt"><div class="dt-pic"><img src="' + esc(c.img) + '" alt="" referrerpolicy="no-referrer">' +
      (c.slab ? '<img class="dt-slab" src="' + esc(c.slab) + '" alt="" referrerpolicy="no-referrer">' : '') + '</div>' +
      '<div class="dt-name">' + esc(c.name) + '</div><div class="dt-skin">' + L('on {name}', { name: esc(fullName(v)) }) + '</div></div>' +
      '<div class="mk-calc">' + L('The charm comes back to your inventory as it is.') + ' ' + toolNote('detach_pack') + '</div>' +
      '<div class="modal-btns"><button type="button" class="btn btn-green" id="off-go">' + L('Take it off') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div>', 'modal-item');
    if (!box) return;
    $('#off-go', box).addEventListener('click', function () {
      this.disabled = true;
      post('/act/charm', { what: 'off', uid: v.uid }).then(function (res) {
        closeModal();
        if (res) toast(L('The charm is back in your inventory') + paidText('detach_pack', res.price) + '.');
      });
    });
  }
  /* Sticker Slab: a sticker sealed in charm 37; cracking it gives the sticker back */
  function slabSealModal(v) {
    var box = openModal(detailHtml(v) + '<div class="mk-calc">' + L('The sticker is sealed in a Sticker Slab: a charm you can hang on a weapon. “Crack Slab and Extract Sticker” gives the sticker back.') + '<br>' + toolNote('slab') + '</div>' +
      '<div class="modal-btns"><button type="button" class="btn btn-green" id="slab-go">' + L('Seal it') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div>', 'modal-item');
    if (!box) return;
    $('#slab-go', box).addEventListener('click', function () {
      this.disabled = true;
      post('/act/slab', { what: 'seal', uid: v.uid }).then(function (res) {
        closeModal();
        if (res) toast(L('<b>{name}</b> is sealed in a Sticker Slab', { name: esc(v.name) }) + paidText('slab', res.price) + '. ' + L('Hang it on a weapon from your inventory.'));
      });
    });
  }
  function slabCrackModal(v) {
    var box = openModal(detailHtml(v) + '<p class="warn">' + L('Crack the slab? The slab is gone and the sticker comes back to your inventory.') + '</p>' +
      '<div class="modal-btns"><button type="button" class="btn btn-green" id="crack-go">' + L('Crack it') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Keep it') + '</button></div>', 'modal-item');
    if (!box) return;
    $('#crack-go', box).addEventListener('click', function () {
      this.disabled = true;
      post('/act/slab', { what: 'crack', uid: v.uid }).then(function (res) {
        closeModal();
        if (res) toast(L('The sticker is back in your inventory.'));
      });
    });
  }
  /* ---------- CS2 Storage Unit: name it, put items in, take them out (max 1000; items inside are not in the inventory) */
  function caskets() { return ((D && D.items) || []).filter(function (x) { return x.tool === 'casket' && !x.locked; }); }
  function casketPick(v) {
    var list = caskets();
    if (list.length === 1) { casketPutOne(list[0], v); return; }
    pickModal(esc(displayName(v)) + ' &middot; ' + L('pick a Storage Unit'), list, L('You have no Storage Unit.'), function (c) { casketPutOne(c, v); });
  }
  function casketPutOne(c, v) {
    if (!c.tag) { casketNameModal(c, function () { casketPutOne(byUid(c.uid) || c, v); }); return; }
    post('/act/casket', { what: 'put', uid: c.uid, uids: [v.uid] }).then(function (res) {
      if (!res) return;
      closeModal();
      toast(L('<b>{name}</b> is in the Storage Unit “{unit}”.', { name: esc(fullName(v)), unit: esc(res.casket.label) }));
    });
  }
  function casketModal(uid, tab) {
    var c = byUid(uid);
    if (!c) return;
    if (!c.tag) { casketNameModal(c, function () { casketModal(uid, 'put'); }); return; }
    post('/act/casket', { what: 'list', uid: uid }).then(function (res) { if (res) casketShow(uid, res.casket, tab || 'in'); });
  }
  function casketNameModal(c, then) {
    var box = openModal(detailHtml(c) + '<div class="mk-form"><label>' + L('Name') + ' <input type="text" id="cs-name" maxlength="20" placeholder="' + esc(L('Letters, digits and spaces')) + '" value="' + esc(c.tag || '') + '"></label>' +
      '<div class="mk-calc">' + (c.tag ? L('A new name for this Storage Unit. It is free.') : L('A new Storage Unit gets a name before it is used. Changing it later is free.')) + '</div>' +
      '<div class="modal-btns"><button type="button" class="btn btn-green" id="cs-go">' + L('Save the name') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div></div>', 'modal-item');
    if (!box) return;
    var inp = $('#cs-name', box), go = $('#cs-go', box);
    function upd() {
      var x = cleanTag(inp.value);
      if (x !== inp.value) inp.value = x;
      go.disabled = x.trim() === '';
    }
    inp.addEventListener('input', upd);
    upd();
    inp.focus();
    go.addEventListener('click', function () {
      go.disabled = true;
      post('/act/casket', { what: 'name', uid: c.uid, text: inp.value.trim() }).then(function (res) {
        if (!res) { upd(); return; }
        toast(L('Storage Unit named “{name}”.', { name: esc(res.label) }));
        if (then) then(); else closeModal();
      });
    });
  }
  function casketShow(uid, cs, tab) {
    mergeKits(cs.kits);
    var sel = [], q = '';
    var box = openModal('<h3 class="res-head">Storage Unit “' + esc(cs.label) + '”</h3>' +
      '<div class="cs-bar"><nav class="mk-tabs cs-tabs"><button type="button" data-cs="in">' + L('Inside') + ' <span class="cs-n"></span></button>' +
      '<button type="button" data-cs="put">' + L('Put items in') + '</button></nav><span class="bar-fill"></span>' +
      '<input type="search" class="cs-search" placeholder="' + esc(L('Search')) + '" maxlength="40" autocomplete="off"></div>' +
      '<div class="grid grid-pick cs-grid"></div><p class="muted center cs-empty" hidden></p>' +
      '<div class="modal-btns"><button type="button" class="btn btn-green" id="cs-go"></button>' +
      '<button type="button" class="btn btn-ghost" id="cs-all">' + L('Select all') + '</button>' +
      '<button type="button" class="btn btn-ghost" id="cs-rename">' + L('Rename') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Close') + '</button></div>', 'modal-wide modal-casket');
    if (!box) return;
    var grid = $('.cs-grid', box), go = $('#cs-go', box);
    function list() {
      var l = tab === 'in' ? cs.items : ((D && D.items) || []).filter(function (x) { return !x.locked && x.tool !== 'casket'; });
      var qq = q.toLowerCase();
      return l.filter(function (v) { return !qq || (fullName(v) + ' ' + (v.tag || '') + ' ' + (v.label || '')).toLowerCase().indexOf(qq) >= 0; });
    }
    function btn() {
      go.textContent = (tab === 'in' ? L('Take out') : L('Put in')) + (sel.length ? ' (' + sel.length + ')' : '');
      go.disabled = !sel.length;
    }
    function draw() {
      var l = list();
      $('.cs-n', box).textContent = '(' + cs.items.length + ' / ' + cs.max + ')';
      $$('[data-cs]', box).forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-cs') === tab); });
      grid.innerHTML = l.map(function (v, i) { return tileHtml(v, { delay: Math.min(i, 30) * 6, sel: sel.indexOf(v.uid) >= 0, nolock: 1 }); }).join('');
      var em = $('.cs-empty', box);
      em.hidden = l.length > 0;
      em.textContent = q ? L('Nothing for that search.') : (tab === 'in' ? L('This Storage Unit is empty - put items in from "Put items in".') : L('You have nothing to put in.'));
      btn();
    }
    grid.addEventListener('click', function (e) {
      var t = e.target.closest('.tile');
      if (!t) return;
      var id = +t.getAttribute('data-id'), at = sel.indexOf(id);
      if (at >= 0) sel.splice(at, 1); else sel.push(id);
      t.classList.toggle('is-sel', at < 0);
      btn();
    });
    $$('[data-cs]', box).forEach(function (b) {
      b.addEventListener('click', function () { tab = b.getAttribute('data-cs'); sel = []; draw(); });
    });
    $('.cs-search', box).addEventListener('input', function () { q = this.value.trim(); draw(); });
    $('#cs-all', box).addEventListener('click', function () {
      var l = list().map(function (v) { return v.uid; });
      sel = tab === 'put' ? l.slice(0, Math.max(0, cs.max - cs.items.length)) : l;
      draw();
    });
    $('#cs-rename', box).addEventListener('click', function () {
      casketNameModal(byUid(uid) || { uid: uid, tag: cs.label, name: 'Storage Unit', img: '', r: 1 }, function () { casketModal(uid, tab); });
    });
    go.addEventListener('click', function () {
      if (!sel.length) return;
      go.disabled = true;
      var n = sel.length, take = tab === 'in';
      post('/act/casket', { what: take ? 'take' : 'put', uid: uid, uids: sel }).then(function (res) {
        if (!res) { btn(); return; }
        cs = res.casket;
        mergeKits(cs.kits);
        sel = [];
        toast(take ? LN(res.n, '1 item is back in your inventory.', '{n} items are back in your inventory.') : LN(n, '1 item is in the Storage Unit.', '{n} items are in the Storage Unit.'));
        draw();
      });
    });
    draw();
  }
  /* ---------- Store page: HOME = XP rank + its Care Package (CS2 STORE > HOME), MARKET = the market, TOOLS = the CS2
     tools */
  function storePage() {
    var tabs = $('#st-tabs');
    if (!tabs || !D || !D.store) return;
    var KEYS = ['home', 'market', 'tools'];
    function pick(t, write) {
      $$('[data-st]', tabs).forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-st') === t); });
      KEYS.forEach(function (k) { $('#st-' + k).hidden = k !== t; });
      if (t === 'home') Xpb.home();
      if (write) history.replaceState(null, '', '/store' + (t === 'home' ? '' : '#' + t));
    }
    var h = location.hash.slice(1);
    pick(KEYS.indexOf(h) >= 0 ? h : (/^(mine|sell|buy)$/.test(h) ? 'market' : D.store.tab), false);
    $$('[data-st]', tabs).forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-st'), true); }); });
    storeHome();
    storeTools();
    invHooks.push(storeTools);
    careDone = function () {
      post('/act/store', {}, true).then(function (res) { if (res && res.home) { D.store.home = res.home; storeHome(); } });
    };
  }
  /* HOME like CS2: the 4 cards of the Care Package (CLAIMED on the ones already taken), the line under them, the XP bar
     from the rank emblem to the parachute */
  function storeHome() {
    var box = $('#st-home-box');
    if (!box) return;
    var hm = D.store.home;
    if (!hm) { box.innerHTML = ''; return; }
    var xp = hm.xp, w = hm.wait, l = hm.last, html = '<div class="st-care"><h2 class="st-care-title">' + (w && w.kind === 'drop' ? L('Match Drop') : L('Care Package')) + '</h2>';
    var cards = [];
    if (w) {
      html += '<p class="st-care-sub">' + (w.kind === 'drop' ? L('Your drop of the last match is waiting') : esc(w.name) + ' &middot; ' + L('pick {n} of {all}', { n: w.picks, all: w.items.length })) + '</p>';
      cards = w.items;
      html += '<div class="st-cards' + (cards.length < 3 ? ' st-cards-few' : '') + '">' + cards.map(function (v, i) {
        return '<div class="st-card">' + tileHtml(v, { id: 'h' + i }) + '</div>';
      }).join('') + '</div>';
      html += '<div class="st-care-foot"><button type="button" class="btn btn-green" id="st-claim">' + (w.kind === 'drop' ? L('Take it') : L('Claim')) + '</button>' +
        (w.left > 1 ? '<span class="muted">' + L('{n} waiting', { n: w.left }) + '</span>' : '') + '</div>';
    } else if (l) {
      html += '<p class="st-care-sub">' + esc(l.name) + '</p>';
      cards = l.items;
      html += '<div class="st-cards">' + cards.map(function (v, i) {
        var got = l.picked.indexOf(i) >= 0;
        return '<div class="st-card' + (got ? ' is-claimed' : (l.picked.length ? ' is-left' : '')) + '">' + tileHtml(v, { id: 'h' + i }) +
          (got ? '<span class="st-ribbon">' + L('Claimed') + '</span>' : '') + '</div>';
      }).join('') + '</div>';
      html += '<div class="st-care-msg"><b>' + L('Care Package claimed') + '</b><span>' + L('You will receive a new Care Package when you earn your next XP Rank.') + '</span></div>';
    } else {
      html += '<div class="st-care-msg"><b>' + L('No Care Package yet') + '</b><span>' + L('You will receive a new Care Package when you earn your next XP Rank.') + '</span></div>';
    }
    if (xp) {
      html += '<div class="st-xp"><img class="st-xp-rank" src="/img/xp/level' + (xp.rank | 0) + '.webp" alt="">' +
        '<div class="st-xp-mid"><div class="st-xp-txt"><b>' + esc(xp.name) + ' &middot; ' + L('Rank {n}', { n: xp.rank | 0 }) + '</b>' +
        '<span>' + L('{xp} / {per} XP &middot; {need} XP to the next rank', { xp: xp.xp | 0, per: xp.per | 0, need: xp.next | 0 }) + '</span></div>' +
        '<div class="st-xp-bar"><i style="width:' + Math.max(0, Math.min(100, +xp.pct || 0)) + '%"></i></div></div>' +
        '<img class="st-xp-drop' + (w ? ' is-on' : '') + '" src="/assets/img/care_package.svg" alt="" data-tip="' + esc(w ? L('Care Package waiting') : L('Next rank: a Care Package')) + '"></div>';
    }
    box.innerHTML = html + '</div>';
    $$('.st-card .tile', box).forEach(function (t) {
      t.addEventListener('click', function () {
        if (w) { if (careOpen) careOpen(); return; }
        var v = cards[+String(t.getAttribute('data-id')).slice(1)];
        if (v) inspectModal(v);
      });
    });
    var cl = $('#st-claim', box);
    if (cl) cl.addEventListener('click', function () { if (careOpen) careOpen(); });
    Xpb.home();   // an XP gain not seen yet fills here
  }
  /* TOOLS: the 5 CS2 tools with their price, how many the player has, quantity + Buy */
  function storeTools() {
    var g = $('#st-tools-grid');
    if (!g || !D.store) return;
    var keep = {};
    $$('.st-tool', g).forEach(function (c) { keep[c.getAttribute('data-k')] = +$('input', c).value || 1; });
    g.innerHTML = (D.store.tools || []).map(function (t) {
      var have = toolHave(t.k);
      return '<div class="st-tool" data-k="' + esc(t.k) + '"><div class="st-tool-pic"><img src="' + esc(t.img) + '" alt=""></div>' +
        '<div class="st-tool-name">' + esc(t.name) + '</div>' +
        '<div class="st-tool-info">' + esc(t.info) + (t.trade ? '' : '<i>' + L('Can not be traded or sold.') + '</i>') + '</div>' +
        '<div class="st-tool-have">' + (have ? (t.k === 'detach_pack' ? LN(have, 'You have 1 charge', 'You have {n} charges') : L('You have {n}', { n: have })) : '') + '</div>' +
        '<div class="st-tool-buy"><span class="st-price">' + money(t.price) + '</span>' +
        '<span class="st-qty"><button type="button" data-q="-1" aria-label="' + esc(L('One less')) + '">&minus;</button><input type="number" min="1" max="20" value="' + (keep[t.k] || 1) + '" aria-label="' + esc(L('How many')) + '">' +
        '<button type="button" data-q="1" aria-label="' + esc(L('One more')) + '">+</button></span>' +
        '<button type="button" class="btn btn-green st-buy">' + L('Buy') + '</button></div></div>';
    }).join('');
    $$('.st-tool', g).forEach(function (c) {
      var k = c.getAttribute('data-k'), t = (D.store.tools || []).filter(function (x) { return x.k === k; })[0], inp = $('input', c), b = $('.st-buy', c);
      function n() { var x = Math.max(1, Math.min(20, Math.round(+inp.value || 1))); return x; }
      function upd() { b.textContent = L('Buy') + (n() > 1 ? ' ' + n() + ' · ' + money(Math.round(t.price * n() * 100) / 100) : ''); }
      $$('[data-q]', c).forEach(function (q) {
        q.addEventListener('click', function () { inp.value = String(Math.max(1, Math.min(20, n() + +q.getAttribute('data-q')))); upd(); });
      });
      inp.addEventListener('input', upd);
      inp.addEventListener('change', function () { inp.value = String(n()); upd(); });
      upd();
      b.addEventListener('click', function () {
        var cnt = n();
        b.disabled = true;
        post('/act/store/buy', { key: k, n: cnt }).then(function (res) {
          b.disabled = false;
          if (!res) return;
          toast(res.n > 1 ? L('Bought {n} x <b>{name}</b> - they are in your <a href="{url}">inventory</a>.', { n: res.n, name: esc(t.name), url: '/inventory' })
            : L('Bought <b>{name}</b> - it is in your <a href="{url}">inventory</a>.', { name: esc(t.name), url: '/inventory' }));
        });
      });
    });
  }

  /* Play inside Steam: Steam's own browser (overlay "Valve Steam GameOverlay", client "Valve Steam Client") drops every
     steam:// link (its log: 'Ignoring Steam URL "steam://connect/..." from web'), so there a Play click shows the
     console command to paste instead. A normal browser keeps the link (Steam asks once, then the game joins). */
  function playInit() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="steam://connect/"]');
      if (!a || !/Valve Steam/i.test(navigator.userAgent)) return;
      e.preventDefault();
      var p = a.getAttribute('href').slice(16).split('/');
      var cmd = 'connect ' + p[0] + (p[1] ? '; password ' + decodeURIComponent(p[1]) : '');
      var box = openModal('<h3 class="res-head">' + L('Join the server') + '</h3>' +
        '<p class="mk-calc">' + L('The Steam browser can not start the game connection - Steam ignores the link here.') + '</p>' +
        '<p class="mk-calc">' + L('In CS2 open the console (<b>~</b>) and paste this:') + '</p>' +
        '<div class="play-cmd"><input type="text" readonly value="' + esc(cmd) + '" aria-label="' + esc(L('Console command')) + '">' +
        '<button type="button" class="btn btn-green" id="play-copy">' + L('Copy') + '</button></div>' +
        '<p class="muted">' + L('The console has to be on: CS2 Settings &rsaquo; Game &rsaquo; Enable Developer Console (~) = Yes.') + '<br>' +
        L('Or open this site in your normal browser and press Play there: Steam asks once, then you join.') + '</p>' +
        '<div class="modal-btns"><button type="button" class="btn btn-ghost" data-close>' + L('Close') + '</button></div>', 'modal-play');
      if (!box) return;
      var inp = $('input', box);
      inp.addEventListener('focus', function () { inp.select(); });
      $('#play-copy', box).addEventListener('click', function () {
        function done() { toast(L('Copied - paste it into the CS2 console.')); }
        inp.focus();
        inp.select();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(cmd).then(done, function () { if (document.execCommand('copy')) done(); });
        } else if (document.execCommand('copy')) {
          done();
        }
      });
    }, true);
  }

  /* ---------- context menu (inventory) ---------- */
  var ctxEl = $('#ctx');
  function hideCtx() { if (ctxEl) ctxEl.hidden = true; }
  function showCtx(v, x, y) {
    if (!ctxEl || !v) return;
    var h = ctxHead(v);
    h += '<button type="button" data-act="inspect">' + L('Inspect') + '</button>';
    if (v.locked === 1) {
      h += '<a href="/market#mine">' + L('On the market - My listings') + '</a>';
    } else if (v.locked) {
      h += '<button type="button" disabled>' + L('In a trade') + '</button>';
    } else {
      var sides = v.sides || [];
      sides.forEach(function (s) {
        var on = v.eq.indexOf(s) >= 0;
        h += '<button type="button" data-' + (on ? 'off' : 'eq') + '="' + s + '"><span class="dot dot-' + s + '"></span>' +
          (on ? L('Unequip') : L('Equip')) + ' &middot; ' + L(SIDE_NAME[s]) + '</button>';   // i18n-var
      });
      if (sides.length === 2 && v.eq.length < 2) h += '<button type="button" data-eq="both"><span class="dot dot-t"></span><span class="dot dot-ct"></span>' + L('Equip for both teams') + '</button>';
      if (v.t === T.CASE && v.open) h += '<a href="/cases/' + encodeURIComponent(v.k) + '">' + L('Open case') + '</a>';
      if (v.t === T.SKIN && !v.tagfixed) h += '<button type="button" data-act="tag">' + (v.tag ? L('Change name tag') : L('Name tag')) + '</button>';
      if (v.places && !v.sv) h += '<button type="button" data-act="stk">' + (v.t === T.AGENT ? L('Patches') : L('Stickers')) + ' (' + placesUsed(v) + '/' + v.places.length + ')</button>';
      if (v.ch && !v.charm) h += '<button type="button" data-act="charm">' + L('Attach a charm') + '</button>';
      if (v.charm && cs3dOk(v)) h += '<button type="button" data-act="charmpos">' + L('Move the charm') + '</button>';
      if (v.charm) h += '<button type="button" data-act="uncharm">' + L('Take the charm off') + '</button>';
      if (v.t === T.KEYCHAIN) h += '<button type="button" data-act="hang">' + L('Attach to a weapon') + '</button>';
      if (v.wrapped) h += '<button type="button" data-act="crack">' + L('Crack Slab and Extract Sticker') + '</button>';
      if (v.t === T.STICKER) h += '<button type="button" data-act="put">' + L('Place on a weapon') + '</button>';
      if (v.t === T.STICKER) h += '<button type="button" data-act="seal">' + L('Seal in a Sticker Slab') + '</button>';
      if (v.t === T.PATCH) h += '<button type="button" data-act="put">' + L('Place on an agent') + '</button>';
      if (v.t === T.SKIN && v.st >= 0) h += '<button type="button" data-act="swap">' + L('StatTrak™ Swap') + '</button>';
      if (v.tool && TOOL_USE[v.tool]) h += '<button type="button" data-act="tool">' + L(TOOL_USE[v.tool]) + '</button>';   // i18n-var
      if (v.tool === 'casket') h += '<button type="button" data-act="rename">' + (v.tag ? L('Rename') : L('Name it')) + '</button>';
      if (v.tool !== 'casket' && caskets().length) h += '<button type="button" data-act="tocasket">' + L('Move to a Storage Unit') + '</button>';
      if (!v.nomk) h += '<button type="button" data-act="sell">' + L('Sell on the market') + '</button>';
      h += '<button type="button" data-act="delete" class="ctx-danger">' + L('Delete') + '</button>';
    }
    ctxEl.innerHTML = h;
    ctxEl.hidden = false;
    $$('[data-act]', ctxEl).forEach(function (b) {
      b.addEventListener('click', function () {
        hideCtx();
        var a = b.getAttribute('data-act');
        if (a === 'inspect') inspectModal(v);
        if (a === 'sell') sellModal(v);
        if (a === 'delete') deleteModal(v);
        if (a === 'tag') nameTagModal(v);
        if (a === 'stk') stickersModal(v.uid);
        if (a === 'swap') swapModal(v);
        if (a === 'put') placeModal(v);
        if (a === 'charm') charmModal(v, null);
        if (a === 'hang') charmModal(null, v);
        if (a === 'charmpos') charmMoveModal(v.uid);
        if (a === 'uncharm') charmOffModal(v);
        if (a === 'crack') slabCrackModal(v);
        if (a === 'seal') slabSealModal(v);
        if (a === 'tool') toolUse(v);
        if (a === 'rename') casketNameModal(v);
        if (a === 'tocasket') casketPick(v);
      });
    });
    $$('[data-eq]', ctxEl).forEach(function (b) { b.addEventListener('click', function () { hideCtx(); equip(v, b.getAttribute('data-eq')); }); });
    $$('[data-off]', ctxEl).forEach(function (b) { b.addEventListener('click', function () { hideCtx(); unequip(v, b.getAttribute('data-off')); }); });
    placeCtx(x, y);
  }
  function ctxHead(v) {
    return '<div class="ctx-head"><strong>' + esc(fullName(v)) + '</strong>' +
      (v.tag ? '<span>“' + esc(v.tag) + '”</span><br>' : '') + (v.charm ? '<span>' + L('Charm: {name}', { name: esc(v.charm.name) }) + '</span><br>' : '') +
      '<span>' + esc(v.label || '') +
      (v.grade ? ' &middot; ' + esc(v.grade) : '') + (v.value ? ' &middot; ' + money(v.value) : '') + '</span></div>';
  }
  function placeCtx(x, y) {
    // big screens zoom the page (css --z): mouse / window sizes are screen pixels, style.left is page pixels
    var z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    var w = ctxEl.offsetWidth, hh = ctxEl.offsetHeight;
    ctxEl.style.left = Math.max(8, Math.min(x / z + 6, window.innerWidth / z - w - 10)) + 'px';
    ctxEl.style.top = Math.max(8, Math.min(y / z + 6, window.innerHeight / z - hh - 10)) + 'px';
  }

  /* ---------- admin panel: a player's items ----------
     Right click on a tile of a player's inventory (Admin part players) = this menu: delete, StatTrak on / off, name tag
     (a tag set by an admin is locked: nobody can change it, also not after a trade or a sale). Left click stays Inspect.
     The site checks the right again (Admin::itemEdit / itemDelete). */
  function adminCtx(v, x, y) {
    if (!ctxEl || !v) return;
    var h = ctxHead(v) + '<div class="ctx-adm">' + L('Admin') + ' &middot; ' + esc(D.viewOf.name || '') + '</div>';
    h += '<button type="button" data-adm="inspect">' + L('Inspect') + '</button>';
    if (v.locked === 2) {
      h += '<button type="button" disabled>' + L('In a trade right now') + '</button>';
    } else {
      if (v.grade) h += '<button type="button" data-adm="wear">' + L('Float / pattern') + '</button>';
      if ((v.t === T.SKIN || v.t === T.MUSIC) && (!v.sv || v.st >= 0)) {
        h += '<button type="button" data-adm="st">' + (v.st >= 0 ? L('Turn StatTrak™ off') : L('Turn StatTrak™ on')) + '</button>';
      }
      if (v.t === T.SKIN) h += '<button type="button" data-adm="tag">' + (v.tag && v.tagfixed ? L('Change the fixed name tag') : L('Fixed name tag')) + '</button>';
      h += '<button type="button" data-adm="delete" class="ctx-danger">' + L('Delete') + '</button>';
    }
    ctxEl.innerHTML = h;
    ctxEl.hidden = false;
    $$('[data-adm]', ctxEl).forEach(function (b) {
      b.addEventListener('click', function () {
        hideCtx();
        var a = b.getAttribute('data-adm');
        if (a === 'inspect') inspectModal(v);
        if (a === 'wear') adminWearModal(v);
        if (a === 'tag') adminTagModal(v);
        if (a === 'delete') adminDeleteModal(v);
        if (a === 'st') {
          adminPost('/act/admin/item', { uid: v.uid, set: { st: v.st < 0 } }).then(function (res) {
            if (res) toast('StatTrak\u2122 is ' + (v.st < 0 ? 'on' : 'off') + '.');
          });
        }
      });
    });
    placeCtx(x, y);
  }
  /* an admin change: the answer carries the PLAYER's inventory (view), the page shows it again */
  function adminPost(url, body) {
    body.acc = D.viewOf.acc;
    return post(url, body, true).then(function (res) {
      if (res && res.view) {
        D.items = res.view.items;
        D.slots = res.view.slots;
        if (res.view.chg) D.chg = res.view.chg;
        mergeKits(res.view.kits);
        invHooks.forEach(function (f) { f(); });
      }
      return res;
    });
  }
  var EXTS = [['Factory New', 0, 0.07], ['Minimal Wear', 0.07, 0.15], ['Field-Tested', 0.15, 0.38], ['Well-Worn', 0.38, 0.45],
    ['Battle-Scarred', 0.45, 1]];
  function extOf(f) { for (var i = 0; i < 4; i++) if (f < EXTS[i][2]) return i; return 4; }
  function floatOk(s) { return /^(0?\.\d{1,12}|0|1|1\.0{1,12})$/.test(s); }
  function adminWearModal(v) {
    var box = openModal(detailHtml(v) +
      '<div class="mk-form adm-form"><div class="adm-ext">' + EXTS.map(function (e, i) {
        return '<button type="button" class="btn btn-ghost" data-ext="' + i + '">' + e[0] + '</button>';
      }).join('') + '</div>' +
      '<label>' + L('Float') + ' <input type="text" id="aw-f" inputmode="decimal" maxlength="14" value="' + (+v.wear).toFixed(6) + '"></label>' +
      '<label>' + L('Pattern') + ' <input type="number" id="aw-s" min="0" max="1000" step="1" value="' + (v.seed | 0) + '"></label>' +
      '<div class="mk-calc" id="aw-x"></div>' +
      '<div class="modal-btns"><button type="button" class="btn btn-green" id="aw-go">' + L('Save') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div></div>', 'modal-item');
    if (!box) return;
    var f = $('#aw-f', box), s = $('#aw-s', box), go = $('#aw-go', box), x = $('#aw-x', box);
    function val() { return f.value.trim().replace(',', '.'); }
    function upd() {
      var fv = val(), ok = floatOk(fv), sv = s.value.trim(), sok = /^\d{1,4}$/.test(sv) && +sv <= 1000;
      var e = ok ? extOf(+fv) : -1;
      $$('[data-ext]', box).forEach(function (b) { b.classList.toggle('is-on', +b.getAttribute('data-ext') === e); });
      f.classList.toggle('is-bad', !ok);
      s.classList.toggle('is-bad', !sok);
      x.innerHTML = ok ? L('Exterior: <b>{grade}</b>', { grade: EXTS[e][0] }) : L('Float: a number from 0 to 1, like 0.041169.');
      if (ok && !sok) x.innerHTML = L('Pattern: a whole number from 0 to 1000.');
      go.disabled = !ok || !sok;
    }
    $$('[data-ext]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var e = EXTS[+b.getAttribute('data-ext')], cur = floatOk(val()) ? +val() : -1;
        if (cur < e[1] || cur >= e[2] || (e[2] === 1 && cur > 1)) {   // a float inside that exterior (the typed one if it fits)
          f.value = Math.min(e[2] - 0.000001, e[1] + Math.random() * (e[2] - e[1])).toFixed(6);
        }
        upd();
      });
    });
    f.addEventListener('input', upd);
    s.addEventListener('input', upd);
    upd();
    go.addEventListener('click', function () {
      go.disabled = true;
      adminPost('/act/admin/item', { uid: v.uid, set: { wear: val(), seed: s.value.trim() } }).then(function (res) {
        if (!res) { upd(); return; }
        closeModal();
        toast(L('Saved: float {f}, pattern {s}.', { f: esc(val()), s: esc(s.value.trim()) }));
      });
    });
  }
  function adminTagModal(v) {
    var box = openModal(detailHtml(v) +
      '<div class="mk-form"><label>' + L('Name tag') + ' <input type="text" id="at-t" class="adm-tag" maxlength="32" value="' + esc(v.tag) + '"></label>' +
      '<div class="mk-calc">' + L('An admin name tag is <b>fixed</b>: nobody can change or remove it, also after a trade or a market sale (it moves with the item). Any letters and signs, max 32.') + '</div>' +
      '<div class="modal-btns"><button type="button" class="btn btn-green" id="at-go">' + L('Put the fixed name tag on') + '</button>' +
      (v.tag ? '<button type="button" class="btn btn-ghost" id="at-off">' + L('Remove') + '</button>' : '') +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div></div>', 'modal-item');
    if (!box) return;
    var inp = $('#at-t', box), go = $('#at-go', box);
    function upd() { go.disabled = inp.value.trim() === '' || (inp.value.trim() === v.tag && v.tagfixed); }
    inp.addEventListener('input', upd);
    upd();
    inp.focus();
    function send(text) {
      go.disabled = true;
      adminPost('/act/admin/item', { uid: v.uid, set: { tag: text } }).then(function (res) {
        if (!res) { upd(); return; }
        closeModal();
        toast(text ? L('Fixed name tag “{tag}” is on.', { tag: esc(text) }) : L('Name tag removed - he can put his own on again.'));
      });
    }
    go.addEventListener('click', function () { send(inp.value.trim()); });
    var off = $('#at-off', box);
    if (off) off.addEventListener('click', function () { send(''); });
  }
  function adminDeleteModal(v) {
    var box = openModal(detailHtml(v) + '<p class="warn">' + L('Delete this item from the inventory of {name}? It can not be undone.', { name: esc(D.viewOf.name || L('this player')) }) +
      (v.locked === 1 ? ' ' + L('It is on the market - its listing goes too.') : '') + '</p>' +
      '<div class="modal-btns"><button type="button" class="btn btn-red" id="ad-go">' + L('Delete') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-close>' + L('Keep it') + '</button></div>', 'modal-item');
    if (!box) return;
    $('#ad-go', box).addEventListener('click', function () {
      this.disabled = true;
      adminPost('/act/admin/item/delete', { uid: v.uid }).then(function (res) {
        if (!res) return;
        closeModal();
        toast(L('Deleted.'));
      });
    });
  }

  /* ---------- admin panel: Add item ----------
     Header "+ Add item": 1) Item from the game = everything that exists in CS2, with float / wear / pattern / StatTrak /
     name tag / stickers  2) Made-up skin = a skin on a weapon that does not have it in the game -> group -> weapon ->
     skin (or the item) -> options -> "Add now" / "On his next drop" (its own slot in the player's drop window, shown only
     when an admin gave something). The site checks it all again. */
  var ADD_T = { weapons: 0, knives: 0, gloves: 1, agents: 2, stickers: 3, music: 4, coins: 5, patches: 6, graffiti: 7, cases: 8, charms: 9, tools: 10 };
  var ADD_MAX = 150;   // tiles at once - type to find the rest
  var MADEUP_IMG = 'https://raw.githubusercontent.com/ByMykel/counter-strike-image-tracker/main/static/panorama/images/econ/weapon_cases/default_rare_item_png.png';
  var addCat = null;
  function addCatalog() {
    return addCat || (addCat = fetch('/act/admin/catalog', { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .catch(function () { addCat = null; toast(L('The item list did not load - try again.'), true); return null; }));
  }
  function addTile(id, name, sub, grade, img) {
    return '<button type="button" class="add-tile" data-id="' + esc(id) + '" style="--rc:' + esc(rc(grade)) + '">' +
      '<span class="add-pic"><img src="' + esc(img || '') + '" alt="" loading="lazy" referrerpolicy="no-referrer"></span>' +
      '<span class="add-name">' + esc(name) + '</span>' + (sub ? '<span class="add-sub">' + esc(sub) + '</span>' : '') + '</button>';
  }
  /* a searchable tile list inside el: rows = [[id, name, sub, grade, img], ...]; pick(id) on a click */
  function addList(el, rows, pick, q0) {
    el.innerHTML = '<div class="add-tools"><input type="search" class="add-q" placeholder="' + esc(L('Search')) + '" autocomplete="off" maxlength="40">' +
      '<span class="muted add-n"></span></div><div class="add-grid"></div>';
    var qi = $('.add-q', el), grid = $('.add-grid', el), n = $('.add-n', el);
    qi.value = q0 || '';
    function draw() {
      var q = qi.value.trim().toLowerCase();
      var list = q ? rows.filter(function (r) { return (r[1] + ' ' + (r[2] || '')).toLowerCase().indexOf(q) >= 0; }) : rows;
      grid.innerHTML = list.slice(0, ADD_MAX).map(function (r) { return addTile(r[0], r[1], r[2], r[3], r[4]); }).join('') ||
        '<p class="muted">' + L('Nothing found.') + '</p>';
      n.textContent = list.length > ADD_MAX ? L('First {n} of {all} - type to find the rest', { n: ADD_MAX, all: list.length }) : LN(list.length, '1 item', '{n} items');
    }
    qi.addEventListener('input', draw);
    grid.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.add-tile');
      if (b) pick(b.getAttribute('data-id'), qi.value);
    });
    draw();
    qi.focus();
  }
  /* online = the admin panel's own "+ Add item": the same window, then "Who gets it" = one / all / random N /
     best / worst (scoreboard of this match, T / CT only) of the players on the server */
  function adminAddModal(online) {
    online = online === true;
    var head = online ? L('Add an item to players on the server') : L('Add an item to {name}', { name: esc(D.viewOf.name || L('this player')) });
    var st = { mode: '', cat: 'weapons', def: 0, q: '' };
    var ON = [], whoW = 'one';
    function loadOn(cb) {
      fetch('/act/admin/online', { credentials: 'same-origin' }).then(function (r) { return r.json(); })
        .then(function (res) { ON = (res && res.ok && res.online) || []; if (cb) cb(); }).catch(function () { if (cb) cb(); });
    }
    /* who gets it right now (the site decides again when it gives: random is drawn there) */
    function topOf(best) {
      var pl = ON.filter(function (r) { return r.team === 2 || r.team === 3; });
      if (!pl.length) return null;
      var key = function (r) { return [r.score, r.kills, -r.deaths]; };
      var cmp = function (a, b) { var x = key(a), y = key(b); for (var i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
      var top = pl.reduce(function (m, r) { return (best ? cmp(r, m) > 0 : cmp(r, m) < 0) ? r : m; });
      return { r: top, tie: pl.filter(function (r) { return cmp(r, top) === 0; }).length };
    }
    function drawWho(el) {
      if (!el) return;
      var sc = function (r) { return L('score {score}, {kills} kills, {deaths} deaths', { score: r.score, kills: r.kills, deaths: r.deaths }); };
      var sel = $('#ad-who-acc', el), keep = sel ? sel.value : '';
      var cnt = $('#ad-who-cnt', el), keepN = cnt ? cnt.value : '1';
      var h = '<div class="add-who-head">' + L('Who gets it') + ' <span class="muted">' + L('{n} on the server', { n: ON.length }) + '</span>' +
        '<button type="button" class="add-who-re" id="ad-who-re" data-tip="' + esc(L('Read the list again')) + '">&#8635;</button></div><div class="add-who-btns">' +
        [['one', L('One player')], ['all', L('All')], ['random', L('Random')], ['best', L('Best')], ['worst', L('Worst')]].map(function (w) {
          return '<button type="button" class="btn btn-ghost' + (w[0] === whoW ? ' is-on' : '') + '" data-w="' + w[0] + '">' + w[1] + '</button>';
        }).join('') + '</div><div class="add-who-opt">';
      if (whoW === 'one') {
        h += '<select id="ad-who-acc"><option value="">' + L('Pick a player') + '</option>' + ON.map(function (r) {
          return '<option value="' + r.acc + '"' + (String(r.acc) === keep ? ' selected' : '') + '>' + esc(r.name) + ' (' + sc(r) + ')</option>';
        }).join('') + '</select>';
      } else if (whoW === 'random') {
        h += '<label>' + L('How many players') + ' <input type="number" id="ad-who-cnt" min="1" max="' + Math.max(1, ON.length) + '" step="1" value="' +
          esc(keepN) + '"></label><span class="muted">' + L('of {n}, drawn when you give it', { n: ON.length }) + '</span>';
      } else if (whoW === 'all') {
        h += '<span class="muted">' + (ON.length ? L('Each of the {n} players gets one: {names}', { n: ON.length, names: esc(ON.map(function (r) { return r.name; }).join(', ')) }) : L('Nobody is on the server.')) + '</span>';
      } else {
        var t = topOf(whoW === 'best');
        h += '<span class="muted">' + (t ? L('Now: <b>{name}</b> ({score})', { name: esc(t.r.name), score: sc(t.r) }) + (t.tie > 1 ? ' - ' + L('{n} players tie, one of them at random', { n: t.tie }) : '')
          : L('Nobody plays in T or CT right now.')) + '</span>';
      }
      el.innerHTML = h + '</div><p class="muted add-who-note">' + L('Only players on the server. Best / Worst = the scoreboard of this match (score, then kills, then fewer deaths), only T and CT.') + '</p>';
      $$('[data-w]', el).forEach(function (b) {
        b.addEventListener('click', function () { whoW = b.getAttribute('data-w'); drawWho(el); });
      });
      $('#ad-who-re', el).addEventListener('click', function () { loadOn(function () { drawWho(el); }); });
    }
    var box = openModal('<h3 class="res-head">' + head + '</h3><div class="add-body"><p class="center muted">' + L('Loading the item list…') + '</p></div>', 'modal-add');
    if (!box) return;
    var body = $('.add-body', box);
    addCatalog().then(function (C) {
      if (!C || !body.isConnected) return;
      function weaponOf(def) { for (var i = 0; i < C.weapons.length; i++) if (C.weapons[i][0] === def) return C.weapons[i]; return null; }
      function modeStep() {
        body.innerHTML = '<div class="add-modes">' +
          '<button type="button" class="add-mode" data-m="real"><b>' + L('Item from the game') + '</b><small>' + L('Everything UCO has that is in the real game: weapons, knives, gloves, agents, music kits, pins, stickers, patches, graffiti, charms, tools, containers.') + '</small></button>' +
          '<button type="button" class="add-mode" data-m="made"><b>' + L('Made-up skin') + '</b><small>' + L('A gun or a knife with a finish it does not have in the game (like {example}). It shows the Rare Special Item picture.', { example: 'AK-47 | Whiteout' }) + '</small></button></div>';
        $$('.add-mode', body).forEach(function (b) {
          b.addEventListener('click', function () { st.mode = b.getAttribute('data-m'); st.cat = 'weapons'; st.def = 0; st.q = ''; listStep(); });
        });
      }
      function listStep() {
        var cats = st.mode === 'made' ? { weapons: 'Weapons', knives: 'Knives' } : C.cats, w = st.def ? weaponOf(st.def) : null;   // names: Admin::ADD_CATS (i18n-keys js)
        body.innerHTML = '<div class="add-top"><button type="button" class="btn btn-ghost add-back">&larr; ' + L('Back') + '</button><div class="add-cats">' +
          Object.keys(cats).map(function (k) { return '<button type="button" class="add-cat' + (k === st.cat ? ' is-on' : '') + '" data-c="' + k + '">' + esc(L(cats[k])) + '</button>'; }).join('') +   // i18n-var
          '</div></div>' + (w ? '<p class="add-where">' + esc(w[1]) + ' - ' + (st.mode === 'made' ? L('finishes it does NOT have in the game') : L('its skins')) + '</p>' : '') +
          '<div class="add-listbox"></div>';
        $('.add-back', body).addEventListener('click', function () { if (st.def) { st.def = 0; st.q = ''; listStep(); } else modeStep(); });
        $$('.add-cat', body).forEach(function (b) {
          b.addEventListener('click', function () { st.cat = b.getAttribute('data-c'); st.def = 0; st.q = ''; listStep(); });
        });
        var rows = [];
        if (st.cat === 'weapons' || st.cat === 'knives') {
          if (!w) {
            C.weapons.forEach(function (x) { if (x[3] === (st.cat === 'knives' ? 1 : 0)) rows.push(['w' + x[0], x[1], '', 0, x[2]]); });
          } else if (st.mode === 'real') {
            (C.skins[w[0]] || []).forEach(function (s) { rows.push(['s' + s[0], s[1], '', s[2], s[3]]); });
          } else {
            var own = {};
            (C.skins[w[0]] || []).forEach(function (s) { own[s[0]] = 1; });
            C.paints.forEach(function (p) { if (!own[p[0]]) rows.push(['s' + p[0], p[1], p[4] ? L('from {name}', { name: p[4] }) : '', p[2], p[3]]); });
          }
        } else {
          (C.items[st.cat] || []).forEach(function (it, i) { rows.push(['i' + i, it[1], '', it[2], it[3]]); });
        }
        addList($('.add-listbox', body), rows, function (id, q) {
          st.q = q;
          var n = +id.slice(1);
          if (id[0] === 'w') { st.def = n; st.q = ''; listStep(); return; }
          if (id[0] === 's') {
            var sk = null;
            (st.mode === 'real' ? (C.skins[w[0]] || []) : C.paints).forEach(function (s) { if (s[0] === n) sk = s; });
            if (!sk) return;
            var knife = w[3] === 1;
            formStep({ t: 0, k: w[0] + '_' + n, name: (knife ? '\u2605 ' : '') + w[1] + (n ? ' | ' + sk[1] : ''), img: st.mode === 'made' ? MADEUP_IMG : sk[3],
              ref: st.mode === 'made' ? sk[3] : '', refFrom: st.mode === 'made' ? sk[4] || '' : '', grade: sk[2], wear: n > 0, st: true, tag: true, places: w[4], charm: !!w[5], madeup: st.mode === 'made', knife: knife });
            return;
          }
          var it = C.items[st.cat][n];
          formStep({ t: ADD_T[st.cat], k: it[0], name: it[1], img: it[3], grade: it[2], wear: st.cat === 'gloves', st: st.cat === 'music',
            tag: false, places: st.cat === 'agents' ? (it[4] | 0) : 0, code: st.cat === 'agents' ? it[5] || '' : '', patch: st.cat === 'agents', charm: false });
        }, st.q);
      }
      function formStep(p) {
        var stk = [], charm = -1, cseed = '';
        // a 3D of the item + every sticker / the charm placed like the inventory's Move windows
        var m3 = /^(\d+)_(\d+)$/.exec(p.k), has3d = p.t === T.AGENT ? !!p.code   // with its patches
          : (p.t === T.SKIN || p.t === T.GLOVE) && !!m3 && +m3[2] > 0;   // vanilla (_0) = its picture, see cs3dSrc
        var swear = [];   // per place: how much of the sticker is scraped, %
        var pos = [], moved = [], cpos = null;   // per place {x, y, rot} (null = its own spot) / the charm's [x, 0, z] (null = the gun's own point)
        for (var i = 0; i < (p.places | 0); i++) { stk.push(-1); pos.push(null); moved.push(false); swear.push(0); }
        var deco = p.patch ? 'patches' : 'stickers', decoName = p.patch ? L('Patch') : L('Sticker'), canMove = has3d && !p.patch;
        body.innerHTML = '<div class="add-form' + (has3d ? ' has-3d' : '') + (p.patch ? ' is-agent' : '') + '"><div class="add-sel">' +
          addTile('x', p.name, p.madeup ? L('Made-up skin') : '', p.grade, p.img) +
          (has3d ? v3SlotHtml({ img: p.img, r: p.grade, t: p.t }, 'add-3d') +
            '<p class="muted center add-3dnote"><span class="v3-stat"></span>' + L('Drag to turn &middot; scroll to zoom') + '</p>' : '') +
          (p.ref ? '<p class="muted add-ref">' + (p.refFrom ? L('The finish (as it looks on the {name}):', { name: esc(p.refFrom) }) : L('The finish:')) + '</p><img class="add-refimg" src="' + esc(p.ref) + '" alt="" referrerpolicy="no-referrer">' : '') +
          '</div><div class="mk-form adm-form">' +
          (p.wear ? '<div class="adm-ext">' + EXTS.map(function (e, i) { return '<button type="button" class="btn btn-ghost" data-ext="' + i + '">' + e[0] + '</button>'; }).join('') + '</div>' +
            '<label>' + L('Float') + ' <input type="text" id="ad-f" inputmode="decimal" maxlength="14" value="' + (Math.random() * 0.07).toFixed(6) + '"></label>' +
            '<label>' + L('Pattern') + ' <input type="number" id="ad-s" min="0" max="1000" step="1" value="' + Math.floor(Math.random() * 1001) + '"></label>' : '') +
          (p.st ? '<label class="add-check"><input type="checkbox" id="ad-st"> StatTrak™ (' + LN(0, '1 kill', '{n} kills') + ')</label>' : '') +
          (p.tag ? '<label>' + L('Name tag') + ' <input type="text" id="ad-tag" class="adm-tag" maxlength="32" placeholder="' + esc(L('none - a fixed admin tag, max 32')) + '"></label>' : '') +
          (stk.length ? '<div class="add-row add-stk"></div>' : '') +
          (p.charm ? '<div class="add-row add-charm"></div>' : '') +
          '<div class="add-move" hidden></div>' +
          '<div class="mk-calc" id="ad-x"></div><div class="add-pick" hidden></div>' +
          (online ? '<div class="add-who" id="ad-who"></div>' : '') +
          '<div class="modal-btns"><button type="button" class="btn btn-green" id="ad-now">' + L('Add now') + '</button>' +
          '<button type="button" class="btn btn-blue" id="ad-drop">' + (online ? L('On their next drop') : L('On his next drop')) + '</button>' +
          '<button type="button" class="btn btn-ghost" id="ad-back">' + L('Back') + '</button></div>' +
          '<p class="muted add-how">' + (online ? L('<b>Add now</b> = in their inventories at once. <b>On their next drop</b> = after the next match end it waits in the drop window on the site, in its own "From the admin" slot.')
            : L('<b>Add now</b> = in his inventory at once. <b>On his next drop</b> = after the next match end it waits in the drop window on the site, in its own "From the admin" slot.')) + '</p></div></div>';
        if (online) loadOn(function () { drawWho($('#ad-who', body)); });
        var f = $('#ad-f', body), s = $('#ad-s', body), x = $('#ad-x', body), pick = $('.add-pick', body), now = $('#ad-now', body), drop = $('#ad-drop', body);
        function fval() { return f ? f.value.trim().replace(',', '.') : ''; }
        var slot3 = has3d ? $('.add-3d', body) : null, mvEl = $('.add-move', body), mvFor = '', tm3 = 0, waitSend = '', waitT = 0;
        if (slot3) slot3._stat = $('.v3-stat', body);
        /* the item as it would be, for the 3D (a bad float / pattern = 0 there) */
        function look() {
          if (p.patch) return { t: p.t, code: p.code, r: p.grade, img: p.img, stk: stk.map(function (k) { return k >= 0 ? [+C.items.patches[k][0], 0] : null; }) };
          var fv = fval(), sv = s ? s.value.trim() : '', stb = $('#ad-st', body), tg = $('#ad-tag', body);
          return { t: p.t, def: +m3[1], paint: +m3[2], r: p.grade, img: p.img, madeup: !!p.madeup, cat: p.knife ? 'knives' : '',
            wear: floatOk(fv) ? +fv : 0, seed: /^\d{1,4}$/.test(sv) ? +sv : 0, st: stb && stb.checked ? 0 : -1, tag: tg ? tg.value.trim() : '',
            stk: stk.map(function (k, i) {
              var q = pos[i] || { x: 0, y: 0, rot: 0 };
              return k >= 0 ? [+C.items[deco][k][0], swear[i] / 100, q.rot, q.x, q.y] : null;
            }),
            charm: charm >= 0 ? { k: C.items.charms[charm][0], seed: /^\d{1,6}$/.test(cseed) ? +cseed : 0, pos: cpos } : null };
        }
        function show3d(wait) {
          if (!slot3) return;
          clearTimeout(tm3);
          tm3 = setTimeout(function () {
            if (!slot3.isConnected) return;
            v3show(slot3, look());
            if (V3) V3.slotsCb = spots;
          }, wait || 0);
        }
        /* a sticker on a place this gun model has no own spot for (AK-47 place 5, ...) starts on a free spot, like in
           the inventory - until the admin moves it */
        function spots() {
          if (!slot3 || !slot3.isConnected || !canMove) return;
          var v = look(), ch = false;
          stk.forEach(function (k, i) {
            var sp = k >= 0 && !moved[i] ? freeSpot(v, i) : null;
            if (sp && (!pos[i] || pos[i].x !== sp.x || pos[i].y !== sp.y)) { pos[i] = sp; ch = true; }
          });
          if (ch) show3d(0);
          if (waitSend && !spotsWait()) { var h = waitSend; waitSend = ''; clearTimeout(waitT); send(h, true); }
        }
        /* a sticker not moved by hand gets its free spot only once the 3D told the gun model's sticker spots - Add now /
           On his next drop wait for that while the 3D loads (a slow load can take 30 s), at most 90 s; a 3D that fails =
           saved as it is */
        function spotsWait() {
          if (!slot3 || !canMove || !V3 || !V3.own || (V3.ready && !V3.live) || V3.failed === V3.key) return false;
          if (!stk.some(function (k, i) { return k >= 0 && !moved[i]; })) return false;
          return !(V3.slots && V3.base === v3base(look()));
        }
        function upd() {
          var ok = true;
          if (f) {
            var fv = fval(), fok = floatOk(fv), sv = s.value.trim(), sok = /^\d{1,4}$/.test(sv) && +sv <= 1000, e = fok ? extOf(+fv) : -1;
            $$('[data-ext]', body).forEach(function (b) { b.classList.toggle('is-on', +b.getAttribute('data-ext') === e); });
            f.classList.toggle('is-bad', !fok);
            s.classList.toggle('is-bad', !sok);
            x.innerHTML = fok ? L('Exterior: <b>{grade}</b>', { grade: EXTS[e][0] }) : L('Float: a number from 0 to 1, like 0.041169.');
            if (fok && !sok) x.innerHTML = L('Pattern: a whole number from 0 to 1000.');
            ok = fok && sok;
          }
          now.disabled = drop.disabled = !ok;
        }
        $$('[data-ext]', body).forEach(function (b) {
          b.addEventListener('click', function () {
            var e = EXTS[+b.getAttribute('data-ext')], cur = floatOk(fval()) ? +fval() : -1;
            if (cur < e[1] || cur >= e[2] || (e[2] === 1 && cur > 1)) f.value = Math.min(e[2] - 0.000001, e[1] + Math.random() * (e[2] - e[1])).toFixed(6);
            upd();
            show3d(0);
          });
        });
        if (f) { f.addEventListener('input', upd); s.addEventListener('input', upd); }
        // the 3D follows the float / pattern / StatTrak / name tag (a new look of the item: after a short rest)
        ['#ad-f', '#ad-s', '#ad-st', '#ad-tag'].forEach(function (q) {
          var e = $(q, body);
          if (e) e.addEventListener(e.type === 'checkbox' ? 'change' : 'input', function () { show3d(700); });
        });
        function chooser(list, title, done) {   // sticker / patch / charm list under the form
          pick.hidden = false;
          pick.innerHTML = '<div class="add-pick-head"><b>' + esc(title) + '</b><button type="button" class="btn btn-ghost add-pick-x">' + L('Cancel') + '</button></div><div class="add-pick-list"></div>';
          $('.add-pick-x', pick).addEventListener('click', function () { pick.hidden = true; pick.innerHTML = ''; });
          addList($('.add-pick-list', pick), list.map(function (it, i) { return ['i' + i, it[1], '', it[2], it[3]]; }), function (id) {
            pick.hidden = true;
            pick.innerHTML = '';
            done(+id.slice(1));
          });
          pick.scrollIntoView({ block: 'nearest' });
        }
        // mv: null = no Move button, else its extra classes (' is-on' = in the Move panel now, ' is-moved' = moved)
        function slotHtml(label, it, i, mv, wear) {   // wear: null = no Scraped field (patches, charm), else its %
          return '<span class="add-slot"><button type="button" class="add-slot-b" data-i="' + i + '"' + (it ? ' title="' + esc(it[1]) + '"' : '') + '>' +
            (it ? '<img src="' + esc(it[3]) + '" alt="" referrerpolicy="no-referrer">' : '<i>+</i>') + '<span>' + esc(label) +
            (it ? ': ' + esc(it[1].replace(/^(Sticker|Patch|Charm) \| /, '')) : '') + '</span></button>' +
            (it && typeof mv === 'string' ? '<button type="button" class="add-slot-m' + mv + '" data-i="' + i + '">' +
              (mv.indexOf('is-moved') >= 0 ? L('Moved') : L('Move')) + '</button>' : '') +
            (it && wear != null ? '<label class="add-slot-w" title="' + esc(L('How much of the sticker is scraped off')) + '">' + L('Scraped') +
              ' <input type="text" inputmode="numeric" maxlength="2" autocomplete="off" data-i="' + i + '" value="' + wear + '">%</label>' : '') +
            (it ? '<button type="button" class="add-slot-x" data-i="' + i + '" aria-label="' + esc(L('Remove')) + '">&times;</button>' : '') + '</span>';
        }
        function drawStk() {
          var el = $('.add-stk', body);
          if (!el) return;
          el.innerHTML = stk.map(function (k, i) {
            return slotHtml(decoName + ' ' + (i + 1), k >= 0 ? C.items[deco][k] : null, i,
              canMove ? (mvFor === 's' + i ? ' is-on' : '') + (moved[i] && pos[i] ? ' is-moved' : '') : null, p.patch ? null : swear[i]);
          }).join('');
          $$('.add-slot-b', el).forEach(function (b) {
            b.addEventListener('click', function () {
              var i = +b.getAttribute('data-i');
              chooser(C.items[deco], p.patch ? L('Patch for place {n}', { n: i + 1 }) : L('Sticker for place {n}', { n: i + 1 }), function (k) { stk[i] = k; drawStk(); spots(); show3d(0); });
            });
          });
          $$('.add-slot-m', el).forEach(function (b) { b.addEventListener('click', function () { moveStk(+b.getAttribute('data-i')); }); });
          $$('.add-slot-w input', el).forEach(function (e) {
            e.addEventListener('focus', function () { e.select(); });
            e.addEventListener('input', function () { e.value = e.value.replace(/\D/g, ''); swear[+e.getAttribute('data-i')] = +e.value || 0; show3d(mvWait()); });
          });
          $$('.add-slot-x', el).forEach(function (b) {
            b.addEventListener('click', function () {
              var i = +b.getAttribute('data-i');
              stk[i] = -1;
              pos[i] = null;
              moved[i] = false;
              swear[i] = 0;
              if (mvFor === 's' + i) closeMove(); else drawStk();
              show3d(0);
            });
          });
        }
        function drawCharm() {
          var el = $('.add-charm', body);
          if (!el) return;
          el.innerHTML = slotHtml(L('Charm'), charm >= 0 ? C.items.charms[charm] : null, 0, canMove ? (mvFor === 'c' ? ' is-on' : '') + (cpos ? ' is-moved' : '') : null) +
            (charm >= 0 ? '<label>' + L('Pattern') + ' <input type="number" id="ad-cs" min="0" max="100000" step="1" value="' + esc(cseed) + '"></label>' : '');
          $('.add-slot-b', el).addEventListener('click', function () {
            chooser(C.items.charms, L('Charm'), function (k) {
              charm = k;
              if (cseed === '') cseed = String(Math.floor(Math.random() * 100001));
              drawCharm();
              show3d(0);
            });
          });
          var mb = $('.add-slot-m', el), xb = $('.add-slot-x', el), ci = $('#ad-cs', el);
          if (mb) mb.addEventListener('click', moveCharm);
          if (xb) xb.addEventListener('click', function () { charm = -1; cseed = ''; cpos = null; if (mvFor === 'c') closeMove(); else drawCharm(); show3d(0); });
          if (ci) ci.addEventListener('input', function () { cseed = ci.value.trim(); show3d(700); });
        }
        /* the Move panel under the stickers: the sliders of the inventory's Move windows, the 3D on the left follows */
        function closeMove() {
          mvFor = '';
          mvEl.hidden = true;
          mvEl.innerHTML = '';
          drawStk();
          drawCharm();
        }
        function movePanel(title, form, homeLabel) {
          mvEl.hidden = false;
          mvEl.innerHTML = '<div class="add-move-head"><b>' + esc(title) + '</b><span class="muted">' + L('Like CS2: anywhere on the gun - watch the 3D.') + '</span></div>' +
            form + '<div class="add-move-btns"><button type="button" class="btn btn-ghost" id="am-home">' + homeLabel + '</button>' +
            '<button type="button" class="btn btn-green" id="am-done">' + L('Done') + '</button></div>';
          $('#am-done', mvEl).addEventListener('click', closeMove);
          drawStk();
          drawCharm();
          mvEl.scrollIntoView({ block: 'nearest' });
        }
        function moveStk(i) {
          if (stk[i] < 0) return;
          mvFor = 's' + i;
          movePanel(decoName + ' ' + (i + 1) + ': ' + C.items[deco][stk[i]][1].replace(/^(Sticker|Patch) \| /, ''),
            mvHtml(pos[i] || { x: 0, y: 0, rot: 0 }), L('Back to its place'));
          var mv = mvBind(mvEl, function (q) {
            var was = moved[i];
            pos[i] = q;
            moved[i] = true;
            if (!was) drawStk();
            show3d(mvWait());
          });
          $('#am-home', mvEl).addEventListener('click', function () {
            pos[i] = freeSpot(look(), i);   // a place the gun has no own spot for: its free spot
            moved[i] = false;
            mv.set(pos[i] || { x: 0, y: 0, rot: 0 });
            drawStk();
            show3d(0);
          });
        }
        function moveCharm() {
          if (charm < 0) return;
          mvFor = 'c';
          var len = charmLen(look()), q = cpos;
          movePanel(L('Charm: {name}', { name: C.items.charms[charm][1].replace(/^Charm \| /, '') }),
            '<div class="mv-form">' + mvRow('x', L('Back to front'), len[0], len[1], 0.5, q ? q[0] : Math.round(len[1] * 0.4)) +
            mvRow('z', L('Down / up'), -4, 4, 0.1, q ? q[2] : 0) + '</div>', L('The gun\'s own spot'));
          var ix = $('[data-mv="x"]', mvEl), iz = $('[data-mv="z"]', mvEl);
          function labels() {
            $('[data-mvv="x"]', mvEl).textContent = cpos ? cpos[0].toFixed(1) : '-';
            $('[data-mvv="z"]', mvEl).textContent = cpos ? cpos[2].toFixed(1) : '-';
          }
          function ch() {
            var was = !!cpos;
            cpos = [+ix.value, 0, +iz.value];
            labels();
            if (!was) drawCharm();
            show3d(350);
          }
          ix.addEventListener('input', ch);
          iz.addEventListener('input', ch);
          $('#am-home', mvEl).addEventListener('click', function () { cpos = null; labels(); drawCharm(); show3d(0); });
          labels();
        }
        drawStk();
        drawCharm();
        upd();
        show3d(0);
        $('#ad-back', body).addEventListener('click', function () { clearTimeout(tm3); clearTimeout(waitT); waitSend = ''; v3hide(); listStep(); });
        function send(how, go) {
          if (!go && spotsWait()) {
            waitSend = how;
            now.disabled = drop.disabled = true;
            x.innerHTML = L('Putting the stickers on the 3D gun first, so that none covers another&hellip;');
            clearTimeout(waitT);
            (function tick(n) {
              waitT = setTimeout(function () {
                if (!waitSend || !body.isConnected) return;
                if (spotsWait() && n < 90) { tick(n + 1); return; }
                var h = waitSend;
                waitSend = '';
                send(h, true);
              }, 1000);
            })(1);
            show3d(0);
            return;
          }
          var tag = $('#ad-tag', body), stb = $('#ad-st', body);
          var spec = { t: p.t, k: p.k, wear: fval(), seed: s ? s.value.trim() : '', st: !!(stb && stb.checked), tag: tag ? tag.value.trim() : '',
            stk: stk.map(function (k) { return k >= 0 ? C.items[deco][k][0] : ''; }), charm: charm >= 0 ? C.items.charms[charm][0] : '', cseed: charm >= 0 ? cseed : '',
            stkpos: stk.map(function (k, i) { return k >= 0 && pos[i] ? [pos[i].x, pos[i].y, pos[i].rot] : null; }), cpos: charm >= 0 ? cpos : null,
            stkwear: stk.map(function (k, i) { return k >= 0 && !p.patch ? swear[i] : null; }) };
          now.disabled = drop.disabled = true;
          if (online) {
            var wsel = $('#ad-who-acc', body), wcnt = $('#ad-who-cnt', body);
            var wb = { spec: spec, how: how, who: whoW, acc: whoW === 'one' && wsel ? +wsel.value || 0 : 0, n: whoW === 'random' && wcnt ? +wcnt.value || 0 : 0 };
            if (whoW === 'one' && !wb.acc) { toast(L('Pick a player under "Who gets it".'), true); upd(); return; }
            if (whoW === 'random' && wb.n < 1) { toast(L('How many players: 1 or more.'), true); upd(); return; }
            post('/act/admin/give_online', wb, true).then(function (res) {
              if (res) {
                toast((how === 'now' ? L('Added now: {item} &rarr; {names}.', { item: esc(p.name), names: esc((res.names || []).join(', ')) })
                  : L('On the next drop: {item} &rarr; {names}.', { item: esc(p.name), names: esc((res.names || []).join(', ')) })));
                loadOn(function () { drawWho($('#ad-who', body)); });
              }
              upd();
            });
            return;
          }
          adminPost('/act/admin/give', { spec: spec, how: how }).then(function (res) {
            if (!res) { upd(); return; }
            if (res.gifts) adminGiftsSet(res.gifts);
            toast((how === 'now' ? L('Added to his inventory: {item}.', { item: esc(p.name) }) : L('Waits for his next drop: {item}.', { item: esc(p.name) })));
            upd();
          });
        }
        now.addEventListener('click', function () { send('now'); });
        drop.addEventListener('click', function () { send('drop'); });
      }
      modeStep();
    });
  }
  /* "On his next drop: N" in the header: the player's admin gifts not claimed yet, each can be taken back */
  function adminGiftsSet(g) {
    D.adminGifts = g || { list: [], kits: {} };
    mergeKits(D.adminGifts.kits);
    var b = $('#adm-gifts');
    if (!b) return;
    var n = (D.adminGifts.list || []).length;
    b.hidden = n === 0;
    b.innerHTML = L('On his next drop: <b>{n}</b>', { n: n });
  }
  function adminGiftsModal() {
    var list = (D.adminGifts && D.adminGifts.list) || [];
    var box = openModal('<h3 class="res-head">' + L('On the next drop of {name}', { name: esc(D.viewOf.name || '') }) + '</h3>' +
      '<p class="center muted care-sub">' + L('Ready = his match end came, it waits in his drop window on the site. Not ready = it waits for his next match end.') + '</p>' +
      '<div class="care-gift-grid">' + list.map(function (g) {
        return '<div class="add-gift">' + tileHtml(g.v, { id: 'g' + g.id, nolock: true }) + '<span class="' + (g.ready ? 'adm-on' : 'muted') + '">' +
          (g.ready ? L('Ready') : L('Not ready')) + '</span><button type="button" class="btn btn-ghost" data-g="' + g.id + '">' + L('Take back') + '</button></div>';
      }).join('') + '</div><div class="modal-btns"><button type="button" class="btn btn-ghost" data-close>' + L('Close') + '</button></div>', 'modal-care');
    if (!box) return;
    $$('[data-g]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        b.disabled = true;
        adminPost('/act/admin/gift/cancel', { id: +b.getAttribute('data-g') }).then(function (res) {
          if (!res) { b.disabled = false; return; }
          adminGiftsSet(res.gifts);
          toast(L('Taken back.'));
          if ((D.adminGifts.list || []).length) adminGiftsModal(); else closeModal();
        });
      });
    });
  }
  function adminAddInit() {
    var o = $('#adm-add-online');   // the admin panel: for players on the server
    if (o) o.addEventListener('click', function () { adminAddModal(true); });
    var b = $('#adm-add');
    if (!b || !D || !D.readOnly || !D.viewOf) return;
    b.addEventListener('click', adminAddModal);
    var g = $('#adm-gifts');
    if (g) g.addEventListener('click', adminGiftsModal);
    adminGiftsSet(D.adminGifts);
  }

  /* ---------- inventory page ---------- */
  function inventoryPage() {
    var grid = $('#inv-grid');
    if (!grid || !D || !D.items) return;
    var st = { cat: 'all', sort: savedPick('dd-sort', 'newest'), q: '' };
    var newest = function (a, b) { return b.acq - a.acq || b.uid - a.uid; };
    function render() {
      var q = st.q.toLowerCase();
      var list = D.items.filter(function (v) {
        if (st.cat !== 'all' && v.cat !== st.cat) return false;
        if (q && (v.full + ' ' + (v.tag || '') + ' ' + (v.label || '') + ' ' + (v.grade || '')).toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
      list.sort(function (a, b) {
        if (st.sort === 'quality') return b.r - a.r || newest(a, b);
        if (st.sort === 'value') return (b.value || 0) - (a.value || 0) || newest(a, b);
        if (st.sort === 'alpha') return fullName(a).localeCompare(fullName(b)) || newest(a, b);
        if (st.sort === 'equipped') return (b.eq.length > 0) - (a.eq.length > 0) || newest(a, b);
        return newest(a, b);
      });
      paintGrid(grid, list.map(function (v) { return tileHtml(v); }));
      $('#inv-empty').hidden = list.length > 0 || !D.signedIn;
      var c = $('#inv-count');
      if (c) c.textContent = LN(list.length, '1 item', '{n} items') + (list.length !== D.items.length ? ' ' + L('of {all}', { all: D.items.length }) : '');
      /* value of the picked group at the right end of the bar (Everything = whole inventory), the search does not change
         it */
      var iv = $('#inv-value');
      if (iv) {
        var sum = 0;
        D.items.forEach(function (v) { if (st.cat === 'all' || v.cat === st.cat) sum += +v.value || 0; });
        var li = $('#dd-cat .dd-menu li.is-active');
        iv.innerHTML = L('{group} value <b>{money}</b>', { group: esc(st.cat === 'all' || !li ? L('Inventory') : liName(li)), money: money(sum) });
      }
      /* every group of the menu shows how many items it has (Everything = whole inventory), the search does not change
         it */
      var cnt = { all: D.items.length };
      D.items.forEach(function (v) { cnt[v.cat] = (cnt[v.cat] || 0) + 1; });
      $$('#dd-cat .dd-menu li').forEach(function (x) {
        if (!$('.dd-name', x)) x.innerHTML = '<span class="dd-name">' + esc(x.textContent) + '</span><span class="dd-n"></span>';
        $('.dd-n', x).textContent = cnt[x.getAttribute('data-v')] || 0;
      });
    }
    grid.addEventListener('click', function (e) {
      var t = e.target.closest('.tile');
      if (!t) return;
      e.stopPropagation();
      var v = byUid(+t.getAttribute('data-id'));
      if (D.readOnly) { if (v) inspectModal(v); return; }   // admin panel: look only = Inspect, no menu
      showCtx(v, e.clientX, e.clientY);
    });
    dropdown('dd-cat', function (v) { st.cat = v; render(); });
    dropdown('dd-sort', function (v) { st.sort = v; render(); }, true);
    var s = $('#inv-search');
    if (s) s.addEventListener('input', function () { st.q = s.value.trim(); render(); });
    $('.grid-wrap').addEventListener('scroll', hideCtx);
    invHooks.push(render);
    render();
  }

  /* ---------- loadout page (Panorama wheel) ---------- */
  function loadoutPage() {
    var wrap = $('#lo-grid');
    if (!wrap || !D || !D.cols) return;
    var side = D.side, tab = D.tab, lsort = savedPick('dd-lsort', 'quality');
    /* CS2 loadout screen: left the gear column, then the game's own columns - Starting Pistol + Other Pistols, Mid-Tier,
       Rifles. Every gun is its own place (USP-S and P2000 both, M4A4 and M4A1-S both). A place is picked -> its items on
       the right. */
    var GUN_TABS = ['pistol', 'smg', 'rifle', 'heavy'];
    var GEAR = ['agent', 'gloves', 'knife', 'zeus', 'music', 'coin', 'spray'];
    var NAMES = { zeus: 'Zeus x27', knife: L('Knife'), gloves: L('Gloves'), agent: L('Agent'), music: L('Music Kit'), coin: L('Pin / Medal'), spray: L('Graffiti') };
    var DF = D.defaults || {};
    var isGun = GUN_TABS.indexOf(tab) >= 0, selG = null;
    function colsOf() { return D.cols[side] || {}; }
    /* first pick from the address (/loadout/<tab>): a gun tab = the first gun of that kind */
    function firstGun() {
      var c = colsOf(), mid = c.mid || [];
      if (tab === 'heavy' || (!isGun && D.tab === 'heavy')) return mid[Math.max(0, mid.length - 5)];
      if (D.tab === 'smg') return mid[0];
      if (D.tab === 'rifle') return (c.rifle || [])[0];
      return (c.start || [])[0];
    }
    function findGun(def) {
      var c = colsOf(), out = null;
      ['start', 'other', 'mid', 'rifle'].forEach(function (k) { (c[k] || []).forEach(function (g) { if (g.def === def) out = g; }); });
      return out;
    }
    if (isGun) { tab = 'gun'; selG = firstGun(); }
    function slotOf(g) { return isGun ? g.def : SLOT[tab]; }
    /* the side's defaults for a slot: [{def, name, img}] (def = value for /act/default) */
    function defaults(g) {
      if (isGun) return [{ def: 0, name: g.name, sub: L('Default'), img: g.img }];
      if (tab === 'zeus') {   // own tab, one slot for both sides: the gun def 31
        var z = D.zeus || {};
        return [{ def: 0, name: z.name || NAMES.zeus, sub: L('Default'), img: z.img || '' }];
      }
      if (tab === 'knife') {
        var own = side === 't' ? { def: 0, name: L('Default T knife'), img: DF.knife_59 } : { def: 0, name: L('Default CT knife'), img: DF.knife_42 };
        var other = side === 't' ? { def: 42, name: L('Default CT knife'), img: DF.knife_42 } : { def: 59, name: L('Default T knife'), img: DF.knife_59 };
        return [own, other];
      }
      if (tab === 'music') {
        // kit 70 "Valve, CS:GO" = the one CS:GO players have free next to CS2; kit 2 = the CS:GO 2012 music (in the game
        // its name shows as #musickit_valve_csgo_02)
        return [{ def: 0, name: 'CS2', sub: 'Valve', img: DF.music_1 }, { def: 70, name: 'CS:GO', sub: 'Valve', img: DF.music_70 },
          { def: 2, name: 'CS:GO 2012', sub: 'Valve', img: DF.music_2 }, { def: 999, name: L('None'), sub: L('No music'), img: '' }];
      }
      if (tab === 'gloves') return [{ def: 0, name: L('Default gloves'), img: DF.gloves }];
      if (tab === 'agent') return [{ def: 0, name: L('Default agent'), img: side === 't' ? DF.agent_t : DF.agent_ct }];
      return [{ def: 0, name: L('Nothing'), sub: '', img: '' }];
    }
    function fits(v, g) {
      if (v.locked || (v.sides || []).indexOf(side) < 0) return false;
      switch (tab) {
        case 'knife': return v.cat === 'knives';
        case 'zeus': return v.t === T.SKIN && v.cat === 'weapons' && v.def === SLOT.zeus;
        case 'gloves': return v.t === T.GLOVE;
        case 'agent': return v.t === T.AGENT && v.team === side;
        case 'music': return v.t === T.MUSIC;
        case 'coin': return v.t === T.COIN;
        case 'spray': return v.t === T.GRAFFITI;
      }
      return v.t === T.SKIN && v.cat === 'weapons' && v.def === g.def;
    }
    /* what is worn in a slot: { v: row view } or { d: default entry } */
    function worn(g) {
      var w = ((D.slots || {})[side] || {})[slotOf(g)];
      if (typeof w === 'number') { var v = byUid(w); if (v) return { v: v }; }
      var def = w && typeof w === 'object' ? (w.def | 0) : 0;
      var list = defaults(g), d = list[0];
      list.forEach(function (x) { if (x.def === def) d = x; });
      return { d: d };
    }
    function wornView(g) {
      var w = worn(g);
      if (w.v) return { name: displayName(w.v), sub: w.v.sub || w.v.label || '', img: w.v.img, st: hasST(w.v), r: w.v.r, v: w.v };
      return { name: w.d.name, sub: w.d.sub === undefined ? L('Default') : w.d.sub, img: w.d.img, st: false, r: -1 };
    }
    function defTile(d, id, on) {
      return '<div class="tile is-default' + (on ? ' is-sel' : '') + '" data-id="' + esc(id) + '">' +
        '<div class="tile-pic" style="--rc:#b0c3d9">' + (d.img ? '<img src="' + esc(d.img) + '" alt="" loading="lazy">' : '<span class="none-mark"></span>') +
        (on ? '<div class="dots"><span class="dot dot-' + side + '"></span></div>' : '') + '</div>' +
        '<div class="tile-name">' + esc(d.name) + '</div>' + (d.sub === '' ? '' : '<div class="tile-skin">' + esc(d.sub || L('Default')) + '</div>') + '</div>';
    }

    /* one place of the grid: the worn item's picture, the gun's name, the skin's name.
       Uses the page's tab / isGun of THAT place (set by the caller) for worn() / defaults(). */
    function slotHtml(key, g, label, sel) {
      var w = wornView(g), gun = key.charAt(0) === 'w';   // 'w<def>' = a gun, else a gear tab ('gloves' ...)
      return '<button type="button" class="lo-slot' + (gun ? '' : ' is-gear') + (sel ? ' is-sel' : '') + (w.v ? ' is-worn' : '') + '" data-k="' + esc(key) + '"' +
        (w.r >= 0 ? ' style="--rc:' + esc(rc(w.r)) + '"' : '') + ' title="' + esc(label + (w.v ? ' - ' + w.name : '')) + '">' +
        (w.img ? '<img src="' + esc(w.img) + '" alt="" referrerpolicy="no-referrer" loading="lazy">' : '<span class="none-mark"></span>') +
        (gun ? '<span class="ls-name">' + esc(label) + '</span><span class="ls-sub' + (w.st ? ' tile-st' : '') + '">' + esc(w.v ? (w.v.sub || '') : '') + '</span>' : '') +
        '</button>';
    }
    function renderGrid() {
      // the gear (agent, gloves, knife ...) sits up in the Loadout bar next to T / CT; the guns get the whole width
      var c = colsOf(), keepTab = tab, keepGun = isGun, gh = '', h = '', gw = $('#lo-gear');
      GEAR.forEach(function (t) {
        tab = t; isGun = false;
        gh += slotHtml(t, { def: SLOT[t], name: NAMES[t], img: '' }, NAMES[t], !keepGun && keepTab === t);
      });
      if (gw) gw.innerHTML = gh; else h = '<div class="lo-gear">' + gh + '</div>';
      tab = 'gun'; isGun = true;
      function guns(list) {
        return (list || []).map(function (g) { return slotHtml('w' + g.def, g, g.name, keepGun && selG && selG.def === g.def); }).join('');
      }
      // the player's own CS2 loadout (read by the game server): 5 guns per column like the game's screen;
      // not seen by a server yet: every gun of the side
      var mine = !!(D.mine || {})[side];
      h += '<div class="lo-col"><h4>' + L('Starting Pistol') + '</h4>' + guns(c.start) + '<h4>' + L('Other Pistols') + '</h4>' + guns(c.other) + '</div>' +
        (mine ? '<div class="lo-col"><h4>' + L('Mid-Tier') + '</h4>' + guns(c.mid) + '</div>'
          : '<div class="lo-col lo-col-2"><h4>' + L('Mid-Tier') + '</h4><div class="lo-two">' + guns(c.mid) + '</div></div>') +
        '<div class="lo-col"><h4>' + L('Rifles') + '</h4>' + guns(c.rifle) + '</div>';
      tab = keepTab; isGun = keepGun;
      wrap.innerHTML = h;
      wrap.classList.toggle('is-mine', mine);
      var note = $('#lo-note');
      if (note) {
        note.hidden = !D.signedIn;
        note.textContent = mine
          ? L('These are the guns of your own CS2 loadout. Change them in the game (Loadout) - this page follows within a few seconds while you are on the server.')
          : L('These are all guns of the side. Join the server once: then only the guns of your own CS2 loadout show here, like in the game.');
      }
      $$('.lo-slot', wrap).concat(gw ? $$('.lo-slot', gw) : []).forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-k');
          if (k.charAt(0) === 'w') { selG = findGun(+k.slice(1)); isGun = true; tab = 'gun'; }
          else { tab = k; isGun = false; selG = null; }
          render();
          var r = $('.lo-right');
          if (r && window.innerWidth < 900) r.scrollIntoView({ block: 'start', behavior: 'smooth' });
        });
      });
    }
    function renderList() {
      var g = isGun ? selG : { def: SLOT[tab], name: NAMES[tab], img: '' };
      if (!g) return;
      var h = [], w = worn(g);
      var items = (D.items || []).filter(function (v) { return fits(v, g); });
      items.sort(function (a, b) {
        if (lsort === 'alpha') return fullName(a).localeCompare(fullName(b));
        if (lsort === 'newest') return b.acq - a.acq || b.uid - a.uid;
        if (lsort === 'value') return (b.value || 0) - (a.value || 0);
        return b.r - a.r || (b.value || 0) - (a.value || 0);
      });
      defaults(g).forEach(function (d) { h.push(defTile(d, 'd' + slotOf(g) + ':' + d.def, !w.v && w.d.def === d.def)); });
      items.forEach(function (v) {
        var on = !!(w.v && w.v.uid === v.uid);
        h.push(tileHtml(v, { dots: on ? [side] : [], sel: on }));
      });
      paintGrid($('#slot-items'), h);
      $('#slot-title').textContent = (isGun ? g.name : NAMES[tab]) + ' · ' + L(SIDE_NAME[side]);   // i18n-var
      $('#slot-empty').hidden = items.length > 0;
    }
    function render() {
      if (isGun) selG = (selG && findGun(selG.def)) || firstGun();   // T has no P2000 / USP-S: the first gun of the side
      renderGrid();
      renderList();
    }

    $('#slot-items').addEventListener('click', function (e) {
      var t = e.target.closest('.tile');
      if (!t) return;
      if (!D.signedIn) { signInFirst(); return; }
      if (t.classList.contains('is-sel')) return;
      var id = t.getAttribute('data-id');
      if (id.charAt(0) === 'd') {
        var p = id.slice(1).split(':');
        post('/act/default', { side: side, slot: +p[0], def: +p[1] }).then(function (res) { if (res) toast(L('Done. In game from your next spawn.')); });
        return;
      }
      var v = byUid(+id);
      if (v) equip(v, side);
    });
    function setSide(s) {
      side = s;
      $$('.team-toggle button').forEach(function (x) {
        var on = x.getAttribute('data-team') === s;
        x.classList.toggle('is-active', on); x.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      history.replaceState(null, '', location.pathname + '?team=' + side);
      render();
    }
    $$('.team-toggle button').forEach(function (b) {
      b.addEventListener('click', function () { setSide(b.getAttribute('data-team')); });
    });
    dropdown('dd-lsort', function (v) { lsort = v; renderList(); }, true);
    invHooks.push(render);
    render();
  }

  /* ---------- case page ---------- */
  /* Own sounds in /snd/, made by tools/make_sounds.py (no Valve sounds on the website).
     Web Audio: many short ticks without delay. "uco_snd" = 0 -> muted. */
  var Snd = (function () {
    var ctx = null, out = null, bufs = {}, last = {};
    var MASTER = 0.35;   // the files are near full scale: everything goes through this
    function on() { try { return localStorage.getItem('uco_snd') !== '0'; } catch (e) { return true; } }
    function load(name) {
      if (!ctx) return null;
      if (!bufs[name]) {
        bufs[name] = fetch('/snd/' + name + '.wav').then(function (r) { return r.arrayBuffer(); })
          .then(function (a) { return new Promise(function (ok, no) { ctx.decodeAudioData(a, ok, no); }); })
          .catch(function () { return null; });
      }
      return bufs[name];
    }
    /* fade = a new copy of this sound fades the last one out over 40 ms instead of stacking on it (reel ticks: many items
       pass quickly) */
    function play(name, vol, fade) {
      if (!on() || !ctx) return;
      var p = load(name);
      if (p) p.then(function (b) {
        if (!b) return;
        var src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
        g.gain.value = vol == null ? 0.6 : vol;
        src.buffer = b;
        src.connect(g).connect(out);
        if (fade) {
          var prev = last[name];
          if (prev) {
            prev.g.gain.setValueAtTime(prev.g.gain.value, t);
            prev.g.gain.linearRampToValueAtTime(0, t + 0.04);
            try { prev.src.stop(t + 0.05); } catch (e) { /* already ended */ }
          }
          last[name] = { src: src, g: g };
        }
        src.start(t);
      });
    }
    return {
      on: on,
      set: function (v) { try { localStorage.setItem('uco_snd', v ? '1' : '0'); } catch (e) { /* private mode */ } },
      /* inside a click: browsers start sound only after the player did something */
      wake: function (names) {
        if (!ctx) {
          var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
          ctx = new C(); out = ctx.createGain(); out.gain.value = MASTER; out.connect(ctx.destination);
        }
        if (ctx.state === 'suspended') ctx.resume();
        (names || []).forEach(load);
      },
      play: play,
      /* grade 1..6 (+ knives / gloves) -> own_win_0 .. own_win_5 */
      grade: function (r) { return Math.max(0, Math.min(5, (r >= 7 ? 6 : r) - 1)); }
    };
  })();

  /* ---------- reel (case opening, Trade Up result) ---------- */
  function reelTile(it, special) {
    return '<div class="reel-tile' + (special ? ' is-special' : '') + '" style="--rc:' + esc(special ? '#e4ae39' : rc(it.r)) + '">' +
      (special ? '<span class="special-mark">&#9733;</span>' : '<img src="' + esc(it.img) + '" alt="" referrerpolicy="no-referrer">') +
      '<div class="rt-name">' + esc(special ? '★ ' + L('Rare Special Item') + ' ★' : it.name) + '</div>' +
      '<div class="rt-skin">' + esc(special ? '' : it.sub) + '</div></div>';
  }
  /* one tick for every item that passes the line in the middle, like the game */
  function ticks(reel, rb, tw, until) {
    var last = -1, lastAt = 0;
    function step() {
      var m = /matrix\(([^)]+)\)/.exec(getComputedStyle(reel).transform), x = m ? -parseFloat(m[1].split(',')[4]) : 0;
      var at = Math.floor((x + rb.clientWidth / 2) / tw), now = Date.now();
      // fast start: tiles pass quicker than ticks can be told apart - at most one tick every 70 ms
      if (at !== last) { if (last >= 0 && now - lastAt >= 70) { Snd.play('own_tick', 0.4, true); lastAt = now; } last = at; }
      if (Date.now() < until) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function casePage() {
    var box = $('.case-page');
    if (!box || !D || !D.case) return;
    var c = D.case, busy = false;
    /* while the reel spins: Open / x1..x5 / Buy can not be pressed (a button that was off before - signed out - stays off) */
    function setBusy(on) {
      busy = on;
      $$('#case-open, #case-buy, #case-n [data-n]').forEach(function (b) {
        if (b.__off == null) b.__off = b.disabled;
        b.disabled = on || b.__off;
      });
    }
    /* cosmetic strip only (the result comes from the site): grades weighted 5^k like the real roll */
    var grades = [];
    c.items.forEach(function (i) { if (grades.indexOf(i.r) < 0) grades.push(i.r); });
    grades.sort(function (a, b) { return a - b; });
    function filler() {
      if (!c.items.length) return null;
      var n = grades.length, sum = 0, w = {};
      grades.forEach(function (g, i) { w[g] = Math.pow(5, n - 1 - i); sum += w[g]; });
      var x = Math.random() * sum, g = grades[0];
      for (var i = 0; i < n; i++) { x -= w[grades[i]]; if (x <= 0) { g = grades[i]; break; } }
      var list = c.items.filter(function (it) { return it.r === g; });
      return list[Math.floor(Math.random() * list.length)];
    }
    function setOwned(n) { D.owned = n; var o = $('#case-owned'); if (o) o.textContent = n; }
    function resultModal(v, special) {
      // a terminal is never opened like a case: after a purchase = unseal ANOTHER terminal
      var b = openModal('<h3 class="res-head">' + (special ? '★ ' + L('Rare Special Item') + ' ★' : L('You got')) + '</h3>' + detailHtml(v, '', 2500) +
        (c.terminal ? '<p class="muted center">' + L('The deal is done - the terminal is discarded.') + '</p>' : '') +
        resFoot(v, '<button type="button" class="btn btn-green" id="res-again">' + (c.terminal ? L('Unseal another terminal') : L('Open another')) + '</button>' +
        '<a class="btn btn-ghost" href="/inventory">' + L('Inventory') + '</a>'), 'modal-item modal-result');
      if (!b) return;
      $('.dt', b).classList.add('is-reveal');
      gotHook(b, v);
      resLastHook(b, v);
      $('#res-again', b).addEventListener('click', function () { closeModal(); if (c.terminal) unseal(); else open(); });
    }
    var sb = $('#case-snd');
    function sndBtn() { if (sb) { sb.textContent = Snd.on() ? L('Sound: on') : L('Sound: off'); sb.setAttribute('aria-pressed', Snd.on() ? 'true' : 'false'); } }
    if (sb) sb.addEventListener('click', function () { Snd.set(!Snd.on()); sndBtn(); });
    sndBtn();
    /* several cases at once: one small tile per item, a tile opens its own "You got" window */
    function multiModal(got) {
      var sum = 0, h = '';
      got.forEach(function (g, k) { sum += g.item.value || 0; h += tileHtml(g.item, { id: k, delay: k * 60, wait: 2500 }); });
      var b = openModal('<h3 class="res-head">' + L('You got {n} items', { n: got.length }) + '</h3><div class="grid res-multi">' + h + '</div>' +
        '<div class="mk-calc">' + L('Total value <b>{money}</b>', { money: money(sum) }) + '</div>' +
        '<div class="modal-btns"><button type="button" class="btn btn-green" id="res-again">' + L('Open {n} more', { n: got.length }) + '</button>' +
        '<a class="btn btn-ghost" href="/inventory">' + L('Inventory') + '</a></div>', 'modal-item modal-multi');
      if (!b) return;
      $$('.tile', b).forEach(function (t) {
        t.addEventListener('click', function () { var g = got[+t.dataset.id]; resultModal(g.item, g.special); });
      });
      $('#res-again', b).addEventListener('click', function () { closeModal(); open(); });
    }
    var count = 1;
    $$('#case-n [data-n]').forEach(function (b) {
      b.addEventListener('click', function () {
        count = +b.dataset.n;
        $$('#case-n [data-n]').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      });
    });
    function open() {
      if (busy) return;
      setBusy(true);
      // the case unlocks first (short unlock sound), THEN the reel spins - like the game
      var UNLOCK_MS = 450, t0 = Date.now();
      Snd.wake(['own_unlock', 'own_tick']);
      Snd.play('own_unlock', 0.6);
      post('/act/open', { key: c.key, n: count }).then(function (res) {
        if (!res) { setBusy(false); return; }
        setOwned(res.owned);
        var got = res.items || [{ item: res.item, special: res.special }];
        got.forEach(function (g) { g3dWarm(g.item); });   // 3D icons drawn while the reel spins (5.9 s)
        // sounds follow the best item of the batch
        var best = -1;
        got.forEach(function (g) { best = Math.max(best, Snd.grade(g.special ? 7 : g.item.r)); });
        var aw = 'own_win_' + best, rv = best >= 2 ? aw : '';
        Snd.wake([aw]);
        var st = $('#reel-stack');
        st.className = 'reel-stack' + (got.length > 1 ? ' is-multi' : '');
        st.innerHTML = got.map(function () { return '<div class="reel-box"><div class="reel"></div><div class="reel-mark"></div></div>'; }).join('');
        var WIN = 48, wins = [], spins = [];
        function fill() {
          if (!c.items.length) return reelTile(c.rare[Math.floor(Math.random() * c.rare.length)], false);
          if (c.special && Math.random() < 0.012) return reelTile(null, true);
          return reelTile(filler(), false);
        }
        got.forEach(function (g, k) {
          var v = g.item, h = '';
          var win = { r: v.r, img: v.img, name: displayName(v), sub: v.sub };
          for (var i = 0; i < WIN; i++) h += fill();
          var rb = st.children[k], reel = $('.reel', rb);
          reel.innerHTML = h + reelTile(win, false);
          var tile = reel.children[WIN], tw = tile.offsetWidth + 8;
          // enough tiles after the winner to fill the right half of the reel (wide screens / small multi tiles)
          h = '';
          for (i = Math.ceil(rb.clientWidth / 2 / tw) + 2; i > 0; i--) h += fill();
          reel.insertAdjacentHTML('beforeend', h);
          var jitter = (Math.random() * 0.7 - 0.35) * tile.offsetWidth;
          wins.push(tile);
          spins.push({ rb: rb, reel: reel, tw: tw, target: WIN * tw + tile.offsetWidth / 2 - rb.clientWidth / 2 + jitter });
        });
        st.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        setTimeout(spin, Math.max(0, UNLOCK_MS - (Date.now() - t0)));   // reel waits until the unlock sound is over
        function spin() {
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              spins.forEach(function (s) {
                s.reel.style.transition = 'transform 5.6s cubic-bezier(.1, .62, .12, 1)';
                s.reel.style.transform = 'translateX(' + (-s.target) + 'px)';
              });
              ticks(spins[0].reel, spins[0].rb, spins[0].tw, Date.now() + 5650);   // one reel ticks, not all of them
            });
          });
          // reel stops: blue and up start 0.3 s before the window (they begin with a rise), the two lowest grades with it
          setTimeout(function () { if (rv) Snd.play(rv, 0.6); }, 5600);
          setTimeout(function () {   // unlock 0.45 s + 5.9 s: keep in step with Econ::REEL_SECS (game chat line waits for it)
            if (!rv) Snd.play(aw, 0.6);
            wins.forEach(function (t) { t.classList.add('is-win'); });
            setBusy(false);
            if (got.length === 1) resultModal(got[0].item, got[0].special);
            else multiModal(got);
          }, 5900);
        }
      });
    }
    // leaving / reloading while the reel spins asks first (the browser's own "Leave site?")
    window.addEventListener('beforeunload', function (e) { if (busy) { e.preventDefault(); e.returnValue = ''; } });

    /* CS2 terminal: unseal -> ONE offered item with its price; buy it (pay the price -> inventory) or decline (next
       offer); the 5th decline destroys the terminal. The offer is kept by the site (Econ::terminal*).
       Like the game's UP-Link (csgo_english dealer_offer_* / user_btn_*): the declined offers stay listed, the last one
       is the Final Offer, Accept / Decline, Max Offer Limit, expiry */
    var ORD = [   // i18n-keys-begin
      '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];   // i18n-keys-end
    var LIMITS = [0, 0.5, 1, 2, 5, 10, 25, 50, 100, 250, 500, 1000, 2500];
    function limitSel(id, cur) {
      return '<select id="' + id + '" class="term-lim-sel">' + LIMITS.map(function (l) {
        return '<option value="' + l + '"' + (Math.abs(l - (+cur || 0)) < 0.001 ? ' selected' : '') + '>' + (l ? money(l) : L('No limit')) + '</option>';
      }).join('') + '</select>';
    }
    function offerModal(o) {
      var left = o.max - o.declines, last = left <= 1;
      var hrs = Math.max(0, Math.ceil(((o.expires || 0) * 1000 - Date.now()) / 3600000));
      var old = (o.declined || []).map(function (d, i) {
        return '<div class="term-old" style="--rc:' + esc(rc(d.r)) + '">' + (d.img ? '<img src="' + esc(d.img) + '" alt="" referrerpolicy="no-referrer">' : '') +
          '<span class="term-old-n">' + L('{nth} Offer - Declined', { nth: ORD[i] ? L(ORD[i]) : String(i + 1) }) + '</span><b title="' +   // i18n-var
          esc(d.name + (d.sub ? ' | ' + d.sub : '')) + '">' + esc(d.name + (d.sub ? ' | ' + d.sub : '')) + '</b>' +
          '<i>' + money(d.price) + '</i></div>';
      }).join('');
      var b = openModal('<h3 class="res-head">UP-Link &middot; ' + esc(o.name) + '</h3>' +
        (old ? '<div class="term-chat">' + old + '</div>' : '') +
        '<div class="term-cur">' + (last ? L('Final offer') : L('Offer #{n}', { n: o.declines + 1 })) + '</div>' +
        detailHtml(o.item, '', 0) +
        '<div class="term-row"><span class="mk-calc">' + L('Price <b>{price}</b> &middot; your balance {money}', { price: money(o.price), money: money(D.balance) }) + '</span>' +
        '<label>' + L('Max offer limit') + ' ' + limitSel('term-lim', o.limit) + '</label>' +
        '<span class="muted">' + L('Expires in {n} h', { n: hrs }) + '</span></div>' +
        '<p class="muted term-left">' + (last ? L('Final offer: declining it discards the terminal - you get nothing.')
          : L('Decline this offer and see another one ({n} more after this, then the final offer).', { n: left - 1 })) +
          ' ' + L('After a purchase the terminal is discarded.') + '</p>' +
        '<div class="modal-btns"><button type="button" class="btn btn-green" id="term-buy">' + (last ? L('Accept final offer {money}', { money: money(o.price) }) : L('Accept offer {money}', { money: money(o.price) })) + '</button>' +
        '<button type="button" class="btn btn-ghost" id="term-no">' + (last ? L('Decline final offer') : L('Decline offer')) + '</button></div>',
        'modal-item modal-result modal-term');
      if (!b) return;
      $('.dt', b).classList.add('is-reveal');
      gotHook(b, o.item);
      var sure = false;
      $('#term-lim', b).addEventListener('change', function () {
        var l = +this.value;
        try { localStorage.setItem('ucoTermLimit', String(l)); } catch (e) { /* private mode */ }
        post('/act/term_limit', { limit: l }).then(function (res) {
          if (!res) return;
          if (res.offer) D.offer = res.offer;
          toast(l ? L('Max offer limit updated to {money} - it counts from the next offer.', { money: money(l) }) : L('Max offer limit removed.'));
        });
      });
      $('#term-buy', b).addEventListener('click', function () {
        var btn = this;
        btn.disabled = true;
        post('/act/term_buy', { tok: o.tok }).then(function (res) {
          if (!res) { btn.disabled = false; return; }
          D.offer = null;
          termBtn();
          Snd.play('own_win_0', 0.6);
          resultModal(res.item, res.special);
        });
      });
      $('#term-no', b).addEventListener('click', function () {
        var btn = this;
        if (last && !sure) { sure = true; btn.textContent = L('Sure? The terminal is discarded'); return; }
        btn.disabled = true;
        post('/act/term_decline', { tok: o.tok }).then(function (res) {
          if (!res) { btn.disabled = false; return; }
          D.offer = res.offer || null;
          termBtn();
          if (!D.offer) { closeModal(); toast(L('Final offer declined - the terminal is discarded, you got nothing.')); return; }
          Snd.play('own_unlock', 0.6);
          offerModal(D.offer);
        });
      });
    }
    /* the Unseal button: shows the waiting offer instead (or points to the terminal that has one) */
    function termBtn() {
      var btn = $('#case-open');
      if (!btn || !c.terminal) return;
      btn.textContent = D.offer ? (D.offer.case === c.key ? L('Show your offer') : L('Your offer: {name}', { name: D.offer.name })) : L('Unseal terminal');
    }
    function unseal() {
      if (busy) return;
      if (D.offer) {
        if (D.offer.case === c.key) offerModal(D.offer);
        else location.href = '/cases/' + encodeURIComponent(D.offer.case);
        return;
      }
      setBusy(true);
      Snd.wake(['own_unlock']);
      Snd.play('own_unlock', 0.6);
      var pre = $('#term-lim-pre');
      post('/act/term_open', { key: c.key, limit: pre ? +pre.value : 0 }).then(function (res) {
        setBusy(false);
        if (!res) return;
        setOwned(res.owned);
        D.offer = res.offer;
        termBtn();
        offerModal(D.offer);
      });
    }

    var ob = $('#case-open');
    if (ob) ob.addEventListener('click', c.terminal ? unseal : open);
    termBtn();
    if (ob && c.terminal) {   // the Max Offer Limit can be set before unsealing too (the game's UP-Link setting)
      var keep = 0;
      try { keep = +(localStorage.getItem('ucoTermLimit') || 0); } catch (e) { keep = 0; }
      var lw = document.createElement('label');
      lw.className = 'term-lim';
      lw.innerHTML = L('Max offer limit') + ' ' + limitSel('term-lim-pre', keep);
      ob.parentNode.appendChild(lw);
      $('#term-lim-pre').addEventListener('change', function () {
        try { localStorage.setItem('ucoTermLimit', this.value); } catch (e) { /* private mode */ }
      });
    }
    var bb = $('#case-buy');
    if (bb) {
      bb.addEventListener('click', function () {
        var m = openModal('<h3 class="res-head">' + L('Buy {name}', { name: esc(c.name) }) + '</h3>' +
          '<div class="mk-form"><label>' + L('How many') + ' <span class="qty"><button type="button" class="qty-b" data-d="-1" aria-label="' + esc(L('Less')) + '">&minus;</button>' +
          '<input type="number" id="buy-n" min="1" max="' + BUY_MAX + '" value="1">' +
          '<button type="button" class="qty-b" data-d="1" aria-label="' + esc(L('More')) + '">+</button></span></label>' +
          '<div class="mk-calc" id="buy-calc"></div>' +
          '<div class="modal-btns"><button type="button" class="btn btn-green" id="buy-go">' + L('Buy') + '</button>' +
          '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div></div>', 'modal-small');
        if (!m) return;
        var n = $('#buy-n', m);
        function upd() {
          var k = Math.max(1, Math.min(BUY_MAX, parseInt(n.value, 10) || 1));
          $('#buy-calc', m).innerHTML = L('Total <b>{total}</b> &middot; your balance {money}', { total: money(c.price * k), money: money(D.balance) }) +
            (parseInt(n.value, 10) > BUY_MAX ? '<br><span class="muted">' + L('Max {n} at once', { n: BUY_MAX }) + '</span>' : '');
          return k;
        }
        n.addEventListener('input', upd);
        n.addEventListener('change', function () { n.value = upd(); });
        m.querySelectorAll('.qty-b').forEach(function (b) {
          b.addEventListener('click', function () { n.value = Math.max(1, Math.min(BUY_MAX, upd() + +b.dataset.d)); upd(); });
        });
        upd();
        $('#buy-go', m).addEventListener('click', function () {
          var k = upd();
          var btn = this;
          btn.disabled = true;
          post('/act/buycase', { key: c.key, n: k }).then(function (res) {
            if (!res) { btn.disabled = false; return; }
            closeModal();
            setOwned(res.owned);
            toast(L('Bought {n} &times; {name}.', { n: res.n, name: esc(c.name) }));
          });
        });
      });
    }
  }

  /* ---------- cases list: category tabs (like the loadout), case search, skin search ---------- */
  function casesPage() {
    var s = $('#case-search');
    if (!s) return;
    /* only the picked category is drawn (its tiles come out of its <template>); a case search looks through every category
       (first 120 hits) */
    var tpls = $$('template.case-tpl'), grid = $('#case-grid'), cat = '0', ss = $('#skin-search'), seq = 0, timer = 0;
    function tplOf(c) { return tpls.filter(function (t) { return t.getAttribute('data-cat') === c; })[0] || tpls[0]; }
    function show() {
      if (!tpls.length) return;
      var q = s.value.trim().toLowerCase(), frag = document.createDocumentFragment(), n = 0, more = false;
      if (q === '') {
        var t = tplOf(cat);
        frag.appendChild(t.content.cloneNode(true));
        n = t.content.querySelectorAll('.case-tile').length;
        $('#case-h-name').textContent = t.getAttribute('data-name');
      } else {
        tpls.forEach(function (t) {
          $$('.case-tile', t.content).forEach(function (x) {
            if (x.getAttribute('data-name').indexOf(q) < 0) return;
            if (n >= 120) { more = true; return; }
            var c = x.cloneNode(true);
            c.style.animationDelay = Math.min(n, 30) * 12 + 'ms';
            frag.appendChild(c);
            n++;
          });
        });
        $('#case-h-name').textContent = L('Search');
      }
      grid.textContent = '';
      grid.appendChild(frag);
      $('#case-h-n').textContent = more ? L('first {n}', { n: n }) : String(n);
      $('#case-empty').hidden = n > 0;
    }
    function pickCat(c, push) {
      cat = tplOf(c).getAttribute('data-cat');
      var li = $('#dd-casecat li[data-v="' + cat + '"]');
      if (li) {
        $$('#dd-casecat li').forEach(function (x) { x.classList.toggle('is-active', x === li); });
        $('#dd-casecat .dd-label').textContent = liName(li);
      }
      if (push) history.replaceState(null, '', '#cat-' + cat);
      try { sessionStorage.setItem('caseCat', cat); } catch (e) { /* private mode */ }
    }
    dropdown('dd-casecat', function (v) {
      pickCat(v, true);
      s.value = '';
      show();
      window.scrollTo(0, 0);
    });
    // back from a case page (/cases without #) = the category the player came from
    var m = /^#cat-(\d+)$/.exec(location.hash), last = null;
    try { last = sessionStorage.getItem('caseCat'); } catch (e) { /* private mode */ }
    if (m) pickCat(m[1], false);
    else if (last) pickCat(last, false);
    s.addEventListener('input', show);
    show();

    /* skin search: shows in which collection / case / capsule / package a skin is, or that it is a unique map drop (with
       the maps where it does not drop) */
    function where(res) {
      var h = '', grades = res.grades || {};
      res.rows.forEach(function (x) {
        var v = x.item, col = grades[v.r] || '#b0c3d9';
        h += '<div class="where-row" style="--rc:' + esc(col) + '"><div class="where-pic"><img src="' + esc(v.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></div>' +
          '<div class="where-txt"><div class="where-name">' + esc(v.full) + '</div><div class="where-grade" style="color:' + esc(col) + '">' + esc(v.label) +
          (v.price > 0 ? ' <span class="muted">' + money(v.price) + '</span>' : '') + '</div><div class="where-from">';
        x.from.forEach(function (c) {
          h += '<a class="where-case" href="/cases/' + encodeURIComponent(c.key) + '"><img src="' + esc(c.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer"><span>' +
            esc(c.name) + '<i>' + esc(c.cat) + '</i></span></a>';
        });
        if (x.unique) {
          h += '<div class="where-uniq">' + L('<b>Unique map drop</b> - you can get it in the end-of-match drop, but not on {maps}.', { maps: res.uniqueMaps.map(esc).join(', ') }) + '</div>';
        }
        h += '</div></div></div>';
      });
      $('#where-list').innerHTML = h;
      $('#where-empty').hidden = res.rows.length > 0;
      $('#where-n').textContent = res.rows.length ? (res.more ? L('first {n}', { n: res.rows.length }) : String(res.rows.length)) : '';
    }
    function look() {
      var q = ss.value.trim(), my = ++seq;
      $('#where-wrap').hidden = q.length < 2;
      $('#cases-wrap').hidden = q.length >= 2;
      if (q.length < 2) return;
      fetch('/act/where?q=' + encodeURIComponent(q), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
        if (my === seq && res && res.ok) where(res);
      }).catch(function () {});
    }
    ss.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(look, 250); });
  }

  /* ---------- market page ---------- */
  /* Buy list comes from the server one page at a time (search / sort there too); My listings + Sell are complete. */
  function marketPage() {
    var grid = $('#mk-grid');
    if (!grid || !D || !D.listings) return;
    var st = { tab: /#mine/.test(location.hash) ? 'mine' : (/#sell/.test(location.hash) ? 'sell' : 'buy'), q: '', sort: savedPick('dd-mksort', 'new') };
    var byId = {}, seq = 0, loading = false, qTimer = 0;
    D.mine = D.mine || [];
    D.total = D.total | 0;
    function sell() { return (D.items || D.sell || []).filter(function (v) { return !v.locked && !v.nomk; }); }
    function match(v, q) { return !q || (v.full + ' ' + (v.tag || '') + ' ' + (v.label || '') + ' ' + (v.grade || '')).toLowerCase().indexOf(q) >= 0; }
    function render() {
      var q = st.q.toLowerCase(), list = [], info = '';
      if (st.tab === 'buy') {
        D.listings.forEach(function (l) { list.push({ id: 'l' + l.id, v: l.item, price: l.price, l: l }); });
        info = LN(D.total, '1 listing', '{n} listings');
      } else if (st.tab === 'mine') {
        D.mine.forEach(function (l) { if (match(l.item, q)) list.push({ id: 'l' + l.id, v: l.item, price: l.price, l: l }); });
        info = list.length ? L('Click a listing to take it off the market.') : '';
      } else {
        sell().forEach(function (v) { if (match(v, q)) list.push({ id: 'u' + v.uid, v: v }); });
        info = L('Click an item to sell it. Market fee {pct}%, lowest price {min}.', { pct: Math.round(D.market.fee * 100), min: cents(D.market.min) });
      }
      byId = {};
      paintGrid(grid, list.map(function (x) {
        byId[x.id] = x;
        return tileHtml(x.v, { id: x.id, dots: x.l ? [] : null, price: x.price });
      }));
      $('#mk-info').textContent = info;
      var em = $('#mk-empty');
      em.hidden = list.length > 0;
      em.textContent = st.tab === 'buy' ? (st.q ? L('Nothing on the market for that search yet.') : L('Nothing on the market yet.')) :
        (st.tab === 'mine' ? L('You have nothing on the market.') : (D.signedIn ? L('You have no items to sell.') : L('Sign in to sell your items.')));
      $('#mk-more').hidden = st.tab !== 'buy' || D.listings.length >= D.total;
      $('#dd-mksort').style.visibility = st.tab === 'buy' ? '' : 'hidden';
      $$('.mk-tabs button').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-mk') === st.tab); });
      var n = $('#mk-mine-n'), m = D.mine.length;
      if (n) n.textContent = m ? '(' + m + ')' : '';
    }
    /* more = next page appended; else the first page again (search / sort / after a buy) */
    function load(more) {
      var my = ++seq;
      loading = true;
      var o = more ? D.listings.length : 0;
      var url = '/act/market?o=' + o + '&sort=' + encodeURIComponent(st.sort) + '&q=' + encodeURIComponent(st.q) + (more ? '' : '&mine=1');
      return fetch(url, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
        if (my !== seq) return;
        loading = false;
        if (!res.ok) { toast(errorText(res), true); return; }
        mergeKits(res.kits);
        if (more) {
          var have = {};
          D.listings.forEach(function (l) { have[l.id] = 1; });
          res.rows.forEach(function (l) { if (!have[l.id]) D.listings.push(l); });
        } else {
          D.listings = res.rows;
          if (res.mine) D.mine = res.mine;
        }
        D.total = res.total | 0;
        render();
      }).catch(function () { if (my === seq) { loading = false; toast(L('The site did not answer - try again.'), true); } });
    }
    function reload() { load(false); }
    grid.addEventListener('click', function (e) {
      var t = e.target.closest('.tile');
      if (!t) return;
      var x = byId[t.getAttribute('data-id')];
      if (!x) return;
      if (st.tab === 'sell') { sellModal(x.v, reload); return; }
      var l = x.l;
      var b = openModal(detailHtml(l.item, '<div class="dt-row"><span>' + L('Seller') + '</span><b>' + esc(l.mine ? L('You') : (l.seller_name || L('Player'))) + '</b></div>') +
        '<div class="mk-buyprice">' + cents(l.price) + '</div>' +
        '<div class="modal-btns">' + (l.mine ? '<button type="button" class="btn btn-red" id="mk-act">' + L('Take off the market') + '</button>'
          : '<button type="button" class="btn btn-green" id="mk-act"' + (D.signedIn ? '' : ' disabled') + '>' + L('Buy') + '</button>') +
        '<button type="button" class="btn btn-ghost" data-close>' + L('Close') + '</button></div>' +
        (!l.mine && D.signedIn ? '<p class="muted center">' + L('Your balance {money}', { money: money(D.balance) }) + '</p>' : ''), 'modal-item');
      if (!b) return;
      $('#mk-act', b).addEventListener('click', function () {
        var btn = this;
        btn.disabled = true;
        if (l.mine) {
          post('/act/market/cancel', { id: l.id }).then(function (res) {
            if (!res) { btn.disabled = false; reload(); return; }
            closeModal();
            toast(L('Taken off the market. It stays unequipped.'));
            reload();
          });
        } else {
          post('/act/market/buy', { id: l.id, price: l.price }).then(function (res) {
            closeModal();
            if (res) toast(L('Bought <b>{name}</b> - it is in your inventory.', { name: esc(fullName(l.item)) }));
            reload();
          });
        }
      });
    });
    $$('.mk-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        st.tab = b.getAttribute('data-mk');
        history.replaceState(null, '', location.pathname + (st.tab === 'buy' ? (D.store ? '#market' : '') : '#' + st.tab));
        render();
      });
    });
    dropdown('dd-mksort', function (v) { st.sort = v; load(false); }, true);
    var sq = $('#mk-search');
    if (sq) sq.addEventListener('input', function () {
      st.q = sq.value.trim();
      if (st.tab !== 'buy') { render(); return; }
      clearTimeout(qTimer);
      qTimer = setTimeout(function () { load(false); }, 250);
    });
    $('#mk-more').addEventListener('click', function () { if (!loading) load(true); });
    invHooks.push(render);
    // the first page came sorted 'new' with the page: a remembered other sort (savedPick) asks the server for its order
    if (st.sort !== 'new') load(false); else render();
  }

  /* ---------- trade up page ---------- */
  /* Trade Up result (no reel here): the unlock sound, then the result window with the skin popping out of a glow in its
     grade colour, and the grade's sound. */
  function tuPop(v, extra) {
    var snd = 'own_win_' + Snd.grade(v.r);
    Snd.wake([snd]);
    Snd.play('own_unlock', 0.6);
    g3dWarm(v);
    setTimeout(function () {
      var r = openModal('<h3 class="res-head">' + L('Trade Up result') + '</h3>' + detailHtml(v, '', 2500) + extra, 'modal-item modal-result');
      if (!r) return;
      $('.dt', r).classList.add('is-pop');
      Snd.play(snd, 0.6);
      gotHook(r, v);
      resLastHook(r, v);
    }, 450);
  }

  function tradeUpPage() {
    var grid = $('#tu-grid');
    if (!grid || !D || !D.tu) return;
    var picked = [];
    // the result window's Trade Up icon comes here with #add-<uid> = that item goes in first
    var add = /^#add-(\d+)$/.exec(location.hash);
    if (add) {
      var av = byUid(+add[1]);
      if (av && D.tu[av.uid] && !av.locked) picked = [av.uid];
      else toast(L('That item can not go into a Trade Up Contract.'), true);
      history.replaceState(null, '', location.pathname);
    }
    function eligible() { return (D.items || []).filter(function (v) { return D.tu[v.uid] && !v.locked; }); }
    function need() { var f = byUid(picked[0]); return f && f.r === 6 ? 5 : 10; }
    function canAdd(v) {
      if (picked.indexOf(v.uid) >= 0) return false;
      if (!picked.length) return true;
      var f = byUid(picked[0]);
      return f && f.r === v.r && (f.st >= 0) === (v.st >= 0) && picked.length < need();
    }
    var sort = savedPick('dd-tu-sort', 'quality');
    var newest = function (a, b) { return b.acq - a.acq || b.uid - a.uid; };
    function render() {
      picked = picked.filter(function (u) { var v = byUid(u); return v && D.tu[u] && !v.locked; });
      // after the first pick only what fits that contract is listed (same grade, StatTrak™ or not like the first)
      var f = byUid(picked[0]);
      var list = eligible().filter(function (v) { return !f || (v.r === f.r && (v.st >= 0) === (f.st >= 0)); });
      list.sort(function (a, b) {
        if (sort === 'value') return (b.value || 0) - (a.value || 0) || newest(a, b);
        if (sort === 'newest') return newest(a, b);
        if (sort === 'alpha') return fullName(a).localeCompare(fullName(b)) || newest(a, b);
        return b.r - a.r || (b.value || 0) - (a.value || 0);
      });
      // plain tiles: a pick only changes classes, so the grid keeps its tiles instead of drawing them all again
      paintGrid(grid, list.map(function (v) { return tileHtml(v); }));
      var full = picked.length >= need();
      Array.prototype.forEach.call(grid.children, function (t) {
        var on = picked.indexOf(+t.getAttribute('data-id')) >= 0;
        t.classList.toggle('is-sel', on);
        t.classList.toggle('is-off', !on && full);
      });
      $('#tu-empty').hidden = list.length > 0;
      var n = picked.length ? need() : 10, s = '';
      for (var i = 0; i < n; i++) {
        var v = byUid(picked[i]);
        s += v ? tileHtml(v, { id: 'p' + v.uid }) : '<div class="tile tu-empty"><div class="tile-pic"><span class="none-mark"></span></div><div class="tile-name">&nbsp;</div></div>';
      }
      $('#tu-slots').innerHTML = s;
      /* chance of every possible result: a random input is picked, then one of its results */
      var odds = {}, ch = '';
      picked.forEach(function (u) {
        var outs = D.tu[u] || [];
        outs.forEach(function (ref) { odds[ref] = (odds[ref] || 0) + 1 / n / outs.length; });
      });
      var refs = Object.keys(odds).sort(function (a, b) { return odds[b] - odds[a]; });
      if (refs.length) {
        var avg = 0;
        picked.forEach(function (u) { avg += (byUid(u).wear || 0); });
        avg /= picked.length;
        ch = '<div class="tu-avg muted">' + L('Average float of your items {f}', { f: avg.toFixed(4) }) + (picked.length < n ? ' ' + L('(so far)') : '') + '</div><div class="tu-outs">';
        refs.forEach(function (ref) {
          var o = D.outs[ref];
          if (!o) return;
          ch += '<div class="tu-out" style="--rc:' + esc(rc(o.r)) + '"><img src="' + esc(o.img) + '" alt="" referrerpolicy="no-referrer"><span>' + esc(o.full) + '</span>' +
            // the chances only once the contract is full (with fewer items they are not the real ones)
            (picked.length < n ? '' : '<b>' + (odds[ref] * 100).toFixed(1) + '%</b>') + '</div>';
        });
        ch += '</div>';
      }
      $('#tu-chance').innerHTML = ch;
      $('#tu-go').disabled = !D.signedIn || picked.length !== n || !picked.length;
    }
    // e.detail > 1 = 2nd click of a double click on the same spot: ignored, else a fast double click picks and
    // takes back the same item (and on the slots takes out the item that slid into the place)
    grid.addEventListener('click', function (e) {
      var t = e.target.closest('.tile');
      if (!t || e.detail > 1) return;
      var u = +t.getAttribute('data-id');
      var i = picked.indexOf(u);
      if (i >= 0) picked.splice(i, 1);
      else {
        var v = byUid(u);
        if (!v) return;
        if (!canAdd(v)) { toast(picked.length >= need() ? L('The contract is full.') : L('Same grade, and all StatTrak™ or none.'), true); return; }
        picked.push(u);
      }
      render();
    });
    $('#tu-slots').addEventListener('click', function (e) {
      var t = e.target.closest('.tile[data-id^="p"]');
      if (!t || e.detail > 1) return;
      var u = +t.getAttribute('data-id').slice(1);
      picked = picked.filter(function (x) { return x !== u; });
      render();
    });
    $('#tu-clear').addEventListener('click', function () { picked = []; render(); });
    dropdown('dd-tu-sort', function (v) { sort = v; render(); }, true);
    $('#tu-go').addEventListener('click', function () {
      var n = need(), btn = this;
      var b = openModal('<h3 class="res-head">' + L('Sign the contract?') + '</h3><p class="warn center">' + L('Your {n} items are gone for good. You get one item of the next grade.', { n: n }) + '</p>' +
        '<div class="modal-btns"><button type="button" class="btn btn-green" id="tu-sign">' + L('Sign') + '</button><button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div>', 'modal-small');
      $('#tu-sign', b).addEventListener('click', function () {
        this.disabled = true;
        btn.disabled = true;
        Snd.wake(['own_unlock']);   // inside the click: sound may start
        post('/act/tradeup', { uids: picked }).then(function (res) {
          if (!res) { closeModal(); render(); return; }
          picked = [];
          tuPop(res.item, resFoot(res.item, '<a class="btn btn-green" href="/tradeup">' + L('New contract') + '</a><a class="btn btn-ghost" href="/inventory">' + L('Inventory') + '</a>', true));
        });
      });
    });
    invHooks.push(render);
    render();
  }

  /* ---------- gifts: a player pays, the others on the server get a skin each ---------- */
  function giftsPage() {
    var grid = $('#gift-grid');
    if (!grid || !D || !D.gifts) return;
    function status() {
      var g = D.gifts, s = '';
      if (!g.enabled) s = L('Gifts are turned off on this server.');
      else if (!D.signedIn) s = '';
      else if (!g.online) s = L('You are not on the server - join it to send a gift.');
      else if (g.sent) s = L('You already sent a gift this match - the next match you can again.');
      else if (g.matchFull) s = L('No more gifts this match.');
      else if (g.playing < g.minPlayers) s = L('Gifts need {n} players on a team on your server - now there are {now}.', { n: g.minPlayers, now: g.playing });
      else s = LN(g.playing, '1 player on a team on your server.', '{n} players on a team on your server.');
      $('#gift-status').textContent = s;
      $$('[data-send]', grid).forEach(function (b) {
        var k = +b.getAttribute('data-send');
        b.disabled = !g.enabled || !D.signedIn || !g.online || g.sent || g.matchFull || g.playing < g.minPlayers || !g.reach[k];
      });
    }
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('[data-send]');
      if (!b || b.disabled) return;
      var k = +b.getAttribute('data-send'), kind = D.gifts.kinds[k], n = D.gifts.reach[k];
      var m = openModal('<h3 class="res-head">' + L('Send {name}?', { name: esc(kind.name) }) + '</h3><div class="gift-ask"><img src="' + esc(kind.img) + '" alt=""></div>' +
        '<p class="center">' + (n === 1 ? L('One random player gets a random weapon skin.') : LN(n, '1 player gets a random weapon skin.', '{n} players get a random weapon skin.')) + ' ' +
        L('You pay <b>{money}</b> and get nothing yourself.', { money: money(kind.price) }) + '</p><div class="modal-btns"><button type="button" class="btn btn-green" id="gift-go">' + L('Send') + '</button>' +
        '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div>', 'modal-small');
      if (!m) return;
      $('#gift-go', m).addEventListener('click', function () {
        this.disabled = true;
        post('/act/gift', { kind: k }).then(function (res) {
          if (!res) { closeModal(); return; }
          if (res.gifts) D.gifts = res.gifts;
          status();
          var g = res.gift, h = '';
          g.got.forEach(function (x, i) {
            h += '<div class="gift-got">' + tileHtml(x[1], { delay: Math.min(i, 30) * 40 }) + '<span class="muted">' + esc(x[0]) + '</span></div>';
          });
          openModal('<h3 class="res-head">' + L('{name} sent', { name: esc(g.name) }) + '</h3><p class="center">' + LN(g.delivered, '1 player got a skin.', '{n} players got a skin.') +
            (g.refund > 0 ? ' ' + L('{n} could not take one (inventory full) - {money} came back to you.', { n: g.want - g.delivered, money: money(g.refund) }) : '') +
            '</p><div class="grid grid-s gift-list">' + h + '</div><div class="modal-btns"><button type="button" class="btn btn-ghost" data-close>' + L('Close') + '</button></div>', 'modal-wide');
        });
      });
    });
    status();
  }

  /* ---------- trade with a player ---------- */
  /* inventory privacy lamp: green = public, red = private (the player's own choice - nobody can send a trade offer),
     yellow = private by an admin (the player can not change it). On the player's own page a click switches
     green <-> red; admin panel (a player's inventory, look only): a click = pick one of the 3. */
  function lampInit() {
    var b = $('#inv-lamp');
    if (!b || !D || D.privacy === undefined) return;
    var admin = !!D.viewOf, busy = false;
    var TXT = [L('Public inventory'), L('Private inventory'), L('Trade locked (admin)')];
    var TIP = admin
      ? [L('Public: everybody can send him trade offers. Click to change.'), L('Private: his own choice, he can switch it back. Click to change.'),
        L('Locked by an admin: no trade at all, he can not change it. Click to change.')]
      : [L('Public: players can send you trade offers. Click to make it private.'), L('Private: nobody can send you trade offers. Click to make it public.'),
        L('An admin locked your inventory: no trade offers, neither way (the market and the rest still work). You can not change it.')];
    function draw() {
      var m = D.privacy | 0;
      b.hidden = false;
      b.classList.toggle('is-private', m === 1);
      b.classList.toggle('is-admin', m === 2);
      $('span', b).textContent = TXT[m] || TXT[0];
      b.setAttribute('data-tip', TIP[m] || TIP[0]);
    }
    function send(url, body) {
      if (busy) return;
      busy = true;
      post(url, body, admin).then(function (res) {   // admin: also on a player's look-only inventory
        busy = false;
        if (res && res.privacy !== undefined) { D.privacy = res.privacy; draw(); }
      });
    }
    b.addEventListener('click', function () {
      var m = D.privacy | 0;
      if (!admin) {
        if (m === 2) { toast(TIP[2], true); return; }
        send('/act/privacy', { private: m === 0 });
        return;
      }
      var C = ['#5fb85a', '#e5484d', '#f2c94c'], h = '';
      TXT.forEach(function (t, i) {
        h += '<button type="button" class="btn btn-ghost' + (i === m ? ' is-cur' : '') + '" data-m="' + i + '"><i style="background:' + C[i] + '"></i>' + t + '</button>';
      });
      var md = openModal('<h3 class="res-head">' + L('Inventory of {name}', { name: esc(D.viewOf.name) }) + '</h3><p class="muted">' + L('Green = public. Red = private, he can switch it back. Yellow = locked by an admin: no trade at all (market and the rest still work), he can not change it. The admin panel always shows everything.') + '</p><div class="lamp-pick">' + h + '</div>', 'modal-small');
      if (!md) return;
      $('.lamp-pick', md).addEventListener('click', function (e) {
        var x = e.target.closest('[data-m]');
        if (!x) return;
        closeModal();
        send('/act/admin/privacy', { acc: D.viewOf.acc, mode: +x.getAttribute('data-m') });
      });
    });
    draw();
  }

  /* invite codes in the profile menu: the player's code (copy the code or a link with it), how many were invited + what
     that earned; a new player (first hours) enters a friend's code once. A link <site>/?ref=CODE keeps the code in this
     browser and fills the box after sign-in. */
  function refInit() {
    var q = /[?&]ref=([A-Za-z0-9]{4,12})/.exec(location.search);
    if (q) { try { localStorage.setItem('ucoRef', q[1].toUpperCase()); } catch (e) { /* private mode */ } }
    var box = $('#pop-ref'), btn = $('.tb-me[data-pop="pop-profile"]');
    if (!box || !btn) return;
    var R = null, DC = null, dcCode = '', busy = false;
    function saved() { try { return localStorage.getItem('ucoRef') || ''; } catch (e) { return ''; } }
    /* link the game account / site / Discord account with each other */
    function kx() { return String(Math.round((+DC.killX || 0) * 100) / 100); }
    function dcHtml() {
      if (!DC || !DC.on) return '';
      var url = DC.url ? ' (<a href="' + esc(DC.url) + '" target="_blank" rel="noopener noreferrer">' + L('our Discord') + '</a>)' : '';
      var h = '<div class="ref-head dc-head">Discord</div>';
      if (DC.linked) {
        h += '<p class="ref-txt dc-ok">' + L('Linked: <b>{name}</b>', { name: esc(DC.name) }) + '</p>' +
          (DC.inGuild
            ? '<p class="muted ref-txt">' + L('Kill money <b>+x{x}</b> always and <b>+1 random case</b> at night (matches that end 00:00 - 07:59) while you are on our Discord.', { x: kx() }) + '</p>'
            : '<p class="muted ref-txt dc-off">' + L('You are not on our Discord now{link} - come back for kill money +x{x} and the Discord case.', { link: url, x: kx() }) + '</p>') +
          '<p class="muted ref-txt">' + L('Your Discord invite link: <b>/invite</b> in Discord. A friend who joins with it and links his game gets <b>{get}</b>, you get <b>{you}</b> + <b>{match}</b> every match together. Invited on Discord: <b>{n}</b>',
            { get: money(DC.invitedBonus), you: money(DC.inviteBonus), match: money(DC.matchBonus), n: DC.invited | 0 }) + '</p>';
        return h;
      }
      h += '<p class="muted ref-txt">' + L('Link your Discord{link}: kill money <b>+x{x}</b> always and <b>+1 random case</b> at night (00:00 - 07:59) while you are there', { link: url, x: kx() }) +
        (DC.verifyBonus > 0 ? ', ' + L('<b>{money}</b> once', { money: money(DC.verifyBonus) }) : '') + '. ' + L('Came with a friend\'s Discord link? <b>{money}</b> once.', { money: money(DC.invitedBonus) }) + '</p>';
      h += dcCode
        ? '<div class="ref-code"><b>' + esc(dcCode) + '</b><button type="button" class="btn btn-ghost btn-s" data-dc-copy>' + L('Copy') + '</button></div>' +
          '<p class="muted ref-txt">' + L('Type <b>{cmd}</b> in our Discord (10 min).', { cmd: '/verify ' + esc(dcCode) }) + '</p>'
        : '<div class="ref-enter"><button type="button" class="btn btn-ghost btn-s" id="dc-get">' + L('Get a code for Discord') + '</button></div>';
      h += '<div class="ref-enter"><input type="text" id="dc-in" maxlength="12" placeholder="' + esc(L('Code from Discord')) + '" autocomplete="off">' +
        '<button type="button" class="btn btn-green btn-s" id="dc-go">' + L('Link') + '</button></div>' +
        '<p class="muted ref-txt">' + L('Or in Discord: <b>/verify</b> gives a code - type it here or <b>!dcverify CODE</b> in the game.') + '</p>';
      return h;
    }
    function link() { return location.origin + '/?ref=' + R.code; }
    function draw() {
      if (!R || !R.on || !R.code) { box.innerHTML = dcHtml(); box.hidden = box.innerHTML === ''; return; }
      var h = '<div class="ref-head">' + L('Invite friends') + '</div>' +
        '<div class="ref-code"><b id="ref-code">' + esc(R.code) + '</b>' +
        '<button type="button" class="btn btn-ghost btn-s" data-copy="code">' + L('Copy') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-s" data-copy="link">' + L('Copy link') + '</button></div>' +
        '<p class="muted ref-txt">' + L('A new player enters your code: he gets <b>{get}</b>, you get <b>{you}</b>, then <b>{match}</b> every match you play together on the server (once per match).',
          { get: money(R.newBonus), you: money(R.inviteBonus), match: money(R.matchBonus) }) + '</p>' +
        '<p class="muted ref-txt">' + L('Invited: <b>{n}</b> &middot; earned <b>{money}</b>', { n: R.invited | 0, money: money(R.earned) }) + '</p>';
      if (R.by) h += '<p class="muted ref-txt">' + L('You were invited by <b>{name}</b>.', { name: esc(R.by) }) + '</p>';
      else if (R.canEnter) {
        h += '<div class="ref-enter"><input type="text" id="ref-in" maxlength="12" placeholder="' + esc(L('Friend\'s code')) + '" autocomplete="off" value="' + esc(saved()) + '">' +
          '<button type="button" class="btn btn-green btn-s" id="ref-go">OK</button></div>' +
          '<p class="muted ref-txt">' + L('New here? Enter a friend\'s code and get {money} ({n} h left).', { money: money(R.newBonus), n: R.hoursLeft }) + '</p>';
      }
      box.innerHTML = h + dcHtml();
      box.hidden = false;
    }
    function load() {
      fetch('/act/ref', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
        if (res && res.ok) { R = res.ref; DC = res.dc || null; draw(); }
      }).catch(function () { /* next open */ });
    }
    btn.addEventListener('click', function () { if (!$('#pop-profile').hidden) load(); });
    box.addEventListener('click', function (e) {
      var c = e.target.closest('[data-copy]');
      if (c && R) {
        var t = c.getAttribute('data-copy') === 'link' ? link() : R.code;
        var ok = function () { toast(c.getAttribute('data-copy') === 'link' ? L('Link copied.') : L('Code copied.')); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { toast(esc(t)); });
        else toast(esc(t));   // no clipboard (Steam overlay): show it to copy by hand
        return;
      }
      if (e.target.closest('[data-dc-copy]') && dcCode) {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('/verify ' + dcCode).then(function () { toast(L('Copied: {text}', { text: '/verify ' + esc(dcCode) })); }, function () { toast(esc(dcCode)); });
        else toast(esc(dcCode));
        return;
      }
      if (e.target.id === 'dc-get' && !busy) {
        busy = true;
        post('/act/dc/code', {}, true).then(function (res) {
          busy = false;
          if (!res) return;
          dcCode = res.code;
          DC = res.dc;
          draw();
        });
        return;
      }
      if (e.target.id === 'dc-go' && !busy) {
        var dcc = ($('#dc-in').value || '').trim();
        if (!dcc) return;
        busy = true;
        post('/act/dc/link', { code: dcc }, true).then(function (res) {
          busy = false;
          if (!res) return;
          DC = res.dc;
          dcCode = '';
          draw();
          toast(L('Discord linked: <b>{name}</b>', { name: esc(res.link.name) }) + (res.link.bonus > 0 ? ' - ' + L('{money} is yours', { money: money(res.link.bonus) }) : '') + '.' +
            (res.link.note ? '<br>' + esc(res.link.note) : ''));
        });
        return;
      }
      if (e.target.id === 'ref-go' && !busy) {
        var code = ($('#ref-in').value || '').trim();
        if (!code) return;
        busy = true;
        post('/act/ref/enter', { code: code }, true).then(function (res) {
          busy = false;
          if (!res) return;
          try { localStorage.removeItem('ucoRef'); } catch (x) { /* private mode */ }
          R = res.ref;
          draw();
          toast(L('Code accepted: {money} is yours. Have fun!', { money: money(R.newBonus) }));
        });
      }
    });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.id === 'ref-in') $('#ref-go').click();
      if (e.key === 'Enter' && e.target.id === 'dc-in') $('#dc-go').click();
    });
    box.addEventListener('click', function (e) { e.stopPropagation(); });
    /* Home Discord card "Link your Discord": opens the profile menu at its Discord part */
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-dc-open]')) return;
      e.preventDefault();
      e.stopPropagation();
      setTimeout(function () { if ($('#pop-profile').hidden) btn.click(); }, 0);   // after the "click outside closes" handler
      var t = 0, iv = setInterval(function () {
        var h = $('.dc-head', box);
        if (h || ++t > 30) { clearInterval(iv); if (h) h.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      }, 100);
    });
  }

  /* coupons: a click on the money in the top bar opens a box for a coupon code; the money comes at once (the answer's
     balance redraws the top bar) */
  function couponInit() {
    var box = $('#pop-wallet'), w = $('#wallet');
    if (!box || !w) return;
    var inp = $('#cpn-in', box), go = $('#cpn-go', box), busy = false;
    function send() {
      var code = (inp.value || '').trim();
      if (!code || busy) return;
      busy = true;
      go.disabled = true;
      post('/act/coupon', { code: code }, true).then(function (res) {
        busy = false;
        go.disabled = false;
        if (!res) { inp.focus(); return; }
        inp.value = '';
        box.hidden = true;
        toast(L('Coupon accepted: {money} is yours.', { money: '<b>' + money(res.coupon.amount) + '</b>' }));
      });
    }
    go.addEventListener('click', send);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    w.addEventListener('click', function () { setTimeout(function () { if (!box.hidden) inp.focus(); }, 0); });
  }

  function tradePage() {
    var lobbyEl = $('#tr-lobby');
    if (!lobbyEl || !D || !D.trade) return;
    /* a trade offer like Steam's. Lobby = offers + the players of my server; EDIT = my inventory | the other's inventory,
       below "You give" / "You ask for" (10 + 10, items only); VIEW = an offer; the receiver opens every item (a tick on
       it) before Accept unlocks. The page is drawn again only when something changed (key without the seconds); the push
       socket says when to look. */
    var S = D.trade, busy = false, mode = 'lobby', lastKey = '', ends = {}, polling = false, again = false, lastPoll = Date.now();
    var E = null;     // editing: {who, his: [views], mine: {uid: 1}, give: [uid], ask: [uid]}
    var qm = '', qh = '';
    var shown = +(sessionStorage.getItem('trRes') || 0);
    function stamp() {
      var now = Date.now();
      ends = {};
      if (S.incoming) ends['o' + S.incoming.id] = now + S.incoming.left * 1000;
      if (S.outgoing) ends['o' + S.outgoing.id] = now + S.outgoing.left * 1000;
    }
    function secs(k) { return ends[k] ? Math.max(0, Math.ceil((ends[k] - Date.now()) / 1000)) : 0; }
    function clock(n) { return n >= 60 ? Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2) : n + ' s'; }
    function tick() {
      var due = false;
      Object.keys(ends).forEach(function (k) {
        var n = secs(k);
        document.querySelectorAll('[data-end="' + k + '"]').forEach(function (el) { el.textContent = clock(n); });
        if (n === 0 && ends[k] > 0) { ends[k] = -1; due = true; }
      });
      if (due) setTimeout(poll, 1200);   // ran out: the site ends it on the next look
    }
    stamp();
    function who(w) {
      return '<span class="tr-who">' + (w.avatar ? '<img src="' + esc(w.avatar) + '" alt="" referrerpolicy="no-referrer">'
        : '<i>' + esc((w.name || '?').charAt(0).toUpperCase()) + '</i>') + '<b>' + esc(w.name) + '</b></span>';
    }
    function resultText(r) {
      var n = esc(r.who.name);
      switch (r.reason) {
        case 'done': return L('The trade with {name} is done - look at your inventory.', { name: n });
        case 'declined': return r.mine ? L('{name} said no to your trade offer.', { name: n }) : L('You said no to {name}\'s trade offer.', { name: n });
        case 'noanswer': return r.mine ? L('{name} did not answer your trade offer in time.', { name: n }) : L('You did not answer {name}\'s trade offer in time.', { name: n });
        case 'expired': return r.mine ? L('The trade offer to {name} ran out of time.', { name: n }) : L('The trade offer from {name} ran out of time.', { name: n });
        case 'validation': return L('An item was not there any more - the trade with {name} ended, nothing changed hands.', { name: n });
        case 'changed': return L('An item of the offer was changed (sticker, charm or name tag) - the trade with {name} ended, nothing changed hands.', { name: n });
        case 'locked': return r.mine ? L('An admin locked trading - the trade offer to {name} ended, nothing changed hands.', { name: n })
          : L('An admin locked trading - the trade offer from {name} ended, nothing changed hands.', { name: n });
      }
      return r.mine ? L('The trade offer to {name} ended.', { name: n }) : L('The trade offer from {name} ended.', { name: n });
    }
    function plain(v) { var c = {}; Object.keys(v).forEach(function (k) { c[k] = v[k]; }); c.locked = 0; c.eq = []; return c; }
    /* the receiver's ticks: which items of this offer he opened (kept for this tab) */
    function seenOf(id) { try { return JSON.parse(sessionStorage.getItem('trSeen' + id) || '{}'); } catch (e) { return {}; } }
    function setSeen(id, k) { var s = seenOf(id); s[k] = 1; try { sessionStorage.setItem('trSeen' + id, JSON.stringify(s)); } catch (e) { /* private mode */ } }
    function offersHtml() {
      var h = '', o = S.incoming, u = S.outgoing;
      if (o) {
        var ot = '<span data-end="o' + o.id + '">' + clock(secs('o' + o.id)) + '</span>';
        h += '<div class="tr-row"><div class="tr-wm">' + who(o.from) + '<small class="muted">' + (o.yes
          ? L('trade offer: <b class="tr-game">look at it now</b> ({time})', { time: ot })
          : L('trade offer: answer <b>!yes</b> / <b>!no</b> in the game ({time})', { time: ot })) +
          ' - ' + L('gives {g}, wants {a} of yours', { g: o.give.length, a: o.ask.length }) + '</small></div>' +
          '<button type="button" class="btn btn-green btn-s" data-look="' + o.id + '">' + L('Look at it') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-s" data-no="' + o.id + '">' + L('No') + '</button></div>';
      }
      if (u) {
        var ut = '<span data-end="o' + u.id + '">' + clock(secs('o' + u.id)) + '</span>';
        h += '<div class="tr-row"><div class="tr-wm">' + who(u.to) + '<small class="muted">' + (u.yes
          ? L('<b class="tr-game">said !yes</b> - he is looking at your offer ({time})', { time: ut })
          : L('your offer - waiting for !yes / !no in the game ({time})', { time: ut })) +
          ' - ' + L('you give {g}, you want {a}', { g: u.give.length, a: u.ask.length }) + '</small></div>' +
          '<button type="button" class="btn btn-ghost btn-s" data-show="' + u.id + '">' + L('Show') + '</button>' +
          (u.yes ? '' : '<button type="button" class="btn btn-ghost btn-s" data-no="' + u.id + '">' + L('Take back') + '</button>') + '</div>';
      }
      return h || '<p class="muted">' + L('No trade offers right now.') + '</p>';
    }
    function playersHtml() {
      if (!S.enabled) return '<p class="muted">' + L('Trading is turned off on this server.') + '</p>';
      if (S.locked) return '<p class="muted">' + L('An admin locked your inventory for trading (yellow lamp on your inventory page). The market and everything else still work.') + '</p>';
      if (!S.online) return '<p class="muted">' + L('You are not on the server. <a href="{url}">Join it</a> to trade.', { url: PLAY }) + '</p>';
      var p = '';
      S.players.forEach(function (pl) {
        p += '<div class="tr-row">' + who(pl) + '<span class="bar-fill"></span>' + (pl.private ? '<span class="muted tr-priv">' + L('private inventory') + '</span>'
          : pl.busy ? '<span class="muted">' + L('in a trade') + '</span>'
          : '<button type="button" class="btn btn-green btn-s" data-trade="' + pl.acc + '"' + (S.outgoing || S.incoming ? ' disabled' : '') + '>' + L('Trade') + '</button>') + '</div>';
      });
      if (S.private) p += '<p class="muted tr-none">' + L('Your inventory is private: you can send trade offers, nobody can send you one.') + '</p>';
      return p || '<p class="muted">' + L('Nobody else is on your server right now.') + '</p>';
    }
    function slotsHtml(list, pre, opts) {
      var h = '';
      list.forEach(function (v) {
        if (v.missing) { h += '<div class="tr-slot tr-gone" data-id="' + pre + v.uid + '"><span>' + L('Not there any more') + '</span></div>'; return; }
        var tile = tileHtml(plain(v), { id: pre + v.uid, nolock: true, off: v.gone });
        if (opts && opts.seen) tile = tile.replace('<div class="tile-pic"', '<i class="tr-tick' + (opts.seen[pre + v.uid] ? ' is-on' : '') + '" title="' + esc(opts.seen[pre + v.uid] ? L('You looked at it') : L('Click it to look at it')) + '"></i><div class="tile-pic"');
        if (v.gone) tile = tile.slice(0, -6) + '<span class="tr-gone-tag">' + L('Not there any more') + '</span></div>';
        h += '<div class="tr-slot">' + tile + '</div>';
      });
      for (var i = list.length; i < S.maxItems; i++) h += '<div class="tr-slot"></div>';
      return h;
    }
    function setMode(m) {
      mode = m;
      lobbyEl.hidden = m !== 'lobby';
      $('#tr-edit').hidden = m !== 'edit';
      $('#tr-view').hidden = m !== 'view';
      lastKey = '';
      render(true);
    }
    /* ---------- lobby ---------- */
    function lobby() {
      $('#tr-title').textContent = L('Trade with a player');
      $('#tr-left').textContent = '';
      $('#tr-offers').innerHTML = offersHtml();
      $('#tr-players').innerHTML = playersHtml();
    }
    /* ---------- edit (sender) ---------- */
    function filt(list, q) { return list.filter(function (v) { return !q || fullName(v).toLowerCase().indexOf(q) >= 0; }); }
    function byGrade(a, b) { return b.r - a.r || (b.value || 0) - (a.value || 0); }
    function editDraw() {
      $('#tr-title').textContent = L('Trade offer to {name}', { name: E.who.name });
      $('#tr-left').textContent = '';
      $('#tr-his-title').textContent = L('{name}\'s inventory', { name: E.who.name });
      var give = {}, ask = {};
      E.give.forEach(function (u) { give[u] = 1; });
      E.ask.forEach(function (u) { ask[u] = 1; });
      var mine = filt((D.items || []).filter(function (v) { return E.mine[v.uid] && !give[v.uid]; }), qm).sort(byGrade);
      var his = filt(E.his.filter(function (v) { return !ask[v.uid]; }), qh).sort(byGrade);
      paintGrid($('#tr-inv-mine'), mine.map(function (v) { return tileHtml(v, { id: 'm' + v.uid }); }));
      paintGrid($('#tr-inv-his'), his.map(function (v) { return tileHtml(v, { id: 'h' + v.uid }); }));
      if (!mine.length) { $('#tr-inv-mine').innerHTML = '<p class="muted tr-none">' + (qm ? L('Nothing found.') : L('No items you could trade.')) + '</p>'; $('#tr-inv-mine').__painted = false; }
      if (!his.length) { $('#tr-inv-his').innerHTML = '<p class="muted tr-none">' + (qh ? L('Nothing found.') : L('He has no items you could ask for.')) + '</p>'; $('#tr-inv-his').__painted = false; }
      var mv = {}, hv = {};
      (D.items || []).forEach(function (v) { mv[v.uid] = v; });
      E.his.forEach(function (v) { hv[v.uid] = v; });
      $('#tr-give').innerHTML = slotsHtml(E.give.map(function (u) { return mv[u]; }).filter(Boolean), 'g');
      $('#tr-ask').innerHTML = slotsHtml(E.ask.map(function (u) { return hv[u]; }).filter(Boolean), 'a');
      $('#tr-n-give').textContent = E.give.length + ' / ' + S.maxItems;
      $('#tr-n-ask').textContent = E.ask.length + ' / ' + S.maxItems;
      $('#tr-send').disabled = busy || (!E.give.length && !E.ask.length);
    }
    function startEdit(acc) {
      if (busy) return;
      busy = true;
      post('/act/trade/inv', { acc: acc }).then(function (res) {
        busy = false;
        if (!res || !res.tinv) { poll(); return; }
        var t = res.tinv, mine = {};
        t.mine.forEach(function (u) { mine[u] = 1; });
        mergeKits(t.kits);
        E = { who: t.who, his: t.items, mine: mine, give: [], ask: [] };
        qm = qh = '';
        $('#tr-q-mine').value = $('#tr-q-his').value = '';
        $('#tr-inv-mine').__painted = $('#tr-inv-his').__painted = false;
        setMode('edit');
      });
    }
    /* refused: his items as they are now, my picks stay */
    function hisAgain(acc) {
      post('/act/trade/inv', { acc: acc }, true).then(function (res) {
        if (!res || !res.tinv || !E || E.who.acc !== acc) return;
        var has = {};
        res.tinv.items.forEach(function (v) { has[v.uid] = 1; });
        mergeKits(res.tinv.kits);
        E.his = res.tinv.items;
        E.ask = E.ask.filter(function (u) { return has[u]; });
        $('#tr-inv-his').__painted = false;
        render(true);   // my picks are the same, the pictures are not: without force nothing would be drawn again
      });
    }
    /* ---------- view (an offer) ---------- */
    var V = null;   // {id, side: 'in' | 'out'}
    function viewDraw() {
      var o = V.side === 'in' ? S.incoming : S.outgoing;
      if (!o || o.id !== V.id) { V = null; setMode('lobby'); return; }
      mergeKits(S.kits);
      var inc = V.side === 'in', seen = inc ? seenOf(o.id) : null;
      $('#tr-title').textContent = inc ? L('Trade offer from {name}', { name: o.from.name }) : L('Your trade offer to {name}', { name: o.to.name });
      $('#tr-left').innerHTML = L('{time} left', { time: '<span data-end="o' + o.id + '">' + clock(secs('o' + o.id)) + '</span>' });
      $('#tr-v-give-h').textContent = inc ? L('{name} gives you', { name: o.from.name }) : L('You give');
      $('#tr-v-ask-h').textContent = inc ? L('You give {name}', { name: o.from.name }) : L('You ask for');
      $('#tr-v-give').innerHTML = o.give.length ? slotsHtml(o.give, 'vg', { seen: seen }) : '<p class="muted tr-none">' + L('Nothing.') + '</p>';
      $('#tr-v-ask').innerHTML = o.ask.length ? slotsHtml(o.ask, 'va', { seen: seen }) : '<p class="muted tr-none">' + L('Nothing.') + '</p>';
      var all = o.give.map(function (v) { return 'vg' + v.uid; }).concat(o.ask.map(function (v) { return 'va' + v.uid; }));
      var left = all.filter(function (k) { return !seen || !seen[k]; }).length;
      var gone = o.give.concat(o.ask).some(function (v) { return v.gone; });
      var help = '', btns = '';
      if (inc) {
        if (gone) help = L('An item of this offer is not there any more - it can not be accepted.');
        else if (!o.yes) help = L('Answer <b>!yes</b> in the game (or press Look at it) first.');
        else help = left > 0 ? L('Click every item to look at it - {n} left. Then you can accept.', { n: left }) : L('You looked at every item.');
        btns = (o.yes ? '' : '<button type="button" class="btn btn-green" id="tr-v-yes">' + L('Look at it') + '</button>') +
          '<button type="button" class="btn btn-green" id="tr-v-accept"' + (!o.yes || left > 0 || gone || busy ? ' disabled' : '') + '>' +
          (left > 0 && o.yes ? L('Look at every item first ({n})', { n: left }) : L('Accept trade')) + '</button>' +
          '<button type="button" class="btn btn-red" id="tr-v-no">' + L('Decline') + '</button>';
      } else {
        help = o.yes ? L('He said !yes and is looking at your offer - you can not take it back now.') : L('Waiting for his !yes / !no in the game.');
        btns = (o.yes ? '' : '<button type="button" class="btn btn-ghost" id="tr-v-take">' + L('Take back') + '</button>');
      }
      btns += '<button type="button" class="btn btn-ghost" id="tr-v-back">' + L('Back') + '</button>';
      $('#tr-v-help').innerHTML = help;
      $('#tr-v-btns').innerHTML = btns;
    }
    function render(force) {
      var key = mode + '|' + JSON.stringify(S, function (k, v) { return k === 'left' ? undefined : v; }) + '|' +
        (E ? JSON.stringify([E.give, E.ask, qm, qh]) : '') + '|' + (D.items || []).map(function (v) { return v.uid + (v.locked ? 'L' : ''); }).join(',');
      if (!force && key === lastKey) { tick(); return; }
      lastKey = key;
      if (S.result && S.result.id > shown) {
        shown = S.result.id;
        sessionStorage.setItem('trRes', String(shown));
        toast(resultText(S.result), S.result.reason !== 'done');
        if (S.result.reason === 'done') { lastState = 0; refreshState(); }
      }
      setTradeDot(S.incoming ? (S.incoming.yes ? 1 : 2) : 0);
      if (mode === 'edit' && (S.outgoing || S.incoming)) { E = null; setMode('lobby'); return; }   // an offer came meanwhile
      if (mode === 'view') viewDraw();
      else if (mode === 'edit') editDraw();
      else lobby();
      tick();
    }
    function use(res) {
      if (res && res.trade) { S = res.trade; D.trade = S; stamp(); }
      render();
    }
    function act(url, body) {
      if (busy) return Promise.resolve(null);
      busy = true;
      return post(url, body).then(function (res) {
        busy = false;
        if (res) use(res); else poll();
        if (again) { again = false; poll(); }
        return res;
      });
    }
    function poll() {
      if (document.hidden) return;
      if (busy || polling) { again = true; return; }
      polling = true;
      lastPoll = Date.now();
      fetch('/act/trade', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
        if (!res.ok) return;
        setWallet(res.balance);
        setOnline(res.online);
        if (modalEl && !modalEl.hidden) { S = res.trade; D.trade = S; stamp(); return; }
        use(res);
      }).catch(function () { /* next look */ }).then(function () {
        polling = false;
        if (again && !busy) { again = false; poll(); }
      });
    }
    Live.on('trade', poll);
    Live.on('open', poll);
    lobbyEl.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.hasAttribute('data-trade')) startEdit(+b.getAttribute('data-trade'));
      else if (b.hasAttribute('data-look')) {
        var id = +b.getAttribute('data-look');
        V = { id: id, side: 'in' };
        if (S.incoming && !S.incoming.yes) act('/act/trade/answer', { id: id, yes: true }).then(function () { setMode('view'); });
        else setMode('view');
      } else if (b.hasAttribute('data-show')) { V = { id: +b.getAttribute('data-show'), side: 'out' }; setMode('view'); }
      else if (b.hasAttribute('data-no')) act('/act/trade/cancel', { id: +b.getAttribute('data-no') });
    });
    /* edit: a click on an inventory tile puts it into its slots, a click on a slot takes it out */
    $('#tr-inv-mine').addEventListener('click', function (e) {
      var t = e.target.closest('.tile');
      if (!t || !E) return;
      if (E.give.length >= S.maxItems) { toast(L('At most {n} items.', { n: S.maxItems }), true); return; }
      E.give.push(+t.getAttribute('data-id').slice(1));
      render();
    });
    $('#tr-inv-his').addEventListener('click', function (e) {
      var t = e.target.closest('.tile');
      if (!t || !E) return;
      if (E.ask.length >= S.maxItems) { toast(L('At most {n} items.', { n: S.maxItems }), true); return; }
      E.ask.push(+t.getAttribute('data-id').slice(1));
      render();
    });
    $('#tr-give').addEventListener('click', function (e) {
      var t = e.target.closest('.tile');
      if (!t || !E) return;
      var u = +t.getAttribute('data-id').slice(1);
      E.give = E.give.filter(function (x) { return x !== u; });
      render();
    });
    $('#tr-ask').addEventListener('click', function (e) {
      var t = e.target.closest('.tile');
      if (!t || !E) return;
      var u = +t.getAttribute('data-id').slice(1);
      E.ask = E.ask.filter(function (x) { return x !== u; });
      render();
    });
    $('#tr-q-mine').addEventListener('input', function () { qm = this.value.trim().toLowerCase(); render(); });
    $('#tr-q-his').addEventListener('input', function () { qh = this.value.trim().toLowerCase(); render(); });
    $('#tr-back').addEventListener('click', function () { E = null; setMode('lobby'); });
    $('#tr-send').addEventListener('click', function () {
      if (!E) return;
      var to = E.who.acc, looks = {};
      E.his.forEach(function (v) { if (E.ask.indexOf(v.uid) >= 0) looks[v.uid] = v.look; });   // what I see = what I ask for
      act('/act/trade/send', { to: to, give: E.give, ask: E.ask, looks: looks }).then(function (res) {
        if (!res) { hisAgain(to); return; }
        E = null;
        toast(L('Trade offer sent - he answers !yes / !no in the game.'));
        setMode('lobby');
      });
    });
    /* view: a click on an item = look at it (the tick); buttons */
    $('#tr-view').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b && !b.disabled && V) {
        if (b.id === 'tr-v-back') { V = null; setMode('lobby'); }
        else if (b.id === 'tr-v-no') {
          var m = openModal('<h3 class="res-head">' + L('Decline this trade offer?') + '</h3><div class="modal-btns"><button type="button" class="btn btn-red" id="tr-no-go">' + L('Decline') + '</button><button type="button" class="btn btn-ghost" data-close>' + L('Keep it') + '</button></div>', 'modal-small');
          if (m) $('#tr-no-go', m).addEventListener('click', function () { closeModal(); act('/act/trade/cancel', { id: V.id }); });
        } else if (b.id === 'tr-v-take') act('/act/trade/cancel', { id: V.id });
        else if (b.id === 'tr-v-yes') act('/act/trade/answer', { id: V.id, yes: true });
        else if (b.id === 'tr-v-accept') {
          act('/act/trade/accept', { id: V.id }).then(function (res) {
            if (res && res.done) toast(L('The trade is done - look at your inventory.'));
          });
        }
        return;
      }
      var t = e.target.closest('.tile');
      if (!t || !V) return;
      var k = t.getAttribute('data-id'), o = V.side === 'in' ? S.incoming : S.outgoing;
      if (!o) return;
      var u = +k.slice(2), list = k.charAt(1) === 'g' ? o.give : o.ask;
      list.forEach(function (v) { if (v.uid === u && !v.missing) inspectModal(plain(v)); });
      if (V.side === 'in' && o.yes) { setSeen(o.id, k); lastKey = ''; render(true); }
    });
    invHooks.push(function () { if (mode !== 'lobby') render(); });
    setInterval(tick, 250);
    // socket up: a look every 15 s (players joining / leaving); no socket: every 3 s; an offer waiting for the game's
    // !yes / !no: every 2 s (the loader writes the answer, it can not push)
    setInterval(function () {
      var wait = (S.outgoing && !S.outgoing.yes) || (S.incoming && !S.incoming.yes);
      if (Date.now() - lastPoll >= (wait ? 2000 : (Live.ok() ? 15000 : 3000))) poll();
    }, 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) poll(); });
    // came here after !yes in the game: straight to his offer
    if (S.incoming && S.incoming.yes) V = { id: S.incoming.id, side: 'in' };
    setMode(V ? 'view' : 'lobby');
    Live.start(D.push);
  }

  /* ---------- home page ---------- */
  function homePage() {
    /* download the game / Join the group = the site goes blurry + a window with two buttons: Steam App (data-steam:
       steam://store/<app>, steam://openurl/<group link> = inside the Steam app) / Steam Browser (href = the Steam web
       page in the player's own browser, new tab). Without JS the button is the web link. */
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('a[data-steam]');
      if (!b) return;
      e.preventDefault();
      var app = b.getAttribute('data-steam') || '', web = b.getAttribute('href') || '';
      if (!/^steam:\/\//.test(app)) { window.open(web, '_blank', 'noopener'); return; }
      var m = openModal('<h3 class="res-head">' + esc(b.getAttribute('data-title') || 'Steam') + '</h3>' +
        '<p class="center muted">' + L('Open it in:') + '</p>' +
        '<div class="modal-btns dl-btns"><a class="btn btn-green" href="' + esc(app) + '">Steam App</a>' +
        '<a class="btn btn-steam" href="' + esc(web) + '" target="_blank" rel="noopener noreferrer">Steam Browser</a></div>', 'modal-small modal-dl');
      if (!m) { window.open(web, '_blank', 'noopener'); return; }
      $$('.dl-btns a', m).forEach(function (a) { a.addEventListener('click', function () { setTimeout(closeModal, 60); }); });
    });
    if (/[?&]login=failed/.test(location.search)) {
      toast(L('Steam sign-in did not finish. Please try again.'), true);
      history.replaceState(null, '', location.pathname);
    }
    /* server box under the feed: map + players fresh every 30 s (the site caches A2S 20 s) */
    var box = document.getElementById('home-srv');
    if (!box) return;
    var info = box.querySelector('[data-srv="info"]');
    function srv() {
      if (document.hidden) return;
      fetch('/act/server', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (s) {
        info.innerHTML = s.online
          ? L('Map: <b>{map}</b>', { map: esc(String(s.map || '').split('/').pop()) }) + '<i></i>' + L('Players: <b>{n}/{max}</b>', { n: s.players | 0, max: s.max | 0 })
          : '<span class="muted">' + L('Server is offline right now') + '</span>';
      }).catch(function () { /* keep the old values */ });
    }
    setInterval(srv, 30000);
  }

  /* the page comes back (tab switched, back button): fresh balance / inventory / online state */
  var lastState = Date.now();
  /* "seen" = the player is ON the Inventory page: shown + in focus, or just used. An Inventory page open somewhere else
     (another tab / window, the Steam browser behind the game) must not tell the server "seen" for an item the player
     never looked at - the red dot would be gone. */
  var usedAt = Date.now(), unseen = false;
  function looking() { return !document.hidden && (document.hasFocus() || Date.now() - usedAt < 15000); }
  function refreshState() {
    if (!D || !D.signedIn || Date.now() - lastState < 15000) return;
    lastState = Date.now();
    var sees = OWN_INV && looking();
    unseen = OWN_INV && !sees;
    fetch('/act/state' + (sees ? '?inv=1' : ''), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
      if (!res.ok) return;
      setWallet(res.balance);
      setOnline(res.online);
      setInvDot(!!res.invdot);
      if (modalEl && !modalEl.hidden) return;   // never redraw under an open window
      useInventory(res);
    }).catch(function () { /* keep the old values */ });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refreshState(); });
  /* a new item / a trade / a sale / an admin edit: look now (the socket only says "inv" / "note") */
  function invDotInit() {
    if (!D || !D.signedIn) return;
    var now = function () { lastState = 0; refreshState(); };
    Live.on('inv', now);
    Live.on('note', now);
    // the back button shows the page as it was: ask again (the dot may have changed meanwhile)
    window.addEventListener('pageshow', function (e) { if (e.persisted) now(); });
    if (OWN_INV) {
      var back = function () { usedAt = Date.now(); if (unseen && !document.hidden) { unseen = false; now(); } };
      ['focus', 'pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(function (t) { window.addEventListener(t, back, { passive: true }); });
      window.addEventListener('pagehide', function () {
        if (!looking() || unseen) return;   // a page in the background that closes showed nothing
        try { fetch('/act/invseen', { credentials: 'same-origin', keepalive: true }); } catch (e) { /* leaving anyway */ }
      });
    }
  }
  setInterval(function () { if (!document.hidden) refreshState(); }, 30000);

  /* ---------- admin: set a player's money (Admin part players) ---------- */
  /* yellow frame, black inside, green money, yellow + on a player's inventory and in the Players list;
     + = small window, the amount typed BECOMES the player's money (not added, 0 = 0), $0.00 .. $10,000,000.00, the dot is
     fixed: whole dollars first, '.' (or all 8 digits) jumps to the cents. The site checks the right again. */
  var MONEY_SET_MAX = 10000000;   // = Admin::MONEY_MAX_CENTS / 100
  function moneyBox(acc, name, v) {
    return '<span class="adm-mbox" data-acc="' + (+acc || 0) + '" data-name="' + esc(name) + '" data-money="' + Math.max(0, +v || 0).toFixed(2) + '">' +
      '<b class="adm-money">' + money(v) + '</b><button type="button" class="adm-mplus" title="' + esc(L('Set his money')) + '" aria-label="' + esc(L('Set his money')) + '">+</button></span>';
  }
  function moneyBoxesSet(acc, v) {
    $$('.adm-mbox[data-acc="' + acc + '"]').forEach(function (b) {
      b.setAttribute('data-money', Math.max(0, +v || 0).toFixed(2));
      $('.adm-money', b).textContent = money(v);
    });
    if (D && D.admin) D.admin.players.forEach(function (r) { if (r.acc === acc) r.money = v; });
  }
  function setMoneyModal(box) {
    var acc = +box.getAttribute('data-acc'), name = box.getAttribute('data-name') || ('#' + acc);
    var cur = box.getAttribute('data-money') || '0.00', parts = cur.split('.');
    var m = openModal('<h3 class="res-head">' + L('Set money') + '</h3>' +
      '<p class="center">' + L('<b>{name}</b> has {money} now.', { name: esc(name), money: money(+cur) }) + '</p>' +
      '<p class="center muted">' + L('What you type becomes his money - it is not added. 0 = no money.') + '</p>' +
      '<div class="mset"><span class="mset-cur">$</span><input type="text" id="mset-int" inputmode="numeric" maxlength="8" autocomplete="off" spellcheck="false" value="' + esc(parts[0]) + '">' +
      '<span class="mset-dot">.</span><input type="text" id="mset-dec" inputmode="numeric" maxlength="2" autocomplete="off" spellcheck="false" value="' + esc(parts[1] || '00') + '"></div>' +
      '<p class="center muted mset-range">' + L('From {min} to {max}', { min: '$0.00', max: money(MONEY_SET_MAX) }) + '</p>' +
      '<div class="modal-btns"><button type="button" class="btn btn-green" id="mset-go">' + L('Set') + '</button><button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div>', 'modal-small');
    if (!m) return;
    var ip = $('#mset-int', m), dp = $('#mset-dec', m), typed = false, busy = false;
    function clean() {
      ip.value = ip.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 8);
      dp.value = dp.value.replace(/\D/g, '').slice(0, 2);
      if (+ip.value >= MONEY_SET_MAX) { ip.value = String(MONEY_SET_MAX); dp.value = '00'; }
    }
    function toDec() { dp.focus(); dp.select(); }
    function toInt() { ip.focus(); var n = ip.value.length; ip.setSelectionRange(n, n); }
    function go() {
      if (busy) return;
      clean();
      var val = (ip.value || '0') + '.' + (dp.value + '00').slice(0, 2);   // "5" after the dot = .50
      busy = true;
      post('/act/admin/money', { acc: acc, money: val }, true).then(function (res) {
        busy = false;
        if (!res) return;
        closeModal();
        moneyBoxesSet(acc, res.money);
        toast(L('Money of <b>{name}</b> is now {money}.', { name: esc(name), money: money(res.money) }));
      });
    }
    ip.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); go(); }
      else if (e.key === '.' || e.key === ',' || e.key === 'Decimal') { e.preventDefault(); toDec(); }
      else if (e.key === 'ArrowRight' && ip.selectionStart === ip.value.length && ip.selectionEnd === ip.value.length) { e.preventDefault(); dp.focus(); dp.setSelectionRange(0, 0); }
    });
    ip.addEventListener('input', function () {
      if (!typed) { typed = true; dp.value = '00'; }   // a new amount starts with 00 cents: 5000 = $5,000.00
      var k = ip.value.search(/[.,]/);
      if (k >= 0) {   // a dot that got in anyway (phone keyboards, paste "5000.50") = the cents start there
        var after = ip.value.slice(k + 1).replace(/\D/g, '');
        ip.value = ip.value.slice(0, k);
        if (after) dp.value = after.slice(0, 2);
        clean();
        toDec();
        return;
      }
      clean();
      if (ip.value.length >= 8) toDec();               // all 8 digits = nothing more fits, straight to the cents
    });
    dp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); go(); }
      else if (e.key === '.' || e.key === ',' || e.key === 'Decimal') e.preventDefault();
      else if ((e.key === 'Backspace' || e.key === 'ArrowLeft') && dp.selectionStart === 0 && dp.selectionEnd === 0) { e.preventDefault(); toInt(); }
    });
    dp.addEventListener('input', clean);
    $('#mset-go', m).addEventListener('click', go);
    ip.focus();
    ip.select();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.adm-mplus');
    if (!b) return;
    e.preventDefault();
    setMoneyModal(b.closest('.adm-mbox'));
  });

  /* ---------- admin panel (which rank sees which tab: config admin_flags / admin_owners) ---------- */
  /* Players: a list (# picture name, first site sign-in first) with INVENTORY (= the player's inventory, look only) +
     LOGS; Logs = everything the site and the game wrote, newest first, by player / kind / text */
  function adminPage() {
    var table = $('#adm-table');
    if (!table || !D || !D.admin) return;
    var A = D.admin, tab = 'players', q = '', kind = 'all', who = 0, rows = [], next = 0, busy = false, seq = 0, timer = null;
    var TABS = A.tabs || ['players'];   // the tabs this admin's rank may open (config admin_flags / admin_owners)
    var byAcc = {};
    A.players.forEach(function (r, i) { r.n = i + 1; byAcc[r.acc] = r; });
    var SRC = { site: L('Site'), game: L('Game'), db: L('Money') };
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    function date(t, sec) {
      if (!t) return '<span class="muted">-</span>';
      var d = new Date(t * 1000);
      return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) +
        (sec ? ':' + p2(d.getSeconds()) : '');
    }
    function pic(r) {
      return r.avatar ? '<img src="' + esc(r.avatar) + '" alt="" referrerpolicy="no-referrer">'
        : '<span class="adm-ini">' + esc((r.name || '?').charAt(0).toUpperCase()) + '</span>';
    }
    function drawPlayers() {
      var f = q.toLowerCase();
      var list = !f ? A.players : A.players.filter(function (r) {
        return (r.name + ' ' + r.steam + ' ' + r.id64 + ' ' + r.acc).toLowerCase().indexOf(f) >= 0;
      });
      var h = '<thead><tr><th>#</th><th class="l">' + L('Player') + '</th><th class="l">Steam ID</th><th>' + L('Money') + '</th><th>' + L('Items') + '</th><th>' + L('Value') + '</th>' +
        '<th class="l">' + L('First on the site') + '</th><th class="l">' + L('Last seen') + '</th><th></th></tr></thead><tbody>';
      list.forEach(function (r) {
        h += '<tr><td>' + r.n + '</td>' +
          '<td class="l"><span class="act-pl adm-pl">' + pic(r) + '<span>' + esc(r.name) + '</span>' + (r.on ? '<i class="adm-dot" title="' + esc(L('On the server')) + '"></i>' : '') + '</span></td>' +
          '<td class="l"><a class="ban-sid" href="https://steamcommunity.com/profiles/' + esc(r.id64) + '" target="_blank" rel="noopener noreferrer">' + esc(r.steam) + '</a></td>' +
          '<td>' + moneyBox(r.acc, r.name, r.money) + '</td><td>' + r.items + '</td><td>' + money(r.value) + '</td>' +
          '<td class="l">' + (r.site ? date(r.site) : '<span class="muted">' + L('never') + '</span>') + '</td>' +
          '<td class="l">' + (r.on ? '<span class="adm-on">' + L('on the server') + '</span>' : date(r.seen)) + '</td>' +
          '<td class="ban-act"><a class="btn btn-ghost ban-rm" href="/admin/inv/' + r.acc + '">' + L('Inventory') + '</a>' +
          (TABS.indexOf('logs') >= 0 ? '<button type="button" class="btn btn-ghost ban-rm" data-logs="' + r.acc + '">' + L('Logs') + '</button>' : '') + '</td></tr>';
      });
      table.innerHTML = h + '</tbody>';
      $('#adm-empty').hidden = list.length > 0;
      $('#adm-empty').textContent = L('Nobody found.');
      $('#adm-n').textContent = LN(list.length, '1 player', '{n} players') + (list.length !== A.players.length ? ' ' + L('of {all}', { all: A.players.length }) : '');
      $('#adm-sub').textContent = L('Everybody the server or the site knows. First on the site first, never on the site after them.');
      $('#adm-more').hidden = true;
    }
    function drawLogs() {
      var h = '<thead><tr><th class="l">' + L('Time') + '</th><th class="l">' + L('Where') + '</th><th class="l">' + L('What') + '</th><th class="l">' + L('Line') + '</th></tr></thead><tbody>';
      rows.forEach(function (r) {
        h += '<tr><td class="l">' + date(r.t, true) + '</td><td class="l"><span class="ban-type adm-src-' + esc(r.src) + '">' + (SRC[r.src] || esc(r.src)) + '</span></td>' +
          '<td class="l"><b>' + esc(r.k) + '</b></td><td class="l adm-line">' + esc(r.x) + '</td></tr>';
      });
      table.innerHTML = h + '</tbody>';
      $('#adm-empty').hidden = rows.length > 0 || busy;
      $('#adm-empty').textContent = L('No log lines found.');
      $('#adm-n').textContent = busy && !rows.length ? L('Reading the logs ...') : LN(rows.length, '1 line', '{n} lines') + (next ? ' ' + L('(more below)') : '');
      $('#adm-sub').textContent = who ? '' : (kind === 'all' ? L('Money changes show for one player (LOGS button) or under Money.') : '');
      $('#adm-more').hidden = !next;
      var w = $('#adm-who'), p = byAcc[who];
      w.hidden = !who;
      if (who) w.innerHTML = L('Player: <b>{name}</b>', { name: esc(p ? p.name : '#' + who) }) + ' <span class="muted">' + esc(p ? p.steam : '') + '</span>' +
        ' <a href="/admin/inv/' + who + '">' + L('Inventory') + '</a> <button type="button" class="adm-x" aria-label="' + esc(L('All players')) + '">&times;</button>';
    }
    function loadLogs(more) {
      var my = ++seq;
      busy = true;
      if (!more) { rows = []; next = 0; drawLogs(); }
      var u = '/act/admin/logs?kind=' + encodeURIComponent(kind) + '&q=' + encodeURIComponent(q) + '&acc=' + who + (more ? '&before=' + next : '');
      fetch(u, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
        if (my !== seq) return;
        busy = false;
        if (!res.ok) { toast(res.error === 'admin' ? L('Your rank can not do this.') : L('The logs could not be read.'), true); drawLogs(); return; }
        if (res.acc && !who && res.acc !== who) { who = res.acc; q = ''; $('#adm-search').value = ''; }   // a Steam ID was typed
        rows = more ? rows.concat(res.rows) : res.rows;
        next = res.more ? res.next : 0;
        drawLogs();
      }).catch(function () { if (my === seq) { busy = false; drawLogs(); toast(L('The site did not answer - try again.'), true); } });
    }
    /* Steam group link + money every match */
    function drawGroup() {
      var G = A.group || {}, gi = G.info;
      $('#adm-gcard').innerHTML = gi
        ? (gi.avatar ? '<img src="' + esc(gi.avatar) + '" alt="" referrerpolicy="no-referrer">' : '') +
          '<span><b>' + esc(gi.name || L('Steam group')) + '</b><span class="muted">' + LN(gi.count | 0, '1 member', '{n} members') +
          (gi.online ? ', ' + L('{n} online', { n: gi.online | 0 }) : '') + ' &middot; ' + L('list read {date}', { date: date(gi.at) }) + '</span></span>'
        : '<span class="muted">' + L('The member list of this link is not read yet (Steam did not answer) - it is tried again every minute.') + '</span>';
      $('#adm-n').textContent = '';
      $('#adm-sub').textContent = L('Steam group bonus - only the site owner (Steam ID in config.php).');
    }
    /* promo bonus: the group tag and name text an admin types here; a player with them in the name / clan tag gets the
       bonus - the game loader reads these; no on / off, never admin flags and never the letters S / R / SR */
    function ntvFirst(n) { return String(n || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean)[0] || ''; }
    function drawNtv() {
      var N = A.ntv || {}, G = A.group || {}, parts = [];
      if (N.on && ntvFirst(N.name)) parts.push(L('{text} in the name', { text: esc(ntvFirst(N.name)) }));
      if (N.on && N.tag) parts.push(L('clan tag {text}', { text: esc(N.tag) }));
      var warn = N.on && N.tag ? (!G.url ? L('The clan tag needs the Steam group link above.')
        : !(+N.gid > 0) ? L('The clan tag works once the member list of the group is read.') : '') : '';
      $('#adm-ncard').innerHTML = '<span><b>' + (N.on && parts.length ? L('Promo bonus is ON: {what}', { what: parts.join(' &middot; ') })
        : L('Promo bonus is OFF - no text below')) + '</b>' +
        (warn ? '<span class="muted">' + warn + '</span>' : '') + '</span>';
    }
    if (A.ntv) {
      $('#ntv-name').value = A.ntv.name || '';
      $('#ntv-tag').value = A.ntv.tag || '';
      $('#ntv-name').maxLength = (A.ntv.nameMax | 0) || 64;
      $('#ntv-tag').maxLength = (A.ntv.tagMax | 0) || 32;
    }
    var nBusy = false;
    $('#adm-ntv').addEventListener('submit', function (e) {
      e.preventDefault();
      if (nBusy) return;
      nBusy = true;
      $('#ntv-save').disabled = true;
      post('/act/admin/ntv', { name: $('#ntv-name').value, tag: $('#ntv-tag').value }, true).then(function (res) {
        nBusy = false;
        $('#ntv-save').disabled = false;
        if (!res) return;
        A.ntv = Object.assign(A.ntv || {}, res.ntv);
        $('#ntv-name').value = res.ntv.name || '';
        $('#ntv-tag').value = res.ntv.tag || '';
        drawNtv();
        toast(res.ntv.on ? L('Saved - the game servers use it within 30 seconds.') : L('Saved: the promo bonus is off.'));
      });
    });
    /* the Discord cards' settings (webhook cards) */
    var DC_KINDS = ['open', 'drop', 'market', 'trade', 'tradeup', 'delete'];
    function fillDiscord(D) {
      ['main'].concat(DC_KINDS).forEach(function (k) {
        var inp = $('#dc-hook-' + k), set = (D.hooks || {})[k] || '';
        inp.value = '';
        inp.placeholder = set ? L('set ({value}) - type a new link to change, - to remove', { value: set })
          : (k === 'main' ? 'https://discord.com/api/webhooks/...' : L('not set - the "all cards" one is used'));
        inp.classList.toggle('is-set', !!set);
      });
      DC_KINDS.forEach(function (k) { $('#dc-on-' + k).checked = !!(D.on || {})[k]; });
      $('#dc-min').value = (+D.min || 0).toFixed(2);
      $('#dc-name').value = D.name || '';
      $('#dc-avatar').value = D.avatar || '';
      $('#dc-footer').value = D.footer || '';
    }
    function drawDiscord() {
      var D = A.discord || {}, any = false;
      Object.keys(D.hooks || {}).forEach(function (k) { if (D.hooks[k]) any = true; });
      var w = +D.worker || 0, live = w > 0 && Date.now() / 1000 - w < 180;
      $('#adm-dcard').innerHTML = '<span><b>' + (any ? L('Discord cards are ON') : L('Discord cards are OFF - no webhook')) + '</b>' +
        '<span class="muted">' + L('Card sender: {state}', { state: live ? L('running') : (w ? L('NOT running since {date}', { date: date(w) }) : L('not installed on this server')) }) +
        ' &middot; ' + L('{n} items have a picture link', { n: +D.pics || 0 }) + '</span></span>';
      $('#adm-n').textContent = '';
      $('#adm-sub').textContent = L('Discord bot + webhook cards - only the site owner (Steam ID in config.php).');
    }
    if (A.discord) fillDiscord(A.discord);
    /* Discord bot: its token / server / role + what it is doing */
    var BOT_STATE = { off: L('not running'), no_token: L('waiting for a token'), token_wrong: L('Discord refused the token'), connecting: L('connecting'),
      ready: L('online'), intents: L('Server Members Intent is OFF'), no_server: L('not on a Discord server'), reconnecting: L('reconnecting'), stopped: L('stopped') };
    function opt(v, label, sel) { return '<option value="' + esc(v) + '"' + (v === sel ? ' selected' : '') + '>' + esc(label) + '</option>'; }
    function fillBot(B) {
      var t = $('#bot-token');
      t.value = '';
      t.placeholder = B.token ? L('set ({value}) - paste a new one to change, - to remove', { value: B.token }) : L('paste the bot token here (never in a chat)');
      t.classList.toggle('is-set', !!B.token);
      var gs = B.guilds || [], g = '<option value="">' + (gs.length ? L('automatic (the first server of the bot)') : L('automatic')) + '</option>';
      gs.forEach(function (x) { g += opt(x.id, x.name, B.guild); });
      if (B.guild && !gs.some(function (x) { return x.id === B.guild; })) g += opt(B.guild, L('server {id}', { id: B.guild }), B.guild);
      $('#bot-guild').innerHTML = g;
      var cs = (B.server || {}).channels || [], c = '<option value="">' + L('automatic (system / rules / first text channel)') + '</option>';
      cs.forEach(function (x) { c += opt(x.id, '#' + x.name, B.channel); });
      if (B.channel && !cs.some(function (x) { return x.id === B.channel; })) c += opt(B.channel, L('channel {id}', { id: B.channel }), B.channel);
      $('#bot-channel').innerHTML = c;
      $('#bot-role').value = B.role || '';
      var add = $('#bot-add');
      add.hidden = !B.add;
      if (B.add) add.href = B.add;
    }
    function drawBot() {
      var B = A.bot || {}, S = B.server || {}, st = B.alive ? (B.state || 'off') : 'off';
      var ok = st === 'ready';
      $('#adm-bcard').innerHTML = '<span><b class="' + (ok ? 'bot-ok' : 'bot-bad') + '">' + L('Bot: {state}', { state: esc(BOT_STATE[st] || st) }) +
        (B.botName ? ' (' + esc(B.botName) + ')' : '') + '</b><span class="muted">' +
        (S.name ? esc(S.name) + ' &middot; ' + LN(S.members | 0, '1 member', '{n} members') + ' &middot; ' + (S.role ? L('role OK') : L('role missing')) +
          ' &middot; ' + (S.invites ? L('invites counted') : L('invites NOT counted')) + ' &middot; ' : '') +
        L('{n} linked ({on} on the Discord)', { n: B.linked | 0, on: B.onServer | 0 }) + ' &middot; ' + L('{n} Discord invites', { n: B.invites | 0 }) +
        (!B.alive && B.at ? ' &middot; ' + L('last seen {date}', { date: date(B.at) }) : '') + '</span>' +
        (B.error ? '<span class="bot-err">' + esc(B.error) + '</span>' : '') + '</span>';
      $('#bot-note').innerHTML = L('Linked players (<b>/verify</b> in Discord, <b>!dcverify</b> in the game or the profile menu here) get kill money <b>+x{x}</b> always and <b>+1 random case</b> at night (00:00 - 07:59) while they are on the Discord',
          { x: String(Math.round((+B.killX || 0) * 100) / 100) }) +
        (+B.verifyBonus > 0 ? ', ' + L('{money} once', { money: money(B.verifyBonus) }) : '') + '. ' +
        L('Invites (<b>/invite</b> in Discord, one invite per player, website OR Discord): the friend gets <b>{get}</b> once when he links his game, the inviter <b>{you}</b> + <b>{match}</b> every match together.',
          { get: money(B.invitedBonus), you: money(B.inviteBonus), match: money(B.matchBonus) }) + ' ' +
        L('Steps: Developer Portal &rarr; New Application &rarr; Bot &rarr; Reset Token, turn ON <b>Server Members Intent</b>, paste the token here, Save, then <b>Add the bot to your Discord</b>.') + ' ' +
        L('The bot gives the role itself - its own role must stay ABOVE it.');
    }
    if (A.bot) fillBot(A.bot);
    setInterval(function () {   // the bot's state every 10 s while this page is open (the guild / channel lists keep the admin's choice)
      if ($('#adm-bot').hidden || bBusy || document.hidden) return;
      fetch('/act/admin/dcbot', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
        if (!res || !res.ok || bBusy) return;
        var hadLists = JSON.stringify([(A.bot || {}).guilds, ((A.bot || {}).server || {}).channels, (A.bot || {}).add]);
        A.bot = res.bot;
        if (hadLists !== JSON.stringify([res.bot.guilds, (res.bot.server || {}).channels, res.bot.add])) {
          var keep = { g: $('#bot-guild').value, c: $('#bot-channel').value, r: $('#bot-role').value, t: $('#bot-token').value };
          fillBot(res.bot);
          if (keep.g) $('#bot-guild').value = keep.g;
          if (keep.c) $('#bot-channel').value = keep.c;
          $('#bot-role').value = keep.r;
          $('#bot-token').value = keep.t;
        }
        drawBot();
      }).catch(function () { /* next time */ });
    }, 10000);
    var bBusy = false;
    $('#adm-bot').addEventListener('submit', function (e) {
      e.preventDefault();
      if (bBusy) return;
      bBusy = true;
      $('#adm-bsave').disabled = true;
      post('/act/admin/dcbot', { token: $('#bot-token').value.trim(), guild: $('#bot-guild').value, channel: $('#bot-channel').value, role: $('#bot-role').value.trim() }, true).then(function (res) {
        bBusy = false;
        $('#adm-bsave').disabled = false;
        if (!res) return;
        A.bot = res.bot;
        fillBot(res.bot);
        drawBot();
        toast(L('Saved - the bot uses it within a few seconds.'));
      });
    });
    var dBusy = false;
    function dcSend(test) {
      if (dBusy) return;
      dBusy = true;
      $('#adm-dsave').disabled = $('#adm-dtest').disabled = true;
      var data = { min: $('#dc-min').value, name: $('#dc-name').value, avatar: $('#dc-avatar').value, footer: $('#dc-footer').value };
      ['main'].concat(DC_KINDS).forEach(function (k) { data['hook_' + k] = $('#dc-hook-' + k).value.trim(); });
      DC_KINDS.forEach(function (k) { data['on_' + k] = $('#dc-on-' + k).checked ? 1 : 0; });
      post(test ? '/act/admin/discord_test' : '/act/admin/discord', test ? {} : data, true).then(function (res) {
        dBusy = false;
        $('#adm-dsave').disabled = $('#adm-dtest').disabled = false;
        if (!res) return;
        if (test) { toast(L('Test card sent - it shows in your Discord channel in a few seconds.')); return; }
        A.discord = res.discord;
        fillDiscord(res.discord);
        drawDiscord();
        toast(L('Saved - the cards use it within a second.'));
      });
    }
    $('#adm-dc').addEventListener('submit', function (e) { e.preventDefault(); dcSend(false); });
    $('#adm-dtest').addEventListener('click', function () { dcSend(true); });
    /* the catalog update tool (tools/uco_update.py) - what each CS2 update added */
    var UKIND = { update: L('CS2 update'), prices: L('Prices'), check: L('Rebuild'), retry: L('Again'), waiting: L('Waiting'), error: L('Error'), dry: L('Test run') };
    var UTYPE = [L('Skins / knives'), L('Gloves'), L('Agents'), L('Stickers'), L('Music kits'), L('Pins / coins'), L('Patches'), L('Graffiti'), L('Cases'), L('Charms')];
    function drawUpdates() {
      var list = A.updates || [];
      var h = '<thead><tr><th class="l">' + L('Time') + '</th><th class="l">' + L('What') + '</th><th class="l">' + L('Line') + '</th><th>' + L('New items') + '</th></tr></thead><tbody>';
      list.forEach(function (r, i) {
        var n = (r.new || []).length;
        h += '<tr><td class="l">' + date(r.t) + '</td><td class="l"><span class="ban-type adm-upd-' + esc(r.kind || '') + '">' +
          esc(UKIND[r.kind] || r.kind || '') + '</span></td><td class="l adm-line">' + esc(r.msg || '') +
          ((r.moved || []).length ? '<br><span class="muted">' + r.moved.map(esc).join('<br>') + '</span>' : '') +
          ((r.need || []).concat(r.look || []).length ? '<br><span class="adm-upd-need">' + (r.need || []).concat(r.look || []).map(esc).join('<br>') + '</span>' : '') +
          ((r.errors || []).length ? '<br><span class="adm-upd-need">' + r.errors.map(esc).join('<br>') + '</span>' : '') +
          '</td><td>' + (n ? '<button type="button" class="btn btn-ghost ban-rm" data-upd="' + i + '">' + n + '</button>' : '<span class="muted">-</span>') + '</td></tr>';
      });
      table.innerHTML = h + '</tbody>';
      $('#adm-empty').hidden = list.length > 0;
      $('#adm-empty').textContent = L('No catalog update yet. The server checks every hour for a CS2 update.');
      $('#adm-n').textContent = list.length ? LN(list.length, '1 entry', '{n} entries') : '';
      $('#adm-sub').textContent = L('New guns, skins, cases ... from CS2 updates go to the site by themselves.');
    }
    function showNew(i) {
      var r = (A.updates || [])[i];
      if (!r) return;
      var by = {};
      (r.new || []).forEach(function (it) { (by[it.t] = by[it.t] || []).push(it); });
      var h = '<h3>' + L('New items') + '</h3><p class="muted">' + date(r.t) + ' &middot; ' + esc(r.msg || '') + '</p>';
      Object.keys(by).sort(function (a, b) { return a - b; }).forEach(function (t) {
        /* w = where it went, p = its price (tools/uco_pack.py) */
        var one = by[t].some(function (it) { return it.w; });
        h += '<h4>' + esc(UTYPE[t] || L('Other')) + ' (' + by[t].length + ')</h4><ul' + (one ? ' class="adm-upd-w"' : '') + '>' +
          by[t].map(function (it) {
            return '<li>' + esc(it.n) + (it.w ? '<span class="muted">' + esc(it.w) + (it.p > 0 ? ' &middot; ' + money(it.p) : '') + '</span>' : '') + '</li>';
          }).join('') + '</ul>';
      });
      openModal(h + '<div class="modal-btns"><button type="button" class="btn btn-green" data-close>OK</button></div>', 'adm-upd-box');
    }
    /* coupons, only the site owner (config admin_owners). Make one (fixed / random between two amounts / growing by a %
       every minute, hour or day), from - to, how many players; the table lists them with who used them; End = nobody can
       use it after that. Times = this browser's clock. */
    var CP = A.cpn || {}, cBusy = false;
    var CSTEP = { minute: L('every minute'), hour: L('every hour'), day: L('every day') };
    var CSTATE = { wait: L('Not started'), on: L('Active'), expired: L('Expired'), full: L('Used up'), ended: L('Ended') };
    function dtl(t) {
      var d = new Date(t * 1000);
      return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes());
    }
    function fromDtl(v) { var d = v ? new Date(v) : null; return d && !isNaN(d.getTime()) ? Math.floor(d.getTime() / 1000) : 0; }
    function num(v) {
      v = String(v || '').replace(/[\s$]/g, '');
      if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(v)) v = v.replace(/,/g, '');
      return parseFloat(v.replace(',', '.')) || 0;
    }
    function cpnVal(c) {
      if (c.kind === 'random') return L('random {from} - {to}', { from: money(c.amount), to: money(c.max) });
      if (c.kind === 'grow') {
        return L('{money} + {pct}% {step}', { money: money(c.amount), pct: c.pct, step: CSTEP[c.step] || '' }) + '<br><span class="muted">' +
          L('now {money}, at the end {last}', { money: money(c.now), last: money(c.last) }) + '</span>';
      }
      return money(c.amount);
    }
    function drawCoupons() {
      var f = q.toLowerCase().replace(/-/g, '');
      var list = (A.coupons || []).filter(function (c) {
        return !f || (c.code.replace(/-/g, '') + ' ' + c.note + ' ' + c.by).toLowerCase().indexOf(f) >= 0;
      });
      var h = '<thead><tr><th class="l">' + L('Code') + '</th><th class="l">' + L('Value') + '</th><th class="l">' + L('Starts') + '</th><th class="l">' + L('Ends') +
        '</th><th>' + L('Used') + '</th><th>' + L('State') + '</th><th class="l">' + L('Note') + '</th><th></th></tr></thead><tbody>';
      list.forEach(function (c) {
        var live = c.state === 'on' || c.state === 'wait';
        h += '<tr><td class="l"><b class="cpn-code">' + esc(c.code) + '</b></td><td class="l cpn-val">' + cpnVal(c) + '</td>' +
          '<td class="l">' + date(c.starts) + '</td><td class="l">' + date(c.ends) + '</td>' +
          '<td>' + (c.uses | 0) + ' / ' + (c.usesMax > 0 ? c.usesMax : '&infin;') + (c.given > 0 ? '<br><span class="muted">' + money(c.given) + '</span>' : '') + '</td>' +
          '<td><span class="cpn-st-' + esc(c.state) + '">' + esc(CSTATE[c.state] || c.state) + '</span></td>' +
          '<td class="l cpn-note">' + (c.note ? esc(c.note) + '<br>' : '') + '<span class="muted">' + L('by {name}, {date}', { name: esc(c.by), date: date(c.created) }) + '</span></td>' +
          '<td class="ban-act"><button type="button" class="btn btn-ghost ban-rm" data-ccopy="' + c.id + '">' + L('Copy') + '</button>' +
          (c.uses > 0 ? '<button type="button" class="btn btn-ghost ban-rm" data-cuses="' + c.id + '">' + L('Who used it') + '</button>' : '') +
          (live ? '<button type="button" class="btn btn-ghost ban-rm" data-cend="' + c.id + '">' + L('End') + '</button>' : '') + '</td></tr>';
      });
      table.innerHTML = h + '</tbody>';
      $('#adm-empty').hidden = list.length > 0;
      $('#adm-empty').textContent = (A.coupons || []).length ? L('No coupon matches the search.') : L('No coupons yet - make the first one above.');
      $('#adm-n').textContent = list.length ? L('Coupons: {n}', { n: list.length }) : '';
      $('#adm-sub').textContent = L('Only the site owner sees this tab. Every code is 12 random letters and numbers - no pattern, nobody can guess one.');
    }
    function cpnForm() {
      var k = $('#cpn-kind').value;
      $('#cpn-b-f').hidden = k !== 'random';
      $('#cpn-pct-f').hidden = $('#cpn-step-f').hidden = k !== 'grow';
      $('#cpn-a-l').textContent = k === 'random' ? L('From') : k === 'grow' ? L('Start amount') : L('Amount');
      var a = num($('#cpn-a').value), b = num($('#cpn-b').value), pct = num($('#cpn-pct').value), uses = parseInt($('#cpn-uses').value, 10) || 0;
      var from = fromDtl($('#cpn-from').value) || Math.floor(Date.now() / 1000), to = fromDtl($('#cpn-to').value), s = '';
      if (a > 0) {
        if (k === 'random') {
          if (b > a) s = L('Each player gets a random amount from {from} to {to}.', { from: '<b>' + money(a) + '</b>', to: '<b>' + money(b) + '</b>' });
        } else if (k === 'grow') {
          var st = { minute: 60, hour: 3600, day: 86400 }[$('#cpn-step').value] || 86400;
          if (pct > 0 && to > from) {
            var n = Math.floor((to - from) / st), end = Math.min(CP.max || 1e7, Math.round((a + a * pct / 100 * n) * 100) / 100);
            s = L('It grows from {from} to {to} at the end - the later a player uses it, the more he gets.', { from: '<b>' + money(a) + '</b>', to: '<b>' + money(end) + '</b>' });
          }
        } else s = L('Each player gets {money}.', { money: '<b>' + money(a) + '</b>' });
      }
      if (s) s += ' ' + (uses > 0 ? L('Players who can use it: {n} (each once).', { n: uses }) : L('No limit of players (each once).'));
      $('#cpn-sum').innerHTML = s || L('Fill in the amount and when it starts and ends.');
    }
    function copyText(t, done) {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { toast(esc(t)); });
      else toast(esc(t));   // no clipboard (Steam overlay): shown to copy by hand
    }
    function showMade(c) {
      var b = openModal('<div class="cpn-made"><h3>' + L('Coupon made') + '</h3><div class="ref-code"><b>' + esc(c.code) + '</b></div><p class="muted">' +
        cpnVal(c) + ' &middot; ' + date(c.starts) + ' - ' + date(c.ends) + ' &middot; ' +
        (c.usesMax > 0 ? LN(c.usesMax, '1 player', '{n} players') : L('no player limit')) + '</p>' +
        '<div class="modal-btns"><button type="button" class="btn btn-green" id="cpn-copy">' + L('Copy') + '</button>' +
        '<button type="button" class="btn btn-ghost" data-close>OK</button></div></div>');
      if (b) $('#cpn-copy', b).addEventListener('click', function () { copyText(c.code, function () { toast(L('Code copied.')); }); });
    }
    function showUses(c) {
      fetch('/act/admin/coupon/uses?id=' + c.id, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
        if (!res || !res.ok) { toast(errorText(res || { error: 'http' }), true); return; }
        var h = '<h3>' + L('Who used {code}', { code: esc(c.code) }) + '</h3><div class="adm-scroll-in"><table class="act-table ban-table adm-table"><thead><tr><th class="l">' +
          L('Player') + '</th><th class="l">' + L('Time') + '</th><th>' + L('Got') + '</th></tr></thead><tbody>';
        res.uses.forEach(function (u) {
          h += '<tr><td class="l"><span class="act-pl adm-pl">' + pic(u) + '<span>' + esc(u.name) + '</span></span></td><td class="l">' + date(u.at, true) +
            '</td><td>' + money(u.amount) + '</td></tr>';
        });
        openModal(h + '</tbody></table></div><div class="modal-btns"><button type="button" class="btn btn-green" data-close>OK</button></div>', 'cpn-uses-box');
      }).catch(function () { toast(L('The site did not answer - try again.'), true); });
    }
    function askEnd(c) {
      var b = openModal('<h3>' + L('End coupon {code}?', { code: esc(c.code) }) + '</h3><p>' + L('Nobody can use it after this. Who used it keeps the money.') + '</p>' +
        '<div class="modal-btns"><button type="button" class="btn btn-red" id="cpn-end-go">' + L('End it') + '</button>' +
        '<button type="button" class="btn btn-ghost" data-close>' + L('Cancel') + '</button></div>');
      if (!b) return;
      $('#cpn-end-go', b).addEventListener('click', function () {
        if (cBusy) return;
        cBusy = true;
        post('/act/admin/coupon/end', { id: c.id }, true).then(function (res) {
          cBusy = false;
          closeModal();
          if (!res) return;
          A.coupons = res.coupons;
          drawCoupons();
          toast(L('Coupon ended.'));
        });
      });
    }
    if ($('#adm-cpn')) {
      (function () {   // the form starts: now -> in 7 days at 23:59
        var now = new Date();
        now.setSeconds(0, 0);
        $('#cpn-from').value = dtl(now.getTime() / 1000);
        var end = new Date(now.getTime() + 7 * 86400000);
        end.setHours(23, 59, 0, 0);
        $('#cpn-to').value = dtl(end.getTime() / 1000);
      })();
      ['cpn-kind', 'cpn-a', 'cpn-b', 'cpn-pct', 'cpn-step', 'cpn-from', 'cpn-to', 'cpn-uses'].forEach(function (id) {
        $('#' + id).addEventListener('input', cpnForm);
        $('#' + id).addEventListener('change', cpnForm);
      });
      cpnForm();
      $('#adm-cpn').addEventListener('submit', function (e) {
        e.preventDefault();
        if (cBusy) return;
        cBusy = true;
        $('#cpn-make').disabled = true;
        post('/act/admin/coupon/make', { kind: $('#cpn-kind').value, a: $('#cpn-a').value, b: $('#cpn-b').value, pct: $('#cpn-pct').value,
          step: $('#cpn-step').value, starts: fromDtl($('#cpn-from').value), ends: fromDtl($('#cpn-to').value), uses: $('#cpn-uses').value.trim(),
          note: $('#cpn-note').value.trim() }, true).then(function (res) {
          cBusy = false;
          $('#cpn-make').disabled = false;
          if (!res) return;
          A.coupons = res.coupons;
          if (tab === 'coupons') drawCoupons();
          $('#cpn-note').value = '';
          showMade(res.made);
        });
      });
    }
    /* kill money by rank: pick a rank and a %; the ranks = what the game server told the site (letters, its admin
       groups), promo bonus without letters, anything else typed as #group or @permission */
    var rkRows = [], rkBusy = false;
    function rkOptions(key) {
      var R = A.ranks, known = false;
      function opt(k, name) { if (k === key) known = true; return '<option value="' + esc(k) + '"' + (k === key ? ' selected' : '') + '>' + esc(name) + '</option>'; }
      var h = '<option value=""' + (key === '' ? ' selected' : '') + '>' + esc(L('Pick a rank')) + '</option>' +
        '<optgroup label="' + esc(L('Admin ranks')) + '">' + R.ranks.map(function (r) { return opt(r.key, r.name); }).join('') + '</optgroup>' +
        '<optgroup label="' + esc(L('Promo bonus')) + '">' + opt('sr', L('Promo bonus - both: name and clan tag')) + opt('s', L('Promo bonus - text in the Steam name')) +
        opt('r', L('Promo bonus - clan tag of the Steam group')) + '</optgroup>' +
        (R.groups.length ? '<optgroup label="' + esc(L('Admin groups on the server')) + '">' + R.groups.map(function (r) { return opt(r.key, r.name); }).join('') + '</optgroup>' : '');
      if (key === '') known = true;
      h += '<option value="id">' + esc(L('One player (Steam ID) ...')) + '</option>';
      return { html: h + '<option value="*"' + (known ? '' : ' selected') + '>' + esc(L('Another group or permission ...')) + '</option>', known: known };
    }
    /* a Steam ID is not a rank: the empty row goes away and the form for one player below gets it */
    function rkToPlayer(n, id) {
      var r = rkRows.splice(n, 1)[0];
      drawRanks();
      $('#own-id').value = id;
      if (id) $('#own-x').value = r.x;
      $('#adm-own').scrollIntoView({ block: 'center' });
      $('#own-id').focus();
    }
    function drawRanks() {
      $('#adm-n').textContent = '';
      $('#adm-sub').textContent = L('Kill money by rank - only the site owner (Steam ID in config.php).');
      $('#rk-rows').innerHTML = rkRows.map(function (r, n) {
        var o = rkOptions(r.key);
        if (r.other) o = rkOptions('\0');
        return '<div class="rk-row" data-n="' + n + '">' +
          '<span class="rk-mv"><button type="button" data-mv="-1" aria-label="' + esc(L('Up')) + '"' + (n ? '' : ' disabled') + '>&#9650;</button>' +
          '<button type="button" data-mv="1" aria-label="' + esc(L('Down')) + '"' + (n < rkRows.length - 1 ? '' : ' disabled') + '>&#9660;</button></span>' +
          '<span class="rk-who"><select aria-label="' + esc(L('Rank')) + '">' + o.html + '</select>' +
          (r.other || !o.known ? '<input type="text" class="rk-key" maxlength="60" spellcheck="false" placeholder="#css/vip" value="' + esc(r.key) + '">' : '') + '</span>' +
          '<span class="adm-gmoney">x<input type="text" class="rk-x" inputmode="decimal" maxlength="6" spellcheck="false" aria-label="x" value="' + esc(String(r.x)) + '"></span>' +
          '<button type="button" class="adm-x" data-del aria-label="' + esc(L('Remove')) + '">&times;</button></div>';
      }).join('') || '<p class="muted">' + esc(L('No rank has a bonus.')) + '</p>';
      $('#rk-add').disabled = rkRows.length >= (A.ranks.rowsMax | 0);
      drawOwn();
    }
    /* kill money for one player by Steam ID, also for a limited time (a prize: x3 money for 12 hours) */
    function drawOwn() {
      var P = A.ranks.players;
      $('#own-rows').innerHTML = P.map(function (r) {
        return '<div class="rk-row own-row"><span class="rk-who"><b>' + esc(r.name) + '</b> <a class="ban-sid" href="https://steamcommunity.com/profiles/' + esc(r.id64) +
          '" target="_blank" rel="noopener noreferrer">' + esc(r.id64) + '</a></span><b class="bx">x' + esc(r.x) + '</b><span class="own-until muted">' +
          (r.until ? L('until {date}', { date: dayTime(r.until) }) : L('no end')) + '</span>' +
          '<button type="button" class="adm-x" data-take="' + esc(String(r.acc)) + '" aria-label="' + esc(L('Remove')) + '">&times;</button></div>';
      }).join('') || '<p class="muted">' + esc(L('Nobody has his own bonus now.')) + '</p>';
      $('#own-n').disabled = $('#own-u').value === '0';
    }
    if (A.ranks) {
      rkRows = A.ranks.rows.slice();
      var rkBox = $('#rk-rows');
      var rkAt = function (e) { var d = e.target.closest('.rk-row'); return d ? +d.getAttribute('data-n') : -1; };
      rkBox.addEventListener('click', function (e) {
        var b = e.target.closest('button'), n = rkAt(e);
        if (!b || n < 0) return;
        if (b.hasAttribute('data-del')) rkRows.splice(n, 1);
        else { var to = n + (+b.getAttribute('data-mv')), r = rkRows.splice(n, 1)[0]; rkRows.splice(to, 0, r); }
        drawRanks();
      });
      rkBox.addEventListener('change', function (e) {
        var n = rkAt(e);
        if (n < 0) return;
        var v = e.target.value;
        if (e.target.classList.contains('rk-key') && /^(STEAM_\d|\[?U:1:|7656(?:119|120)\d{10}|https?:\/\/steamcommunity)/i.test(v.trim())) { rkToPlayer(n, v.trim()); return; }
        if (e.target.tagName !== 'SELECT') return;
        if (v === 'id') { if (rkRows[n].key === '') rkToPlayer(n, ''); else { rkRows.splice(n + 1, 0, { key: '', x: '1.2' }); rkToPlayer(n + 1, ''); } return; }
        rkRows[n] = { key: v === '*' ? '' : v, x: rkRows[n].x, other: v === '*' };
        drawRanks();
        if (v === '*') { var inp = $('.rk-row[data-n="' + n + '"] .rk-key', rkBox); if (inp) inp.focus(); }
      });
      rkBox.addEventListener('input', function (e) {
        var n = rkAt(e);
        if (n < 0) return;
        if (e.target.classList.contains('rk-key')) { rkRows[n].key = e.target.value; rkRows[n].other = true; }
        if (e.target.classList.contains('rk-x')) rkRows[n].x = e.target.value;
      });
      $('#own-u').addEventListener('change', function () { $('#own-n').disabled = this.value === '0'; });
      $('#own-rows').addEventListener('click', function (e) {
        var b = e.target.closest('[data-take]');
        if (!b || rkBusy) return;
        rkBusy = true;
        post('/act/admin/ranks/take', { acc: +b.getAttribute('data-take') }, true).then(function (res) {
          rkBusy = false;
          if (!res) return;
          A.ranks.players = res.ranks.players;
          drawOwn();
          toast(L('Removed - the game servers use it within 30 seconds.'));
        });
      });
      $('#adm-own').addEventListener('submit', function (e) {
        e.preventDefault();
        if (rkBusy) return;
        var num = function (s) { var v = $(s).value.trim(); return /^\d{1,4}$/.test(v) ? +v : -1; }, u = +$('#own-u').value, n = num('#own-n');
        rkBusy = true;
        $('#own-give').disabled = true;
        post('/act/admin/ranks/give', { id: $('#own-id').value.trim(), x: $('#own-x').value, hours: u ? (n > 0 ? n * u : -1) : 0 }, true).then(function (res) {
          rkBusy = false;
          $('#own-give').disabled = false;
          if (!res) return;
          A.ranks.players = res.ranks.players;
          $('#own-id').value = '';
          drawOwn();
          toast(L('Saved - the game servers use it within 30 seconds.'));
        });
      });
      $('#rk-add').addEventListener('click', function () { rkRows.push({ key: '', x: '1.2' }); drawRanks(); });
      $('#adm-rk').addEventListener('submit', function (e) {
        e.preventDefault();
        if (rkBusy) return;
        rkBusy = true;
        $('#rk-save').disabled = true;
        post('/act/admin/ranks', { rows: rkRows.map(function (r) { return { key: String(r.key).trim(), x: String(r.x) }; }) }, true).then(function (res) {
          rkBusy = false;
          $('#rk-save').disabled = false;
          if (!res) return;
          A.ranks = res.ranks;
          rkRows = res.ranks.rows.slice();
          drawRanks();
          toast(L('Saved - the game servers use it within 30 seconds.'));
        });
      });
    }
    function show(t) {
      if (TABS.indexOf(t) < 0) t = TABS[0];
      tab = t;
      $('#dd-kind').hidden = t !== 'logs';
      $('#adm-search').closest('.search').hidden = t === 'group' || t === 'updates' || t === 'discord' || t === 'ranks';
      if ($('#adm-pack')) $('#adm-pack').hidden = t !== 'updates' || !A.pack;
      $('#adm-group').hidden = t !== 'group';
      $('#adm-skey').hidden = t !== 'group';
      $('#adm-ntv').hidden = t !== 'group';
      $('#adm-dc').hidden = t !== 'discord';
      $('#adm-bot').hidden = t !== 'discord';
      if ($('#adm-cpn')) $('#adm-cpn').hidden = t !== 'coupons';
      if ($('#adm-rk')) $('#adm-rk').hidden = $('#adm-own').hidden = t !== 'ranks';
      $('.ban-wrap', $('#adm-scroll')).hidden = t === 'group' || t === 'discord' || t === 'ranks';
      $('#adm-empty').hidden = true;
      $('#adm-more').hidden = true;
      $('#adm-search').placeholder = t === 'logs' ? L('Search text / item / float / Steam ID') : t === 'coupons' ? L('Search code / note') : L('Search Player / Steam ID');
      $$('#dd-adm .dd-menu li').forEach(function (li) { li.classList.toggle('is-active', li.getAttribute('data-v') === t); });
      $('#dd-adm .dd-label').textContent = t === 'logs' ? L('Logs') : t === 'group' ? L('Steam group') : t === 'updates' ? L('Catalog updates') : t === 'discord' ? 'Discord' : t === 'ranks' ? L('Rank bonuses') : t === 'coupons' ? L('Coupons') : L('Players');
      $('#adm-who').hidden = true;
      if (t === 'logs') loadLogs(false); else if (t === 'group') { seq++; drawGroup(); drawNtv(); drawKey(); } else if (t === 'discord') { seq++; drawDiscord(); drawBot(); } else if (t === 'ranks') { seq++; drawRanks(); } else if (t === 'updates') { seq++; drawUpdates(); } else if (t === 'coupons') { seq++; drawCoupons(); } else drawPlayers();
    }
    if (A.group) {
      $('#adm-gurl').value = A.group.url || '';
      $('#adm-gpay').value = (+A.group.pay || 0).toFixed(2);
      $('#adm-gcase').checked = A.group.case !== false;
    }
    /* the Steam Web API key for the CS2 hours on Home */
    function drawKey() {
      var K = A.skey || {}, inp = $('#skey-key');
      $('#adm-kcard').innerHTML = '<span><b>' + (K.set ? L('Steam API key is set (ends with {end})', { end: esc(K.end || '') })
        : L('No Steam API key - the CS2 hours on Home show "-".')) + '</b>' +
        (K.config ? '<span class="muted">' + L('The key is in config.php - change it there.') + '</span>' : '') + '</span>';
      inp.value = '';
      inp.disabled = $('#adm-ksave').disabled = !!K.config;
      inp.placeholder = K.set ? L('set - paste a new key to change it, - to remove it') : L('paste the key here');
    }
    var kBusy = false;
    $('#adm-skey').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('#skey-key').value.trim();
      if (kBusy || !v) return;
      kBusy = true;
      $('#adm-ksave').disabled = true;
      post('/act/admin/steamkey', { key: v }, true).then(function (res) {
        kBusy = false;
        $('#adm-ksave').disabled = false;
        if (!res) return;
        A.skey = res.skey;
        drawKey();
        toast(res.skey.set ? L('Saved - Steam accepted the key. The CS2 hours show on Home now.') : L('Key removed.'));
      });
    });
    var gBusy = false;
    $('#adm-group').addEventListener('submit', function (e) {
      e.preventDefault();
      if (gBusy) return;
      gBusy = true;
      $('#adm-gsave').disabled = true;
      post('/act/admin/group', { url: $('#adm-gurl').value, pay: $('#adm-gpay').value, case: $('#adm-gcase').checked ? 1 : 0 }, true).then(function (res) {
        gBusy = false;
        $('#adm-gsave').disabled = false;
        if (!res) return;
        A.group.url = res.group.url;
        A.group.pay = res.group.pay;
        A.group.info = res.group.info;
        A.group.case = res.group.case;
        $('#adm-gurl').value = res.group.url;
        $('#adm-gpay').value = (+res.group.pay || 0).toFixed(2);
        $('#adm-gcase').checked = !!res.group.case;
        drawGroup();
        drawNtv();
        toast((res.group.pay > 0 ? L('Saved: members get <b>{money}</b> every match', { money: money(res.group.pay) }) : L('Saved: no money ($0)')) +
          (res.group.case ? ' ' + L('+ a case at night.') : ', ' + L('no night case.')));
      });
    });
    table.addEventListener('click', function (e) {
      var u = e.target.closest('[data-upd]');
      if (u) { showNew(+u.getAttribute('data-upd')); return; }
      var cc = e.target.closest('[data-ccopy],[data-cuses],[data-cend]');   // Coupons tab
      if (cc) {
        var cid = +(cc.getAttribute('data-ccopy') || cc.getAttribute('data-cuses') || cc.getAttribute('data-cend'));
        var cp = (A.coupons || []).filter(function (x) { return x.id === cid; })[0];
        if (!cp) return;
        if (cc.hasAttribute('data-ccopy')) copyText(cp.code, function () { toast(L('Code copied.')); });
        else if (cc.hasAttribute('data-cuses')) showUses(cp);
        else askEnd(cp);
        return;
      }
      var b = e.target.closest('[data-logs]');
      if (!b) return;
      who = +b.getAttribute('data-logs');
      q = '';
      $('#adm-search').value = '';
      show('logs');
    });
    $('#adm-who').addEventListener('click', function (e) {
      if (!e.target.closest('.adm-x')) return;
      who = 0;
      loadLogs(false);
    });
    $('#adm-more').addEventListener('click', function () { if (next && !busy) loadLogs(true); });
    dropdown('dd-adm', function (v) { q = ''; $('#adm-search').value = ''; show(v); });
    dropdown('dd-kind', function (v) { kind = v; loadLogs(false); });
    $('#adm-search').addEventListener('input', function () {
      q = this.value.trim();
      if (tab === 'players') { drawPlayers(); return; }
      if (tab === 'coupons') { drawCoupons(); return; }
      clearTimeout(timer);
      timer = setTimeout(function () { loadLogs(false); }, 450);
    });
    var m = /^#logs(?:=(\d+))?$/.exec(location.hash);   // "His logs" on a player's inventory page
    if (m) { who = +(m[1] || 0); show('logs'); } else show(location.hash === '#coupons' ? 'coupons' : 'players');
  }

  /* drop windows: rank up = Care Package (4 items, pick 2), no rank up = Match Drop (1 case or 1 skin, take it). The
     window opens BY ITSELF: at page load and every 15 s / push "care", once per new window; the lit parachute of the
     profile menu opens it any time. On top: +1 random case Steam group / Discord, green = the player gets it. */
  var careOpen = null, careDone = null;   // Store > Home: open the waiting window / redraw after a claim

  /* XP bar like CS2's: the bar of the profile menu and of Store > Home follow the server live (/act/carewait every 15 s /
     push "care"), and a gain the player did not see yet is PLAYED on the next look (profile menu opened / Home shown):
     the bar fills, on a rank up it runs to the end, the new rank emblem + name come in with a flash and the bar starts
     again. Seen = localStorage per account. */
  var Xpb = (function () {
    var box = $('#pop-xp');
    if (!box) return { update: function () {}, home: function () {} };
    var KEY = 'uco_xp_seen_' + box.getAttribute('data-acc'), RANKS = 40;
    var per = Math.max(1, +box.getAttribute('data-per') || 1), total = +box.getAttribute('data-total') || 0, names = [];
    try { names = JSON.parse(box.getAttribute('data-names') || '[]'); } catch (e) { names = []; }
    var pop = box.closest('.pop'), runs = 0;
    function seen() { try { var v = localStorage.getItem(KEY); return v === null ? -1 : +v; } catch (e) { return total; } }
    function setSeen(t) { try { localStorage.setItem(KEY, String(t)); } catch (e) { /* private mode */ } }
    if (seen() < 0 || seen() > total) setSeen(total);   // first visit / new year: nothing to play
    function rankOf(t) { return Math.floor(t / per) % RANKS + 1; }
    function pctOf(t) { return (t % per) * 100 / per; }
    function nameOf(r) { return L('{name} Rank {n}', { name: names[r - 1] || L('Rank'), n: r }); }
    function els(where) {
      return where === 'home'
        ? { root: $('.st-xp'), ico: $('.st-xp-rank'), name: $('.st-xp-txt b'), txt: $('.st-xp-txt span'), bar: $('.st-xp-bar i') }
        : { root: box, ico: $('.pop-xp-ico', box), name: $('.pop-xp-name', box), txt: null, bar: $('.pop-xp-bar i', box) };
    }
    function bar(v, pct, ms) {
      v.bar.style.transition = ms ? 'width ' + ms + 'ms cubic-bezier(.3, .6, .3, 1)' : 'none';
      if (!ms) { v.bar.style.width = pct + '%'; void v.bar.offsetWidth; return; }
      void v.bar.offsetWidth;
      v.bar.style.width = pct + '%';
    }
    function look(v, t) {   // emblem + name + numbers of total t (bar not touched)
      var r = rankOf(t), inn = t % per;
      v.ico.src = '/img/xp/level' + r + '.webp';
      v.name.textContent = v.txt ? (names[r - 1] || L('Rank')) + ' · ' + L('Rank {n}', { n: r }) : nameOf(r);
      if (v.txt) v.txt.textContent = L('{xp} / {per} XP &middot; {need} XP to the next rank', { xp: inn, per: per, need: per - inn }).replace('&middot;', '·');
    }
    /* from -> to on one bar; done() when it stands still */
    function run(v, from, to, done) {
      var id = ++runs, ups = Math.floor(to / per) - Math.floor(from / per);
      look(v, from);
      bar(v, pctOf(from), 0);
      if (to <= from) { look(v, to); bar(v, pctOf(to), 0); done(); return; }
      if (ups <= 0) { bar(v, pctOf(to), 900); setTimeout(done, 950); return; }
      bar(v, 100, 1100);
      setTimeout(function () {
        if (id !== runs) return;
        v.root.classList.remove('is-rankup');
        void v.root.offsetWidth;
        v.root.classList.add('is-rankup');
        look(v, to);
        bar(v, 0, 0);
        setTimeout(function () { if (id === runs) bar(v, pctOf(to), 700); }, 450);
        setTimeout(function () { v.root.classList.remove('is-rankup'); done(); }, 1700);
      }, 1250);
    }
    /* play what the player did not see yet on a visible bar */
    function play(where) {
      var v = els(where), from = seen();
      if (!v.root || !v.bar || from >= total) return;
      setSeen(total);
      run(v, from, total, function () {});
    }
    // getClientRects, not offsetParent: the profile menu is position: fixed (offsetParent is always null there, so the
    // bar would never play)
    function shown(el) { return !!el && !el.hidden && el.getClientRects().length > 0; }
    // profile menu opened -> play (the menu shows after this click)
    $$('[data-pop="' + (pop ? pop.id : '') + '"]').forEach(function (b) {
      b.addEventListener('click', function () { setTimeout(function () { if (shown(pop)) play('pop'); }, 30); });
    });
    return {
      /* live value from the server */
      update: function (x) {
        if (!x || typeof x.total !== 'number') return;
        if (x.per > 0) per = x.per;
        var t = x.total;
        if (t < total) setSeen(t);   // new year: the count starts again, nothing to play
        total = t;
        if (x.tip) $('.pop-xp-bar', box).setAttribute('data-tip', x.tip);
        if (D && D.store && D.store.home) D.store.home.xp = x;
        if (shown(pop)) play('pop');
        else if (shown($('.st-xp'))) play('home');
        // nobody looks: played from the last seen value the next time the menu / Home is opened (run() starts there)
      },
      /* Store > Home drew its bar (with the server's value): play an unseen gain there */
      home: function () {
        var v = els('home');
        if (!v.root || !shown(v.root) || seen() >= total) return;
        play('home');
      }
    };
  })();

  function careInit() {
    var btn = $('#care-open');
    if (!btn) return;
    var SEEN = 'uco_care_seen', SEEN_G = 'uco_gift_seen', SEEN_U = 'uco_uniq_seen', busy = false;
    function seen(k) { try { return +(sessionStorage.getItem(k || SEEN) || 0); } catch (e) { return 0; } }
    function setSeen(id, k) { try { sessionStorage.setItem(k || SEEN, String(Math.max(seen(k), id | 0))); } catch (e) { /* private mode */ } }
    function setBtn(n) {
      var b = btn.querySelector('b');
      btn.classList.toggle('is-on', n > 0);
      btn.setAttribute('data-n', String(n));
      btn.setAttribute('data-tip', n > 0 ? L('Drop waiting') + (n > 1 ? ' (' + n + ')' : '') + ' - ' + L('open it') : (btn.getAttribute('data-tip-idle') || L('Next rank up: a Care Package - pick 2 of 4')));
      if (n > 1) {
        if (!b) { b = document.createElement('b'); btn.appendChild(b); }
        b.textContent = String(n);
      } else if (b) {
        btn.removeChild(b);
      }
    }
    function title(c) { return c.kind === 'care' ? L('Care Package') : c.kind === 'unique' ? L('Unique Map Drop') : L('Match Drop'); }
    /* the admin's gifts = their own slot, only when there are some; they come with the Claim, no pick */
    function giftHtml(c) {
      var g = c.gifts || [];
      return g.length ? '<div class="care-gift"><div class="care-gift-head">' + L('From the admin') + '</div><div class="care-gift-grid">' +
        g.map(function (v, i) { return tileHtml(v, { id: 'g' + i }); }).join('') + '</div></div>' : '';
    }
    /* the player's unique map drops = their own slot, only when there are some, already marked (no click takes them out);
       they come with the Claim */
    function uniqHtml(c) {
      var u = c.uniques || [];
      return u.length ? '<div class="care-uniq"><div class="care-uniq-head">' + L('Unique map drop') + '</div><div class="care-gift-grid">' +
        u.map(function (v, i) { return tileHtml(v, { id: 'u' + i }); }).join('') + '</div></div>' : '';
    }
    function bonusHtml(list) {
      return '<div class="care-bonus">' + (list || []).map(function (b) {
        var inner = '<span class="cb-pic">' + (b.img ? '<img src="' + esc(b.img) + '" alt="">' : '') + '<i>' + (b.on ? '&#10003;' : '&#10007;') + '</i></span>' +
          '<span class="cb-txt"><b>' + esc(b.what || L('+1 random case')) + '</b><small>' + esc(b.title) + '</small></span>';
        var cls = 'cb ' + (b.on ? 'is-on' : 'is-off');
        return b.url && !b.on
          ? '<a class="' + cls + '" href="' + esc(b.url) + '" target="_blank" rel="noopener" data-tip="' + esc(b.tip) + '">' + inner + '</a>'
          : '<span class="' + cls + '" data-tip="' + esc(b.tip) + '">' + inner + '</span>';
      }).join('') + '</div>';
    }
    function done(c, res) {
      var next = res.next;
      if (careDone) careDone();
      setBtn(next ? next.left : 0);
      Snd.play('own_care', 0.6);
      var got = res.got || [];
      if (res.pay > 0) toast(L('+{money} Steam group bonus', { money: money(res.pay) }));
      var m = openModal('<h3 class="res-head">' + title(c) + '</h3><p class="center muted care-sub">' + L('Added to your inventory') + '</p>' +
        '<div class="care-grid care-got' + (got.length > 2 ? ' is-wide' : '') + '">' + got.map(function (v) { return tileHtml(v, {}); }).join('') + '</div>' +
        '<div class="modal-btns">' + (next ? '<button type="button" class="btn btn-green care-next">' + L('Next ({n})', { n: next.left }) + '</button>' : '') +
        '<button type="button" class="btn btn-ghost" data-close>' + L('Close') + '</button></div>', 'modal-care');
      var nb = m && $('.care-next', m);
      if (nb) nb.addEventListener('click', function () { show(next); });
    }
    function show(c) {
      if (!c) { closeModal(); setBtn(0); toast(L('No drop is waiting.')); return; }
      setSeen(c.id);
      if (c.gift) setSeen(c.gift, SEEN_G);
      if (c.uniq) setSeen(c.uniq, SEEN_U);
      if (c.kits) mergeKits(c.kits);
      var all = c.picks >= c.items.length;   // Match Drop: 1 of 1 = already taken in the window, one click
      var sel = all ? c.items.map(function (v, i) { return i; }) : [];
      var sub = c.kind === 'gift' ? L('A gift from the admin') : c.kind === 'unique' ? L('You got a unique map drop - it is yours')
        : (c.kind === 'drop' ? L('Your drop of this match') : esc(c.name) + ' - ' + L('pick {n} of {all}', { n: c.picks, all: c.items.length }));
      var m = openModal('<h3 class="res-head">' + title(c) + '</h3>' + bonusHtml(c.bonus) +
        '<p class="center muted care-sub">' + sub + '</p>' +
        (c.items.length ? '<div class="care-grid' + (c.items.length < 3 ? ' care-one' : '') + '">' + c.items.map(function (v, i) { return tileHtml(v, { id: i }); }).join('') + '</div>' : '') +
        uniqHtml(c) + giftHtml(c) +
        '<div class="modal-btns"><button type="button" class="btn btn-green care-claim">' + L('Claim') + '</button></div>', 'modal-care');
      if (!m) return;
      $$('.care-uniq .tile', m).forEach(function (t) { t.classList.add('is-sel'); t.setAttribute('data-tip', L('Unique map drop - it comes with the Claim')); });
      var claim = $('.care-claim', m);
      function upd() {
        claim.disabled = sel.length !== c.picks;
        claim.textContent = all ? L('Take it') : L('Claim') + ' ' + sel.length + ' / ' + c.picks;
        $$('.care-grid .tile', m).forEach(function (t) { t.classList.toggle('is-sel', sel.indexOf(+t.getAttribute('data-id')) >= 0); });
      }
      upd();
      if (!all) {
        $$('.care-grid .tile', m).forEach(function (t) {
          t.addEventListener('click', function () {
            var i = +t.getAttribute('data-id'), at = sel.indexOf(i);
            if (at >= 0) sel.splice(at, 1);
            else if (sel.length < c.picks) sel.push(i);
            else { claim.classList.toggle('care-pulse', false); void claim.offsetWidth; claim.classList.toggle('care-pulse', true); return; }
            upd();
          });
        });
      }
      claim.addEventListener('click', function () {
        if (sel.length !== c.picks) return;
        claim.disabled = true;
        post('/act/care/claim', { id: c.id, pick: sel }, true).then(function (res) {
          if (res) done(c, res); else upd();
        });
      });
    }
    function open() { post('/act/care', {}, true).then(function (res) { if (res) show(res.care); }); }
    function onServer() { var d = $('.tb-me .rail-dot'); return d ? d.classList.contains('is-on') : !!(D && D.online); }
    careOpen = open;
    /* a new window since this tab last showed one -> open it (never over another open window) */
    function look() {
      if (busy || document.hidden) return;
      busy = true;
      fetch('/act/carewait', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
        if (!res || !res.ok) return;
        setBtn(res.n | 0);
        Xpb.update(res.xp);
        if (res.online !== undefined) setOnline(res.online);
        /* by itself ONLY while the player is on the game server - Claim needs it; off the server the parachute just
           lights up, a click still shows it. Not opened = not seen: it opens when the player joins (this asks every
           15 s). */
        if (((res.id | 0) > seen() || (res.gift | 0) > seen(SEEN_G) || (res.uniq | 0) > seen(SEEN_U)) && (!modalEl || modalEl.hidden) && onServer()) open();
      }).catch(function () {}).then(function () { busy = false; });
    }
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      closePops();
      open();
    });
    Live.on('care', look);
    setInterval(look, 15000);
    document.addEventListener('visibilitychange', look);
    if ((+btn.getAttribute('data-n') || 0) > 0) look();
  }

  notesInit();
  careInit();
  storePage();
  playInit();
  inventoryPage();
  loadoutPage();
  casePage();
  casesPage();
  marketPage();
  tradeUpPage();
  giftsPage();
  adminPage();
  adminAddInit();
  tradePage();
  invDotInit();
  lampInit();
  refInit();
  couponInit();
  homePage();
  iconsInit();
})();
