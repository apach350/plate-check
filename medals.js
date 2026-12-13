/* Monthly consistency medals. A month earns one when three of its weeks are perfect weeks (every planned workout done). */
(window.PlateCheckModules = window.PlateCheckModules || []).push(function (ctx) {
  "use strict";
  var esc = ctx.esc, toast = ctx.toast, TR = ctx.TR;
  var NEED = 3, SHOWN = 6;
  var FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var ABBR = FULL.map(function (m) { return m.slice(0, 3); });
  var KEY_RE = /^\d{4}-(0[1-9]|1[0-2])$/, DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  var R = { all: false };
  var M = load();

  /* ---------- data ---------- */
  function todayKey() { return ctx.dayKey(Date.now()); }
  function monday() { return ctx.addDays(todayKey(), -ctx.dow(new Date())); }
  function monthKey(day) { return String(day).slice(0, 7); }
  function label(mk, short) { return (short ? ABBR : FULL)[+mk.slice(5, 7) - 1] + " " + mk.slice(0, 4); }
  function clean(v) {
    var got = {};
    var src = v && typeof v === "object" && v.got && typeof v.got === "object" ? v.got : {};
    Object.keys(src).forEach(function (k) {
      var g = src[k];
      if (KEY_RE.test(k) && g && typeof g === "object" && DAY_RE.test(g.day)) got[k] = { w: Math.min(6, Math.max(NEED, Math.round(Number(g.w)) || NEED)), day: g.day };
    });
    return { v: 1, got: got };
  }
  function load() { return clean(ctx.lsGet("medals", null)); }
  function save() { ctx.lsSet("medals", M); }
  function months() { return Object.keys(M.got).sort(); }

  /* Perfect weeks per month, taken from the weeks the Play reward recorded. A week counts toward the month it starts in. */
  function perfect() {
    var earned = ctx.PLAY ? ctx.PLAY.state().earned : {}, out = {};
    Object.keys(earned).forEach(function (wk) { if (earned[wk] === true && DAY_RE.test(wk)) out[monthKey(wk)] = (out[monthKey(wk)] || 0) + 1; });
    return out;
  }
  function mondaysIn(mk) {
    var y = +mk.slice(0, 4), m = +mk.slice(5, 7), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), out = [], d;
    for (d = 1; d <= n; d++) if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 1) out.push(mk + "-" + ctx.pad(d));
    return out;
  }

  /* Award a medal when a month reaches three perfect weeks. Take back this month's medal if the weeks behind it were undone. */
  function evaluate(announce) {
    var counts = perfect(), cur = monthKey(todayKey()), changed = false, fresh = [];
    Object.keys(counts).forEach(function (mk) {
      if (!KEY_RE.test(mk)) return;
      if (counts[mk] >= NEED && !M.got[mk]) { M.got[mk] = { w: Math.min(6, counts[mk]), day: todayKey() }; fresh.push(mk); changed = true; }
      else if (M.got[mk] && counts[mk] > M.got[mk].w) { M.got[mk].w = Math.min(6, counts[mk]); changed = true; }
    });
    if (M.got[cur] && (counts[cur] || 0) < NEED && monthKey(M.got[cur].day) === cur) { delete M.got[cur]; changed = true; }
    if (changed) save();
    if (announce && fresh.length) {
      var unlocked = ctx.PLAY && ctx.PLAY.state().earned[monday()];
      toast("New medal: " + label(fresh[fresh.length - 1]) + (unlocked ? ". Your Play reward is unlocked too." : "."));
    }
    return changed;
  }

  /* ---------- screen ---------- */
  function medal(mk, ghost) {
    return '<svg class="medal" viewBox="0 0 64 82" role="img" aria-label="' + label(mk) + (ghost ? ' medal, not earned yet' : ' consistency medal') + '">' +
      '<path d="M16 0h13l9 28H25z" fill="var(--blue-fill)"/><path d="M48 0H35l-9 28h13z" fill="var(--work)"/>' +
      '<circle cx="32" cy="52" r="27" fill="var(--warn)"/><circle cx="32" cy="52" r="21" fill="var(--accent)"/>' +
      '<text x="32" y="53" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="800" font-size="16" fill="var(--accent-ink)">' + ABBR[+mk.slice(5, 7) - 1].toUpperCase() + '</text>' +
      '<text x="32" y="65" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="8.5" fill="var(--accent-ink)">' + mk.slice(0, 4) + '</text></svg>';
  }
  function item(mk, ghost, cap) {
    return '<li class="md' + (ghost ? ' ghost' : '') + '">' + medal(mk, ghost) + '<span class="md-cap">' + esc(cap) + '</span></li>';
  }
  function progress(cur, have) {
    var mon = monday(), earned = ctx.PLAY ? ctx.PLAY.state().earned : {}, st = TR.weekStats(), hasPlan = TR.weekHasDays() && st.total > 0;
    var left = mondaysIn(cur).filter(function (k) { return k >= mon && !earned[k]; }).length, pips = "", i;
    for (i = 0; i < NEED; i++) pips += '<i class="' + (i < have ? 'on' : '') + '"></i>';
    var line;
    if (M.got[cur]) line = label(cur).split(" ")[0] + " medal earned. Every extra perfect week keeps your streak going.";
    else if (!hasPlan) line = "Build your week in Train, then finish every planned workout to start this month's medal.";
    else if (have + left >= NEED) line = (NEED - have) + (NEED - have === 1 ? " more perfect week" : " more perfect weeks") + " this month earns the " + FULL[+cur.slice(5, 7) - 1] + " medal.";
    else line = "Not enough weeks left in " + FULL[+cur.slice(5, 7) - 1] + " for its medal. " + FULL[+cur.slice(5, 7) % 12] + " is a fresh start.";
    return '<div class="stack" style="gap:8px"><div class="row-between"><b>' + FULL[+cur.slice(5, 7) - 1] + '</b><span class="label-note">' + Math.min(have, NEED) + ' of ' + NEED + ' perfect weeks</span></div>' +
      '<div class="pips" role="img" aria-label="' + Math.min(have, NEED) + ' of ' + NEED + ' perfect weeks in ' + FULL[+cur.slice(5, 7) - 1] + '">' + pips + '</div><p class="hint" style="margin:0">' + esc(line) + '</p></div>';
  }
  function card() {
    evaluate(false);
    var cur = monthKey(todayKey()), have = perfect()[cur] || 0, got = months().reverse(), n = got.length;
    var items = "";
    if (M.got[cur]) items += item(cur, false, label(cur, true));
    else items += item(cur, true, ABBR[+cur.slice(5, 7) - 1] + " · " + Math.min(have, NEED) + " of " + NEED);
    var past = got.filter(function (k) { return k !== cur; }), shown = R.all ? past : past.slice(0, SHOWN - 1);
    shown.forEach(function (k) { items += item(k, false, label(k, true)); });
    var h = '<section class="card stack medal-card" aria-label="Monthly medals"><div class="row-between"><div><p class="eyebrow eb-r">Results</p><h2 class="h2">Monthly medals</h2></div>' +
      '<span class="count"><b class="g">' + n + '</b> earned</span></div>' +
      '<p class="hint" style="margin:0">Finish every planned workout in ' + NEED + ' weeks of a month and that month\'s medal is yours.</p>' + progress(cur, have) +
      '<ul class="medals">' + items + '</ul>';
    if (past.length > SHOWN - 1) h += '<button type="button" class="link" data-act="m-all" style="align-self:flex-start">' + (R.all ? 'Show fewer' : 'Show all ' + n + ' medals') + '</button>';
    if (!n) h += '<p class="empty">No medals yet. Your first one is waiting for a month with ' + NEED + ' perfect weeks.</p>';
    return h + '<p class="fine">A perfect week means every workout in your plan is done, Monday to Sunday. A week counts toward the month it starts in. Your medal count and months can be shared with your group.</p></section>';
  }

  /* ---------- events ---------- */
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest('[data-act="m-all"]'); if (!el) return;
    R.all = !R.all; ctx.refresh("home");
  });
  document.addEventListener("pc-data", function () { M = load(); if (evaluate(true) && ctx.S.tab === "home") ctx.refresh("home"); });

  ctx.MEDALS = { card: card, months: function () { evaluate(false); return months(); }, label: label, evaluate: evaluate };
  return {};
});
