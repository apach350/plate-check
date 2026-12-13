/* Play rewards: finish every workout you planned this week to unlock a reward you picked yourself. */
(window.PlateCheckModules = window.PlateCheckModules || []).push(function (ctx) {
  "use strict";
  var esc = ctx.esc, str = ctx.str, toast = ctx.toast, TR = ctx.TR;
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MAX_REWARDS = 8, DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  var DEFAULTS = [
    { id: "treat", name: "Treat meal of your choice" },
    { id: "rest", name: "Extra rest day" },
    { id: "dessert", name: "Dessert night" },
    { id: "sleep", name: "Sleep-in morning" }
  ];
  var R = { edit: false, draft: "" };
  var P = load();

  var LOCK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  var OPEN = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/></svg>';

  /* ---------- data ---------- */
  function todayKey() { return ctx.dayKey(Date.now()); }
  function monday() { return ctx.addDays(todayKey(), -ctx.dow(new Date())); }
  function lastMonday() { return ctx.addDays(monday(), -7); }
  function pretty(k) { var p = k.split("-").map(Number); return MONTHS[p[1] - 1] + " " + p[2]; }
  function clean(v) {
    v = v && typeof v === "object" ? v : {};
    var rewards = [], seen = {};
    (Array.isArray(v.rewards) ? v.rewards : []).forEach(function (r) {
      var name = r && typeof r.name === "string" ? str(r.name, 40) : "", id = r && typeof r.id === "string" ? r.id.replace(/[^a-z0-9]/gi, "").slice(0, 12) : "";
      if (name && id && !seen[id] && rewards.length < MAX_REWARDS) { seen[id] = 1; rewards.push({ id: id, name: name }); }
    });
    if (!rewards.length) rewards = DEFAULTS.map(function (r) { return { id: r.id, name: r.name }; });
    var earned = {}, claims = {};
    Object.keys(v.earned && typeof v.earned === "object" ? v.earned : {}).forEach(function (k) { if (DAY_RE.test(k) && v.earned[k] === true) earned[k] = true; });
    Object.keys(v.claims && typeof v.claims === "object" ? v.claims : {}).forEach(function (k) {
      var c = v.claims[k];
      if (DAY_RE.test(k) && c && typeof c.name === "string" && DAY_RE.test(c.day)) { claims[k] = { id: str(c.id, 12), name: str(c.name, 40), day: c.day }; earned[k] = true; }
    });
    return { v: 1, rewards: rewards, earned: earned, claims: claims };
  }
  function load() { return clean(ctx.lsGet("play", null)); }
  function save() {
    // Keep the last year of weeks so the saved data stays small.
    [P.earned, P.claims].forEach(function (o) {
      var ks = Object.keys(o).sort();
      while (ks.length > 52) delete o[ks.shift()];
    });
    ctx.lsSet("play", P);
  }
  function thisWeek() {
    var st = TR.weekStats(), has = TR.weekHasDays() && st.total > 0;
    return { total: has ? st.total : 0, done: has ? st.done : 0, has: has };
  }

  /* Record (or take back) this week's unlock whenever training data changes. */
  function observe(announce) {
    var w = thisWeek(), mon = monday(), now = w.has && w.done >= w.total, was = !!P.earned[mon], changed = false;
    if (now && !was) { P.earned[mon] = true; changed = true; if (announce) toast("Work done. Play unlocked. Pick your reward on Home."); }
    else if (!now && was && !P.claims[mon]) { delete P.earned[mon]; changed = true; }
    if (changed) save();
    return changed;
  }
  function open() {
    var out = [], mon = monday(), last = lastMonday();
    [last, mon].forEach(function (k) { if (P.earned[k] && !P.claims[k]) out.push(k); });
    return out;
  }
  function earnedCount() { return Object.keys(P.earned).length; }
  function recent() {
    return Object.keys(P.claims).map(function (k) { return P.claims[k]; }).sort(function (a, b) { return a.day < b.day ? 1 : a.day > b.day ? -1 : 0; }).slice(0, 3);
  }

  /* ---------- screen ---------- */
  function meter(w, unlocked) {
    var n = Math.min(w.total, 7), done = Math.min(w.done, n), seg = "", i;
    for (i = 0; i < n; i++) seg += '<i class="' + (i < done ? 'on' : '') + '"></i>';
    return '<div class="rmeter' + (unlocked ? ' open' : '') + '" role="img" aria-label="' + w.done + ' of ' + w.total + ' planned workouts done this week">' +
      '<div class="rmeter-seg">' + seg + '</div><span class="rmeter-end">' + (unlocked ? OPEN : LOCK) + '</span></div>';
  }
  function editor() {
    var list = P.rewards.map(function (r) {
      return '<li><span>' + esc(r.name) + '</span>' + (P.rewards.length > 1 ? '<button type="button" class="link" data-act="p-del" data-id="' + esc(r.id) + '" aria-label="Remove ' + esc(r.name) + '">Remove</button>' : '') + '</li>';
    }).join("");
    return '<div class="stack"><ul class="wl rw-list">' + list + '</ul>' +
      (P.rewards.length < MAX_REWARDS
        ? '<div class="field"><label for="pyName">Add a reward</label><input id="pyName" type="text" maxlength="40" autocomplete="off" placeholder="e.g. Pizza night" value="' + esc(R.draft) + '"></div><div class="btn-row"><button type="button" class="btn" data-act="p-add">Add reward</button><button type="button" class="btn primary" data-act="p-done">Done</button></div>'
        : '<p class="hint">That is the most rewards you can keep (' + MAX_REWARDS + '). Remove one to add another.</p><button type="button" class="btn primary" data-act="p-done">Done</button>') + '</div>';
  }
  function pickList(week) {
    return '<ul class="rw-pick">' + P.rewards.map(function (r) {
      return '<li><button type="button" class="rw-btn" data-act="p-claim" data-week="' + week + '" data-id="' + esc(r.id) + '"><span>' + esc(r.name) + '</span><b>Claim</b></button></li>';
    }).join("") + '</ul>';
  }
  function footer() {
    var rs = recent(), n = earnedCount(), h = '';
    if (n || rs.length) {
      h += '<div><div class="nrow"><span>Rewards earned</span><b>' + n + '</b></div>';
      rs.forEach(function (c) { h += '<div class="nrow"><span>' + esc(c.name) + '</span><b class="dl">' + pretty(c.day) + '</b></div>'; });
      h += '</div>';
    }
    return h + '<button type="button" class="link" data-act="p-edit" style="align-self:flex-start">Edit rewards</button>';
  }
  function card() {
    observe(false);
    var w = thisWeek(), mon = monday(), ops = open(), cl = P.claims[mon];
    var head = function (eb, title, cls) {
      return '<div><p class="eyebrow eb-p">' + eb + '</p><h2 class="h2">' + title + '</h2></div>' + (cls || '');
    };
    var h = '<section class="card stack play" aria-label="Play reward">';
    if (R.edit) return h + head("Play", "Your rewards") + '<p class="hint">Finish every workout you planned for the week and pick one of these.</p>' + editor() + '</section>';

    if (ops.length) {
      var wk = ops[0], carry = wk !== mon;
      h = h.replace('class="card stack play"', 'class="card stack play unlocked"');
      h += '<div class="row-between">' + head("Play unlocked", carry ? "Last week's reward is waiting" : "You earned it") + '<span class="badge-open" aria-hidden="true">' + OPEN + '</span></div>' +
        '<p class="lede" style="margin:0">' + (carry ? 'You finished every planned workout the week of ' + pretty(wk) + '. Pick it before this week ends.' : 'Every planned workout is done. Pick one reward for this week.') + '</p>' +
        pickList(wk);
      if (carry && w.has) h += '<div class="nrow"><span>This week</span><b>' + w.done + ' of ' + w.total + ' workouts</b></div>';
      return h + footer() + '</section>';
    }
    if (cl && P.earned[mon]) {
      h = h.replace('class="card stack play"', 'class="card stack play claimed"');
      return h + '<div class="row-between">' + head("Play claimed", esc(cl.name)) + '<span class="badge-open" aria-hidden="true">' + OPEN + '</span></div>' +
        '<p class="lede" style="margin:0">You put in the work, so enjoy it. Next week it starts again.</p>' +
        '<button type="button" class="link" data-act="p-undo" data-week="' + mon + '" style="align-self:flex-start">Undo claim</button>' + footer() + '</section>';
    }
    if (!w.has) {
      return h + head("Play", "Earn your reward") + '<p class="lede" style="margin:0">Build your week in Train, then finish every planned workout to unlock a reward you choose.</p>' +
        '<button type="button" class="btn light sm" data-act="tab" data-tab="train" style="align-self:flex-start">Open Train</button>' + footer() + '</section>';
    }
    var left = w.total - w.done, names = P.rewards.slice(0, 3).map(function (r) { return esc(r.name); }).join(", ") + (P.rewards.length > 3 ? ", and " + (P.rewards.length - 3) + " more" : "");
    return h + '<div class="row-between">' + head("Play", "Earn your reward") + '<span class="count"><b>' + w.done + '</b>/' + w.total + '</span></div>' +
      meter(w, false) +
      '<p class="lede" style="margin:0"><b>' + left + (left === 1 ? ' workout' : ' workouts') + ' to go.</b> Finish them all this week and pick from: ' + names + '.</p>' + footer() + '</section>';
  }

  /* ---------- actions ---------- */
  function redraw() { ctx.refresh("home"); }
  function addDraft() {
    var f = ctx.$("#pyName"), name = str(f ? f.value : R.draft, 40);
    if (!name) { toast("Type a reward first."); return; }
    if (P.rewards.length >= MAX_REWARDS) { toast("You can keep up to " + MAX_REWARDS + " rewards."); return; }
    if (P.rewards.some(function (r) { return r.name.toLowerCase() === name.toLowerCase(); })) { toast("That reward is already on your list."); return; }
    var id = "r" + Date.now().toString(36).slice(-6) + P.rewards.length;
    P.rewards.push({ id: id, name: name }); R.draft = ""; save(); redraw();
    var n = ctx.$("#pyName"); if (n) n.focus();
  }
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest('[data-act^="p-"]'); if (!el) return;
    var a = el.dataset.act;
    if (a === "p-edit") { R.edit = true; redraw(); }
    else if (a === "p-done") { R.edit = false; R.draft = ""; redraw(); }
    else if (a === "p-add") addDraft();
    else if (a === "p-del") {
      if (P.rewards.length > 1) { P.rewards = P.rewards.filter(function (r) { return r.id !== el.dataset.id; }); save(); redraw(); }
    } else if (a === "p-claim") {
      var wk = el.dataset.week, r = P.rewards.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!r || !DAY_RE.test(wk || "") || !P.earned[wk] || P.claims[wk] || open().indexOf(wk) < 0) return;
      P.claims[wk] = { id: r.id, name: r.name, day: todayKey() }; save(); toast("Claimed: " + r.name + ". Enjoy it, you earned it."); redraw();
    } else if (a === "p-undo") {
      var k = el.dataset.week; if (!P.claims[k]) return;
      delete P.claims[k]; save(); redraw();
    }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && ev.target.id === "pyName") { ev.preventDefault(); addDraft(); }
  });
  document.addEventListener("input", function (ev) { if (ev.target.id === "pyName") R.draft = ev.target.value; });
  document.addEventListener("pc-data", function () {
    P = load();
    if (observe(true)) redraw();
  });

  ctx.PLAY = { card: card, state: function () { return JSON.parse(JSON.stringify(P)); }, observe: observe };
  return {};
});
