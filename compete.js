/* Group challenge: a live leaderboard kept in the group's own free Supabase project. Only counts are shared. */
(window.PlateCheckModules = window.PlateCheckModules || []).push(function (ctx) {
  "use strict";
  var S = ctx.S, $ = ctx.$, esc = ctx.esc, toast = ctx.toast, str = ctx.str, clamp = ctx.clamp, TR = ctx.TR, LIFT = ctx.LIFT;
  var GUIDE = "https://github.com/apach350/plate-check#group-challenge-setup";
  var CATS = [["all", "Overall"], ["w", "Workouts"], ["st", "Streak"], ["md", "Medals"], ["pr", "PRs"], ["sg", "Strength"], ["wc", "Weight"]];
  var NOTE = {
    all: "Points from every category. The higher you rank in each one, the more points you earn.",
    w: "Workouts finished this week, Monday to Sunday.",
    st: "Weeks in a row you finished all your planned workouts.",
    md: "Monthly consistency medals. A month earns one when three of its weeks are perfect weeks, with every planned workout done.",
    pr: "Lifts where you beat your own best in the last 30 days.",
    sg: "How much your best lifts have gone up since you started logging them. The app can't measure muscle, so this stands in for muscle gain.",
    wc: "Weight change over the last 30 days, as a percent. The biggest drop ranks first. Only people who switch this on appear."
  };
  var AL = "abcdefghijklmnopqrstuvwxyz0123456789", AC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var C = loadCfg();
  var R = { cat: "all", board: null, err: "", at: 0, pulling: false, pushing: false, busy: false, pending: null, form: "", d: { name: "", group: "", url: "", key: "", paste: "" }, leave: false, pushErr: "" };

  /* ---------- saved settings ---------- */
  function okUrl(u) { return /^https:\/\/[a-z0-9-]{8,40}\.supabase\.co\/?$/.test(String(u || "")); }
  function okKey(k) { return /^[A-Za-z0-9._-]{20,600}$/.test(String(k || "")); }
  function loadCfg() {
    var c = ctx.lsGet("compete", null);
    if (!c || typeof c !== "object" || !okUrl(c.url) || !okKey(c.key) || !/^[A-Z0-9]{8,32}$/.test(c.code || "") || !/^[a-z0-9]{8,40}$/.test(c.member || "") || !c.secret) return null;
    return { url: c.url.replace(/\/+$/, ""), key: c.key, code: c.code, group: str(c.group, 40), name: str(c.name, 24) || "Me", member: c.member, secret: String(c.secret), shareWeight: !!c.shareWeight };
  }
  function saveCfg() { ctx.lsSet("compete", C); }
  function rand(n, set) { var b = new Uint8Array(n), o = "", i; crypto.getRandomValues(b); for (i = 0; i < n; i++) o += set.charAt(b[i] % set.length); return o; }

  /* ---------- invite links ---------- */
  function enc(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function dec(t) {
    try { var b = String(t).replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; return JSON.parse(decodeURIComponent(escape(atob(b)))); } catch (e) { return null; }
  }
  function parseInvite(text) {
    var i = String(text || "").indexOf("join="); if (i < 0) return null;
    var o = dec(String(text).slice(i + 5).split(/[&\s]/)[0]);
    if (!o || typeof o !== "object" || !okUrl(o.u) || !okKey(o.k) || !/^[A-Z0-9]{8,32}$/.test(o.c || "")) return null;
    return { url: o.u.replace(/\/+$/, ""), key: o.k, code: o.c, group: str(o.n, 40) || "Group" };
  }
  function inviteLink() { return location.origin + location.pathname + "#join=" + enc({ u: C.url, k: C.key, c: C.code, n: C.group }); }
  (function fromHash() {
    var h = location.hash || ""; if (h.indexOf("#join=") !== 0) return;
    var p = parseInvite(h.slice(1));
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* keep the hash */ }
    if (p) { R.pending = p; S.tab = "compete"; }
  })();

  /* ---------- talking to the group's Supabase project ---------- */
  /* New style keys (sb_publishable_...) go in the apikey header only. Older JWT style keys also go in Authorization. */
  function headers(cfg) {
    var h = { apikey: cfg.key, "Content-Type": "application/json" };
    if (!/^sb_/.test(cfg.key)) h.Authorization = "Bearer " + cfg.key;
    return h;
  }
  function rpc(cfg, fn, args) {
    return fetch(cfg.url + "/rest/v1/rpc/" + fn, {
      method: "POST", headers: headers(cfg), body: JSON.stringify(args)
    }).then(function (res) {
      return res.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
        if (res.ok) return j;
        throw { code: errCode(res.status, j && (j.message || j.msg || j.error_description || j.error)) };
      });
    }, function () { throw { code: "offline" }; });
  }
  function errCode(status, m) {
    m = String(m || "");
    if (/no_group/.test(m)) return "no_group";
    if (/bad_secret/.test(m)) return "bad_secret";
    if (/group_full/.test(m)) return "group_full";
    if (/duplicate key|23505/.test(m)) return "exists";
    if (status === 404 || /Could not find the function|PGRST202/.test(m)) return "no_setup";
    if (status === 401 || status === 403 || /Invalid API key|JWT/i.test(m)) return "bad_key";
    return "server";
  }
  function errText(e) {
    switch (e && e.code) {
      case "offline": return "Can't reach the leaderboard right now. Check your connection.";
      case "no_setup": return "Your Supabase project doesn't have the leaderboard set up yet. Run supabase.sql from the setup guide, then try again.";
      case "bad_key": return "Supabase rejected the project key. Copy the publishable key again from Project Settings, then API Keys.";
      case "no_group": return "That group wasn't found. Ask for a fresh invite link.";
      case "bad_secret": return "This phone's place in the group doesn't match. Leave the group, then join again from the invite link.";
      case "group_full": return "That group is full at 40 people.";
      case "exists": return "That group code is already taken. Tap Create group again.";
      default: return "The leaderboard hit a problem. Try again in a minute.";
    }
  }

  /* ---------- my numbers ---------- */
  function weekCount(mon) { var sun = ctx.addDays(mon, 6); return Object.keys(TR.T.done).filter(function (k) { return k >= mon && k <= sun; }).length; }
  function monday() { return ctx.addDays(ctx.dayKey(Date.now()), -ctx.dow(new Date())); }
  function dayNum(k) { var p = k.split("-").map(Number); return Date.UTC(p[0], p[1] - 1, p[2]) / 86400000; }
  function weightChange(t) {
    var e = ctx.BODY ? ctx.BODY.data().entries : [], last = e[e.length - 1]; if (!last || dayNum(last.day) < dayNum(t) - 14) return null;
    var win = e.filter(function (x) { return dayNum(x.day) >= dayNum(last.day) - 30; }), base = win[0];
    if (!base || base === last || dayNum(last.day) - dayNum(base.day) < 7) return null;
    return Math.round((last.kg - base.kg) / base.kg * 1000) / 10;
  }
  function myStats(cfg) {
    cfg = cfg === undefined ? C : cfg;
    var T = TR.T, t = ctx.dayKey(Date.now()), mon = monday(), i;
    var plan = TR.weekHasDays() ? T.week.filter(function (d) { return d && d.type !== "rest"; }).length : T.prefs.days.length, streak = 0;
    if (plan > 0) for (i = 0; i < 52; i++) { if (weekCount(ctx.addDays(mon, -7 * i)) >= plan) streak++; else if (i > 0) break; }
    var medals = ctx.MEDALS ? ctx.MEDALS.months() : [];
    return { v: 1, wk: mon, w: weekCount(mon), p: plan, st: streak, pr: LIFT.prsSince(ctx.addDays(t, -30)), sg: LIFT.strengthGain(), wc: cfg && cfg.shareWeight ? weightChange(t) : null, md: medals.length, mm: medals.slice(-12) };
  }

  /* ---------- sync ---------- */
  function draw() { ctx.refresh("compete"); ctx.refresh("home"); }
  function push() {
    if (!C || R.pushing) return Promise.resolve();
    var cfg = C; R.pushing = true;
    return rpc(cfg, "pc_join", { p_code: cfg.code, p_member: cfg.member, p_secret: cfg.secret, p_name: cfg.name, p_stats: myStats(cfg) })
      .then(function () { R.pushErr = ""; }, function (e) { R.pushErr = errText(e); })
      .then(function () { R.pushing = false; });
  }
  function num(x, lo, hi) { x = Number(x); return isFinite(x) ? clamp(x, lo, hi) : 0; }
  function numOrNull(x) { return typeof x === "number" && isFinite(x) ? clamp(x, -1000, 1000) : null; }
  function cleanMember(m) {
    if (!m || typeof m.id !== "string") return null;
    var s = m.stats && typeof m.stats === "object" ? m.stats : {};
    var mm = (Array.isArray(s.mm) ? s.mm : []).filter(function (k) { return typeof k === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(k); }).slice(-12);
    return { id: m.id, name: str(m.name, 24) || "Member", s: { wk: typeof s.wk === "string" ? s.wk : "", w: num(s.w, 0, 100), p: num(s.p, 0, 14), st: num(s.st, 0, 520), pr: num(s.pr, 0, 500), sg: numOrNull(s.sg), wc: numOrNull(s.wc), md: Math.max(num(s.md, 0, 600), mm.length), mm: mm } };
  }
  function pull() {
    if (!C || R.pulling) return Promise.resolve();
    var cfg = C; R.pulling = true;
    return rpc(cfg, "pc_board", { p_code: cfg.code }).then(function (b) {
      if (C !== cfg) return;
      if (!b || !Array.isArray(b.members)) throw { code: "no_group" };
      R.board = { name: str(b.name, 40), members: b.members.map(cleanMember).filter(Boolean) }; R.err = "";
      if (R.board.name && R.board.name !== C.group) { C.group = R.board.name; saveCfg(); }
    }).catch(function (e) { if (C === cfg) R.err = errText(e); }).then(function () { R.pulling = false; R.at = Date.now(); draw(); });
  }
  function sync() { return push().then(pull); }
  var pushTimer = null;
  function schedule() { if (!C) return; clearTimeout(pushTimer); pushTimer = setTimeout(sync, 1500); }
  document.addEventListener("pc-data", schedule);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && C && Date.now() - R.at > 15000) sync(); });
  setInterval(function () { if (C && !document.hidden && (S.tab === "home" || S.tab === "compete") && Date.now() - R.at > 55000) pull(); }, 20000);
  if (C) setTimeout(sync, 800);

  /* ---------- standings ---------- */
  function val(cat, s, mon, prev) {
    switch (cat) {
      case "w": return s.wk === mon ? s.w : 0;
      case "st": return s.wk === mon || s.wk === prev ? s.st : 0;
      case "md": return s.md;
      case "pr": return s.pr;
      case "sg": return s.sg;
      default: return s.wc;
    }
  }
  function rankMap(ms, cat, mon, prev) {
    var vals = ms.map(function (m) { return { id: m.id, v: val(cat, m.s, mon, prev) }; }).filter(function (x) { return x.v !== null; }), out = {};
    vals.forEach(function (x) { out[x.id] = 1 + vals.filter(function (y) { return cat === "wc" ? y.v < x.v : y.v > x.v; }).length; });
    return out;
  }
  function pct(v) { return (v < 0 ? "−" : v > 0 ? "+" : "") + Math.abs(v).toFixed(1) + "%"; }
  var MABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function medalMonths(s) {
    var mm = s.mm || [], last = mm.slice(-3).reverse().map(function (k) { return MABBR[+k.slice(5, 7) - 1] + " " + k.slice(0, 4); });
    if (!last.length) return s.md ? "" : "None yet";
    return last.join(", ") + (s.md > last.length ? " and " + (s.md - last.length) + " more" : "");
  }
  function plural(n, a, b) { return n + " " + (n === 1 ? a : b); }
  function standings(cat) {
    if (!C || !R.board) return [];
    var mon = monday(), prev = ctx.addDays(mon, -7), mine = myStats();
    var ms = R.board.members.map(function (m) { return { id: m.id, name: m.name, s: m.id === C.member ? mine : m.s, you: m.id === C.member }; });
    if (!ms.some(function (m) { return m.you; })) ms.push({ id: C.member, name: C.name, s: mine, you: true });
    var rows, pts = {};
    if (cat === "all") {
      ms.forEach(function (m) { pts[m.id] = 0; });
      ["w", "st", "md", "pr", "sg", "wc"].forEach(function (c) { var rm = rankMap(ms, c, mon, prev); Object.keys(rm).forEach(function (id) { pts[id] += ms.length - rm[id] + 1; }); });
      rows = ms.map(function (m) { return { m: m, key: pts[m.id], rank: 0 }; }).sort(function (a, b) { return b.key - a.key || (a.m.name < b.m.name ? -1 : 1); });
      rows.forEach(function (r) { r.rank = 1 + rows.filter(function (o) { return o.key > r.key; }).length; });
    } else {
      var rm = rankMap(ms, cat, mon, prev);
      rows = ms.map(function (m) { return { m: m, key: val(cat, m.s, mon, prev), rank: rm[m.id] || 0 }; });
      rows.sort(function (a, b) { return (a.rank || 1e9) - (b.rank || 1e9) || (a.m.name < b.m.name ? -1 : 1); });
    }
    rows.forEach(function (r) {
      var s = r.m.s, v = r.key;
      if (cat === "all") { r.text = r.key + " pts"; r.sub = plural(val("w", s, mon, prev), "workout", "workouts") + " · " + val("st", s, mon, prev) + "-week streak" + " · " + plural(s.pr, "PR", "PRs") + (s.md ? " · " + plural(s.md, "medal", "medals") : ""); }
      else if (cat === "w") { r.text = String(v); r.sub = s.wk === mon && s.p ? "of " + s.p + " planned" : s.wk === mon ? "" : "No update this week"; }
      else if (cat === "st") { r.text = plural(v, "week", "weeks"); r.sub = ""; }
      else if (cat === "md") { r.text = plural(v, "medal", "medals"); r.sub = medalMonths(s); }
      else if (cat === "pr") { r.text = String(v); r.sub = "in the last 30 days"; }
      else if (cat === "sg") { r.text = v === null ? "–" : pct(v); r.sub = v === null ? "Needs lifts logged on 2 days" : "since first logged"; }
      else { r.text = v === null ? "–" : pct(v); r.sub = v === null ? "Not sharing" : "last 30 days"; }
    });
    return rows;
  }
  function rowHtml(r) {
    var rk = r.rank ? '<span class="rk r' + (r.rank <= 3 ? r.rank : "n") + '" aria-label="Rank ' + r.rank + '">' + r.rank + '</span>' : '<span class="rk none" aria-hidden="true">–</span>';
    return '<li' + (r.m.you ? ' class="you-row"' : '') + '>' + rk + '<span class="lb-m"><span class="nm">' + esc(r.m.name) + (r.m.you ? ' <span class="tag you">You</span>' : '') + '</span>' + (r.sub ? '<span class="dt">' + esc(r.sub) + '</span>' : '') + '</span><span class="val">' + esc(r.text) + '</span></li>';
  }

  /* ---------- Home card ---------- */
  function homeCard() {
    if (!C) return '<section class="card stack" aria-label="Group challenge"><div><h2 class="h2">Group challenge</h2><p class="hint">Compete with friends on workouts, streaks, medals, PRs, strength and weight loss.</p></div><button type="button" class="btn primary" data-act="c-open">Set up a group</button></section>';
    if (Date.now() - R.at > 45000 && !R.pulling) pull();
    var rows = standings("all"), me = rows.filter(function (r) { return r.m.you; })[0];
    var h = '<section class="card stack" aria-label="Group challenge"><div class="row-between"><div><h2 class="h2">' + esc(C.group || "Group challenge") + '</h2>' +
      '<p class="hint">' + (R.board ? (me ? "You are #" + me.rank + " of " + rows.length : plural(rows.length, "member", "members")) : "Loading the leaderboard…") + '</p></div></div>';
    if (R.board) h += '<ul class="lb">' + rows.slice(0, 3).map(rowHtml).join("") + '</ul>';
    else if (R.err) h += '<div class="err">' + esc(R.err) + '</div>';
    else h += '<span class="skel" style="width:90%"></span><span class="skel" style="width:70%"></span>';
    return h + '<button type="button" class="btn" data-act="c-open">Open leaderboard</button></section>';
  }

  /* ---------- screen ---------- */
  function field(id, label, value, extra) { return '<div class="field"><label for="' + id + '">' + label + '</label><input id="' + id + '" ' + (extra || 'type="text"') + ' value="' + esc(value) + '"></div>'; }
  function head() { return '<button type="button" class="link back-link" data-act="c-back">‹ Home</button><div><h1 class="h1">Outwork<em class="hl-w">your crew.</em></h1></div>'; }
  function joinCard(p) {
    return '<section class="card stack"><h2 class="h2">Join ' + esc(p.group) + '?</h2><p style="margin:0">You will share these training numbers with the group: workouts this week, streak, monthly medals, PRs and strength gain. You can also share weight change as a percent, never your actual weight. Meals and photos stay on your phone.</p>' +
      field("cgName", "Your name on the leaderboard", R.d.name, 'type="text" maxlength="24" autocomplete="nickname" placeholder="First name or nickname"') +
      (R.err ? '<div class="err">' + esc(R.err) + '</div>' : '') +
      '<div class="btn-row"><button type="button" class="btn primary" data-act="c-join"' + (R.busy ? ' disabled' : '') + '>' + (R.busy ? 'Joining…' : 'Join group') + '</button><button type="button" class="btn" data-act="c-cancel">Not now</button></div>' +
      (C ? '<p class="fine">You are in ' + esc(C.group) + ' now. Joining this one leaves that group on this phone.</p>' : '') + '</section>';
  }
  function setupView() {
    var h = '<section class="card stack"><h2 class="h2">Train against friends</h2><p style="margin:0">Everyone in your group appears on one leaderboard that updates by itself. Rankings cover workouts, streaks, medals, PRs, strength gain and weight change.</p>' +
      '<p class="hint">Only counts are shared. Meals, photos and your real body weight never leave your phone.</p>';
    if (!R.form) h += '<div class="btn-row"><button type="button" class="btn primary" data-act="c-form" data-f="start">Start a group</button><button type="button" class="btn" data-act="c-form" data-f="join">Join with a link</button></div>';
    h += '</section>';
    if (R.form === "start") {
      h += '<section class="card stack"><h2 class="h2">Start a group</h2><p class="hint">The group lives in a free Supabase project that you own. <a class="alink" href="' + GUIDE + '" target="_blank" rel="noopener">Follow the 5 minute setup guide</a>, then fill this in.</p>' +
        field("cgName", "Your name on the leaderboard", R.d.name, 'type="text" maxlength="24" autocomplete="nickname" placeholder="First name or nickname"') + field("cgGroup", "Group name", R.d.group, 'type="text" maxlength="40" placeholder="e.g. Gym Rats"') +
        field("cgUrl", "Supabase project URL", R.d.url, 'type="text" inputmode="url" autocapitalize="off" autocorrect="off" placeholder="https://abcdxyz.supabase.co"') +
        field("cgKey", "Supabase publishable key", R.d.key, 'type="password" autocomplete="off" autocapitalize="off" placeholder="Starts with sb_publishable_ (older projects: eyJ)"') +
        '<div class="btn-row"><button type="button" class="btn primary" data-act="c-create"' + (R.busy ? ' disabled' : '') + '>' + (R.busy ? 'Creating…' : 'Create group') + '</button><button type="button" class="btn" data-act="c-form" data-f="">Cancel</button></div></section>';
    } else if (R.form === "join") {
      h += '<section class="card stack"><h2 class="h2">Join with a link</h2><p class="hint">Paste the invite link a friend sent you.</p>' +
        field("cgPaste", "Invite link", R.d.paste, 'type="text" inputmode="url" autocapitalize="off" autocorrect="off" placeholder="https://…#join=…"') +
        '<div class="btn-row"><button type="button" class="btn primary" data-act="c-paste">Continue</button><button type="button" class="btn" data-act="c-form" data-f="">Cancel</button></div></section>';
    }
    return h;
  }
  function boardView() {
    var rows = standings(R.cat), when = R.at ? "Updated " + new Date(R.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "";
    var h = '<section class="card stack"><div class="row-between"><div><h2 class="h2">' + esc(C.group) + '</h2><p class="hint">' + (R.board ? plural(R.board.members.length, "member", "members") + (when ? " · " + when : "") : "Loading…") + '</p></div>' +
      '<button type="button" class="btn sm" data-act="c-refresh"' + (R.pulling ? ' disabled' : '') + '>' + (R.pulling ? 'Updating…' : 'Refresh') + '</button></div>' +
      (R.err ? '<div class="err">' + esc(R.err) + '</div>' : '') + (R.pushErr && !R.err ? '<div class="err">' + esc(R.pushErr) + '</div>' : '') +
      '<div class="cats" role="group" aria-label="Category">' + CATS.map(function (c) { return '<button type="button" class="chip" data-act="c-cat" data-c="' + c[0] + '" aria-pressed="' + (R.cat === c[0]) + '">' + c[1] + '</button>'; }).join("") + '</div>' +
      '<p class="hint">' + NOTE[R.cat] + '</p>';
    if (R.board) h += '<ul class="lb">' + rows.map(rowHtml).join("") + '</ul>' + (rows.length < 2 ? '<p class="empty">You are the only one here so far. Send the invite link below.</p>' : '');
    else if (!R.err) h += '<span class="skel" style="width:90%"></span><span class="skel" style="width:75%"></span><span class="skel" style="width:60%"></span>';
    h += '</section>';
    h += '<section class="card stack"><h2 class="h2">Invite friends</h2><p class="hint">Anyone with this link can join the group and see its scores.</p>' +
      '<div class="btn-row"><button type="button" class="btn primary" data-act="c-share">Share invite link</button><button type="button" class="btn" data-act="c-copy">Copy link</button></div>' +
      '<div class="field"><label for="cgLink" class="sr">Invite link</label><input id="cgLink" type="text" readonly value="' + esc(inviteLink()) + '"></div>' +
      '<p class="fine">If a friend uses the app from their home screen, they should copy this link, open the app, and choose Join with a link.</p></section>';
    h += '<section class="card stack"><h2 class="h2">What you share</h2>' + field("cgRename", "Your name on the leaderboard", C.name, 'type="text" maxlength="24" autocomplete="nickname"') +
      '<ul class="tips"><li>Workouts finished this week, your weekly streak and PRs set in 30 days</li><li>Which months you earned a consistency medal</li><li>How much your lifts have gone up, as a percent</li>' + (C.shareWeight ? '<li>Your weight change over 30 days, as a percent only</li>' : '') + '</ul>' +
      '<button type="button" class="chip" data-act="c-weight" aria-pressed="' + C.shareWeight + '" style="align-self:flex-start">' + (C.shareWeight ? 'Sharing weight change' : 'Share my weight change') + '</button>' +
      '<p class="fine">Your actual weight, meals and photos are never shared.</p>' +
      (R.leave ? '<div class="btn-row"><button type="button" class="btn" data-act="c-leave-yes">Yes, leave the group</button><button type="button" class="btn light" data-act="c-leave-no">Stay</button></div>'
        : '<button type="button" class="link" data-act="c-leave" style="align-self:flex-start">Leave this group</button>') + '</section>';
    return h;
  }
  function render(el) {
    var h = head();
    if (R.pending) h += joinCard(R.pending);
    else if (!C) h += setupView() + (R.err ? '<div class="err">' + esc(R.err) + '</div>' : '');
    else { if (Date.now() - R.at > 20000 && !R.pulling) pull(); h += boardView(); }
    el.innerHTML = h;
  }

  /* ---------- actions ---------- */
  function v(id) { var n = $("#" + id); return n ? n.value : ""; }
  function keepForm() { R.d = { name: v("cgName") || R.d.name, group: v("cgGroup") || R.d.group, url: v("cgUrl") || R.d.url, key: v("cgKey") || R.d.key, paste: v("cgPaste") || R.d.paste }; }
  function finish(cfg) {
    C = cfg; saveCfg(); R.board = null; R.err = ""; R.pushErr = ""; R.pending = null; R.form = ""; R.cat = "all"; R.at = 0; R.busy = false; R.leave = false; R.d.key = ""; draw(); sync();
  }
  function createGroup() {
    keepForm();
    var name = str(R.d.name, 24), group = str(R.d.group, 40), m = /^(https:\/\/[a-z0-9-]{8,40}\.supabase\.co)(\/.*)?$/.exec(String(R.d.url).trim()), key = String(R.d.key).trim();
    if (!name) { toast("Add the name friends will see."); return; }
    if (!group) { toast("Give the group a name."); return; }
    if (!m) { toast("The project URL should look like https://abcdxyz.supabase.co"); return; }
    if (!okKey(key)) { toast("Paste the publishable key from Supabase."); return; }
    var cfg = { url: m[1], key: key, code: rand(10, AC), group: group, name: name, member: rand(16, AL), secret: rand(32, AL), shareWeight: false };
    R.busy = true; R.err = ""; draw();
    rpc(cfg, "pc_create_group", { p_code: cfg.code, p_name: cfg.group })
      .then(function () { return rpc(cfg, "pc_join", { p_code: cfg.code, p_member: cfg.member, p_secret: cfg.secret, p_name: cfg.name, p_stats: myStats(null) }); })
      .then(function () { toast("Group created. Now invite your friends."); finish(cfg); })
      .catch(function (e) { R.err = errText(e); R.busy = false; draw(); });
  }
  function joinGroup() {
    keepForm();
    var p = R.pending, name = str(R.d.name, 24); if (!p) return;
    if (!name) { toast("Add the name friends will see."); return; }
    var cfg = { url: p.url, key: p.key, code: p.code, group: p.group, name: name, member: rand(16, AL), secret: rand(32, AL), shareWeight: false }, old = C;
    R.busy = true; R.err = ""; draw();
    rpc(cfg, "pc_join", { p_code: cfg.code, p_member: cfg.member, p_secret: cfg.secret, p_name: cfg.name, p_stats: myStats(null) })
      .then(function () { if (old) rpc(old, "pc_leave", { p_code: old.code, p_member: old.member, p_secret: old.secret }).catch(function () { /* best effort */ }); toast("You joined " + cfg.group + "."); finish(cfg); })
      .catch(function (e) { R.err = errText(e); R.busy = false; draw(); });
  }
  function copy() {
    var link = inviteLink();
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(function () { toast("Invite link copied"); }, fallbackCopy);
    else fallbackCopy();
  }
  function fallbackCopy() { var n = $("#cgLink"); if (n) { n.focus(); n.select(); } toast("Press and hold the link, then choose Copy."); }
  function open() { R.err = ""; S.tab = "compete"; ctx.render(); window.scrollTo(0, 0); }

  document.addEventListener("click", function (ev) {
    var el = ev.target.closest('[data-act^="c-"]'); if (!el) return;
    var a = el.dataset.act;
    if (a === "c-open") open();
    else if (a === "c-back") { S.tab = "home"; ctx.render(); window.scrollTo(0, 0); }
    else if (a === "c-form") { keepForm(); R.form = el.dataset.f || ""; R.err = ""; draw(); }
    else if (a === "c-create") createGroup();
    else if (a === "c-join") joinGroup();
    else if (a === "c-cancel") { R.pending = null; R.err = ""; draw(); }
    else if (a === "c-paste") {
      keepForm(); var p = parseInvite(R.d.paste);
      if (!p) { toast("That doesn't look like a Work Hard Play Hard invite link."); return; }
      R.pending = p; R.form = ""; draw();
    }
    else if (a === "c-cat") { R.cat = el.dataset.c; draw(); }
    else if (a === "c-refresh") sync();
    else if (a === "c-share") {
      var link = inviteLink();
      if (navigator.share) navigator.share({ title: "Join " + C.group + " on Work Hard Play Hard", text: "Join my Work Hard Play Hard training group:", url: link }).catch(function () { /* closed the share sheet */ });
      else copy();
    }
    else if (a === "c-copy") copy();
    else if (a === "c-weight") { C.shareWeight = !C.shareWeight; saveCfg(); toast(C.shareWeight ? "Sharing your weight change as a percent." : "Weight change is private again."); draw(); sync(); }
    else if (a === "c-leave") { R.leave = true; draw(); }
    else if (a === "c-leave-no") { R.leave = false; draw(); }
    else if (a === "c-leave-yes") {
      var old = C; C = null; saveCfg(); R.board = null; R.leave = false; R.err = ""; R.form = ""; draw();
      rpc(old, "pc_leave", { p_code: old.code, p_member: old.member, p_secret: old.secret }).catch(function () { /* best effort */ });
      toast("You left " + old.group + ".");
    }
  });
  document.addEventListener("change", function (ev) {
    if (ev.target.id === "cgRename" && C) { C.name = str(ev.target.value, 24) || C.name; ev.target.value = C.name; saveCfg(); sync(); }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && ev.target.id === "cgRename") { ev.preventDefault(); ev.target.blur(); }
  });
  window.addEventListener("hashchange", function () {
    var p = (location.hash || "").indexOf("#join=") === 0 ? parseInvite(location.hash.slice(1)) : null; if (!p) return;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* keep the hash */ }
    R.pending = p; open();
  });

  ctx.COMPETE = { homeCard: homeCard, stats: myStats, joined: function () { return !!C; } };
  return { tab: "compete", render: render };
});
