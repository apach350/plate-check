/* Work Hard Play Hard: connects the app to Claude using YOUR Anthropic API key.
   The key is typed into the app once and kept only in this browser's storage on your phone.
   It is sent only to api.anthropic.com. Never put a key in this file or commit one to GitHub. */
(function () {
  "use strict";

  /* Models. Change these names here if Anthropic retires one. */
  var MODELS = { default: "claude-sonnet-5-5", complex: "claude-sonnet-5-5", quick: "claude-haiku-5-5" };
  var API = "https://api.anthropic.com/v1/messages";
  var KEY_STORE = "platecheck.apikey";

  function getKey() { try { return localStorage.getItem(KEY_STORE) || ""; } catch (e) { return ""; } }
  function setKey(v) { try { if (v) localStorage.setItem(KEY_STORE, v); else localStorage.removeItem(KEY_STORE); } catch (e) {} }
  window.PlateCheckKey = {
    has: function () { return !!getKey(); },
    set: function (v) { setKey(String(v || "").trim()); },
    clear: function () { setKey(""); }
  };

  function err(code, message, text) { return { code: code, message: message || code, text: text }; }

  function toB64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { var s = String(r.result); res(s.slice(s.indexOf(",") + 1)); };
      r.onerror = function () { rej(err("image_rejected", "Could not read the image")); };
      r.readAsDataURL(blob);
    });
  }

  async function call(input, opts) {
    opts = opts || {};
    var key = getKey();
    if (!key) throw err("no_key", "No API key saved");

    var msgs = typeof input === "string" ? [{ role: "user", content: input }] : input.map(function (m) { return { role: m.role, content: m.content }; });
    var imgs = opts.images ? (Array.isArray(opts.images) ? opts.images : [opts.images]) : [];
    if (imgs.length) {
      var blocks = [];
      for (var i = 0; i < imgs.length; i++) {
        var t = /^image\/(jpeg|png|webp|gif)$/.test(imgs[i].type) ? imgs[i].type : "image/jpeg";
        blocks.push({ type: "image", source: { type: "base64", media_type: t, data: await toB64(imgs[i]) } });
      }
      var last = msgs[msgs.length - 1];
      msgs[msgs.length - 1] = { role: "user", content: blocks.concat([{ type: "text", text: last.content }]) };
    }

    var body = { model: MODELS[opts.modelTier] || MODELS.default, max_tokens: 8000, stream: true, messages: msgs };
    var res;
    try {
      res = await fetch(API, {
        method: "POST",
        signal: opts.signal,
        headers: {
          "content-type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify(body)
      });
    } catch (e) {
      if (e && e.name === "AbortError") throw err("cancelled");
      throw err("offline", "Network error");
    }

    if (!res.ok) {
      var msg = "";
      try { var j = await res.json(); msg = (j && j.error && j.error.message) || ""; } catch (e) {}
      if (res.status === 401 || res.status === 403) throw err("bad_key", msg);
      if (res.status === 404) throw err("bad_model", msg);
      if (res.status === 429) throw err("rate_limited", msg);
      if (res.status === 413) throw err("image_rejected", msg);
      if (res.status === 400 && /credit balance/i.test(msg)) throw err("no_credit", msg);
      throw err("upstream_error", msg || ("HTTP " + res.status));
    }

    var reader = res.body.getReader(), dec = new TextDecoder(), buf = "", text = "", stop = "";
    try {
      for (;;) {
        var r = await reader.read();
        if (r.done) break;
        buf += dec.decode(r.value, { stream: true });
        var lines = buf.split("\n");
        buf = lines.pop();
        for (var k = 0; k < lines.length; k++) {
          var ln = lines[k].replace(/\r$/, "");
          if (ln.indexOf("data:") !== 0) continue;
          var ev;
          try { ev = JSON.parse(ln.slice(5).trim()); } catch (e) { continue; }
          if (ev.type === "content_block_delta" && ev.delta && ev.delta.type === "text_delta" && ev.delta.text) {
            text += ev.delta.text;
            if (opts.onText) { try { opts.onText({ text: text, delta: ev.delta.text }); } catch (e) {} }
          } else if (ev.type === "message_delta" && ev.delta && ev.delta.stop_reason) {
            stop = ev.delta.stop_reason;
          } else if (ev.type === "error") {
            var et = ev.error && ev.error.type;
            throw err(et === "rate_limit_error" ? "rate_limited" : "upstream_error", ev.error && ev.error.message, text);
          }
        }
      }
    } catch (e) {
      if (e && e.code) { if (e.text === undefined) e.text = text; throw e; }
      if (e && e.name === "AbortError") throw err("cancelled", "", text);
      throw err("upstream_error", "The connection dropped", text);
    }
    if (!text.trim()) throw err("empty_completion");
    return { text: text, truncated: stop === "max_tokens" };
  }

  function parseJson(text) {
    var t = String(text).trim();
    try { return JSON.parse(t); } catch (e) {}
    var m = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (m) { try { return JSON.parse(m[1].trim()); } catch (e) {} }
    var a = t.search(/[\[{]/), b = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
    if (a > -1 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {} }
    return undefined;
  }

  var sample = function (input, opts) { return call(input, opts); };
  sample.json = async function (input, opts) {
    var r = await call(input, opts);
    var v = parseJson(r.text);
    if (v === undefined) throw err("invalid_json", "Reply was not JSON", r.text);
    return v;
  };
  sample.limits = function () {
    return Promise.resolve({ maxPromptBytes: 262144, images: { maxCount: 1, maxInputBytes: 20000000, mediaTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"] } });
  };

  /* The app asks for "sample"; the other Claude-page features are not used here, so it stores everything on this phone. */
  window.claude = { use: function (name) { return Promise.resolve(name === "sample" ? sample : null); } };

  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
})();
