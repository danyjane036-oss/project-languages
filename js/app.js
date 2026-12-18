(function () {
  "use strict";

  const LEVELS = [["n5", "N5"], ["n4", "N4"]];
  const SECTIONS = [
    ["vocab", "Từ vựng"],
    ["kanji", "Kanji"],
    ["grammar", "Ngữ pháp"],
    ["reading", "Bài đọc"],
    ["podcast", "Podcast"]
  ];
  const MODES = [
    ["learn", "Thẻ học"],
    ["fill", "Điền vào câu"],
    ["write", "Tự đặt câu"],
    ["list", "Danh sách"]
  ];
  const DEFAULT_PODCASTS = [
    { title: "NHK Easy Japanese (bản tiếng Việt)", url: "https://www3.nhk.or.jp/nhkworld/lesson/vi/", note: "Bài học ngắn có giải thích tiếng Việt, hợp N5." },
    { title: "Nihongo con Teppei for Beginners", url: "https://nihongoconteppei.com/", note: "Tập ngắn, nói chậm, hợp N5–N4." },
    { title: "JapanesePod101", url: "https://www.japanesepod101.com/", note: "Nhiều bài theo cấp độ." }
  ];

  const app = document.getElementById("app");

  // ---------- Lưu trữ ----------
  const store = {
    get(key, def) {
      try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
    },
    set(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
  };
  const known = () => store.get("jp.known", {});
  const setKnown = (id, val) => { const k = known(); if (val) k[id] = 1; else delete k[id]; store.set("jp.known", k); refreshStats(); };
  const sentences = () => store.get("jp.sentences", {});
  const sentencesOf = (id) => sentences()[id] || [];
  function addSentence(id, text) {
    const all = sentences();
    (all[id] = all[id] || []).unshift({ text, at: new Date().toISOString() });
    store.set("jp.sentences", all);
    refreshStats();
  }
  function removeSentence(id, idx) {
    const all = sentences();
    if (!all[id]) return;
    all[id].splice(idx, 1);
    if (!all[id].length) delete all[id];
    store.set("jp.sentences", all);
    refreshStats();
  }

  // ---------- Tiện ích ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const fmtDate = (iso) => new Date(iso).toLocaleDateString("vi-VN");

  function items(level, type) {
    const d = window.JP_DATA[level];
    if (type === "vocab") {
      return d.vocab.map(([w, r, m, ex, exVi]) => ({ id: `${level}-v-${w}`, front: w, reading: r, meaning: m, ex, exVi, answer: w, readings: [r] }));
    }
    return d.kanji.map(([k, on, kun, m, ex, exVi]) => ({
      id: `${level}-k-${k}`, front: k,
      reading: [on && `On: ${on}`, kun && `Kun: ${kun}`].filter(Boolean).join(" · "),
      meaning: m, ex, exVi, answer: k, readings: []
    }));
  }

  // Câu có dùng từ không? Chấp nhận cả dạng đã chia (bỏ đuôi kana cuối: 食べる → 食べ).
  function usesWord(text, it) {
    const cands = [it.answer, ...it.readings];
    for (const c of cands) {
      if (!c) continue;
      if (text.includes(c)) return true;
      if (c.length > 1 && /[\u3040-\u309f]$/.test(c) && text.includes(c.slice(0, -1))) return true;
    }
    return false;
  }

  // ---------- Định tuyến ----------
  function parseHash() {
    const [path, query] = location.hash.replace(/^#\/?/, "").split("?");
    const [level, section] = path.split("/");
    const params = new URLSearchParams(query || "");
    return {
      level: LEVELS.some(([l]) => l === level) ? level : "n5",
      section: SECTIONS.some(([s]) => s === section) ? section : "vocab",
      mode: params.get("mode") || "learn",
      item: params.get("item")
    };
  }
  const go = (level, section, mode, item) => {
    let h = `#/${level}/${section}`;
    const q = new URLSearchParams();
    if (mode) q.set("mode", mode);
    if (item) q.set("item", item);
    if ([...q].length) h += "?" + q;
    location.hash = h;
  };

  function renderNav(r) {
    document.getElementById("levels").innerHTML = LEVELS.map(([l, name]) =>
      `<a href="#/${l}/${r.section}" class="${l === r.level ? "on" : ""}">${name}</a>`).join("");
    document.getElementById("sections").innerHTML = SECTIONS.map(([s, name]) =>
      `<a href="#/${r.level}/${s}" class="${s === r.section ? "on" : ""}">${name}</a>`).join("");
  }

  function render() {
    const r = parseHash();
    renderNav(r);
    if (r.section === "vocab" || r.section === "kanji") renderStudy(r);
    else if (r.section === "grammar") renderGrammar(r);
    else if (r.section === "reading") renderReading(r);
    else renderPodcast();
    window.scrollTo(0, 0);
  }

  // ---------- Từ vựng & Kanji ----------
  function renderStudy(r) {
    const all = items(r.level, r.section);
    const mode = MODES.some(([m]) => m === r.mode) ? r.mode : "learn";
    app.innerHTML = `
      <div class="modes">${MODES.map(([m, name]) => `<button data-mode="${m}" class="${m === mode ? "on" : ""}">${name}</button>`).join("")}</div>
      <div class="stats" id="stats"></div>
      <div id="pane"></div>`;
    refreshStats();
    app.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => go(r.level, r.section, b.dataset.mode));
    const pane = app.querySelector("#pane");
    ({ learn: learnMode, fill: fillMode, write: writeMode, list: listMode })[mode](pane, all, r);
  }

  function refreshStats() {
    const el = document.getElementById("stats");
    if (!el) return;
    const r = parseHash(), all = items(r.level, r.section), k = known();
    const nKnown = all.filter((it) => k[it.id]).length;
    const nSent = all.reduce((s, it) => s + sentencesOf(it.id).length, 0);
    el.textContent = `${all.length} ${r.section === "kanji" ? "chữ" : "từ"} · đã nhớ ${nKnown} · ${nSent} câu bạn đã đặt`;
  }

  function learnMode(pane, all, r) {
    let onlyNew = store.get("jp.onlyNew", false);
    let deck, i = 0, flipped = false;
    const build = () => { const k = known(); deck = shuffle(onlyNew ? all.filter((it) => !k[it.id]) : all); i = 0; flipped = false; };
    build();
    function draw() {
      if (!deck.length) {
        pane.innerHTML = `<div class="card">Bạn đã nhớ hết rồi. <button class="btn" id="showAll">Học lại tất cả</button></div>`;
        pane.querySelector("#showAll").onclick = () => { onlyNew = false; store.set("jp.onlyNew", false); build(); draw(); };
        return;
      }
      const it = deck[i];
      const isKnown = !!known()[it.id];
      const mine = sentencesOf(it.id);
      pane.innerHTML = `
        <div class="row" style="margin-bottom:10px">
          <label class="small"><input type="checkbox" id="onlyNew" ${onlyNew ? "checked" : ""}> Chỉ học từ chưa nhớ</label>
          <span class="spacer"></span><span class="muted small">${i + 1} / ${deck.length}</span>
        </div>
        <div class="card flash" id="flash">
          <div class="big">${esc(it.front)}</div>
          ${flipped ? `
            <div class="reading">${esc(it.reading)}</div>
            <div class="meaning">${esc(it.meaning)}</div>
            <div class="ex">${esc(it.ex)}<br><span class="small">${esc(it.exVi)}</span></div>
            ${mine.length ? `<div class="ex small">Câu của bạn: ${esc(mine[0].text)}</div>` : ""}
          ` : `<div class="hint">Chạm để xem nghĩa · vuốt trái/phải để chuyển thẻ</div>`}
        </div>
        <div class="row learn-actions">
          <button class="btn" id="prev" ${i === 0 ? "disabled" : ""}>← Trước</button>
          <span class="spacer"></span>
          <button class="btn" id="no">Chưa nhớ</button>
          <button class="btn ok" id="yes">${isKnown ? "Đã nhớ ✓" : "Đã nhớ"}</button>
          <button class="btn primary" id="practice">Đặt câu với từ này</button>
          <span class="spacer"></span>
          <button class="btn" id="next">Sau →</button>
        </div>`;
      const step = (d) => { i = (i + d + deck.length) % deck.length; flipped = false; draw(); };
      const fl = pane.querySelector("#flash");
      let sx = null, swiped = false;
      fl.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; swiped = false; }, { passive: true });
      fl.addEventListener("touchend", (e) => {
        if (sx == null) return;
        const dx = e.changedTouches[0].clientX - sx; sx = null;
        if (Math.abs(dx) > 50) { swiped = true; step(dx < 0 ? 1 : -1); }
      });
      fl.onclick = () => { if (swiped) return; flipped = !flipped; draw(); };
      pane.querySelector("#prev").onclick = () => step(-1);
      pane.querySelector("#next").onclick = () => step(1);
      pane.querySelector("#yes").onclick = () => { setKnown(it.id, true); step(1); };
      pane.querySelector("#no").onclick = () => { setKnown(it.id, false); step(1); };
      pane.querySelector("#practice").onclick = () => go(r.level, r.section, "write", it.id);
      pane.querySelector("#onlyNew").onchange = (e) => { onlyNew = e.target.checked; store.set("jp.onlyNew", onlyNew); build(); draw(); };
    }
    draw();
  }

  function fillMode(pane, all) {
    let right = 0, total = 0;
    function next() {
      const it = pick(all);
      const others = shuffle(all.filter((o) => o.answer !== it.answer)).slice(0, 3).map((o) => o.answer);
      const choices = shuffle([it.answer, ...others]);
      const parts = it.ex.split(it.answer);
      const blanked = parts.map(esc).join(`<span class="blank">　？　</span>`);
      pane.innerHTML = `
        <div class="card">
          <div class="muted small">Chọn ${it.readings.length ? "từ" : "chữ"} đúng để điền vào chỗ trống · Đúng ${right}/${total}</div>
          <div class="sentence" id="sent">${blanked}</div>
          <div class="muted" id="vi">${esc(it.exVi)}</div>
          <div class="choices" style="margin-top:14px">${choices.map((c) => `<button data-c="${esc(c)}">${esc(c)}</button>`).join("")}</div>
          <div id="after" style="margin-top:14px"></div>
        </div>`;
      pane.querySelectorAll("[data-c]").forEach((b) => b.onclick = () => {
        if (pane.querySelector(".right")) return;
        total++;
        const ok = b.dataset.c === it.answer;
        if (ok) right++;
        pane.querySelectorAll("[data-c]").forEach((x) => { if (x.dataset.c === it.answer) x.classList.add("right"); });
        if (!ok) b.classList.add("wrong");
        pane.querySelector("#sent").innerHTML = esc(it.ex);
        pane.querySelector("#after").innerHTML = `
          <div class="${ok ? "good" : "warn"}">${ok ? "Đúng rồi!" : "Chưa đúng."} ${esc(it.front)} (${esc(it.reading)}): ${esc(it.meaning)}</div>
          <div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn primary" id="nx">Câu tiếp →</button></div>`;
        pane.querySelector("#nx").onclick = next;
      });
    }
    next();
  }

  function writeMode(pane, all, r) {
    const it = all.find((x) => x.id === r.item) || pick(all);
    function draw(msg) {
      const mine = sentencesOf(it.id);
      pane.innerHTML = `
        <div class="card">
          <div class="row">
            <select id="sel">${all.map((x) => `<option value="${esc(x.id)}" ${x.id === it.id ? "selected" : ""}>${esc(x.front)} · ${esc(x.meaning)}</option>`).join("")}</select>
            <button class="btn" id="rand">Từ ngẫu nhiên</button>
          </div>
          <div style="margin:16px 0 6px"><span style="font-size:2.2rem;font-weight:600">${esc(it.front)}</span>
            <span class="muted" style="margin-left:8px">${esc(it.reading)}</span></div>
          <div>${esc(it.meaning)}</div>
          <div class="muted small" style="margin-top:6px">Câu mẫu: ${esc(it.ex)} · ${esc(it.exVi)}</div>
        </div>
        <div class="card">
          <label for="txt"><b>Đặt một câu của riêng bạn với「${esc(it.front)}」</b></label>
          <textarea id="txt" placeholder="Ví dụ: ${esc(it.ex)}" style="margin-top:8px"></textarea>
          <div class="row" style="margin-top:8px">
            <div id="msg">${msg || ""}</div><span class="spacer"></span>
            <button class="btn primary" id="save">Lưu câu</button>
          </div>
        </div>
        <div class="card">
          <b>Câu bạn đã đặt với「${esc(it.front)}」(${mine.length})</b>
          ${mine.length ? `<ul class="mine">${mine.map((s, idx) => `
            <li><div class="txt">${esc(s.text)}<small>${fmtDate(s.at)}</small></div>
            <button class="link" data-del="${idx}">Xóa</button></li>`).join("")}</ul>`
          : `<p class="muted">Chưa có câu nào. Hãy thử đặt câu đầu tiên ở trên.</p>`}
        </div>`;
      pane.querySelector("#sel").onchange = (e) => go(r.level, r.section, "write", e.target.value);
      pane.querySelector("#rand").onclick = () => go(r.level, r.section, "write", pick(all.filter((x) => x.id !== it.id)).id);
      const save = () => {
        const text = pane.querySelector("#txt").value.trim();
        if (!text) return;
        addSentence(it.id, text);
        draw(usesWord(text, it)
          ? `<span class="good">Đã lưu.</span>`
          : `<span class="warn">Đã lưu, nhưng mình chưa thấy「${esc(it.front)}」trong câu. Kiểm tra lại nhé.</span>`);
      };
      pane.querySelector("#save").onclick = save;
      pane.querySelector("#txt").onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(); };
      pane.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => { removeSentence(it.id, +b.dataset.del); draw(); });
    }
    draw();
  }

  function listMode(pane, all, r) {
    pane.innerHTML = `<input type="search" id="q" placeholder="Tìm theo chữ, cách đọc hoặc nghĩa…" style="margin-bottom:12px"><div id="tbl"></div>`;
    const tbl = pane.querySelector("#tbl");
    function draw(q) {
      const k = known();
      q = (q || "").toLowerCase();
      const rows = all.filter((it) => !q || [it.front, it.reading, it.meaning].join(" ").toLowerCase().includes(q));
      tbl.innerHTML = `<table><thead><tr><th>${r.section === "kanji" ? "Chữ" : "Từ"}</th><th>Cách đọc</th><th>Nghĩa</th><th>Câu của bạn</th><th></th></tr></thead><tbody>
        ${rows.map((it) => `<tr>
          <td class="jp">${esc(it.front)}</td><td>${esc(it.reading)}</td><td>${esc(it.meaning)}</td>
          <td><a href="#/${r.level}/${r.section}?mode=write&item=${encodeURIComponent(it.id)}">${sentencesOf(it.id).length} câu</a></td>
          <td>${k[it.id] ? `<span class="tag">Đã nhớ</span>` : ""}</td></tr>`).join("")}
      </tbody></table>`;
    }
    pane.querySelector("#q").oninput = (e) => draw(e.target.value);
    draw();
  }

  // ---------- Ngữ pháp ----------
  function renderGrammar(r) {
    const key = `jp.grammar.${r.level}`;
    const builtIn = window.JP_DATA[r.level].grammar.map(([p, s, u, ex, exVi]) => ({ pattern: p, struct: s, usage: u, ex, exVi }));
    app.innerHTML = `
      <div class="row" style="margin-bottom:12px">
        <input type="search" id="q" placeholder="Tìm mẫu ngữ pháp…" style="flex:1">
        <button class="btn primary" id="add">+ Thêm mẫu</button>
      </div>
      <div id="form"></div><div id="list"></div>`;
    const listEl = app.querySelector("#list"), formEl = app.querySelector("#form");

    function showForm(idx) {
      const own = store.get(key, []);
      const g = idx != null ? own[idx] : { pattern: "", struct: "", usage: "", ex: "", exVi: "" };
      formEl.innerHTML = `<div class="card form-grid">
        <b>${idx != null ? "Sửa mẫu" : "Thêm mẫu ngữ pháp"}</b>
        <input type="text" id="f-pattern" placeholder="Mẫu (vd: 〜てから)" value="${esc(g.pattern)}">
        <input type="text" id="f-struct" placeholder="Cấu trúc (vd: Vて + から)" value="${esc(g.struct)}">
        <input type="text" id="f-usage" placeholder="Cách dùng" value="${esc(g.usage)}">
        <input type="text" id="f-ex" placeholder="Ví dụ (không bắt buộc)" value="${esc(g.ex)}">
        <input type="text" id="f-exVi" placeholder="Nghĩa ví dụ (không bắt buộc)" value="${esc(g.exVi)}">
        <div class="row"><span class="spacer"></span><button class="btn" id="f-cancel">Hủy</button><button class="btn primary" id="f-save">Lưu</button></div>
      </div>`;
      formEl.querySelector("#f-cancel").onclick = () => formEl.innerHTML = "";
      formEl.querySelector("#f-save").onclick = () => {
        const v = (id) => formEl.querySelector("#f-" + id).value.trim();
        const entry = { pattern: v("pattern"), struct: v("struct"), usage: v("usage"), ex: v("ex"), exVi: v("exVi") };
        if (!entry.pattern) return;
        const list = store.get(key, []);
        if (idx != null) list[idx] = entry; else list.push(entry);
        store.set(key, list);
        formEl.innerHTML = "";
        draw(app.querySelector("#q").value);
      };
    }

    function card(g, ownIdx) {
      return `<div class="card gram">
        <div class="row"><h3>${esc(g.pattern)}</h3><span class="spacer"></span>
          ${ownIdx != null ? `<span class="tag">Của bạn</span> <button class="link" data-edit="${ownIdx}">Sửa</button> <button class="link" data-del="${ownIdx}">Xóa</button>` : ""}</div>
        ${g.struct ? `<div class="struct">${esc(g.struct)}</div>` : ""}
        <div>${esc(g.usage)}</div>
        ${g.ex ? `<div class="ex">${esc(g.ex)} <span class="vi">· ${esc(g.exVi)}</span></div>` : ""}
      </div>`;
    }

    function draw(q) {
      q = (q || "").toLowerCase();
      const match = (g) => !q || [g.pattern, g.struct, g.usage, g.ex].join(" ").toLowerCase().includes(q);
      const own = store.get(key, []);
      listEl.innerHTML =
        own.map((g, i) => match(g) ? card(g, i) : "").join("") +
        builtIn.filter(match).map((g) => card(g)).join("");
      listEl.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => showForm(+b.dataset.edit));
      listEl.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => {
        const list = store.get(key, []); list.splice(+b.dataset.del, 1); store.set(key, list); draw(app.querySelector("#q").value);
      });
    }
    app.querySelector("#q").oninput = (e) => draw(e.target.value);
    app.querySelector("#add").onclick = () => showForm(null);
    draw();
  }

  // ---------- Bài đọc ----------
  function renderReading(r) {
    const list = window.JP_DATA[r.level].reading;
    app.innerHTML = list.map((p, i) => `
      <div class="card passage">
        <h3 style="margin-top:0">${esc(p.title)}</h3>
        <div class="jp">${esc(p.jp)}</div>
        <button class="link" data-t="${i}" style="margin-top:10px">Hiện bản dịch</button>
        <div class="vi" id="vi${i}" hidden>${esc(p.vi)}</div>
      </div>`).join("");
    app.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => {
      const el = app.querySelector("#vi" + b.dataset.t);
      el.hidden = !el.hidden;
      b.textContent = el.hidden ? "Hiện bản dịch" : "Ẩn bản dịch";
    });
  }

  // ---------- Podcast ----------
  function renderPodcast() {
    const isAudio = (u) => /\.(mp3|m4a|ogg|wav)(\?|$)/i.test(u);
    function draw() {
      const own = store.get("jp.podcasts", []);
      const item = (p, idx) => `<div class="card">
        <div class="row"><b>${esc(p.title)}</b><span class="spacer"></span>
          ${idx != null ? `<button class="link" data-del="${idx}">Xóa</button>` : ""}</div>
        ${p.note ? `<div class="muted small">${esc(p.note)}</div>` : ""}
        ${isAudio(p.url) ? `<audio controls src="${esc(p.url)}" style="width:100%;margin-top:8px"></audio>`
          : `<a href="${esc(p.url)}" target="_blank" rel="noopener">Mở podcast ↗</a>`}
      </div>`;
      app.innerHTML = `
        <div class="card form-grid">
          <b>Thêm podcast hoặc tập nghe</b>
          <input type="text" id="p-title" placeholder="Tên">
          <input type="url" id="p-url" placeholder="Đường dẫn (trang web hoặc file .mp3)">
          <input type="text" id="p-note" placeholder="Ghi chú (không bắt buộc)">
          <div class="row"><span class="spacer"></span><button class="btn primary" id="p-add">Thêm</button></div>
        </div>
        ${own.map((p, i) => item(p, i)).join("")}
        ${DEFAULT_PODCASTS.map((p) => item(p)).join("")}`;
      app.querySelector("#p-add").onclick = () => {
        const v = (id) => app.querySelector("#p-" + id).value.trim();
        const url = v("url");
        if (!/^https?:\/\//i.test(url)) return;
        const list = store.get("jp.podcasts", []);
        list.unshift({ title: v("title") || url, url, note: v("note") });
        store.set("jp.podcasts", list);
        draw();
      };
      app.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => {
        const list = store.get("jp.podcasts", []); list.splice(+b.dataset.del, 1); store.set("jp.podcasts", list); draw();
      });
    }
    draw();
  }

  window.addEventListener("hashchange", render);
  if (!location.hash) location.hash = "#/n5/vocab";
  else render();
})();
