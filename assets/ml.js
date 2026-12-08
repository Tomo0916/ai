/* ml.js — lesson 8 tools: how machine learning finds patterns from examples.
 *   classify : put examples on a plane; k-nearest neighbours colours every place by its prediction
 *   regress  : study hours → test score; more examples → the fitted line gets closer to the true relation
 *   fit      : "learning" = moving the line step by step to make the error smaller (gradient descent) */
window.ML = (function () {
  const { rb, esc, fill, plain } = window.AI;
  const NS = "http://www.w3.org/2000/svg";
  const r1 = v => Math.round(v * 10) / 10;
  // a small random generator with a seed, so "random examples" are the same for everyone in class
  const rng = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const gauss = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  // pointer position → plot coordinates (0..W, 0..H in the viewBox)
  const at = (svg, e, W, H) => { const b = svg.getBoundingClientRect(); return [Math.max(0, Math.min(W, (e.clientX - b.left) / b.width * W)), Math.max(0, Math.min(H, (e.clientY - b.top) / b.height * H))]; };

  /* ---------- 1. classification with k nearest neighbours ---------- */
  function classify(el, u) {
    const W = 400, H = 300, CELL = 10;
    const CL = [{ k: "a", c: "#e0473c", e: "🍎", n: u.clA }, { k: "b", c: "#f2a516", e: "🍊", n: u.clB }];
    let pts = [], mode = "a", K = 3, q = null;
    const sample = () => {
      const r = rng(7); pts = [];
      for (let i = 0; i < 9; i++) pts.push({ x: 250 + gauss(r) * 45, y: 90 + gauss(r) * 40, c: 0 });   // apples: heavier, redder
      for (let i = 0; i < 9; i++) pts.push({ x: 140 + gauss(r) * 45, y: 200 + gauss(r) * 40, c: 1 });   // oranges: lighter, less red
      pts.forEach(p => { p.x = Math.max(8, Math.min(W - 8, p.x)); p.y = Math.max(8, Math.min(H - 8, p.y)); });
      q = { x: 200, y: 150 };
    };
    el.innerHTML = `<h3>${rb(u.clTitle)}</h3><p class="help">${rb(u.clHelp)}</p>
      <div class="ml-bar"><span>${rb(u.clPut)}</span>${CL.map((c, i) => `<button type="button" class="chip ml-mode" data-m="${c.k}" aria-pressed="false"><span style="color:${c.c}">●</span> ${c.e} ${rb(c.n)}</button>`).join("")}<button type="button" class="chip ml-mode" data-m="q" aria-pressed="false">❓ ${rb(u.clAsk)}</button></div>
      <div class="ml-plot"><svg viewBox="0 0 ${W} ${H}" class="ml-svg" role="img" aria-label="${esc(plain(u.clTitle))}"></svg><span class="ax ax-x">${rb(u.clX)} →</span><span class="ax ax-y">↑ ${rb(u.clY)}</span></div>
      <div class="ml-bar"><label>k = <select class="ml-k">${[1, 3, 5, 7].map(k => `<option ${k === K ? "selected" : ""}>${k}</option>`).join("")}</select></label>
        <button type="button" class="btn ml-sample">🎲 ${rb(u.clSample)}</button><button type="button" class="btn ml-clear">🗑 ${rb(u.clClear)}</button><label class="ml-chk"><input type="checkbox" class="ml-area" checked> ${rb(u.clArea)}</label></div>
      <div class="readout ml-out" aria-live="polite"></div>
      <p class="note">${rb(u.clNote)}</p>`;
    const svg = el.querySelector("svg"), out = el.querySelector(".ml-out");
    const near = (x, y) => pts.map(p => ({ p, d: (p.x - x) ** 2 + (p.y - y) ** 2 })).sort((a, b) => a.d - b.d).slice(0, K);
    const vote = (x, y) => { const n = near(x, y), c = [0, 0]; n.forEach(o => c[o.p.c]++); return { c: c[0] === c[1] ? n[0].p.c : (c[0] > c[1] ? 0 : 1), n, votes: c }; };
    function draw() {
      const area = el.querySelector(".ml-area").checked && pts.length > 0;
      let h = "";
      if (area) for (let y = 0; y < H; y += CELL) for (let x = 0; x < W; x += CELL) {
        const v = vote(x + CELL / 2, y + CELL / 2);
        h += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" fill="${CL[v.c].c}" opacity=".16"/>`;
      }
      h += `<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
      let res = null;
      if (q && pts.length) { res = vote(q.x, q.y); res.n.forEach(o => { h += `<line x1="${q.x}" y1="${q.y}" x2="${o.p.x}" y2="${o.p.y}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 3" opacity=".7"/>`; }); }
      pts.forEach(p => { h += `<circle cx="${p.x}" cy="${p.y}" r="7" fill="${CL[p.c].c}" stroke="#fff" stroke-width="2"/>`; });
      if (q) h += `<g transform="translate(${q.x} ${q.y})"><circle r="11" fill="${res ? CL[res.c].c : "#888"}" stroke="currentColor" stroke-width="3"/><text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">?</text></g>`;
      svg.innerHTML = h;
      el.querySelectorAll(".ml-mode").forEach(b => b.setAttribute("aria-pressed", b.dataset.m === mode));
      const cnt = [0, 1].map(c => pts.filter(p => p.c === c).length);
      out.innerHTML = `<span>${rb(u.clCount)}: ${CL[0].e} <b>${cnt[0]}</b> ${CL[1].e} <b>${cnt[1]}</b></span>` +
        (res ? `<span>${rb(fill(u.clPred, { e: CL[res.c].e, n: plain(CL[res.c].n), k: Math.min(K, pts.length) }))} <small>(${CL[0].e}${res.votes[0]} : ${CL[1].e}${res.votes[1]})</small></span>` : `<span class="note">${rb(u.clNeed)}</span>`);
    }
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
    el.querySelector(".ml-area").addEventListener("change", draw);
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
  const lsq = P => {   // least squares: y = a x + b
    const n = P.length; if (n < 2) return null;
    const mx = P.reduce((s, p) => s + p.x, 0) / n, my = P.reduce((s, p) => s + p.y, 0) / n;
    const sxx = P.reduce((s, p) => s + (p.x - mx) ** 2, 0); if (sxx < 1e-9) return null;
    const a = P.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / sxx; return { a, b: my - a * mx };
  };
  const lineSeg = (a, b, attrs) => {   // the part of y = a x + b inside the plot
    let x0 = 0, x1 = 10;
    const yAt = x => a * x + b;
    if (Math.abs(a) > 1e-9) { const xa = (0 - b) / a, xb = (100 - b) / a; const lo = Math.max(0, Math.min(xa, xb)), hi = Math.min(10, Math.max(xa, xb)); x0 = lo; x1 = hi; }
    if (x1 <= x0) return "";
    return `<line x1="${sx(x0)}" y1="${sy(yAt(x0))}" x2="${sx(x1)}" y2="${sy(yAt(x1))}" ${attrs}/>`;
  };
  const eq = (a, b) => `${r1(a)} × x ${b < 0 ? "−" : "+"} ${r1(Math.abs(b))}`;

  /* ---------- 2. regression: more examples, better prediction ---------- */
  function regress(el, u) {
    const TA = 7, TB = 22, SD = 11;   // the true relation the examples come from (hidden at first)
    let r = rng(42), pts = [], xq = 6;
    const one = () => { const x = r1(r() * 10); pts.push({ x, y: clampY(TA * x + TB + gauss(r) * SD) }); };
    const reset = () => { r = rng(42); pts = []; one(); one(); one(); };
    el.innerHTML = `<h3>${rb(u.rgTitle)}</h3><p class="help">${rb(u.rgHelp)}</p>
      <div class="ml-plot"><svg viewBox="0 0 ${PX} ${PY}" class="ml-svg"></svg></div>
      <div class="ml-bar"><button type="button" class="btn primary rg-1">＋1 ${rb(u.rgAdd)}</button><button type="button" class="btn rg-10">＋10</button><button type="button" class="btn rg-reset">↺ ${rb(u.rgReset)}</button><label class="ml-chk"><input type="checkbox" class="rg-true"> ${rb(u.rgShowTrue)}</label></div>
      <label class="ml-slide">${rb(u.rgAsk)} <input type="range" min="0" max="10" step="0.5" value="${xq}" class="rg-x"> <b class="rg-xv"></b></label>
      <div class="readout rg-out" aria-live="polite"></div>
      <p class="note">${rb(u.rgNote)}</p>`;
    const svg = el.querySelector("svg"), out = el.querySelector(".rg-out");
    function draw() {
      const m = lsq(pts), showT = el.querySelector(".rg-true").checked;
      let h = axes(plain(u.rgX), plain(u.rgY));
      if (showT) h += lineSeg(TA, TB, `stroke="#2a9d3a" stroke-width="2" stroke-dasharray="6 4"`);
      if (m) h += lineSeg(m.a, m.b, `stroke="var(--acc)" stroke-width="3"`);
      pts.forEach(p => { h += `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="5" fill="#2a7de1" stroke="#fff" stroke-width="1.5"/>`; });
      if (m) { const yq = clampY(m.a * xq + m.b); h += `<line x1="${sx(xq)}" y1="${sy(0)}" x2="${sx(xq)}" y2="${sy(yq)}" stroke="var(--acc)" stroke-dasharray="3 3"/><circle cx="${sx(xq)}" cy="${sy(yq)}" r="7" fill="none" stroke="var(--acc)" stroke-width="3"/>`; }
      svg.innerHTML = h;
      el.querySelector(".rg-xv").textContent = fill(plain(u.rgHours), { x: xq });
      out.innerHTML = `<span>${rb(u.rgN)}: <b>${pts.length}</b></span>` + (m ? `<span>${rb(u.rgModel)}: <code>y = ${eq(m.a, m.b)}</code></span><span>${rb(fill(u.rgPred, { x: xq, y: Math.round(clampY(m.a * xq + m.b)) }))}</span>` + (showT ? `<span class="note">${rb(u.rgTrue)}: <code>y = ${eq(TA, TB)}</code> → ${Math.round(clampY(TA * xq + TB))}</span>` : "") : `<span class="note">${rb(u.rgNeed)}</span>`);
    }
    svg.addEventListener("pointerdown", e => { const [vx, vy] = at(svg, e, PX, PY); const x = ix(vx), y = iy(vy); if (x < 0 || x > 10 || y < 0 || y > 100) return; pts.push({ x: r1(x), y: r1(y) }); draw(); });
    el.querySelector(".rg-1").addEventListener("click", () => { one(); draw(); });
    el.querySelector(".rg-10").addEventListener("click", () => { for (let i = 0; i < 10; i++) one(); draw(); });
    el.querySelector(".rg-reset").addEventListener("click", () => { reset(); draw(); });
    el.querySelector(".rg-true").addEventListener("change", draw);
    el.querySelector(".rg-x").addEventListener("input", e => { xq = +e.target.value; draw(); });
    reset(); draw();
  }

  /* ---------- 3. learning = making the error smaller, one small step at a time ---------- */
  function fit(el, u) {
    const P = [[1, 30], [2, 35], [3, 48], [4, 50], [5, 62], [6, 63], [7, 75], [8, 80]].map(([x, y]) => ({ x, y }));
    const n = P.length, mx = P.reduce((s, p) => s + p.x, 0) / n;
    const A0 = -2, B0 = 70;
    let a = A0, b = B0, steps = 0, hist = [], timer = null;
    const err = (A, B) => P.reduce((s, p) => s + (p.y - (A * p.x + B)) ** 2, 0) / n;   // mean squared error
    const best = lsq(P), minE = err(best.a, best.b);
    el.innerHTML = `<h3>${rb(u.ftTitle)}</h3><p class="help">${rb(u.ftHelp)}</p>
      <div class="ml-plot"><svg viewBox="0 0 ${PX} ${PY}" class="ml-svg"></svg></div>
      <label class="ml-slide">${rb(u.ftA)} <input type="range" min="-5" max="15" step="0.1" class="ft-a"> <b class="ft-av"></b></label>
      <label class="ml-slide">${rb(u.ftB)} <input type="range" min="-20" max="100" step="0.5" class="ft-b"> <b class="ft-bv"></b></label>
      <div class="ml-bar"><button type="button" class="btn ft-step">${rb(u.ftStep)} ▶</button><button type="button" class="btn primary ft-auto"></button><button type="button" class="btn ft-reset">↺ ${rb(u.ftReset)}</button></div>
      <div class="ft-meter"><div class="readout ft-out" aria-live="polite"></div><svg viewBox="0 0 200 50" class="ft-spark" aria-hidden="true"></svg></div>
      <p class="note">${rb(u.ftNote)}</p>`;
    const svg = el.querySelector(".ml-svg"), spark = el.querySelector(".ft-spark"), ia = el.querySelector(".ft-a"), ib = el.querySelector(".ft-b"), auto = el.querySelector(".ft-auto");
    function draw() {
      let h = axes(plain(u.rgX), plain(u.rgY));
      P.forEach(p => { const yh = a * p.x + b; h += `<line x1="${sx(p.x)}" y1="${sy(clampY(p.y))}" x2="${sx(p.x)}" y2="${sy(clampY(yh))}" stroke="#e0473c" stroke-width="2" opacity=".75"/>`; });
      h += lineSeg(a, b, `stroke="var(--acc)" stroke-width="3"`);
      P.forEach(p => { h += `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="5.5" fill="#2a7de1" stroke="#fff" stroke-width="1.5"/>`; });
      svg.innerHTML = h;
      ia.value = a; ib.value = b;
      el.querySelector(".ft-av").textContent = r1(a); el.querySelector(".ft-bv").textContent = r1(b);
      const e = err(a, b);
      el.querySelector(".ft-out").innerHTML = `<span>${rb(u.ftErr)}: <b>${Math.round(e)}</b></span><span>${rb(u.ftSteps)}: <b>${steps}</b></span><span><code>y = ${eq(a, b)}</code></span>${e < minE + 0.5 ? `<span class="okmsg">${rb(u.ftDone)}</span>` : ""}`;
      const H = hist.length ? hist : [e], mxE = Math.max(...H, 1);
      spark.innerHTML = `<polyline fill="none" stroke="var(--acc)" stroke-width="2" points="${H.map((v, i) => `${H.length < 2 ? 0 : i / (H.length - 1) * 200},${48 - v / mxE * 44}`).join(" ")}"/><line x1="0" y1="${48 - minE / mxE * 44}" x2="200" y2="${48 - minE / mxE * 44}" stroke="#2a9d3a" stroke-dasharray="4 3"/>`;
      auto.innerHTML = timer ? `⏸ ${rb(u.ftStop)}` : `▶▶ ${rb(u.ftAuto)}`;
    }
    // one step of gradient descent (on the centred form y = a (x − mx) + c, so both numbers move nicely)
    function step() {
      let c = a * mx + b, ga = 0, gc = 0;
      P.forEach(p => { const r = p.y - (a * (p.x - mx) + c); ga += -2 * (p.x - mx) * r / n; gc += -2 * r / n; });
      a -= 0.012 * ga; c -= 0.06 * gc; b = c - a * mx; steps++; hist.push(err(a, b)); if (hist.length > 120) hist.shift();
    }
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } draw(); };
    ia.addEventListener("input", () => { stop(); a = +ia.value; hist.push(err(a, b)); draw(); });
    ib.addEventListener("input", () => { stop(); b = +ib.value; hist.push(err(a, b)); draw(); });
    el.querySelector(".ft-step").addEventListener("click", () => { stop(); step(); draw(); });
    auto.addEventListener("click", () => { if (timer) return stop(); timer = setInterval(() => { step(); draw(); if (err(a, b) < minE + 0.05) stop(); }, 120); draw(); });
    el.querySelector(".ft-reset").addEventListener("click", () => { stop(); a = A0; b = B0; steps = 0; hist = [err(a, b)]; draw(); });
    hist = [err(a, b)]; draw();
  }

  return { classify, regress, fit };
})();
