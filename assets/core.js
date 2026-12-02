/* core.js — language handling shared by every page.
 * Same 11 languages and order as the SQL practice app.
 * {漢字|かんじ} = furigana (used in easy.json). {name} = value inserted by the page. */
window.AI = (function () {
  const LANGS = [
    ["ja", "日本語 (Japanese)", "ja-JP"],
    ["easy", "やさしい にほんご (Easy Japanese)", "ja-JP"],
    ["en", "English", "en"],
    ["ne", "नेपाली (Nepali)", "ne"],
    ["fr", "Français", "fr"],
    ["my", "မြန်မာ (Burmese)", "my"],
    ["bn", "বাংলা (Bengali)", "bn"],
    ["si", "සිංහල (Sinhala)", "si"],
    ["id", "Bahasa Indonesia", "id"],
    ["vi", "Tiếng Việt", "vi"],
    ["zh", "中文 (Chinese)", "zh-CN"]
  ];
  const CODES = LANGS.map(l => l[0]);
  const KEY = "ai-class-lang";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rb = s => esc(s).replace(/\{([^{}|]+)\|([^{}]+)\}/g, "<ruby>$1<rt>$2</rt></ruby>");
  const plain = s => String(s).replace(/\{([^{}|]+)\|([^{}]+)\}/g, "$1");
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const store = {
    get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  };
  function detect() {
    const q = new URLSearchParams(location.search).get("lang");
    if (q && CODES.includes(q)) return q;
    const s = store.get();
    if (s && CODES.includes(s)) return s;
    const nav = (navigator.languages || [navigator.language || "ja"]).map(x => String(x).slice(0, 2).toLowerCase());
    return nav.find(c => CODES.includes(c)) || "ja";
  }
  const cache = {};
  async function load(path) {
    if (!cache[path]) {
      const r = await fetch(path);
      if (!r.ok) throw new Error(path);
      cache[path] = await r.json();
    }
    return cache[path];
  }
  /* Load each base path's <lang>.json, falling back to Japanese. */
  async function loadAll(bases, lang) {
    try { return await Promise.all(bases.map(b => load(`${b}/${lang}.json`))); }
    catch (e) { if (lang !== "ja") return loadAll(bases, "ja"); throw e; }
  }
  function langSelect(sel, current, onChange) {
    sel.innerHTML = LANGS.map(l => `<option value="${l[0]}">${esc(l[1])}</option>`).join("");
    sel.value = current;
    sel.addEventListener("change", () => onChange(sel.value));
  }
  function apply(lang) {
    store.set(lang);
    const l = LANGS.find(x => x[0] === lang) || LANGS[0];
    document.documentElement.lang = l[2];
    const u = new URL(location.href);
    u.searchParams.set("lang", lang);
    try { history.replaceState(null, "", u); } catch (e) {}
  }
  /* Fill every [data-t="key"] element with ui[key] (ruby allowed). */
  function fillText(ui, root) {
    (root || document).querySelectorAll("[data-t]").forEach(el => {
      const v = ui[el.dataset.t];
      if (v !== undefined) el.innerHTML = rb(v);
    });
    if (ui.theme) { themeLabel = plain(ui.theme); setTheme(getTheme()); }
    if (ui.board) { uiSet(ui); }
  }
  /* The lesson's table of contents (beside the text on wide screens), following the scroll. */
  let tocObs = null;
  function toc(main, nav, title) {
    if (!nav) return;
    const secs = [...main.querySelectorAll("section.card > h2")];
    secs.forEach((h, i) => { h.parentNode.id = "s" + (i + 1); });
    const hide = plain(ui.tocHide || "Hide"), show = plain(ui.tocShow || "Show");
    nav.innerHTML = `<div class="toc-top"><p class="toc-h">${rb(title || "")}</p><button type="button" class="toc-fold" aria-expanded="true" title="${esc(hide)}" aria-label="${esc(hide)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button></div>
      <button type="button" class="toc-open" title="${esc(show)}" aria-label="${esc(show)}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg></button>
      <ol>${secs.map((h, i) => `<li><a href="#s${i + 1}">${h.innerHTML}</a></li>`).join("")}</ol>`;
    const setFold = off => { document.documentElement.classList.toggle("toc-off", off); try { localStorage.setItem("ai-class-toc", off ? "off" : "on"); } catch (e) {} window.dispatchEvent(new Event("resize")); };
    nav.querySelector(".toc-fold").onclick = () => { setFold(true); nav.querySelector(".toc-open").focus(); };
    nav.querySelector(".toc-open").onclick = () => { setFold(false); nav.querySelector(".toc-fold").focus(); };
    const links = [...nav.querySelectorAll("a")];
    if (tocObs) tocObs.disconnect();
    if (!("IntersectionObserver" in window)) return;
    const seen = new Map();
    tocObs = new IntersectionObserver(es => {
      es.forEach(e => seen.set(e.target.id, e.isIntersecting));
      const cur = secs.map(h => h.parentNode.id).find(id => seen.get(id));
      links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + cur));
    }, { rootMargin: "-15% 0px -70% 0px" });
    secs.forEach(h => tocObs.observe(h.parentNode));
  }
  function uiSet(x) { ui = x; drawBoardMenus(); }
  try { if (localStorage.getItem("ai-class-toc") === "off") document.documentElement.classList.add("toc-off"); } catch (e) {}
  /* Colours: auto (follow the device) → light → dark. Kept in this browser. */
  const svg = d => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${d}</svg>`;
  const TKEY = "ai-class-theme", ICON = {
    auto: svg('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'),
    light: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    dark: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>') }, NEXT = { auto: "light", light: "dark", dark: "auto" };
  let themeLabel = "Colours";
  function getTheme() { try { const t = localStorage.getItem(TKEY); return ICON[t] ? t : "auto"; } catch (e) { return "auto"; } }
  function setTheme(t) {
    const r = document.documentElement;
    if (t === "auto") r.removeAttribute("data-theme"); else r.setAttribute("data-theme", t);
    try { localStorage.setItem(TKEY, t); } catch (e) {}
    document.querySelectorAll(".themebtn").forEach(b => { b.innerHTML = ICON[t]; b.title = themeLabel; b.setAttribute("aria-label", themeLabel); b.dataset.mode = t; });
  }
  setTheme(getTheme());
  /* 板書スペース (writing space beside the page): none / left / right / both, and its width. Kept in this browser. */
  const BKEY = "ai-class-board", POS = ["none", "left", "right", "both"], WID = ["s", "m", "l", "c"];
  const clampW = v => Math.min(48, Math.max(6, Math.round(v * 10) / 10));   // custom width, in % of the window
  let ui = {};
  function getBoard() { try { const b = JSON.parse(localStorage.getItem(BKEY) || "{}"); return { pos: POS.includes(b.pos) ? b.pos : "none", w: WID.includes(b.w) ? b.w : "m", cl: clampW(+b.cl || +b.cw || 25), cr: clampW(+b.cr || +b.cw || 25) }; } catch (e) { return { pos: "none", w: "m", cl: 25, cr: 25 }; } }
  const PRESET = { s: 15, m: 25, l: 35 };
  function setBoard(b) {
    const r = document.documentElement;
    if (b.pos === "none") { r.removeAttribute("data-board"); r.removeAttribute("data-board-w"); } else { r.setAttribute("data-board", b.pos); r.setAttribute("data-board-w", b.w); }
    if (b.pos !== "none" && b.w === "c") { r.style.setProperty("--bwl", b.cl + "vw"); r.style.setProperty("--bwr", b.cr + "vw"); } else { r.style.removeProperty("--bwl"); r.style.removeProperty("--bwr"); }
    try { localStorage.setItem(BKEY, JSON.stringify(b)); } catch (e) {}
    placeHandles(b);
    drawBoardMenus();
    window.dispatchEvent(new Event("resize"));
  }
  const boardIcon = pos => {
    const L = pos === "left" || pos === "both", R = pos === "right" || pos === "both";
    return `<svg viewBox="0 0 24 18" width="22" height="16" aria-hidden="true"><rect x="1" y="1" width="22" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/>${L ? '<rect x="2.5" y="2.5" width="5" height="13" fill="currentColor" opacity=".35"/>' : ""}${R ? '<rect x="16.5" y="2.5" width="5" height="13" fill="currentColor" opacity=".35"/>' : ""}<path d="M${L ? 10 : 5} 6h${L && R ? 4 : 9}M${L ? 10 : 5} 9h${L && R ? 4 : 9}M${L ? 10 : 5} 12h${L && R ? 3 : 7}" stroke="currentColor" stroke-width="1.4"/></svg>`;
  };
  function drawBoardMenus() {
    const b = getBoard(), t = k => esc(plain(ui[k] || ({ board: "Board space", boardDrag: "Drag the dashed line to change the width", boardPos: "Where", boardWidth: "Width", boardNone: "None", boardLeft: "Left", boardRight: "Right", boardBoth: "Both", boardS: "S", boardM: "M", boardL: "L" })[k]));
    document.querySelectorAll(".boardmenu").forEach(m => {
      m.querySelector("summary").innerHTML = boardIcon(b.pos === "none" ? "left" : b.pos);
      m.querySelector("summary").title = plain(ui.board || "Board space") + " (B)";
      m.querySelector("summary").setAttribute("aria-label", plain(ui.board || "Board space"));
      m.querySelector(".bm-pop").innerHTML = `<p>${t("board")}</p><div class="bm-row">${POS.map(p => `<button type="button" data-bpos="${p}" aria-pressed="${b.pos === p}">${p === "none" ? "" : boardIcon(p)}${t("board" + p[0].toUpperCase() + p.slice(1))}</button>`).join("")}</div>
        <p>${t("boardWidth")}</p><div class="bm-row">${WID.filter(w => w !== "c").map(w => `<button type="button" data-bw="${w}" aria-pressed="${b.w === w}" ${b.pos === "none" ? "disabled" : ""}>${t("board" + w.toUpperCase())}</button>`).join("")}</div>${b.pos === "none" ? "" : `<p class="bm-tip">${t("boardDrag")}</p>`}`;
    });
  }
  /* Drag the dashed line to change the width (double-click: back to medium). */
  let handles = null;
  function placeHandles(b) {
    if (!document.body) return;
    if (!handles) {
      handles = ["left", "right"].map(side => {
        const h = document.createElement("div"); h.className = "board-handle " + side; h.dataset.side = side;
        h.setAttribute("role", "separator"); h.setAttribute("aria-orientation", "vertical"); h.tabIndex = 0;
        h.innerHTML = "<i></i>";
        h.addEventListener("pointerdown", e => {
          e.preventDefault(); h.setPointerCapture(e.pointerId); document.documentElement.classList.add("board-dragging");
          let raf = 0;
          const move = ev => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
            const px = side === "left" ? ev.clientX : window.innerWidth - ev.clientX, x = getBoard();
            if (x.w !== "c") { x.cl = x.cr = PRESET[x.w]; x.w = "c"; }   // the other side keeps its width
            x[side === "left" ? "cl" : "cr"] = clampW(px / window.innerWidth * 100); setBoard(x);
          }); };
          const up = () => { h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up); document.documentElement.classList.remove("board-dragging"); drawBoardMenus(); };
          h.addEventListener("pointermove", move); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
        });
        h.addEventListener("dblclick", () => { const x = getBoard(); if (x.w !== "c") { x.cl = x.cr = PRESET[x.w]; x.w = "c"; } x[side === "left" ? "cl" : "cr"] = 25; if (x.cl === 25 && x.cr === 25) x.w = "m"; setBoard(x); });
        h.addEventListener("keydown", e => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault(); const x = getBoard(), k = side === "left" ? "cl" : "cr";
          if (x.w !== "c") { x.cl = x.cr = PRESET[x.w]; x.w = "c"; }
          const grow = (e.key === "ArrowRight") === (side === "left");
          x[k] = clampW(x[k] + (grow ? 1 : -1)); setBoard(x);
        });
        document.body.appendChild(h); return h;
      });
    }
    const t = plain(ui.boardDrag || "Drag to change the width");
    handles.forEach(h => { const on = b.pos === "both" || b.pos === h.dataset.side; h.hidden = !on; h.title = t; h.setAttribute("aria-label", t); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => placeHandles(getBoard())); 
  setBoard(getBoard());
  document.addEventListener("click", e => {
    const x = e.target.closest && e.target.closest("[data-bpos],[data-bw]");
    if (x) { const b = getBoard(); if (x.dataset.bpos) b.pos = x.dataset.bpos; else b.w = x.dataset.bw; setBoard(b); return; }
    document.querySelectorAll(".boardmenu[open]").forEach(m => { if (!m.contains(e.target)) m.open = false; });
  });
  document.addEventListener("keydown", e => {
    if (e.target.closest && e.target.closest("input,select,textarea")) return;
    if ((e.key === "b" || e.key === "B") && !e.ctrlKey && !e.metaKey && !e.altKey && document.querySelector(".boardmenu")) { const b = getBoard(); b.pos = POS[(POS.indexOf(b.pos) + 1) % POS.length]; setBoard(b); }
    if (e.key === "Escape") document.querySelectorAll(".boardmenu[open]").forEach(m => { m.open = false; });
  });
  function addThemeButtons() {
    document.querySelectorAll(".langsel").forEach(l => {
      if (l.previousElementSibling && l.previousElementSibling.classList.contains("themebtn")) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "btn themebtn";
      b.addEventListener("click", () => setTheme(NEXT[getTheme()]));
      const wrap = document.createElement("span"); wrap.className = "topctl";
      l.parentNode.insertBefore(wrap, l);
      if (document.querySelector('link[href*="assets/style.css"]')) { const m = document.createElement("details"); m.className = "boardmenu"; m.innerHTML = '<summary class="btn"></summary><div class="bm-pop"></div>'; wrap.appendChild(m); }
      wrap.appendChild(b); wrap.appendChild(l);
    });
    setTheme(getTheme()); drawBoardMenus();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addThemeButtons); else addThemeButtons();
  /* Works offline after the first visit (and can be added to the home screen). */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    const root = document.currentScript ? new URL("..", document.currentScript.src) : null;
    if (root) window.addEventListener("load", () => navigator.serviceWorker.register(new URL("sw.js", root)).catch(() => {}));
  }
  const locale = lang => (LANGS.find(x => x[0] === lang) || LANGS[0])[2];
  return { LANGS, CODES, esc, rb, plain, fill, detect, load, loadAll, langSelect, apply, fillText, locale, setTheme, getTheme, toc };
})();
