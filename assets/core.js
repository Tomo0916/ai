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
  }
  /* The lesson's table of contents (beside the text on wide screens), following the scroll. */
  let tocObs = null;
  function toc(main, nav, title) {
    if (!nav) return;
    const secs = [...main.querySelectorAll("section.card > h2")];
    secs.forEach((h, i) => { h.parentNode.id = "s" + (i + 1); });
    nav.innerHTML = `<p class="toc-h">${rb(title || "")}</p><ol>${secs.map((h, i) => `<li><a href="#s${i + 1}">${h.innerHTML}</a></li>`).join("")}</ol>`;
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
  function addThemeButtons() {
    document.querySelectorAll(".langsel").forEach(l => {
      if (l.previousElementSibling && l.previousElementSibling.classList.contains("themebtn")) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "btn themebtn";
      b.addEventListener("click", () => setTheme(NEXT[getTheme()]));
      const wrap = document.createElement("span"); wrap.className = "topctl";
      l.parentNode.insertBefore(wrap, l); wrap.appendChild(b); wrap.appendChild(l);
    });
    setTheme(getTheme());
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
