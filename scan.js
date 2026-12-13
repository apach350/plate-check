/* Equipment scan: photograph your gym or garage and get a list of what is in the picture. */
(window.PlateCheckModules = window.PlateCheckModules || []).push(function (ctx) {
  "use strict";
  var $ = ctx.$, esc = ctx.esc, toast = ctx.toast, str = ctx.str, I = ctx.I;
  var Q = null, seq = 0, MAX_PHOTOS = 6;

  function prompt() {
    return "Look at this photo and list every piece of exercise equipment you can clearly identify, such as dumbbells, barbells, plates, kettlebells, benches, racks, machines, bands, bars, mats and cardio equipment.\n" +
      "Rules: list only what is really visible. Do not guess at hidden items. Count items where you can (for example \"Dumbbells (pair)\" or \"Adjustable bench\"), and note a size or weight only when you can read it or it is obvious. " +
      "Give each item a short generic name that works in a workout plan. If the photo shows no exercise equipment, return an empty items list and say so in note.\n" +
      'Reply with only one JSON object, no other text: {"items":[{"name":"Dumbbells","detail":"pair, looks like 10 to 30 lb"}],"note":"one short sentence or empty"}';
  }
  function normScan(r) {
    var o = r && typeof r === "object" && !Array.isArray(r) ? r : { items: Array.isArray(r) ? r : [] };
    var items = (Array.isArray(o.items) ? o.items : []).slice(0, 25).map(function (x) {
      if (typeof x === "string") x = { name: x };
      x = x || {}; return { name: str(x.name, 60), detail: str(x.detail, 90) };
    }).filter(function (x) { return x.name; });
    return { items: items, note: str(o.note, 200) };
  }
  function open() {
    Q = { id: ++seq, stage: "pick", photos: [], found: [], note: "", error: "", ctl: null, busy: false, done: 0 };
    draw();
    var s = $("#trainSheetRoot .sheet"); if (s) s.focus();
  }
  function close() {
    if (Q && Q.ctl) Q.ctl.abort();
    Q = null; draw();
    var b = document.querySelector('[data-act="t-scan"]'); if (b) b.focus();
  }
  function has(name) { return Q.found.some(function (f) { return f.name.toLowerCase() === name.toLowerCase(); }); }
  function addFound(name, detail, on) {
    name = str(name, 60); if (!name || has(name)) return;
    Q.found.push({ name: name, detail: detail || "", on: on !== false });
  }

  async function addPhoto(file) {
    if (!Q || Q.busy) return;
    var q = Q; q.error = ""; q.busy = true; q.stage = "analyzing";
    if (q.photos.length >= MAX_PHOTOS) { q.busy = false; q.stage = "results"; q.error = "That's the most photos for one scan. Add what's left by typing it."; draw(); return; }
    draw();
    var img;
    try { img = await ctx.prepareImage(file); }
    catch (e) { if (Q !== q) return; q.busy = false; q.stage = q.photos.length ? "results" : "pick"; q.error = "I couldn't open that photo. Try another one."; draw(); return; }
    var smp = ctx.sample();
    if (!smp) { q.busy = false; q.stage = "pick"; q.error = "Photo scanning isn't available here."; draw(); return; }
    q.ctl = new AbortController(); draw();
    try {
      var r = normScan(await smp.json(prompt(), { signal: q.ctl.signal, modelTier: "default", images: img.blob, cache: false }));
      if (Q !== q) return;
      q.photos.push(img.thumb);
      var before = q.found.length;
      r.items.forEach(function (x) { addFound(x.name, x.detail, true); });
      q.note = r.items.length ? "" : (r.note || "I couldn't see any exercise equipment in that photo. Try a closer, brighter shot.");
      if (r.items.length && q.found.length === before) q.note = "Everything in that photo was already on the list.";
      q.stage = "results";
    } catch (e) {
      if (Q !== q) return;
      if (e && e.code === "cancelled") { q.stage = q.photos.length ? "results" : "pick"; q.error = "Stopped. You can try again whenever you like."; }
      else { q.error = ctx.copyFor(e && e.code, e && e.reason); q.stage = q.photos.length ? "results" : "error"; }
    }
    q.busy = false; q.ctl = null; draw();
  }

  function render() {
    var rt = $("#trainSheetRoot"); if (!rt) return;
    if (!Q) { rt.innerHTML = ""; if (!ctx.S.sheet) document.body.style.overflow = ""; return; }
    document.body.style.overflow = "hidden";
    var title = "Scan your equipment", body = "", bar = "", n = Q.found.filter(function (f) { return f.on; }).length;
    var thumbs = Q.photos.length ? '<div class="thumbs" aria-label="Photos scanned">' + Q.photos.map(function (p, i) { return '<img alt="Photo ' + (i + 1) + '" src="' + ctx.safeImg(p) + '">'; }).join("") + '</div>' : "";
    if (Q.stage === "pick") {
      body = '<p class="hint">Take a photo of your weights, rack, bench or machines. A wider shot can catch several things at once, and I can look at up to ' + MAX_PHOTOS + ' photos in one scan.</p>' +
        (Q.error ? '<div class="err">' + esc(Q.error) + '</div>' : '') +
        '<ul class="tips"><li>Stand back so each item is fully in the frame.</li><li>Turn the lights on and avoid backlight.</li><li>Take a few photos if things are in different spots.</li></ul>';
      bar = '<button type="button" class="btn" data-act="q-close">Cancel</button><button type="button" class="btn" data-act="q-lib">Choose photo</button><button type="button" class="btn primary" data-act="q-cam">' + I.cam + ' Take photo</button>';
    } else if (Q.stage === "analyzing") {
      title = "Looking at your photo";
      body = thumbs + '<div class="stack" aria-live="polite"><span class="skel" style="width:60%;height:20px"></span><span class="skel" style="width:90%"></span><span class="skel" style="width:75%"></span><p class="hint">' + (Q.ctl ? 'Finding the equipment. This can take up to a minute.' : 'Preparing your photo…') + '</p></div>';
      bar = '<button type="button" class="btn" data-act="q-stop">Stop</button>';
    } else if (Q.stage === "error") {
      title = "Couldn't read that";
      body = '<div class="err">' + esc(Q.error) + '</div>';
      bar = '<button type="button" class="btn" data-act="q-close">Close</button><button type="button" class="btn primary" data-act="q-again">Try again</button>';
    } else {
      title = Q.found.length ? "Found " + Q.found.length + (Q.found.length === 1 ? " item" : " items") : "Nothing found yet";
      body = thumbs + (Q.error ? '<div class="err">' + esc(Q.error) + '</div>' : '') + (Q.note ? '<p class="hint">' + esc(Q.note) + '</p>' : '') +
        (Q.found.length ? '<p class="hint">Untick anything that isn\'t right. Missed something? Add it below or scan another photo.</p><ul class="found">' + Q.found.map(function (f, i) {
          return '<li><button type="button" data-act="q-toggle" data-i="' + i + '" aria-pressed="' + f.on + '"><span class="check" aria-hidden="true">' + I.check + '</span><span><b>' + esc(f.name) + '</b>' + (f.detail ? '<span class="m">' + esc(f.detail) + '</span>' : '') + '</span></button></li>';
        }).join("") + '</ul>' : '') +
        '<div class="field"><label for="qAdd">Add something I missed</label><div class="inline"><input id="qAdd" type="text" maxlength="60" placeholder="e.g. Pull-up bar"><button type="button" class="btn" data-act="q-add">Add</button></div></div>' +
        (Q.photos.length >= MAX_PHOTOS ? '' : '<button type="button" class="link" data-act="q-cam" style="align-self:flex-start">Scan another photo</button>');
      bar = '<button type="button" class="btn" data-act="q-close">Cancel</button><button type="button" class="btn primary" data-act="q-done"' + (n ? '' : ' disabled') + '>' + (n ? 'Add ' + n + ' to my equipment' : 'Nothing selected') + '</button>';
    }
    rt.innerHTML = '<div class="back" data-act="q-backdrop"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="qTitle" tabindex="-1">' +
      '<div class="sheet-head"><h2 class="h2" id="qTitle">' + esc(title) + '</h2><button type="button" class="icon-btn" data-act="q-close" aria-label="Close">' + I.close + '</button></div>' +
      '<div class="sheet-in">' + body + '</div><div class="sheet-bar">' + bar + '</div></div></div>';
  }
  function draw() { render(); }

  function addTyped() {
    var inp = $("#qAdd"), v = (inp && inp.value || "").trim();
    if (!v) { toast("Type an item first."); return; }
    if (has(v)) { toast("That's already on the list."); return; }
    addFound(v, "added by you", true); draw();
    var f = $("#qAdd"); if (f) f.focus();
  }
  function pick(id) { var el = $("#" + id); if (el) el.click(); }

  document.addEventListener("click", function (ev) {
    var el = ev.target.closest('[data-act^="q-"]'); if (!el) return;
    var a = el.dataset.act;
    if (a === "q-backdrop") { if (ev.target === el && Q && Q.stage !== "analyzing") close(); return; }
    if (!Q) return;
    switch (a) {
      case "q-close": close(); break;
      case "q-stop": if (Q.ctl) Q.ctl.abort(); break;
      case "q-cam": if (!Q.busy && Q.photos.length < MAX_PHOTOS) pick("eqCam"); break;
      case "q-lib": if (!Q.busy && Q.photos.length < MAX_PHOTOS) pick("eqLib"); break;
      case "q-again": Q.stage = "pick"; Q.error = ""; draw(); break;
      case "q-toggle": var f = Q.found[Number(el.dataset.i)]; if (f) { f.on = !f.on; draw(); } break;
      case "q-add": addTyped(); break;
      case "q-done":
        var names = Q.found.filter(function (x) { return x.on; }).map(function (x) { return x.name; });
        Q = null; draw();
        document.dispatchEvent(new CustomEvent("pc-equipment-add", { detail: { names: names } }));
        break;
    }
  });
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest('[data-act="t-scan"]'); if (!el) return;
    if (ctx.needSample()) open();
  });
  ["eqCam", "eqLib"].forEach(function (id) {
    var inp = $("#" + id); if (!inp) return;
    inp.addEventListener("change", function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) addPhoto(f); });
  });
  document.addEventListener("keydown", function (ev) {
    if (!Q) return;
    if (ev.key === "Escape") { if (Q.stage === "analyzing" && Q.ctl) Q.ctl.abort(); else close(); }
    else if (ev.key === "Enter" && ev.target.id === "qAdd") { ev.preventDefault(); addTyped(); }
  });
  return {};
});
