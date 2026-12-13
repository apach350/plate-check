/* Work Hard Play Hard: connects the app to an AI using YOUR OWN API key.
   Two providers: Groq (free plan, no card) and Claude from Anthropic (paid per use).
   A key is typed into the app once and kept only in this browser's storage on your phone.
   It is sent only to that provider (api.groq.com or api.anthropic.com). Never put a key in this file or commit one to GitHub. */
(function () {
  "use strict";

  /* Models. Change these names here if a provider retires one. */
  var CLAUDE_MODELS = { default: "claude-sonnet-5-5", complex: "claude-sonnet-5-5", quick: "claude-haiku-5-5" };
  var CLAUDE_API = "https://api.anthropic.com/v1/messages";
  var GROQ_MODELS = { text: "openai/gpt-oss-20b", vision: "qwen/qwen3.8-27b" };
  var GROQ_API = "https://api.groq.com/openai/v1/chat/completions";

  var PROVIDER_STORE = "platecheck.provider";
  var PROVIDERS = {
    groq: {
      id: "groq", label: "Groq (free)", host: "Groq", store: "platecheck.groqkey", prefix: /^gsk_[A-Za-z0-9_-]{16,}$/, start: "gsk_", placeholder: "gsk_…",
      where: "console.groq.com/keys", url: "https://console.groq.com/keys",
      blurb: "Free plan, no card needed. It has daily and per-minute limits, so if you hit one, wait and try again. Your photos and notes are sent to Groq."
    },
    anthropic: {
      id: "anthropic", label: "Claude (paid)", host: "Anthropic", store: "platecheck.apikey", prefix: /^sk-ant-/, start: "sk-ant-", placeholder: "sk-ant-…",
      where: "platform.claude.com/settings/keys", url: "https://platform.claude.com/settings/keys",
      blurb: "Paid per use and billed to your Anthropic account. Anthropic's minimum credit purchase is $5. Your photos and notes are sent to Anthropic."
    }
  };
  var ORDER = ["groq", "anthropic"];

  function read(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function write(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function keyOf(id) { return read(PROVIDERS[id].store); }
  /* The chosen provider. Someone who already saved a Claude key keeps using Claude until they pick otherwise. */
  function active() {
    var p = read(PROVIDER_STORE);
    if (PROVIDERS[p]) return p;
    return keyOf("anthropic") ? "anthropic" : "groq";
  }
  window.PlateCheckKey = {
    has: function () { return !!keyOf(active()); },
    set: function (v) { write(PROVIDERS[active()].store, String(v || "").trim()); },
    clear: function () { write(PROVIDERS[active()].store, ""); },
    valid: function (v) { return PROVIDERS[active()].prefix.test(String(v || "").trim()); },
    provider: active,
    setProvider: function (id) { if (PROVIDERS[id]) write(PROVIDER_STORE, id); },
    info: function () { return PROVIDERS[active()]; },
    list: function () { return ORDER.map(function (id) { var p = PROVIDERS[id]; return { id: id, label: p.label, host: p.host, hasKey: !!keyOf(id) }; }); }
  };

  function err(code, message, text, reason) { return { code: code, message: message || code, text: text, reason: reason }; }

  function toB64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { var s = String(r.result); res(s.slice(s.indexOf(",") + 1)); };
      r.onerror = function () { rej(err("image_rejected", "Could not read the image")); };
      r.readAsDataURL(blob);
    });
  }
  function imageType(blob) { return /^image\/(jpeg|png|webp|gif)$/.test(blob.type) ? blob.type : "image/jpeg"; }

  /* ---------- Claude (Anthropic) ---------- */
  async function claudeRequest(msgs, imgs, opts, key) {
    if (imgs.length) {
      var blocks = [];
      for (var i = 0; i < imgs.length; i++) blocks.push({ type: "image", source: { type: "base64", media_type: imageType(imgs[i]), data: await toB64(imgs[i]) } });
      var last = msgs[msgs.length - 1];
      msgs[msgs.length - 1] = { role: "user", content: blocks.concat([{ type: "text", text: last.content }]) };
    }
    var body = { model: CLAUDE_MODELS[opts.modelTier] || CLAUDE_MODELS.default, max_tokens: 8000, stream: true, messages: msgs };
    var res;
    try {
      res = await fetch(CLAUDE_API, {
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

  /* ---------- Groq (OpenAI-style chat completions) ---------- */
  /* Some models think out loud first. Hide that part so only the answer is shown and parsed. */
  function stripThinking(raw) {
    return raw.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/<think>[\s\S]*$/, "").replace(/^\s+/, "");
  }
  function groqRateReason(msg) {
    var retry = (String(msg).match(/try again in ([0-9hms.]+)/i) || [])[1] || "";
    var daily = /per day|\bTPD\b|\bRPD\b/i.test(msg);
    return (daily ? "daily" : "minute") + (retry ? ":" + retry.replace(/\.\d+/, "") : "");
  }
  async function groqRequest(msgs, imgs, opts, key) {
    var vision = imgs.length > 0;
    var model = vision ? GROQ_MODELS.vision : GROQ_MODELS.text;
    if (vision) {
      var parts = [], last = msgs[msgs.length - 1];
      parts.push({ type: "text", text: last.content });
      for (var i = 0; i < imgs.length; i++) parts.push({ type: "image_url", image_url: { url: "data:" + imageType(imgs[i]) + ";base64," + await toB64(imgs[i]) } });
      msgs[msgs.length - 1] = { role: "user", content: parts };
    }
    var body = { model: model, messages: msgs, stream: true, max_completion_tokens: 6000 };
    if (/^openai\/gpt-oss/.test(model)) body.reasoning_effort = opts.modelTier === "complex" ? "medium" : "low";
    if (opts.json) body.response_format = { type: "json_object" };

    var res, tries = 0;
    for (;;) {
      try {
        res = await fetch(GROQ_API, {
          method: "POST",
          signal: opts.signal,
          headers: { "content-type": "application/json", "authorization": "Bearer " + key },
          body: JSON.stringify(body)
        });
      } catch (e) {
        if (e && e.name === "AbortError") throw err("cancelled");
        throw err("offline", "Network error");
      }
      if (res.ok) break;
      var msg = "";
      try { var j = await res.json(); msg = (j && j.error && j.error.message) || ""; } catch (e) {}
      /* If a model dislikes an optional setting, drop the setting and try once more. */
      if (res.status === 400 && tries === 0 && (body.reasoning_effort || body.response_format) && /reasoning|response_format|json/i.test(msg)) {
        delete body.reasoning_effort; delete body.response_format; tries++; continue;
      }
      if (res.status === 401 || res.status === 403) throw err("bad_key", msg);
      if (res.status === 404) throw err("bad_model", msg);
      if (res.status === 429 || (res.status === 413 && /tokens per minute|\bTPM\b|rate limit/i.test(msg))) throw err("rate_limited", msg, undefined, groqRateReason(msg));
      if (res.status === 413 || (res.status === 400 && /image|vision|multimodal/i.test(msg))) throw err("image_rejected", msg);
      throw err("upstream_error", msg || ("HTTP " + res.status));
    }

    var reader = res.body.getReader(), dec = new TextDecoder(), buf = "", raw = "", text = "", stop = "";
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
          var payload = ln.slice(5).trim();
          if (payload === "[DONE]") continue;
          var ev;
          try { ev = JSON.parse(payload); } catch (e) { continue; }
          if (ev.error) {
            var m2 = ev.error.message || "";
            throw err(/rate.?limit/i.test(ev.error.type + " " + ev.error.code + " " + m2) ? "rate_limited" : "upstream_error", m2, text, groqRateReason(m2));
          }
          var ch = ev.choices && ev.choices[0];
          if (!ch) continue;
          var d = ch.delta && ch.delta.content;
          if (d) {
            raw += d; text = stripThinking(raw);
            if (opts.onText) { try { opts.onText({ text: text, delta: d }); } catch (e) {} }
          }
          if (ch.finish_reason) stop = ch.finish_reason;
        }
      }
    } catch (e) {
      if (e && e.code) { if (e.text === undefined) e.text = text; throw e; }
      if (e && e.name === "AbortError") throw err("cancelled", "", text);
      throw err("upstream_error", "The connection dropped", text);
    }
    if (!text.trim()) throw err("empty_completion");
    return { text: text, truncated: stop === "length" };
  }

  async function call(input, opts) {
    opts = opts || {};
    var id = active(), key = keyOf(id);
    if (!key) throw err("no_key", "No API key saved");
    var msgs = typeof input === "string" ? [{ role: "user", content: input }] : input.map(function (m) { return { role: m.role, content: m.content }; });
    var imgs = opts.images ? (Array.isArray(opts.images) ? opts.images : [opts.images]) : [];
    return id === "groq" ? groqRequest(msgs, imgs, opts, key) : claudeRequest(msgs, imgs, opts, key);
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
    var r = await call(input, Object.assign({}, opts, { json: true }));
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
