/* ml.js — lesson 8 tools: how machine learning finds patterns from examples.
 * Each tool has a picture (a simplified view) and "🧮 show the calculation": the real formula with the real numbers put in,
 * which can be stepped through one line at a time.
 *   classify : k-nearest neighbours — distances to every example → sort → vote of the k nearest
 *   regress  : least squares — centre point, (x−x̄)(y−ȳ) as rectangles, a = Σ(x−x̄)(y−ȳ) ÷ Σ(x−x̄)², b = ȳ − a·x̄
 *   fit      : gradient descent — predict, error, slope of the error, a ← a − η·∂L/∂a (balls rolling down error valleys) */
window.ML = (function () {
  const { rb, esc, fill, plain } = window.AI;
  const r1 = v => Math.round(v * 10) / 10;
  const fmt = (v, d = 1) => { const s = Math.abs(v).toFixed(d); return (v < 0 && +s !== 0 ? "−" : "") + s; };
  const par = (v, d = 1) => (v < 0 ? `(${fmt(v, d)})` : fmt(v, d));   // a negative number inside a formula gets brackets
  const rng = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const gauss = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const at = (svg, e, W, H) => { const b = svg.getBoundingClientRect(); return [Math.max(0, Math.min(W, (e.clientX - b.left) / b.width * W)), Math.max(0, Math.min(H, (e.clientY - b.top) / b.height * H))]; };

  /* ---------- "🧮 show the calculation": a list of steps, shown all at once or one by one ---------- */
  function calcBox(host, u, onHover) {
    host.innerHTML = `<details class="calc"><summary>🧮 ${rb(u.calcShow)}</summary>
      <div class="calc-ctl"><button type="button" class="btn" data-c="reset">⏮ ${rb(u.calcReset)}</button><button type="button" class="btn" data-c="step">${rb(u.calcStep)} ▶</button><button type="button" class="btn" data-c="all">${rb(u.calcAll)}</button></div>
      <div class="calc-body"></div></details>`;
    const body = host.querySelector(".calc-body"), det = host.querySelector("details");
    let steps = [], k = 0, all = true;
    const draw = () => {
      const n = all ? steps.length : k;
      body.innerHTML = steps.map((h, i) => `<div class="cs ${!all && i === n - 1 ? "on" : ""}" ${i >= n ? "hidden" : ""}>${h}</div>`).join("");
      host.querySelector('[data-c="step"]').disabled = all || k >= steps.length;
      const cur = body.querySelector(".cs.on");
      if (cur) body.scrollTop = Math.max(0, cur.offsetTop - body.offsetTop - body.clientHeight / 2);
    };
    host.addEventListener("click", e => {
      const b = e.target.closest("[data-c]"); if (!b) return;
      if (b.dataset.c === "reset") { all = false; k = 1; }
      if (b.dataset.c === "step") { all = false; k = Math.min(steps.length, k + 1); }
      if (b.dataset.c === "all") { all = true; }
      draw();
    });
    if (onHover) {
      body.addEventListener("mouseover", e => { const r = e.target.closest("[data-i]"); onHover(r ? +r.dataset.i : null); });
      body.addEventListener("mouseleave", () => onHover(null));
    }
    return { set(s) { steps = s; all = true; k = s.length; draw(); }, get open() { return det.open; } };
  }

  /* ---------- 1. classification with k nearest neighbours ---------- */
  function classify(el, u) {
    const W = 400, H = 300, CELL = 10;
    // features are put on the same 0–10 scale: weight = x / 40, redness = (300 − y) / 30
    const fx = x => x / 40, fy = y => (H - y) / 30;
    const CL = [{ c: "#e0473c", e: "🍎", n: u.clA }, { c: "#f2a516", e: "🍊", n: u.clB }];
    let pts = [], mode = "a", K = 3, q = null, hl = null;
    const sample = () => {
      const r = rng(7); pts = [];
      for (let i = 0; i < 9; i++) pts.push({ x: 250 + gauss(r) * 45, y: 90 + gauss(r) * 40, c: 0 });
      for (let i = 0; i < 9; i++) pts.push({ x: 140 + gauss(r) * 45, y: 200 + gauss(r) * 40, c: 1 });
      pts.forEach(p => { p.x = Math.max(8, Math.min(W - 8, p.x)); p.y = Math.max(8, Math.min(H - 8, p.y)); });
      q = { x: 200, y: 150 };
    };
    el.innerHTML = `<h3>${rb(u.clTitle)}</h3><p class="help">${rb(u.clHelp)}</p>
      <div class="ml-bar"><span>${rb(u.clPut)}</span>${CL.map((c, i) => `<button type="button" class="chip ml-mode" data-m="${"ab"[i]}" aria-pressed="false"><span style="color:${c.c}">●</span> ${c.e} ${rb(c.n)}</button>`).join("")}<button type="button" class="chip ml-mode" data-m="q" aria-pressed="false">❓ ${rb(u.clAsk)}</button></div>
      <div class="ml-plot"><svg viewBox="0 0 ${W} ${H}" class="ml-svg" role="img" aria-label="${esc(plain(u.clTitle))}"></svg><span class="ax ax-x">${rb(u.clX)} (0–10) →</span><span class="ax ax-y">↑ ${rb(u.clY)} (0–10)</span></div>
      <div class="cl-rank" aria-live="polite"></div>
      <div class="ml-bar"><label>k = <select class="ml-k">${[1, 3, 5, 7].map(k => `<option ${k === K ? "selected" : ""}>${k}</option>`).join("")}</select></label>
        <button type="button" class="btn ml-sample">🎲 ${rb(u.clSample)}</button><button type="button" class="btn ml-clear">🗑 ${rb(u.clClear)}</button><label class="ml-chk"><input type="checkbox" class="ml-area" checked> ${rb(u.clArea)}</label></div>
      <div class="readout ml-out" aria-live="polite"></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.clNote)} ${rb(u.clScale)}</p>`;
    const svg = el.querySelector("svg"), out = el.querySelector(".ml-out");
    const dist = (p, x, y) => Math.hypot(fx(p.x) - fx(x), fy(p.y) - fy(y));
    const vote = (x, y) => {
      const n = pts.map((p, i) => ({ p, i, d: dist(p, x, y) })).sort((a, b) => a.d - b.d), top = n.slice(0, K), c = [0, 0];
      top.forEach(o => c[o.p.c]++);
      return { c: c[0] === c[1] ? top[0].p.c : (c[0] > c[1] ? 0 : 1), all: n, top, votes: c };
    };
    const box = calcBox(el.querySelector(".calc-host"), u, i => { hl = i; drawSvg(); });
    let res = null;
    function drawSvg() {
      const area = el.querySelector(".ml-area").checked && pts.length > 0;
      let h = "";
      if (area) for (let y = 0; y < H; y += CELL) for (let x = 0; x < W; x += CELL) h += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" fill="${CL[vote(x + CELL / 2, y + CELL / 2).c].c}" opacity=".16"/>`;
      h += `<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
      if (res) {
        const inTop = new Set(res.top.map(o => o.i));
        res.all.forEach(o => {
          const on = inTop.has(o.i), me = hl === o.i;
          h += `<line x1="${q.x}" y1="${q.y}" x2="${o.p.x}" y2="${o.p.y}" stroke="${me ? "#2a7de1" : "currentColor"}" stroke-width="${me ? 3 : on ? 2 : 1}" ${on || me ? "" : `stroke-dasharray="2 4" opacity=".25"`}/>`;
          if (on || me) { const mx = (q.x + o.p.x) / 2, my = (q.y + o.p.y) / 2; h += `<text x="${mx}" y="${my - 3}" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor" paint-order="stroke" stroke="var(--card)" stroke-width="3">${fmt(o.d, 2)}</text>`; }
        });
      }
      pts.forEach((p, i) => { h += `<circle cx="${p.x}" cy="${p.y}" r="${hl === i ? 10 : 7}" fill="${CL[p.c].c}" stroke="${hl === i ? "#2a7de1" : "#fff"}" stroke-width="${hl === i ? 3 : 2}"/>`; });
      if (q) h += `<g transform="translate(${q.x} ${q.y})"><circle r="11" fill="${res ? CL[res.c].c : "#888"}" stroke="currentColor" stroke-width="3"/><text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">?</text></g>`;
      svg.innerHTML = h;
    }
    function draw() {
      res = q && pts.length ? vote(q.x, q.y) : null;
      drawSvg();
      el.querySelectorAll(".ml-mode").forEach(b => b.setAttribute("aria-pressed", b.dataset.m === mode));
      const cnt = [0, 1].map(c => pts.filter(p => p.c === c).length);
      out.innerHTML = `<span>${rb(u.clCount)}: ${CL[0].e} <b>${cnt[0]}</b> ${CL[1].e} <b>${cnt[1]}</b></span>` +
        (res ? `<span>${rb(fill(u.clPred, { e: CL[res.c].e, n: plain(CL[res.c].n), k: Math.min(K, pts.length) }))} <small>(${CL[0].e}${res.votes[0]} : ${CL[1].e}${res.votes[1]})</small></span>` : `<span class="note">${rb(u.clNeed)}</span>`);
      // the ranking (picture) and the calculation (formulas with the numbers)
      const rank = el.querySelector(".cl-rank");
      if (!res) { rank.innerHTML = ""; box.set([`<p class="note">${rb(u.clNeed)}</p>`]); return; }
      rank.innerHTML = `<b>${rb(u.clRank)}:</b> ` + res.all.slice(0, Math.min(res.all.length, K + 2)).map((o, j) => `<span class="rk ${j < K ? "in" : ""}" data-i="${o.i}">${rb(fill(u.clRankN, { n: j + 1 }))} ${CL[o.p.c].e} ${fmt(o.d, 2)}</span>`).join("");
      const Q = [fx(q.x), fy(q.y)];
      const S = [];
      S.push(`<p class="cs-h">${rb(u.clStep1)}</p><p class="mono">❓ = (${fmt(Q[0])}, ${fmt(Q[1])})　${rb(u.clDistF)}</p>`);
      pts.forEach((p, i) => {
        const P = [fx(p.x), fy(p.y)], dx = Q[0] - P[0], dy = Q[1] - P[1];
        S.push(`<p class="mono row" data-i="${i}">${CL[p.c].e} (${fmt(P[0])}, ${fmt(P[1])}) : √(${par(dx)}² + ${par(dy)}²) = √(${fmt(dx * dx, 2)} + ${fmt(dy * dy, 2)}) = <b>${fmt(Math.hypot(dx, dy), 2)}</b></p>`);
      });
      const show = res.all.slice(0, Math.max(5, K));
      S.push(`<p class="cs-h">${rb(u.clStep2)}</p>` + show.map((o, j) => `<p class="mono row ${j < K ? "in" : ""}" data-i="${o.i}">${j + 1}. ${CL[o.p.c].e} ${fmt(o.d, 2)}</p>`).join("") + (res.all.length > show.length ? `<p class="note">${rb(fill(u.clMore, { n: res.all.length - show.length }))}</p>` : ""));
      S.push(`<p class="cs-h">${rb(fill(u.clStep3, { k: Math.min(K, pts.length) }))}</p><p class="mono big">${CL[0].e} ${res.votes[0]} : ${CL[1].e} ${res.votes[1]} → ${CL[res.c].e} ${rb(CL[res.c].n)}</p>`);
      box.set(S);
    }
    el.querySelector(".cl-rank").addEventListener("mouseover", e => { const r = e.target.closest("[data-i]"); hl = r ? +r.dataset.i : null; drawSvg(); });
    el.querySelector(".cl-rank").addEventListener("mouseleave", () => { hl = null; drawSvg(); });
    let drag = null;
    svg.addEventListener("pointerdown", e => {
      const [x, y] = at(svg, e, W, H);
      if (q && (q.x - x) ** 2 + (q.y - y) ** 2 < 400) { drag = true; svg.setPointerCapture(e.pointerId); return; }
      if (mode === "q") { q = { x, y }; drag = true; svg.setPointerCapture(e.pointerId); }
      else pts.push({ x, y, c: mode === "a" ? 0 : 1 });
      draw();
    });
    svg.addEventListener("pointermove", e => { if (!drag) return; const [x, y] = at(svg, e, W, H); q = { x, y }; draw(); });
    svg.addEventListener("pointerup", () => { drag = null; });
    el.querySelectorAll(".ml-mode").forEach(b => b.addEventListener("click", () => { mode = b.dataset.m; draw(); }));
    el.querySelector(".ml-k").addEventListener("change", e => { K = +e.target.value; draw(); });
    el.querySelector(".ml-area").addEventListener("change", drawSvg);
    el.querySelector(".ml-sample").addEventListener("click", () => { sample(); draw(); });
    el.querySelector(".ml-clear").addEventListener("click", () => { pts = []; q = { x: 200, y: 150 }; draw(); });
    sample(); draw();
  }

  /* ---------- shared: a scatter plot with axes (x 0..10 hours, y 0..100 points) ---------- */
  const PX = 380, PY = 260, L = 40, T = 12;
  const sx = x => L + x / 10 * (PX - L - 10), sy = y => T + (1 - y / 100) * (PY - T - 30);
  const ix = v => (v - L) / (PX - L - 10) * 10, iy = v => (1 - (v - T) / (PY - T - 30)) * 100;
  const axes = (xl, yl) => {
    let h = "";
    for (let x = 0; x <= 10; x += 2) h += `<line x1="${sx(x)}" y1="${sy(0)}" x2="${sx(x)}" y2="${sy(100)}" stroke="currentColor" stroke-opacity=".08"/><text x="${sx(x)}" y="${sy(0) + 16}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".6">${x}</text>`;
    for (let y = 0; y <= 100; y += 20) h += `<line x1="${sx(0)}" y1="${sy(y)}" x2="${sx(10)}" y2="${sy(y)}" stroke="currentColor" stroke-opacity=".08"/><text x="${sx(0) - 6}" y="${sy(y) + 4}" font-size="11" text-anchor="end" fill="currentColor" opacity=".6">${y}</text>`;
    return h + `<text x="${(sx(0) + sx(10)) / 2}" y="${PY - 2}" font-size="12" text-anchor="middle" fill="currentColor" opacity=".8">${esc(xl)}</text><text x="12" y="${sy(50)}" font-size="12" text-anchor="middle" fill="currentColor" opacity=".8" transform="rotate(-90 12 ${sy(50)})">${esc(yl)}</text>`;
  };
  const clampY = y => Math.max(0, Math.min(100, y));
  const lineSeg = (a, b, attrs) => {
    let x0 = 0, x1 = 10;
    if (Math.abs(a) > 1e-9) { const xa = (0 - b) / a, xb = (100 - b) / a; x0 = Math.max(0, Math.min(xa, xb)); x1 = Math.min(10, Math.max(xa, xb)); }
    else if (b < 0 || b > 100) return "";
    if (x1 <= x0) return "";
    return `<line x1="${sx(x0)}" y1="${sy(a * x0 + b)}" x2="${sx(x1)}" y2="${sy(a * x1 + b)}" ${attrs}/>`;
  };
  const eq = (a, b, d = 1) => `${fmt(a, d)} × x ${b < 0 ? "−" : "+"} ${fmt(Math.abs(b), d)}`;

  /* ---------- 2. regression by least squares ---------- */
  function regress(el, u) {
    const TA = 7, TB = 22, SD = 11, MAXN = 40;
    let r = rng(42), pts = [], xq = 6, hl = null;
    const one = () => { if (pts.length >= MAXN) return; const x = r1(r() * 10); pts.push({ x, y: r1(clampY(TA * x + TB + gauss(r) * SD)) }); };
    const reset = () => { r = rng(42); pts = []; one(); one(); one(); };
    el.innerHTML = `<h3>${rb(u.rgTitle)}</h3><p class="help">${rb(u.rgHelp)}</p>
      <div class="ml-plot"><svg viewBox="0 0 ${PX} ${PY}" class="ml-svg"></svg></div>
      <div class="ml-bar"><button type="button" class="btn primary rg-1">＋1 ${rb(u.rgAdd)}</button><button type="button" class="btn rg-10">＋10</button><button type="button" class="btn rg-reset">↺ ${rb(u.rgReset)}</button><label class="ml-chk"><input type="checkbox" class="rg-rect" checked> ${rb(u.rgRect)}</label><label class="ml-chk"><input type="checkbox" class="rg-true"> ${rb(u.rgShowTrue)}</label></div>
      <label class="ml-slide">${rb(u.rgAsk)} <input type="range" min="0" max="10" step="0.5" value="${xq}" class="rg-x"> <b class="rg-xv"></b></label>
      <div class="readout rg-out" aria-live="polite"></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.rgRectNote)} ${rb(u.rgNote)}</p>`;
    const svg = el.querySelector("svg"), out = el.querySelector(".rg-out");
    const box = calcBox(el.querySelector(".calc-host"), u, i => { hl = i; draw(false); });
    function fitLS() {
      const n = pts.length; if (n < 2) return null;
      const mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
      const rows = pts.map(p => ({ dx: p.x - mx, dy: p.y - my }));
      const sxy = rows.reduce((s, q) => s + q.dx * q.dy, 0), sxx = rows.reduce((s, q) => s + q.dx * q.dx, 0);
      if (sxx < 1e-9) return null;
      const a = sxy / sxx;
      return { n, mx, my, rows, sxy, sxx, a, b: my - a * mx };
    }
    function draw(full = true) {
      const m = fitLS(), showT = el.querySelector(".rg-true").checked, showR = el.querySelector(".rg-rect").checked;
      let h = axes(plain(u.rgX), plain(u.rgY));
      if (m && showR) {
        pts.forEach((p, i) => {
          const pos = m.rows[i].dx * m.rows[i].dy >= 0, me = hl === i;
          const x0 = Math.min(sx(p.x), sx(m.mx)), y0 = Math.min(sy(p.y), sy(m.my));
          h += `<rect x="${x0}" y="${y0}" width="${Math.abs(sx(p.x) - sx(m.mx))}" height="${Math.abs(sy(p.y) - sy(m.my))}" fill="${pos ? "#2a7de1" : "#e0473c"}" fill-opacity="${me ? .45 : .1}" stroke="${pos ? "#2a7de1" : "#e0473c"}" stroke-opacity="${me ? 1 : .35}" stroke-width="${me ? 2 : 1}"/>`;
        });
        h += `<line x1="${sx(m.mx)}" y1="${sy(0)}" x2="${sx(m.mx)}" y2="${sy(100)}" stroke="currentColor" stroke-dasharray="3 3" opacity=".4"/><line x1="${sx(0)}" y1="${sy(m.my)}" x2="${sx(10)}" y2="${sy(m.my)}" stroke="currentColor" stroke-dasharray="3 3" opacity=".4"/>`;
      }
      if (showT) h += lineSeg(TA, TB, `stroke="#2a9d3a" stroke-width="2" stroke-dasharray="6 4"`);
      if (m) h += lineSeg(m.a, m.b, `stroke="var(--acc)" stroke-width="3"`);
      pts.forEach((p, i) => { h += `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="${hl === i ? 8 : 5}" fill="#2a7de1" stroke="#fff" stroke-width="1.5"/>`; });
      if (m) h += `<g transform="translate(${sx(m.mx)} ${sy(m.my)})"><circle r="7" fill="var(--card)" stroke="currentColor" stroke-width="2.5"/><circle r="2.5" fill="currentColor"/></g>`;
      if (m) { const yq = clampY(m.a * xq + m.b); h += `<line x1="${sx(xq)}" y1="${sy(0)}" x2="${sx(xq)}" y2="${sy(yq)}" stroke="var(--acc)" stroke-dasharray="3 3"/><circle cx="${sx(xq)}" cy="${sy(yq)}" r="7" fill="none" stroke="var(--acc)" stroke-width="3"/>`; }
      svg.innerHTML = h;
      if (!full) return;
      el.querySelector(".rg-xv").textContent = fill(plain(u.rgHours), { x: xq });
      out.innerHTML = `<span>${rb(u.rgN)}: <b>${pts.length}</b>${pts.length >= MAXN ? ` <small>(${rb(fill(u.rgMax, { n: MAXN }))})</small>` : ""}</span>` + (m ? `<span>${rb(u.rgModel)}: <code>y = ${eq(m.a, m.b)}</code></span><span>${rb(fill(u.rgPred, { x: xq, y: Math.round(clampY(m.a * xq + m.b)) }))}</span>` + (showT ? `<span class="note">${rb(u.rgTrue)}: <code>y = ${eq(TA, TB)}</code> → ${Math.round(clampY(TA * xq + TB))}</span>` : "") : `<span class="note">${rb(u.rgNeed)}</span>`);
      if (!m) { box.set([`<p class="note">${rb(u.rgNeed)}</p>`]); return; }
      const S = [], n = m.n;
      S.push(`<p class="cs-h">${rb(u.rgStep1)}</p><p class="mono">x̄ = (${pts.map(p => fmt(p.x)).join(" + ")}) ÷ ${n} = <b>${fmt(m.mx, 2)}</b></p><p class="mono">ȳ = (${pts.map(p => fmt(p.y)).join(" + ")}) ÷ ${n} = <b>${fmt(m.my, 2)}</b></p>`);
      S.push(`<p class="cs-h">${rb(u.rgStep2)}</p><div class="tr6 th"><span>x</span><span>y</span><span>x − x̄</span><span>y − ȳ</span><span>(x−x̄)(y−ȳ)</span><span>(x−x̄)²</span></div>`);
      pts.forEach((p, i) => { const q = m.rows[i], pr = q.dx * q.dy; S.push(`<div class="tr6 row" data-i="${i}"><span>${fmt(p.x)}</span><span>${fmt(p.y)}</span><span>${fmt(q.dx, 2)}</span><span>${fmt(q.dy, 2)}</span><span class="${pr >= 0 ? "pos" : "neg"}">${fmt(pr, 2)}</span><span>${fmt(q.dx * q.dx, 2)}</span></div>`); });
      S.push(`<div class="tr6 tot"><span>${rb(u.rgSum)}</span><span></span><span></span><span></span><span><b>${fmt(m.sxy, 2)}</b></span><span><b>${fmt(m.sxx, 2)}</b></span></div>`);
      S.push(`<p class="cs-h">${rb(u.rgStep3)}</p><p class="mono">a = Σ(x−x̄)(y−ȳ) ÷ Σ(x−x̄)² = ${fmt(m.sxy, 2)} ÷ ${fmt(m.sxx, 2)} = <b>${fmt(m.a, 2)}</b></p>`);
      S.push(`<p class="cs-h">${rb(u.rgStep4)}</p><p class="mono">b = ȳ − a × x̄ = ${fmt(m.my, 2)} − ${par(m.a, 2)} × ${fmt(m.mx, 2)} = <b>${fmt(m.b, 2)}</b></p><p class="mono big">y = ${eq(m.a, m.b, 2)}</p>`);
      box.set(S);
    }
    svg.addEventListener("pointerdown", e => { const [vx, vy] = at(svg, e, PX, PY); const x = ix(vx), y = iy(vy); if (x < 0 || x > 10 || y < 0 || y > 100 || pts.length >= MAXN) return; pts.push({ x: r1(x), y: r1(y) }); draw(); });
    el.querySelector(".rg-1").addEventListener("click", () => { one(); draw(); });
    el.querySelector(".rg-10").addEventListener("click", () => { for (let i = 0; i < 10; i++) one(); draw(); });
    el.querySelector(".rg-reset").addEventListener("click", () => { reset(); draw(); });
    el.querySelector(".rg-true").addEventListener("change", () => draw());
    el.querySelector(".rg-rect").addEventListener("change", () => draw());
    el.querySelector(".rg-x").addEventListener("input", e => { xq = +e.target.value; draw(); });
    reset(); draw();
  }

  /* ---------- 3. learning = rolling down the error valley (gradient descent) ---------- */
  function fit(el, u) {
    const P = [[1, 30], [2, 35], [3, 48], [4, 50], [5, 62], [6, 63], [7, 75], [8, 80]].map(([x, y]) => ({ x, y }));
    const n = P.length, A0 = -2, B0 = 70, LRS = [0.005, 0.02, 0.035, 0.05];
    let a = A0, b = B0, lr = 0.035, steps = 0, hist = [], timer = null, broke = false;
    const err = (A, B) => P.reduce((s, p) => s + (A * p.x + B - p.y) ** 2, 0) / n;   // L = mean of (prediction − answer)²
    const grad = (A, B) => { let ga = 0, gb = 0; P.forEach(p => { const e = A * p.x + B - p.y; ga += 2 * e * p.x / n; gb += 2 * e / n; }); return [ga, gb]; };
    const mx = P.reduce((s, p) => s + p.x, 0) / n, my = P.reduce((s, p) => s + p.y, 0) / n;
    const bestA = P.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / P.reduce((s, p) => s + (p.x - mx) ** 2, 0), minE = err(bestA, my - bestA * mx);
    el.innerHTML = `<h3>${rb(u.ftTitle)}</h3><p class="help">${rb(u.ftHelp)}</p>
      <div class="ft-grid"><div class="ml-plot"><svg viewBox="0 0 ${PX} ${PY}" class="ml-svg ft-line"></svg></div>
        <div class="ft-vals"><figure><figcaption>${rb(u.ftValA)}</figcaption><svg viewBox="0 0 220 120" class="ft-val" data-p="a"></svg></figure><figure><figcaption>${rb(u.ftValB)}</figcaption><svg viewBox="0 0 220 120" class="ft-val" data-p="b"></svg></figure><p class="note">${rb(u.ftValNote)}</p></div></div>
      <label class="ml-slide">${rb(u.ftA)} <input type="range" min="-5" max="15" step="0.1" class="ft-a"> <b class="ft-av"></b></label>
      <label class="ml-slide">${rb(u.ftB)} <input type="range" min="-20" max="100" step="0.5" class="ft-b"> <b class="ft-bv"></b></label>
      <div class="ml-bar"><button type="button" class="btn ft-step">${rb(u.ftStep)} ▶</button><button type="button" class="btn primary ft-auto"></button><button type="button" class="btn ft-100">${rb(u.ftX100)}</button><button type="button" class="btn ft-reset">↺ ${rb(u.ftReset)}</button>
        <label>${rb(u.ftLR)} η <select class="ml-k ft-lr">${LRS.map(v => `<option value="${v}" ${v === lr ? "selected" : ""}>${v}${v > 0.04 ? ` (${esc(plain(u.ftLRbig))})` : ""}</option>`).join("")}</select></label></div>
      <div class="ft-meter"><div class="readout ft-out" aria-live="polite"></div><svg viewBox="0 0 200 50" class="ft-spark" aria-hidden="true"></svg></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.ftNote)}</p>`;
    const svg = el.querySelector(".ft-line"), spark = el.querySelector(".ft-spark"), ia = el.querySelector(".ft-a"), ib = el.querySelector(".ft-b"), auto = el.querySelector(".ft-auto");
    const box = calcBox(el.querySelector(".calc-host"), u);
    // one valley: the error when only this number changes (the other stays as it is now)
    function valley(svgEl, which, g) {
      const cur = which === "a" ? a : b, lo0 = which === "a" ? -5 : -20, hi0 = which === "a" ? 15 : 100;
      const lo = Math.min(lo0, cur - 1), hi = Math.max(hi0, cur + 1), f = v => (which === "a" ? err(v, b) : err(a, v));
      const N = 60, xs = Array.from({ length: N + 1 }, (_, i) => lo + (hi - lo) * i / N), ys = xs.map(f), top = Math.max(...ys), bot = Math.min(...ys);
      const X = v => 10 + (v - lo) / (hi - lo) * 200, Y = v => 108 - (v - bot) / (top - bot || 1) * 96;
      const cx = X(cur), cy = Y(f(cur)), dir = g > 0 ? -1 : 1, len = Math.min(40, 8 + Math.abs(g) * (which === "a" ? 0.4 : 1.5));
      svgEl.innerHTML = `<path d="M${xs.map((v, i) => `${X(v)},${Y(ys[i])}`).join(" L")}" fill="none" stroke="currentColor" stroke-width="2" opacity=".55"/>
        ${Math.abs(g) > 0.05 ? `<line x1="${cx}" y1="${cy - 12}" x2="${cx + dir * len}" y2="${cy - 12}" stroke="#2a7de1" stroke-width="3" marker-end="url(#arr-${which})"/><defs><marker id="arr-${which}" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 z" fill="#2a7de1"/></marker></defs>` : ""}
        <circle cx="${cx}" cy="${cy}" r="8" fill="var(--acc)" stroke="#fff" stroke-width="2"/>
        <text x="10" y="118" font-size="10" fill="currentColor" opacity=".6">${fmt(lo, 0)}</text><text x="210" y="118" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">${fmt(hi, 0)}</text>`;
    }
    function draw() {
      let h = axes(plain(u.rgX), plain(u.rgY));
      P.forEach(p => { const yh = a * p.x + b; h += `<line x1="${sx(p.x)}" y1="${sy(clampY(p.y))}" x2="${sx(p.x)}" y2="${sy(clampY(yh))}" stroke="#e0473c" stroke-width="2" opacity=".75"/>`; });
      h += lineSeg(a, b, `stroke="var(--acc)" stroke-width="3"`);
      P.forEach(p => { h += `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="5.5" fill="#2a7de1" stroke="#fff" stroke-width="1.5"/>`; });
      svg.innerHTML = h;
      const [ga, gb] = grad(a, b);
      el.querySelectorAll(".ft-val").forEach(v => valley(v, v.dataset.p, v.dataset.p === "a" ? ga : gb));
      ia.value = a; ib.value = b;
      el.querySelector(".ft-av").textContent = fmt(a); el.querySelector(".ft-bv").textContent = fmt(b);
      const e = err(a, b);
      el.querySelector(".ft-out").innerHTML = `<span>${rb(u.ftErr)}: <b>${fmt(e, 1)}</b></span><span>${rb(u.ftSteps)}: <b>${steps}</b></span><span><code>y = ${eq(a, b)}</code></span>${broke ? `<span class="ngmsg">${rb(u.ftDiverge)}</span>` : e < minE + 0.5 ? `<span class="okmsg">${rb(u.ftDone)}</span>` : ""}`;
      const H = (hist.length ? hist : [e]).filter(Number.isFinite), mxE = Math.max(...H, 1);
      spark.innerHTML = `<polyline fill="none" stroke="var(--acc)" stroke-width="2" points="${H.map((v, i) => `${H.length < 2 ? 0 : i / (H.length - 1) * 200},${48 - Math.min(v, mxE) / mxE * 44}`).join(" ")}"/><line x1="0" y1="${48 - minE / mxE * 44}" x2="200" y2="${48 - minE / mxE * 44}" stroke="#2a9d3a" stroke-dasharray="4 3"/>`;
      auto.innerHTML = timer ? `⏸ ${rb(u.ftStop)}` : `▶▶ ${rb(u.ftAuto)}`;
      if (box.open) drawCalc();
    }
    // the calculation of the NEXT step, with the numbers of now
    function drawCalc() {
      const S = [], rows = P.map(p => { const yh = a * p.x + b; return { ...p, yh, e: yh - p.y }; });
      const se = rows.reduce((s, q) => s + q.e, 0), sex = rows.reduce((s, q) => s + q.e * q.x, 0), [ga, gb] = grad(a, b);
      S.push(`<p class="cs-h">${rb(u.ftStep1)}</p><p class="mono">${rb(u.ftPredH)} ŷ = a × x + b = ${par(a, 2)} × x + ${par(b, 2)}</p><div class="tr6 th"><span>x</span><span>y</span><span>ŷ</span><span>e = ŷ − y</span><span>e²</span><span>e × x</span></div>`);
      rows.forEach(q => S.push(`<div class="tr6 row"><span>${q.x}</span><span>${q.y}</span><span>${fmt(q.yh, 2)}</span><span class="${q.e >= 0 ? "pos" : "neg"}">${fmt(q.e, 2)}</span><span>${fmt(q.e * q.e, 1)}</span><span>${fmt(q.e * q.x, 2)}</span></div>`));
      S.push(`<div class="tr6 tot"><span>${rb(u.rgSum)}</span><span></span><span></span><span><b>${fmt(se, 2)}</b></span><span><b>${fmt(err(a, b) * n, 1)}</b></span><span><b>${fmt(sex, 2)}</b></span></div><p class="mono">L = Σe² ÷ ${n} = <b>${fmt(err(a, b), 2)}</b></p>`);
      S.push(`<p class="cs-h">${rb(u.ftStep2)}</p><p class="mono">∂L/∂a = 2 × Σ(e × x) ÷ ${n} = 2 × ${par(sex, 2)} ÷ ${n} = <b>${fmt(ga, 2)}</b></p><p class="mono">∂L/∂b = 2 × Σe ÷ ${n} = 2 × ${par(se, 2)} ÷ ${n} = <b>${fmt(gb, 2)}</b></p>`);
      S.push(`<p class="cs-h">${rb(u.ftStep3)}</p><p class="mono">a ← a − η × ∂L/∂a = ${par(a, 2)} − ${lr} × ${par(ga, 2)} = <b>${fmt(a - lr * ga, 2)}</b></p><p class="mono">b ← b − η × ∂L/∂b = ${par(b, 2)} − ${lr} × ${par(gb, 2)} = <b>${fmt(b - lr * gb, 2)}</b></p>`);
      box.set(S);
    }
    el.querySelector(".calc").addEventListener("toggle", () => { if (box.open) drawCalc(); });
    function step() {
      const [ga, gb] = grad(a, b);
      a -= lr * ga; b -= lr * gb; steps++;
      if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 1e4 || Math.abs(b) > 1e5) { broke = true; a = Math.max(-1e4, Math.min(1e4, a || 0)); b = Math.max(-1e5, Math.min(1e5, b || 0)); stop(false); }
      hist.push(err(a, b)); if (hist.length > 300) hist.shift();
    }
    const stop = (redraw = true) => { if (timer) { clearInterval(timer); timer = null; } if (redraw) draw(); };
    const reset = () => { stop(false); a = A0; b = B0; steps = 0; broke = false; hist = [err(a, b)]; draw(); };
    ia.addEventListener("input", () => { stop(false); broke = false; a = +ia.value; hist.push(err(a, b)); draw(); });
    ib.addEventListener("input", () => { stop(false); broke = false; b = +ib.value; hist.push(err(a, b)); draw(); });
    el.querySelector(".ft-step").addEventListener("click", () => { stop(false); if (!broke) step(); draw(); });
    el.querySelector(".ft-100").addEventListener("click", () => { stop(false); for (let i = 0; i < 100 && !broke; i++) step(); draw(); });
    el.querySelector(".ft-lr").addEventListener("change", e => { lr = +e.target.value; draw(); });
    auto.addEventListener("click", () => {
      if (timer) return stop();
      if (broke) reset();
      timer = setInterval(() => { step(); if (broke || err(a, b) < minE + 0.05) { stop(); return; } draw(); }, 50); draw();
    });
    el.querySelector(".ft-reset").addEventListener("click", reset);
    hist = [err(a, b)]; draw();
  }

  return { classify, regress, fit, calcBox, fmt, rng, gauss };
})();
