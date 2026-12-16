/* nn.js — lesson 10 tools: how neural networks work.
 * Each tool has a picture and "🧮 show the calculation" (ML.calcBox) with the real numbers put in.
 *   neuron : one neuron — z = w1·x1 + w2·x2 + b, y = 1 / (1 + e^−z); "learn once" moves w and b downhill
 *   net    : a small network (2 inputs → hidden neurons → 1 output) learns to split points; hidden 0 = one neuron only
 *   params : count the parameters (weights + biases) of a network from its layer sizes */
window.NN = (function () {
  const { rb, esc, fill, plain } = window.AI;
  const { calcBox, fmt, rng } = window.ML;
  const sig = z => 1 / (1 + Math.exp(-z));
  const pct = (a, b) => (b ? Math.round(a / b * 100) + "%" : "—");
  const num = n => n.toLocaleString("en-US");
  const C_A = "#2a7de1", C_B = "#f08a00";
  const pr = (v, d = 2) => (v < 0 ? `(${fmt(v, d)})` : fmt(v, d));   // a negative number inside a product gets brackets

  /* ---------- 1. one neuron: multiply, add, decide ---------- */
  function neuron(el, u) {
    const DATA = [[9, 1, 1], [8, 3, 1], [7, 2, 1], [5, 1, 1], [6, 6, 0], [3, 1, 0], [2, 5, 0], [9, 8, 0]];
    const START = { w1: 0.5, w2: 0.5, b: -5 };
    let P = { ...START }, sel = 0, steps = 0;
    const LR = 0.05;
    const sl = (k, min, max, step) => `<label class="ml-slide nn-sl"><span>${k === "b" ? "b" : k.replace("w", "w<sub>") + "</sub>"}</span><input type="range" min="${min}" max="${max}" step="${step}" data-k="${k}"><b data-v="${k}"></b></label>`;
    el.innerHTML = `<h3>${rb(u.neTitle)}</h3><p class="help">${rb(u.neHelp)}</p>
      <div class="ft-grid"><svg viewBox="0 0 400 200" class="ml-svg ne-svg" role="img" aria-label="${esc(plain(u.neTitle))}"></svg>
      <div class="ml-plot"><svg viewBox="0 0 220 220" class="ml-svg ne-map"></svg><span class="ax ax-x">${rb(u.neX1)} →</span><span class="ax ax-y">↑ ${rb(u.neX2)}</span></div></div>
      ${sl("w1", -2, 2, 0.05)}${sl("w2", -2, 2, 0.05)}${sl("b", -10, 10, 0.1)}
      <div class="ml-bar"><button type="button" class="btn primary ne-1">📚 ${rb(u.neLearn)}</button><button type="button" class="btn ne-10">×10</button><button type="button" class="btn ne-reset">↺ ${rb(u.neReset)}</button></div>
      <div class="readout ne-out" aria-live="polite"></div>
      <div class="ne-tab"></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.neNote)}</p>`;
    const svg = el.querySelector(".ne-svg"), map = el.querySelector(".ne-map"), out = el.querySelector(".ne-out"), tab = el.querySelector(".ne-tab");
    const box = calcBox(el.querySelector(".calc-host"), u);
    const fwd = d => { const z = P.w1 * d[0] + P.w2 * d[1] + P.b; return { z, y: sig(z) }; };
    const loss = () => DATA.reduce((s, d) => { const y = Math.min(1 - 1e-9, Math.max(1e-9, fwd(d).y)); return s - (d[2] ? Math.log(y) : Math.log(1 - y)); }, 0) / DATA.length;
    const grad = () => { const g = { w1: 0, w2: 0, b: 0 }; DATA.forEach(d => { const e = fwd(d).y - d[2]; g.w1 += e * d[0]; g.w2 += e * d[1]; g.b += e; }); for (const k in g) g[k] /= DATA.length; return g; };
    const wc = w => (w >= 0 ? C_A : "#d23a2f");
    function draw() {
      el.querySelectorAll("[data-k]").forEach(s => { s.value = P[s.dataset.k]; });
      el.querySelectorAll("[data-v]").forEach(b => { b.textContent = fmt(P[b.dataset.v], 2); });
      const d = DATA[sel], f = fwd(d);
      // diagram: inputs → weighted lines → Σ → sigmoid → output
      let h = "";
      const line = (y, w) => `<line x1="70" y1="${y}" x2="200" y2="100" stroke="${wc(w)}" stroke-width="${1 + Math.abs(w) * 3}" opacity=".8"/>`;
      h += line(50, P.w1) + line(150, P.w2) + `<line x1="200" y1="100" x2="330" y2="100" stroke="currentColor" stroke-width="2"/>`;
      h += `<text x="135" y="62" font-size="13" text-anchor="middle" fill="${wc(P.w1)}" font-weight="700">×${fmt(P.w1, 2)}</text><text x="135" y="152" font-size="13" text-anchor="middle" fill="${wc(P.w2)}" font-weight="700">×${fmt(P.w2, 2)}</text>`;
      h += `<circle cx="50" cy="50" r="22" fill="var(--card)" stroke="currentColor"/><text x="50" y="55" font-size="15" text-anchor="middle" fill="currentColor" font-weight="700">${d[0]}</text><text x="50" y="20" font-size="11" text-anchor="middle" fill="currentColor" opacity=".7">${esc(plain(u.neX1))}</text>`;
      h += `<circle cx="50" cy="150" r="22" fill="var(--card)" stroke="currentColor"/><text x="50" y="155" font-size="15" text-anchor="middle" fill="currentColor" font-weight="700">${d[1]}</text><text x="50" y="190" font-size="11" text-anchor="middle" fill="currentColor" opacity=".7">${esc(plain(u.neX2))}</text>`;
      h += `<circle cx="210" cy="100" r="30" fill="var(--card)" stroke="currentColor" stroke-width="2"/><text x="210" y="96" font-size="14" text-anchor="middle" fill="currentColor">Σ + b</text><text x="210" y="114" font-size="12" text-anchor="middle" fill="currentColor" font-weight="700">z=${fmt(f.z, 2)}</text>`;
      h += `<rect x="262" y="82" width="46" height="36" rx="8" fill="var(--card)" stroke="currentColor"/><path d="M266 112 C282 112 284 88 304 88" fill="none" stroke="currentColor" stroke-width="2"/>`;
      h += `<circle cx="360" cy="100" r="28" fill="${f.y >= 0.5 ? C_A : C_B}" opacity=".9"/><text x="360" y="105" font-size="15" text-anchor="middle" fill="#fff" font-weight="700">${fmt(f.y, 2)}</text><text x="360" y="150" font-size="12" text-anchor="middle" fill="currentColor" font-weight="700">${esc(plain(f.y >= 0.5 ? u.neYes : u.neNo))}</text>`;
      svg.innerHTML = h;
      // map: the line where z = 0 splits "go" and "not go"
      let m = "";
      for (let y = 0; y < 220; y += 10) for (let x = 0; x < 220; x += 10) { const p = sig(P.w1 * (x + 5) / 22 + P.w2 * (215 - y) / 22 + P.b); m += `<rect x="${x}" y="${y}" width="10" height="10" fill="${p >= 0.5 ? C_A : C_B}" opacity=".15"/>`; }
      m += `<rect x="0" y="0" width="220" height="220" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
      DATA.forEach((q, i) => { const ok = (fwd(q).y >= 0.5) === !!q[2]; m += `<circle cx="${q[0] * 22}" cy="${220 - q[1] * 22}" r="${i === sel ? 9 : 7}" fill="${q[2] ? C_A : C_B}" stroke="${i === sel ? "currentColor" : "#fff"}" stroke-width="2"/>${ok ? "" : `<text x="${q[0] * 22}" y="${220 - q[1] * 22 - 11}" font-size="13" text-anchor="middle" fill="currentColor">✕</text>`}`; });
      map.innerHTML = m;
      const right = DATA.filter(q => (fwd(q).y >= 0.5) === !!q[2]).length;
      out.innerHTML = `<span>${rb(u.neRight)} <b>${right} / ${DATA.length}</b></span><span>${rb(u.neLoss)} <b>${fmt(loss(), 3)}</b></span><span>${rb(u.neSteps)} <b>${steps}</b></span>`;
      tab.innerHTML = `<div class="ne-row th"><span>${rb(u.neX1)}</span><span>${rb(u.neX2)}</span><span>z</span><span>y</span><span>${rb(u.neAns)}</span><span></span></div>` + DATA.map((q, i) => { const r = fwd(q), ok = (r.y >= 0.5) === !!q[2]; return `<button type="button" class="ne-row ${i === sel ? "on" : ""}" data-i="${i}"><span>${q[0]}</span><span>${q[1]}</span><span>${fmt(r.z, 2)}</span><span>${fmt(r.y, 2)}</span><span>${q[2] ? "🙆" : "🙅"}</span><span>${ok ? "✓" : "✗"}</span></button>`; }).join("");
      const g = grad(), m2 = s => `<p class="mono">${s}</p>`;
      box.set([
        `<p class="cs-h">${rb(u.neStep1)}</p>` + m2(`z = w₁·x₁ + w₂·x₂ + b = ${fmt(P.w1, 2)}×${d[0]} + ${fmt(P.w2, 2)}×${d[1]} + (${fmt(P.b, 2)}) = <b>${fmt(f.z, 2)}</b>`),
        `<p class="cs-h">${rb(u.neStep2)}</p>` + m2(`y = 1 ÷ (1 + e<sup>−z</sup>) = 1 ÷ (1 + e<sup>${fmt(-f.z, 2)}</sup>) = <b>${fmt(f.y, 3)}</b>`) + `<p>${rb(f.y >= 0.5 ? u.neYesMsg : u.neNoMsg)}</p>`,
        `<p class="cs-h">${rb(u.neStep3)}</p>` + m2(`${esc(plain(u.neErrE))}: y − t = ${fmt(f.y, 3)} − ${d[2]} = <b>${fmt(f.y - d[2], 3)}</b>`) + m2(`∂L/∂w₁ = ${fmt(g.w1, 3)}　∂L/∂w₂ = ${fmt(g.w2, 3)}　∂L/∂b = ${fmt(g.b, 3)}`) + `<p>${rb(u.neGradNote)}</p>`,
        `<p class="cs-h">${rb(u.neStep4)}</p>` + m2(`w₁ ← ${fmt(P.w1, 3)} − ${LR}×${fmt(g.w1, 3)} = <b>${fmt(P.w1 - LR * g.w1, 3)}</b>`) + m2(`w₂ ← ${fmt(P.w2, 3)} − ${LR}×${fmt(g.w2, 3)} = <b>${fmt(P.w2 - LR * g.w2, 3)}</b>`) + m2(`b ← ${fmt(P.b, 3)} − ${LR}×${fmt(g.b, 3)} = <b>${fmt(P.b - LR * g.b, 3)}</b>`)
      ]);
    }
    const learn = n => { for (let i = 0; i < n; i++) { const g = grad(); P.w1 -= LR * g.w1; P.w2 -= LR * g.w2; P.b -= LR * g.b; steps++; } P.w1 = Math.max(-2, Math.min(2, P.w1)); P.w2 = Math.max(-2, Math.min(2, P.w2)); P.b = Math.max(-10, Math.min(10, P.b)); draw(); };
    el.querySelectorAll("[data-k]").forEach(s => s.addEventListener("input", () => { P[s.dataset.k] = +s.value; draw(); }));
    el.querySelector(".ne-1").onclick = () => learn(1);
    el.querySelector(".ne-10").onclick = () => learn(10);
    el.querySelector(".ne-reset").onclick = () => { P = { ...START }; steps = 0; draw(); };
    tab.addEventListener("click", e => { const r = e.target.closest("[data-i]"); if (r) { sel = +r.dataset.i; draw(); } });
    draw();
  }

  /* ---------- 2. stacking layers: a small network learns to split points ---------- */
  function net(el, u) {
    const S = 260, GRID = 26;
    const SETS = ["line", "circle", "xor"];
    let set = "circle", H = 0, W = null, ep = 0, timer = null, data = [], pick = 0;
    const gen = () => {
      const r = rng(3 + SETS.indexOf(set) * 7); data = [];
      for (let i = 0; i < 80; i++) {
        const x = r() * 2 - 1, y = r() * 2 - 1;
        const c = set === "line" ? (x + y * 0.6 > 0.1 ? 1 : 0) : set === "circle" ? (x * x + y * y < 0.4 ? 1 : 0) : (x * y > 0 ? 1 : 0);
        if (set !== "line" && Math.abs(set === "circle" ? x * x + y * y - 0.4 : x * y) < 0.03) { i--; continue; }
        data.push([x, y, c]);
      }
    };
    const init = () => {
      const r = rng(11 + H);
      const rnd = () => (r() * 2 - 1) * 1.2;
      W = H ? { a: [...Array(H)].map(() => [rnd(), rnd()]), ab: [...Array(H)].map(() => rnd() * 0.5), v: [...Array(H)].map(rnd), c: 0 } : { v: [rnd(), rnd()], c: 0 };
      ep = 0;
    };
    const fwd = (x, y) => {
      if (!H) { const z = W.v[0] * x + W.v[1] * y + W.c; return { h: [], z, o: sig(z) }; }
      const hz = W.a.map((w, j) => w[0] * x + w[1] * y + W.ab[j]), h = hz.map(Math.tanh);
      const z = h.reduce((s, v, j) => s + v * W.v[j], W.c); return { hz, h, z, o: sig(z) };
    };
    const lossAcc = () => { let L = 0, ok = 0; data.forEach(d => { const o = Math.min(1 - 1e-9, Math.max(1e-9, fwd(d[0], d[1]).o)); L -= d[2] ? Math.log(o) : Math.log(1 - o); if ((o >= 0.5) === !!d[2]) ok++; }); return { L: L / data.length, ok }; };
    const step = () => {   // one step of gradient descent on all points (backpropagation)
      const lr = 0.5, n = data.length;
      if (!H) { const g = [0, 0, 0]; data.forEach(d => { const e = fwd(d[0], d[1]).o - d[2]; g[0] += e * d[0]; g[1] += e * d[1]; g[2] += e; }); W.v[0] -= lr * g[0] / n; W.v[1] -= lr * g[1] / n; W.c -= lr * g[2] / n; ep++; return; }
      const ga = W.a.map(() => [0, 0]), gab = W.ab.map(() => 0), gv = W.v.map(() => 0); let gc = 0;
      data.forEach(d => { const f = fwd(d[0], d[1]), e = f.o - d[2]; gc += e; f.h.forEach((h, j) => { gv[j] += e * h; const dh = e * W.v[j] * (1 - h * h); ga[j][0] += dh * d[0]; ga[j][1] += dh * d[1]; gab[j] += dh; }); });
      W.c -= lr * gc / n; W.v = W.v.map((v, j) => v - lr * gv[j] / n); W.a = W.a.map((w, j) => [w[0] - lr * ga[j][0] / n, w[1] - lr * ga[j][1] / n]); W.ab = W.ab.map((b, j) => b - lr * gab[j] / n);
      ep++;
    };
    el.innerHTML = `<h3>${rb(u.ntTitle)}</h3><p class="help">${rb(u.ntHelp)}</p>
      <div class="ml-bar"><span>${rb(u.ntData)}</span>${SETS.map(s => `<button type="button" class="chip nt-set" data-s="${s}" aria-pressed="${s === set}">${rb(u["ntSet_" + s])}</button>`).join("")}</div>
      <div class="ml-bar"><span>${rb(u.ntHidden)}</span>${[0, 2, 3, 4, 8].map(h => `<button type="button" class="chip nt-h" data-h="${h}" aria-pressed="${h === H}">${h ? h : rb(u.ntNone)}</button>`).join("")}</div>
      <div class="ft-grid nt-grid"><div class="ml-plot"><svg viewBox="0 0 ${S} ${S}" class="ml-svg nt-map" role="img" aria-label="${esc(plain(u.ntTitle))}"></svg></div><svg viewBox="0 0 220 ${S}" class="ml-svg nt-net"></svg></div>
      <div class="ml-bar"><button type="button" class="btn primary nt-run">▶ ${rb(u.ntRun)}</button><button type="button" class="btn nt-1">${rb(u.ntStep)}</button><button type="button" class="btn nt-reset">↺ ${rb(u.ntReset)}</button></div>
      <div class="readout ne-out nt-out" aria-live="polite"></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.ntNote)}</p>`;
    const map = el.querySelector(".nt-map"), nsvg = el.querySelector(".nt-net"), out = el.querySelector(".nt-out"), runB = el.querySelector(".nt-run");
    const box = calcBox(el.querySelector(".calc-host"), u);
    const px = v => (v + 1) / 2 * S, py = v => (1 - (v + 1) / 2) * S;
    function draw() {
      let h = "";
      const cs = S / GRID;
      for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) { const o = fwd(-1 + (j + 0.5) / GRID * 2, 1 - (i + 0.5) / GRID * 2).o; h += `<rect x="${j * cs}" y="${i * cs}" width="${cs + 0.5}" height="${cs + 0.5}" fill="${o >= 0.5 ? C_A : C_B}" opacity="${(0.08 + Math.abs(o - 0.5) * 0.35).toFixed(2)}"/>`; }
      h += `<rect x="0" y="0" width="${S}" height="${S}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
      data.forEach((d, i) => { const ok = (fwd(d[0], d[1]).o >= 0.5) === !!d[2]; h += `<circle cx="${px(d[0])}" cy="${py(d[1])}" r="${i === pick ? 7 : 4.5}" fill="${d[2] ? C_A : C_B}" stroke="${i === pick ? "currentColor" : ok ? "#fff" : "#111"}" stroke-width="${i === pick || !ok ? 2 : 1}"/>`; });
      map.innerHTML = h;
      // network picture: line thickness = size of the weight, blue = plus, red = minus
      const yIn = [S * 0.35, S * 0.65], n = Math.max(1, H), yH = [...Array(H)].map((_, j) => S * (j + 1) / (H + 1));
      const lw = w => `stroke="${w >= 0 ? C_A : "#d23a2f"}" stroke-width="${Math.min(6, 0.6 + Math.abs(w) * 1.4).toFixed(1)}" opacity=".75"`;
      let g = "";
      if (H) { W.a.forEach((w, j) => { g += `<line x1="30" y1="${yIn[0]}" x2="110" y2="${yH[j]}" ${lw(w[0])}/><line x1="30" y1="${yIn[1]}" x2="110" y2="${yH[j]}" ${lw(w[1])}/>`; }); W.v.forEach((v, j) => { g += `<line x1="110" y1="${yH[j]}" x2="190" y2="${S / 2}" ${lw(v)}/>`; }); yH.forEach(y => { g += `<circle cx="110" cy="${y}" r="${Math.min(12, 70 / n)}" fill="var(--card)" stroke="currentColor"/>`; }); }
      else { g += `<line x1="30" y1="${yIn[0]}" x2="190" y2="${S / 2}" ${lw(W.v[0])}/><line x1="30" y1="${yIn[1]}" x2="190" y2="${S / 2}" ${lw(W.v[1])}/>`; }
      g += `<circle cx="30" cy="${yIn[0]}" r="12" fill="var(--card)" stroke="currentColor"/><text x="30" y="${yIn[0] + 4}" font-size="11" text-anchor="middle" fill="currentColor">x₁</text><circle cx="30" cy="${yIn[1]}" r="12" fill="var(--card)" stroke="currentColor"/><text x="30" y="${yIn[1] + 4}" font-size="11" text-anchor="middle" fill="currentColor">x₂</text>`;
      g += `<circle cx="190" cy="${S / 2}" r="14" fill="var(--card)" stroke="currentColor" stroke-width="2"/><text x="190" y="${S / 2 + 4}" font-size="11" text-anchor="middle" fill="currentColor">y</text>`;
      g += `<text x="30" y="${S - 6}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".6">${esc(plain(u.ntIn))}</text>${H ? `<text x="110" y="${S - 6}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".6">${esc(plain(u.ntMid))}</text>` : ""}<text x="190" y="${S - 6}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".6">${esc(plain(u.ntOut))}</text>`;
      nsvg.innerHTML = g;
      const la = lossAcc(), nP = H ? H * 3 + H + 1 : 3;
      out.innerHTML = `<span>${rb(u.ntEp)} <b>${ep}</b></span><span>${rb(u.neLoss)} <b>${fmt(la.L, 3)}</b></span><span>${rb(u.ntAcc)} <b>${pct(la.ok, data.length)}</b></span><span>${rb(u.ntParams)} <b>${nP}</b></span>`;
      const d = data[pick], f = fwd(d[0], d[1]), mono = s => `<p class="mono">${s}</p>`;
      const steps = [`<p class="cs-h">${rb(u.ntStep1)}</p>` + mono(`x₁ = ${fmt(d[0], 2)}　x₂ = ${fmt(d[1], 2)}　${esc(plain(u.neAns))} = ${d[2] ? "🔵" : "🟠"}`)];
      if (H) steps.push(`<p class="cs-h">${rb(u.ntStep2)}</p>` + W.a.map((w, j) => mono(`h${j + 1} = tanh(${fmt(w[0], 2)}×${pr(d[0])} + ${fmt(w[1], 2)}×${pr(d[1])} + (${fmt(W.ab[j], 2)})) = tanh(${fmt(f.hz[j], 2)}) = <b>${fmt(f.h[j], 3)}</b>`)).join(""));
      steps.push(`<p class="cs-h">${rb(u.ntStep3)}</p>` + mono(H ? `z = ${W.v.map((v, j) => `${fmt(v, 2)}×${pr(f.h[j], 3)}`).join(" + ")} + (${fmt(W.c, 2)}) = <b>${fmt(f.z, 3)}</b>` : `z = ${fmt(W.v[0], 2)}×${pr(d[0])} + ${fmt(W.v[1], 2)}×${pr(d[1])} + (${fmt(W.c, 2)}) = <b>${fmt(f.z, 3)}</b>`) + mono(`y = 1 ÷ (1 + e<sup>−z</sup>) = <b>${fmt(f.o, 3)}</b> → ${f.o >= 0.5 ? "🔵" : "🟠"} ${(f.o >= 0.5) === !!d[2] ? "✓" : "✗"}`));
      steps.push(`<p class="cs-h">${rb(u.ntStep4)}</p><p>${rb(u.ntBack)}</p>`);
      box.set(steps);
    }
    const stop = () => { clearInterval(timer); timer = null; runB.innerHTML = `▶ ${rb(u.ntRun)}`; };
    runB.onclick = () => { if (timer) return stop(); runB.innerHTML = `⏸ ${rb(u.ntPause)}`; timer = setInterval(() => { for (let i = 0; i < 5; i++) step(); draw(); if (ep >= 3000) stop(); }, 40); };
    el.querySelector(".nt-1").onclick = () => { stop(); step(); draw(); };
    el.querySelector(".nt-reset").onclick = () => { stop(); init(); draw(); };
    el.querySelectorAll(".nt-set").forEach(b => b.onclick = () => { stop(); set = b.dataset.s; el.querySelectorAll(".nt-set").forEach(x => x.setAttribute("aria-pressed", x === b)); gen(); init(); pick = 0; draw(); });
    el.querySelectorAll(".nt-h").forEach(b => b.onclick = () => { stop(); H = +b.dataset.h; el.querySelectorAll(".nt-h").forEach(x => x.setAttribute("aria-pressed", x === b)); init(); draw(); });
    map.addEventListener("click", e => { const b = map.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1, y = 1 - (e.clientY - b.top) / b.height * 2; let best = 0, bd = 9; data.forEach((d, i) => { const dd = Math.hypot(d[0] - x, d[1] - y); if (dd < bd) { bd = dd; best = i; } }); pick = best; draw(); });
    gen(); init(); draw();
  }

  /* ---------- 3. counting parameters ---------- */
  function params(el, u) {
    const PRE = [{ k: "paPre1", l: [2, 4, 1] }, { k: "paPre2", l: [784, 128, 64, 10] }, { k: "paPre3", l: [784, 1000, 1000, 1000, 10] }];
    let L = PRE[0].l.slice();
    el.innerHTML = `<h3>${rb(u.paTitle)}</h3><p class="help">${rb(u.paHelp)}</p>
      <div class="ml-bar">${PRE.map((p, i) => `<button type="button" class="chip pa-pre" data-i="${i}">${rb(u[p.k])}</button>`).join("")}</div>
      <div class="pa-layers"></div>
      <div class="ml-bar"><button type="button" class="btn pa-add">＋ ${rb(u.paAdd)}</button><button type="button" class="btn pa-del">− ${rb(u.paDel)}</button></div>
      <div class="readout pa-out" aria-live="polite"></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.paNote)}</p>`;
    const lay = el.querySelector(".pa-layers"), out = el.querySelector(".pa-out");
    const box = calcBox(el.querySelector(".calc-host"), u);
    function draw(rebuild) {
      if (rebuild) lay.innerHTML = L.map((n, i) => `<label class="pa-l"><span>${rb(i === 0 ? u.ntIn : i === L.length - 1 ? u.ntOut : fill(u.paMidN, { n: i }))}</span><input type="number" min="1" max="100000" value="${n}" data-i="${i}"></label>`).join(`<span class="pa-arrow">→</span>`);
      const rows = [];
      for (let i = 0; i + 1 < L.length; i++) rows.push({ a: L[i], b: L[i + 1], w: L[i] * L[i + 1], bias: L[i + 1] });
      const tot = rows.reduce((s, r) => s + r.w + r.bias, 0);
      out.innerHTML = `<span>${rb(u.paTotal)} <b>${num(tot)}</b></span>`;
      box.set([
        `<p class="cs-h">${rb(u.paStep1)}</p>` + rows.map(r => `<p class="mono">${num(r.a)} × ${num(r.b)} + ${num(r.bias)} = <b>${num(r.w + r.bias)}</b></p>`).join(""),
        `<p class="cs-h">${rb(u.paStep2)}</p><p class="mono">${rows.map(r => num(r.w + r.bias)).join(" + ")} = <b>${num(tot)}</b></p>`
      ]);
    }
    lay.addEventListener("input", e => { const i = +e.target.dataset.i; const v = Math.max(1, Math.min(100000, Math.round(+e.target.value || 1))); L[i] = v; draw(false); });
    el.querySelectorAll(".pa-pre").forEach(b => b.onclick = () => { L = PRE[+b.dataset.i].l.slice(); draw(true); });
    el.querySelector(".pa-add").onclick = () => { if (L.length < 8) { L.splice(L.length - 1, 0, 4); draw(true); } };
    el.querySelector(".pa-del").onclick = () => { if (L.length > 2) { L.splice(L.length - 2, 1); draw(true); } };
    draw(true);
  }

  return { neuron, net, params };
})();
