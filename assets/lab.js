/* lab.js — "algorithm lab": pick an algorithm, type your own numbers, and run it one step at a time.
 * Every algorithm is turned into a list of steps first (so you can also step back).
 * A step: { a: the numbers now, cls: {index: state}, line: code line to light up, msg: [ui key, values], cmp, swp, ...extra view } */
window.Lab = (function () {
  const { rb, esc, fill, plain } = window.AI;

  const CODE = {
    linear: `def linear_search(a, x):
    for i in range(len(a)):
        if a[i] == x:
            return i
    return -1`,
    binary: `def binary_search(a, x):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == x:
            return mid
        elif a[mid] < x:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
    bubble: `def bubble_sort(a):
    n = len(a)
    for end in range(n - 1, 0, -1):
        swapped = False
        for i in range(end):
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
                swapped = True
        if not swapped:
            break`,
    select: `def selection_sort(a):
    n = len(a)
    for i in range(n - 1):
        m = i
        for j in range(i + 1, n):
            if a[j] < a[m]:
                m = j
        a[i], a[m] = a[m], a[i]`,
    insert: `def insertion_sort(a):
    for i in range(1, len(a)):
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = key`,
    merge: `def merge_sort(a):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left = merge_sort(a[:mid])
    right = merge_sort(a[mid:])
    out = []
    while left and right:
        if left[0] <= right[0]:
            out.append(left.pop(0))
        else:
            out.append(right.pop(0))
    return out + left + right`,
    quick: `def quick_sort(a, lo, hi):
    if lo >= hi:
        return
    pivot = a[hi]
    i = lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    quick_sort(a, lo, i - 1)
    quick_sort(a, i + 1, hi)`,
    max: `def find_max(a):
    best = a[0]
    for v in a[1:]:
        if v > best:
            best = v
    return best`,
    gcd: `def gcd(a, b):
    while b != 0:
        q, r = a // b, a % b
        a, b = b, r
    return a`,
    sieve: `def sieve(n):
    is_prime = [True] * (n + 1)
    is_prime[0] = is_prime[1] = False
    p = 2
    while p * p <= n:
        if is_prime[p]:
            for k in range(p * p, n + 1, p):
                is_prime[k] = False
        p += 1
    return [i for i in range(2, n + 1) if is_prime[i]]`
  };
  const GROUPS = [["labSearch", ["linear", "binary"]], ["labSort", ["bubble", "select", "insert", "merge", "quick"]], ["labMath", ["max", "gcd", "sieve"]]];
  const KIND = { linear: "search", binary: "search", bubble: "arr", select: "arr", insert: "arr", merge: "arr", quick: "arr", max: "arr", gcd: "gcd", sieve: "sieve" };
  const log2 = n => Math.log(n) / Math.LN2;
  // a rough upper count of comparisons for n items (shown next to the real count)
  const COST = {
    linear: n => n, binary: n => Math.floor(log2(n)) + 1, bubble: n => n * (n - 1) / 2, select: n => n * (n - 1) / 2,
    insert: n => n * (n - 1) / 2, merge: n => Math.ceil(n * log2(n)), quick: n => Math.ceil(n * log2(n)), max: n => n - 1
  };
  const COST_F = { linear: "n", binary: "log₂n + 1", bubble: "n(n−1)/2", select: "n(n−1)/2", insert: "n(n−1)/2", merge: "n·log₂n", quick: "n·log₂n", max: "n − 1" };

  /* ---------- the algorithms, written out as steps ---------- */
  function steps(algo, inp) {
    const S = [], MAX = 4000;
    let cmp = 0, swp = 0;
    const push = (o) => { if (S.length < MAX) S.push(Object.assign({ cmp, swp }, o)); };
    if (KIND[algo] === "gcd") {
      let a = inp.a, b = inp.b; const rows = [];
      push({ line: 0, msg: ["m_start"], rows: rows.slice(), a0: a, b0: b });
      while (b !== 0) {
        const q = Math.floor(a / b), r = a % b; cmp++;
        rows.push([a, b, q, r]);
        push({ line: 2, msg: ["m_div", { a, b, q, r }], rows: rows.slice() });
        a = b; b = r;
        push({ line: 3, msg: [b === 0 ? "m_gcd" : "m_next", { a, b, g: a }], rows: rows.slice(), done: b === 0 });
      }
      push({ line: 4, msg: ["m_gcd", { g: a }], rows: rows.slice(), done: true, g: a });
      return S;
    }
    if (KIND[algo] === "sieve") {
      const n = inp.n, gone = new Set([0, 1]), primes = new Set();
      push({ line: 1, msg: ["m_sieveStart", { n }], n, gone: [...gone], primes: [] });
      for (let p = 2; p * p <= n; p++) {
        cmp++;
        if (gone.has(p)) { push({ line: 5, msg: ["m_skip", { p }], n, gone: [...gone], primes: [...primes], cur: p }); continue; }
        primes.add(p);
        push({ line: 5, msg: ["m_prime", { p }], n, gone: [...gone], primes: [...primes], cur: p });
        for (let k = p * p; k <= n; k += p) {
          if (!gone.has(k)) swp++;
          gone.add(k);
          push({ line: 7, msg: ["m_cross", { k, p }], n, gone: [...gone], primes: [...primes], cur: p, hit: k });
        }
      }
      for (let i = 2; i <= n; i++) if (!gone.has(i)) primes.add(i);
      push({ line: 9, msg: ["m_sieveDone", { c: primes.size }], n, gone: [...gone], primes: [...primes], done: true });
      return S;
    }
    const a = inp.nums.slice(), x = inp.target;
    const snap = (line, msg, cls = {}, extra = {}) => push(Object.assign({ a: a.slice(), line, msg, cls }, extra));
    const sortedTo = (cls, from, to) => { for (let i = from; i <= to; i++) cls[i] = cls[i] || "ok"; return cls; };
    const all = n => { const c = {}; for (let i = 0; i < n; i++) c[i] = "ok"; return c; };
    snap(0, ["m_start"]);
    if (algo === "linear") {
      const seen = (c = {}, upto) => { for (let k = 0; k < upto; k++) c[k] = c[k] || "dim"; return c; };
      for (let i = 0; i < a.length; i++) {
        cmp++; snap(2, ["m_cmp", { a: a[i], b: x }], seen({ [i]: "cm" }, i), { ptr: { i } });
        if (a[i] === x) { snap(3, ["m_found", { i, x }], seen({ [i]: "hit" }, i), { done: true, ptr: { i } }); return S; }
      }
      snap(4, ["m_notfound", { x }], seen({}, a.length), { done: true });
    } else if (algo === "binary") {
      let lo = 0, hi = a.length - 1;
      const rng = (c = {}) => { for (let i = 0; i < a.length; i++) if (i < lo || i > hi) c[i] = "dim"; return c; };
      snap(1, ["m_range", { lo, hi }], rng(), { ptr: { lo, hi } });
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        snap(3, ["m_mid", { i: mid, v: a[mid] }], rng({ [mid]: "cm" }), { ptr: { lo, hi, mid } });
        cmp++;
        if (a[mid] === x) { snap(5, ["m_found", { i: mid, x }], rng({ [mid]: "hit" }), { done: true, ptr: { mid } }); return S; }
        if (a[mid] < x) { lo = mid + 1; snap(7, ["m_right", { v: a[mid], x }], rng(), { ptr: { lo, hi } }); }
        else { hi = mid - 1; snap(9, ["m_left", { v: a[mid], x }], rng(), { ptr: { lo, hi } }); }
      }
      snap(10, ["m_notfound", { x }], rng(), { done: true });
    } else if (algo === "bubble") {
      const n = a.length;
      for (let end = n - 1; end > 0; end--) {
        let swapped = false;
        for (let i = 0; i < end; i++) {
          cmp++; snap(5, ["m_cmp", { a: a[i], b: a[i + 1] }], sortedTo({ [i]: "cm", [i + 1]: "cm" }, end + 1, n - 1));
          if (a[i] > a[i + 1]) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; swp++; swapped = true; snap(6, ["m_swap", { a: a[i + 1], b: a[i] }], sortedTo({ [i]: "sw", [i + 1]: "sw" }, end + 1, n - 1)); }
        }
        if (!swapped) { snap(9, ["m_noswap"], all(n)); break; }
      }
      snap(9, ["m_sorted"], all(n), { done: true });
    } else if (algo === "select") {
      const n = a.length;
      for (let i = 0; i < n - 1; i++) {
        let m = i;
        snap(3, ["m_minStart", { v: a[i] }], sortedTo({ [i]: "key" }, 0, i - 1));
        for (let j = i + 1; j < n; j++) {
          cmp++; snap(5, ["m_cmp", { a: a[j], b: a[m] }], sortedTo({ [m]: "key", [j]: "cm" }, 0, i - 1));
          if (a[j] < a[m]) { m = j; snap(6, ["m_newMin", { v: a[m] }], sortedTo({ [m]: "key" }, 0, i - 1)); }
        }
        if (m !== i) { [a[i], a[m]] = [a[m], a[i]]; swp++; }
        snap(7, ["m_place", { v: a[i], i }], sortedTo({ [i]: "sw", [m]: m !== i ? "sw" : "sw" }, 0, i - 1));
      }
      snap(7, ["m_sorted"], all(n), { done: true });
    } else if (algo === "insert") {
      const n = a.length;
      for (let i = 1; i < n; i++) {
        const key = a[i]; let j = i - 1;
        snap(2, ["m_key", { v: key }], { [i]: "key" });
        while (j >= 0) {
          cmp++; snap(4, ["m_cmp", { a: a[j], b: key }], { [j]: "cm", [j + 1]: "key" });
          if (a[j] <= key) break;
          a[j + 1] = a[j]; swp++; a[j] = key;
          snap(5, ["m_shift", { v: a[j + 1] }], { [j + 1]: "sw", [j]: "key" });
          j--;
        }
        snap(7, ["m_insert", { v: key }], { [j + 1]: "hit" });
      }
      snap(7, ["m_sorted"], all(n), { done: true });
    } else if (algo === "merge") {
      const ms = (lo, hi) => {   // sorts a[lo..hi)
        if (hi - lo <= 1) return;
        const mid = (lo + hi) >> 1;
        const seg = (c = {}) => { for (let i = lo; i < hi; i++) c[i] = c[i] || (i < mid ? "segL" : "segR"); return c; };
        snap(3, ["m_split", { lo, hi: hi - 1 }], seg());
        ms(lo, mid); ms(mid, hi);
        const L = a.slice(lo, mid), R = a.slice(mid, hi), out = [];
        let li = 0, ri = 0;
        while (li < L.length && ri < R.length) {
          cmp++;
          snap(8, ["m_merge", { a: L[li], b: R[ri] }], seg({ [lo + li]: "cm", [mid + ri]: "cm" }));
          if (L[li] <= R[ri]) out.push(L[li++]); else out.push(R[ri++]);
        }
        const res = out.concat(L.slice(li), R.slice(ri));
        for (let k = 0; k < res.length; k++) { if (a[lo + k] !== res[k]) swp++; a[lo + k] = res[k]; }
        const c = {}; for (let i = lo; i < hi; i++) c[i] = "hit";
        snap(12, ["m_mergeDone", { lo, hi: hi - 1 }], c);
      };
      ms(0, a.length);
      snap(12, ["m_sorted"], all(a.length), { done: true });
    } else if (algo === "quick") {
      const fixed = new Set();
      const fx = (c = {}) => { fixed.forEach(i => { c[i] = c[i] || "ok"; }); return c; };
      const qs = (lo, hi) => {
        if (lo > hi) return;
        if (lo === hi) { fixed.add(lo); snap(2, ["m_one", { v: a[lo] }], fx({ [lo]: "ok" })); return; }
        const pivot = a[hi]; let i = lo;
        const rg = (c = {}) => { for (let k = 0; k < a.length; k++) if ((k < lo || k > hi) && !fixed.has(k)) c[k] = "dim"; c[hi] = c[hi] || "pv"; return fx(c); };
        snap(3, ["m_pivot", { v: pivot }], rg());
        for (let j = lo; j < hi; j++) {
          cmp++; snap(6, ["m_cmp", { a: a[j], b: pivot }], rg({ [j]: "cm" }));
          if (a[j] < pivot) { if (i !== j) { [a[i], a[j]] = [a[j], a[i]]; swp++; snap(7, ["m_swap", { a: a[j], b: a[i] }], rg({ [i]: "sw", [j]: "sw" })); } i++; }
        }
        if (i !== hi) { [a[i], a[hi]] = [a[hi], a[i]]; swp++; }
        fixed.add(i);
        snap(9, ["m_pivotPlace", { v: pivot }], fx({ [i]: "hit" }));
        qs(lo, i - 1); qs(i + 1, hi);
      };
      qs(0, a.length - 1);
      snap(11, ["m_sorted"], all(a.length), { done: true });
    } else if (algo === "max") {
      let best = 0;
      snap(1, ["m_best", { v: a[0] }], { 0: "key" });
      for (let i = 1; i < a.length; i++) {
        cmp++; snap(3, ["m_cmp", { a: a[i], b: a[best] }], { [i]: "cm", [best]: "key" });
        if (a[i] > a[best]) { best = i; snap(4, ["m_best", { v: a[best] }], { [best]: "key" }); }
      }
      snap(5, ["m_max", { v: a[best] }], { [best]: "hit" }, { done: true });
    }
    return S;
  }

  /* ---------- the tool ---------- */
  function mount(el, u) {
    let algo = "bubble", inp = { nums: [38, 27, 43, 3, 9, 82, 10, 55, 21, 64], target: 43, a: 1071, b: 462, n: 60 }, S = [], k = 0, timer = null;
    const T = (key, v) => rb(fill(u[key] || key, v || {}));
    el.innerHTML = `<h3>${T("labTitle")}</h3><p class="help">${T("labHelp")}</p>
      <div class="lab-pick">${GROUPS.map(([g, list]) => `<div class="lab-g"><span>${T(g)}</span>${list.map(x => `<button type="button" class="chip" data-algo="${x}">${T("a_" + x)}</button>`).join("")}</div>`).join("")}</div>
      <p class="lab-desc"></p>
      <form class="lab-in" autocomplete="off"></form>
      <div class="lab-main">
        <div class="lab-left"><div class="lab-view" aria-live="off"></div>
          <div class="lab-now" aria-live="polite"></div>
          <div class="lab-ctl">
            <button type="button" class="btn" data-do="reset" title="${esc(plain(u.labReset))}">⏮</button>
            <button type="button" class="btn" data-do="back" title="${esc(plain(u.labBack))}">◀ ${T("labBack")}</button>
            <button type="button" class="btn primary" data-do="play"></button>
            <button type="button" class="btn" data-do="step" title="${esc(plain(u.labStep))}">${T("labStep")} ▶</button>
            <label class="lab-speed">${T("labSpeed")} <input type="range" min="1" max="10" value="5" data-speed></label>
          </div>
          <div class="lab-stats"></div></div>
        <div class="lab-right"><p class="lab-ch">${T("labCode")}</p><pre class="lab-code"></pre><p class="lab-cost"></p></div>
      </div>`;
    const $ = s => el.querySelector(s), view = $(".lab-view"), form = $(".lab-in");
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } drawPlay(); };
    const drawPlay = () => { $('[data-do="play"]').innerHTML = timer ? `⏸ ${T("labPause")}` : `▶ ${T("labPlay")}`; };
    const delay = () => 1100 - +$("[data-speed]").value * 100;
    function drawForm() {
      const kind = KIND[algo];
      let h = "";
      if (kind === "search" || kind === "arr") {
        h += `<label class="lab-f wide">${T("labNums")}<input type="text" name="nums" value="${esc(inp.nums.join(", "))}" inputmode="numeric"></label>`;
        if (kind === "search") h += `<label class="lab-f">${T("labTarget")}<input type="number" name="target" value="${inp.target}"></label>`;
        h += `<button type="button" class="btn" data-do="rand">🎲 ${T("labRandom")}</button>`;
      } else if (kind === "gcd") {
        h += `<label class="lab-f">a<input type="number" name="a" min="1" max="1000000" value="${inp.a}"></label><label class="lab-f">b<input type="number" name="b" min="1" max="1000000" value="${inp.b}"></label><button type="button" class="btn" data-do="rand">🎲 ${T("labRandom")}</button>`;
      } else {
        h += `<label class="lab-f">${T("labN")}<input type="number" name="n" min="10" max="200" value="${inp.n}"></label>`;
      }
      h += `<button type="submit" class="btn primary">${T("labApply")}</button><span class="lab-err" hidden></span>`;
      form.innerHTML = h;
    }
    function readForm() {
      const f = new FormData(form), err = $(".lab-err"), kind = KIND[algo];
      const bad = key => { err.hidden = false; err.innerHTML = T(key); return false; };
      err.hidden = true;
      if (kind === "search" || kind === "arr") {
        const nums = String(f.get("nums") || "").normalize("NFKC").split(/[\s,、，;]+/).filter(Boolean).map(Number);
        if (nums.length < 2 || nums.length > 30 || nums.some(v => !Number.isFinite(v) || Math.abs(v) > 9999)) return bad("labBad");
        inp.nums = nums.map(v => Math.round(v));
        if (kind === "search") { const raw = String(f.get("target") || "").normalize("NFKC").trim(), t = Number(raw); if (raw === "" || !Number.isFinite(t)) return bad("labBadT"); inp.target = Math.round(t); }
      } else if (kind === "gcd") {
        const a = Math.round(+f.get("a")), b = Math.round(+f.get("b"));
        if (!(a >= 1 && b >= 1 && a <= 1e6 && b <= 1e6)) return bad("labBadAB");
        inp.a = a; inp.b = b;
      } else {
        const n = Math.round(+f.get("n")); if (!(n >= 10 && n <= 200)) return bad("labBadN"); inp.n = n;
      }
      return true;
    }
    function build() {
      stop();
      const data = Object.assign({}, inp);
      let note = "";
      if (algo === "binary") { const s = inp.nums.slice().sort((p, q) => p - q); if (s.join() !== inp.nums.join()) { note = T("labSortedNote"); inp.nums = s; const f = form.querySelector("[name=nums]"); if (f) f.value = s.join(", "); } data.nums = s; }
      S = steps(algo, data); S.x = data.target; k = 0;
      const n = (data.nums || []).length;
      $(".lab-cost").innerHTML = COST[algo] ? `${T("labCost")}: <b>${esc(COST_F[algo])}</b> → n = ${n} : ${T("labTimes", { v: Math.round(COST[algo](n)) })}${note ? `<br><span class="note">${note}</span>` : ""}` : (note || "");
      draw();
    }
    function draw() {
      const s = S[k], kind = KIND[algo];
      if (kind === "gcd") {
        view.className = "lab-view gcd";
        view.innerHTML = `<div class="gcd-rows">${s.rows.map((r, i) => `<div class="${i === s.rows.length - 1 && !s.done ? "cur" : ""}"><span>${r[0]}</span> ÷ <span>${r[1]}</span> = <b>${r[2]}</b> ${T("labRem")} <b class="${r[3] === 0 ? "zero" : ""}">${r[3]}</b></div>`).join("") || `<div class="note">a = ${s.a0 ?? inp.a}, b = ${s.b0 ?? inp.b}</div>`}</div>${s.g ? `<p class="gcd-ans">gcd = <b>${s.g}</b></p>` : ""}`;
      } else if (kind === "sieve") {
        view.className = "lab-view sieve";
        const gone = new Set(s.gone), pr = new Set(s.primes);
        view.innerHTML = Array.from({ length: s.n - 1 }, (_, i) => i + 2).map(v => `<i class="${v === s.hit ? "hitx" : v === s.cur ? "cur" : pr.has(v) ? "pr" : gone.has(v) ? "gone" : ""}">${v}</i>`).join("");
      } else if (kind === "search") {
        view.className = "lab-view srch";
        const p = s.ptr || {}, tag = i => ["lo", "mid", "hi", "i"].filter(n => p[n] === i).join(" / ");
        view.innerHTML = `<p class="srch-x">${T("labTarget")}: <b>${S.x}</b></p>
          <div class="srch-row" style="--n:${s.a.length}">${s.a.map((v, i) => `<div class="sb ${s.cls[i] || ""}"><small>${i}</small><b>${v}</b><em>${tag(i)}</em></div>`).join("")}</div>
          ${algo === "binary" ? `<p class="note">${T("labSortedShort")}</p>` : ""}`;
      } else {
        view.className = "lab-view arr";
        const max = Math.max(...s.a.map(Math.abs), 1), neg = s.a.some(v => v < 0);
        view.innerHTML = `<div class="lbars ${neg ? "neg" : ""}">${s.a.map((v, i) => `<i class="${s.cls[i] || ""}" style="--h:${Math.max(4, Math.abs(v) / max * 100)}%"><span>${v}</span><small>${i}</small></i>`).join("")}</div>`;
      }
      const [mk, mv] = s.msg;
      $(".lab-now").innerHTML = `<b>${k + 1} / ${S.length}</b> ${T(mk, mv)}`;
      $(".lab-now").classList.toggle("done", !!s.done);
      const lines = CODE[algo].split("\n");
      $(".lab-code").innerHTML = lines.map((l, i) => `<span class="${i === s.line ? "on" : ""}">${esc(l)}</span>`).join("\n");
      const st = [];
      st.push(`<span>${T("labCmp")}: <b>${s.cmp}</b></span>`);
      if (kind === "arr" && algo !== "max") st.push(`<span>${T("labSwap")}: <b>${s.swp}</b></span>`);
      if (kind === "sieve") st.push(`<span>${T("labCrossed")}: <b>${s.swp}</b></span>`);
      $(".lab-stats").innerHTML = st.join("");
      $('[data-do="back"]').disabled = k === 0; $('[data-do="reset"]').disabled = k === 0;
      $('[data-do="step"]').disabled = k >= S.length - 1;
      drawPlay();
    }
    function choose(x) {
      algo = x;
      el.querySelectorAll("[data-algo]").forEach(b => b.setAttribute("aria-pressed", b.dataset.algo === x));
      $(".lab-desc").innerHTML = `<b>${T("a_" + x)}</b> — ${T("d_" + x)}`;
      drawForm(); build();
    }
    el.querySelectorAll("[data-algo]").forEach(b => b.addEventListener("click", () => choose(b.dataset.algo)));
    form.addEventListener("submit", e => { e.preventDefault(); if (readForm()) build(); });
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-do]"); if (!b || !el.contains(b)) return;
      const d = b.dataset.do;
      if (d === "rand") {
        if (KIND[algo] === "gcd") { const g = 2 + Math.floor(Math.random() * 30); inp.a = g * (5 + Math.floor(Math.random() * 60)); inp.b = g * (3 + Math.floor(Math.random() * 40)); }
        else { const n = 10, s = new Set(); while (s.size < n) s.add(1 + Math.floor(Math.random() * 99)); inp.nums = [...s]; if (Math.random() < 0.8) inp.target = inp.nums[Math.floor(Math.random() * n)]; else { let t; do { t = 1 + Math.floor(Math.random() * 99); } while (s.has(t)); inp.target = t; } }
        drawForm(); build(); return;
      }
      if (d === "reset") { stop(); k = 0; draw(); }
      if (d === "back") { stop(); if (k > 0) { k--; draw(); } }
      if (d === "step") { stop(); if (k < S.length - 1) { k++; draw(); } }
      if (d === "play") {
        if (timer) return stop();
        if (k >= S.length - 1) k = 0;
        const tick = () => { if (k >= S.length - 1) return stop(); k++; draw(); };
        timer = setInterval(tick, delay()); drawPlay();
      }
    });
    $("[data-speed]").addEventListener("input", () => { if (timer) { clearInterval(timer); timer = setInterval(() => { if (k >= S.length - 1) return stop(); k++; draw(); }, delay()); } });
    choose(algo);
  }
  return { mount, steps };
})();
