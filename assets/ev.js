/* ev.js — lesson 9 tools: evaluation, overfitting and biased data.
 * Each tool has a picture and "🧮 show the calculation" (ML.calcBox from ml.js) with the real numbers put in.
 *   cm    : a spam filter's score and a threshold → the 4 boxes (confusion matrix) → accuracy, precision, recall
 *   over  : fit curves of degree 1–9 to practice data → error on practice data vs. error on test data
 *   bias  : k nearest neighbours (k = 3) trained with few or no green apples → accuracy for each group */
window.EV = (function () {
  const { rb, esc, fill, plain } = window.AI;
  const { calcBox, fmt, rng, gauss } = window.ML;
  const pct = (a, b) => (b ? (a / b * 100).toFixed(1) + "%" : "—");
  const at = (svg, e, W) => { const b = svg.getBoundingClientRect(); return (e.clientX - b.left) / b.width * W; };

  /* ---------- 1. accuracy is not enough: the confusion matrix ---------- */
  function cm(el, u) {
    const W = 640, N = 200, BIN = 5, BW = W / (100 / BIN);
    const C_NO = "#5b84b1", C_SP = "#e0473c";
    let rate = 10, th = 60, data = [], seed = 0;
    const gen = () => {
      const r = rng(11 + rate * 7 + seed * 101), ns = Math.round(N * rate / 100);
      data = [];
      for (let i = 0; i < N; i++) {
        const sp = i < ns, s = Math.round((sp ? 68 : 32) + gauss(r) * 14);
        data.push({ sp, s: Math.max(0, Math.min(99, s)) });
      }
    };
    el.innerHTML = `<h3>${rb(u.cmTitle)}</h3><p class="help">${rb(u.cmHelp)}</p>
      <div class="ml-bar"><span>${rb(u.cmRate)}</span>${[50, 10, 2].map(v => `<button type="button" class="chip cm-rate" data-v="${v}" aria-pressed="${v === rate}">${v}%</button>`).join("")}<button type="button" class="btn cm-new">🎲 ${rb(u.cmNew)}</button></div>
      <div class="ml-plot"><svg viewBox="0 0 ${W} 250" class="ml-svg" role="img" aria-label="${esc(plain(u.cmTitle))}"></svg></div>
      <label class="ml-slide">${rb(u.cmTh)} <input type="range" min="0" max="101" step="1" value="${th}" class="cm-th"> <b class="cm-thv"></b></label>
      <div class="ml-bar"><button type="button" class="btn cm-lazy">😴 ${rb(u.cmLazy)}</button></div>
      <div class="cm-wrap"><div class="cm-mat"></div><div class="readout cm-out" aria-live="polite"></div></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.cmNote)}</p>`;
    const svg = el.querySelector("svg"), out = el.querySelector(".cm-out"), mat = el.querySelector(".cm-mat");
    const box = calcBox(el.querySelector(".calc-host"), u);
    function draw() {
      const judge = d => d.s >= th;
      const TP = data.filter(d => d.sp && judge(d)).length, FN = data.filter(d => d.sp && !judge(d)).length;
      const FP = data.filter(d => !d.sp && judge(d)).length, TN = data.filter(d => !d.sp && !judge(d)).length;
      // picture: ordinary mails stacked upward, spam stacked downward, one small box per mail
      const bins = [...Array(100 / BIN)].map(() => ({ n: [], s: [] }));
      data.forEach(d => bins[Math.floor(d.s / BIN)][d.sp ? "s" : "n"].push(d));
      const mn = Math.max(1, ...bins.map(b => b.n.length)), ms = Math.max(1, ...bins.map(b => b.s.length));
      const sz = Math.min(12, 190 / (mn + ms)), MID = 24 + mn * sz, H = MID + ms * sz + 30, tx = Math.min(W, th / 100 * W);
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      let h = `<rect x="${tx}" y="0" width="${W - tx}" height="${H - 22}" fill="${C_SP}" opacity=".09"/>`;
      h += `<text x="${Math.max(tx + 4, 4)}" y="13" font-size="12" fill="${C_SP}" font-weight="700">${th <= 100 ? esc(plain(u.cmSaySp)) + " →" : ""}</text>`;
      h += `<text x="${tx - 4}" y="13" font-size="12" text-anchor="end" fill="currentColor" opacity=".6" font-weight="700">${tx > 60 ? "← " + esc(plain(u.cmSayNo)) : ""}</text>`;
      bins.forEach((b, i) => {
        b.n.forEach((d, j) => { const bad = judge(d); h += `<rect x="${i * BW + 2}" y="${MID - (j + 1) * sz}" width="${BW - 4}" height="${Math.max(1, sz - 1)}" fill="${C_NO}" ${bad ? `stroke="currentColor" stroke-width="1.5" opacity=".95"` : `opacity=".75"`}/>`; });
        b.s.forEach((d, j) => { const bad = !judge(d); h += `<rect x="${i * BW + 2}" y="${MID + 2 + j * sz}" width="${BW - 4}" height="${Math.max(1, sz - 1)}" fill="${C_SP}" ${bad ? `stroke="currentColor" stroke-width="1.5" opacity=".95"` : `opacity=".75"`}/>`; });
      });
      h += `<line x1="0" x2="${W}" y1="${MID + 1}" y2="${MID + 1}" stroke="currentColor" stroke-opacity=".4"/>`;
      h += `<text x="${W - 4}" y="${MID - 6}" font-size="12" text-anchor="end" fill="${C_NO}" font-weight="700">↑ ${esc(plain(u.cmNo))}</text><text x="4" y="${MID + 16}" font-size="12" fill="${C_SP}" font-weight="700">↓ ${esc(plain(u.cmSp))}</text>`;
      for (let v = 0; v <= 100; v += 20) h += `<text x="${Math.min(W - 10, Math.max(8, v / 100 * W))}" y="${H - 8}" font-size="12" text-anchor="middle" fill="currentColor" opacity=".6">${v}</text>`;
      if (th <= 100) h += `<line x1="${tx}" x2="${tx}" y1="0" y2="${H - 22}" stroke="currentColor" stroke-width="2" stroke-dasharray="5 3"/>`;
      svg.innerHTML = h;
      el.querySelector(".cm-thv").innerHTML = th > 100 ? rb(u.cmAllNo) : th;
      const cell = (n, lab, ok) => `<div class="cm-c ${ok ? "ok" : "ng"}"><b>${n}</b><small>${rb(lab)}</small></div>`;
      mat.innerHTML = `<div></div><div class="cm-h">${rb(u.cmSaySp)}</div><div class="cm-h">${rb(u.cmSayNo)}</div>
        <div class="cm-h cm-r">${rb(u.cmIsSp)}</div>${cell(TP, u.cmTP, 1)}${cell(FN, u.cmFN, 0)}
        <div class="cm-h cm-r">${rb(u.cmIsNo)}</div>${cell(FP, u.cmFP, 0)}${cell(TN, u.cmTN, 1)}`;
      out.innerHTML = `<span>${rb(u.cmAcc)} <b>${pct(TP + TN, N)}</b></span><span>${rb(u.cmPre)} <b>${pct(TP, TP + FP)}</b></span><span>${rb(u.cmRec)} <b>${pct(TP, TP + FN)}</b></span>`;
      const m = s => `<p class="mono">${s}</p>`;
      box.set([
        `<p class="cs-h">${rb(u.cmStep1)}</p>` + m(`${esc(plain(u.cmTP))} = ${TP}　${esc(plain(u.cmFN))} = ${FN}`) + m(`${esc(plain(u.cmFP))} = ${FP}　${esc(plain(u.cmTN))} = ${TN}`) + m(`${TP} + ${FN} + ${FP} + ${TN} = <b>${N}</b>`),
        `<p class="cs-h">${rb(u.cmStep2)}</p>` + m(`(${TP} + ${TN}) ÷ ${N} = <b>${pct(TP + TN, N)}</b>`),
        `<p class="cs-h">${rb(u.cmStep3)}</p>` + (TP + FP ? m(`${TP} ÷ (${TP} + ${FP}) = <b>${pct(TP, TP + FP)}</b>`) : `<p>${rb(u.cmZeroP)}</p>`),
        `<p class="cs-h">${rb(u.cmStep4)}</p>` + (TP + FN ? m(`${TP} ÷ (${TP} + ${FN}) = <b>${pct(TP, TP + FN)}</b>`) : `<p>${rb(u.cmZeroR)}</p>`)
      ]);
    }
    const setTh = v => { th = v; el.querySelector(".cm-th").value = v; draw(); };
    el.querySelector(".cm-th").addEventListener("input", e => { th = +e.target.value; draw(); });
    el.querySelector(".cm-lazy").onclick = () => setTh(101);
    el.querySelectorAll(".cm-rate").forEach(b => b.onclick = () => { rate = +b.dataset.v; el.querySelectorAll(".cm-rate").forEach(x => x.setAttribute("aria-pressed", x === b)); gen(); draw(); });
    el.querySelector(".cm-new").onclick = () => { seed++; gen(); draw(); };
    let drag = false;
    const mv = e => { if (!drag) return; setTh(Math.max(0, Math.min(100, Math.round(at(svg, e, W) / W * 100)))); };
    svg.addEventListener("pointerdown", e => { drag = true; svg.setPointerCapture(e.pointerId); mv(e); });
    svg.addEventListener("pointermove", mv);
    svg.addEventListener("pointerup", () => { drag = false; });
    gen(); draw();
  }

  /* ---------- 2. overfitting: memorising the practice data ---------- */
  function lsq(A, b) {   // least squares by Householder QR (stable even when the curve passes every point)
    const m = A.length, n = A[0].length; A = A.map(r => r.slice()); b = b.slice();
    for (let k = 0; k < n; k++) {
      let s = 0; for (let i = k; i < m; i++) s += A[i][k] * A[i][k]; s = Math.sqrt(s); if (!s) continue;
      const a = A[k][k] > 0 ? -s : s, v = A.map((r, i) => (i < k ? 0 : r[k])); v[k] -= a;
      let vv = 0; for (let i = k; i < m; i++) vv += v[i] * v[i]; if (!vv) continue;
      for (let j = k; j < n; j++) { let d = 0; for (let i = k; i < m; i++) d += v[i] * A[i][j]; d = 2 * d / vv; for (let i = k; i < m; i++) A[i][j] -= d * v[i]; }
      let d = 0; for (let i = k; i < m; i++) d += v[i] * b[i]; d = 2 * d / vv; for (let i = k; i < m; i++) b[i] -= d * v[i];
    }
    const w = new Array(n).fill(0);
    for (let k = n - 1; k >= 0; k--) { let s = b[k]; for (let j = k + 1; j < n; j++) s -= A[k][j] * w[j]; w[k] = Math.abs(A[k][k]) < 1e-10 ? 0 : s / A[k][k]; }
    return w;
  }
  function over(el, u) {
    const PX = 380, PY = 260, L = 34, T = 10, EX = 300, DMAX = 9;
    const truth = x => 40 + 30 * Math.sin(0.55 * x) + 2 * x;
    const sx = x => L + x / 10 * (PX - L - 10), sy = y => T + (1 - y / 100) * (PY - T - 28);
    let nTr = 10, deg = 3, seed = 0, tr = [], te = [], showTest = true, res = [];
    const gen = () => {
      const r = rng(5 + seed * 31 + nTr);
      const mk = n => [...Array(n)].map(() => { const x = 0.2 + r() * 9.6; return { x, y: Math.max(0, Math.min(100, truth(x) + gauss(r) * 8)) }; });
      tr = mk(nTr); const r2 = rng(99 + seed * 17); te = [...Array(20)].map(() => { const x = 0.2 + r2() * 9.6; return { x, y: Math.max(0, Math.min(100, truth(x) + gauss(r2) * 8)) }; });
      res = [];
      for (let d = 1; d <= DMAX; d++) {
        const w = lsq(tr.map(p => [...Array(d + 1)].map((_, j) => (p.x / 5 - 1) ** j)), tr.map(p => p.y));
        const f = x => w.reduce((s, c, j) => s + c * (x / 5 - 1) ** j, 0);
        const e = a => a.reduce((s, p) => s + (p.y - f(p.x)) ** 2, 0) / a.length;
        res[d] = { f, tr: e(tr), te: e(te) };
      }
    };
    el.innerHTML = `<h3>${rb(u.ovTitle)}</h3><p class="help">${rb(u.ovHelp)}</p>
      <div class="ft-grid ov-grid"><div class="ml-plot"><svg viewBox="0 0 ${PX} ${PY}" class="ml-svg ov-svg" role="img" aria-label="${esc(plain(u.ovTitle))}"></svg></div>
      <figure class="ov-fig"><figcaption>${rb(u.ovChart)}</figcaption><svg viewBox="0 0 ${EX} ${PY}" class="ft-val ov-err"></svg></figure></div>
      <label class="ml-slide">${rb(u.ovDeg)} <input type="range" min="1" max="${DMAX}" step="1" value="${deg}" class="ov-d"> <b class="ov-dv"></b></label>
      <div class="ml-bar"><span>${rb(u.ovN)}</span>${[10, 30].map(v => `<button type="button" class="chip ov-n" data-v="${v}" aria-pressed="${v === nTr}">${v}</button>`).join("")}
        <button type="button" class="btn ov-new">🎲 ${rb(u.ovNew)}</button><label class="ml-chk"><input type="checkbox" class="ov-te" checked> ${rb(u.ovShowTe)}</label></div>
      <div class="ov-key"><span><i style="background:#2a7de1"></i>${rb(u.ovTr)}</span><span><i class="ring"></i>${rb(u.ovTe)}</span></div>
      <div class="readout rg-out ov-out" aria-live="polite"></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.ovNote)}</p>`;
    const svg = el.querySelector(".ov-svg"), es = el.querySelector(".ov-err"), out = el.querySelector(".ov-out");
    const box = calcBox(el.querySelector(".calc-host"), u);
    const C_TR = "#2a7de1", C_TE = "#f08a00";
    function draw() {
      const R = res[deg];
      let h = `<defs><clipPath id="ovc"><rect x="${L}" y="${T}" width="${PX - L - 10}" height="${PY - T - 28}"/></clipPath></defs>`;
      h += `<rect x="${L}" y="${T}" width="${PX - L - 10}" height="${PY - T - 28}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
      for (let v = 0; v <= 100; v += 20) h += `<text x="${L - 4}" y="${sy(v) + 4}" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">${v}</text>`;
      for (let v = 0; v <= 10; v += 2) h += `<text x="${sx(v)}" y="${PY - 12}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".6">${v}</text>`;
      let pth = ""; for (let i = 0; i <= 300; i++) { const x = i / 30, y = Math.max(-500, Math.min(600, R.f(x))); pth += (i ? "L" : "M") + sx(x).toFixed(1) + " " + sy(y).toFixed(1); }
      h += `<path d="${pth}" fill="none" stroke="#e05a00" stroke-width="3" clip-path="url(#ovc)"/>`;
      if (showTest) te.forEach(p => { h += `<line x1="${sx(p.x)}" x2="${sx(p.x)}" y1="${sy(p.y)}" y2="${sy(Math.max(-50, Math.min(150, R.f(p.x))))}" stroke="${C_TE}" stroke-opacity=".5" stroke-dasharray="3 2" clip-path="url(#ovc)"/><circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="5" fill="none" stroke="${C_TE}" stroke-width="2.2"/>`; });
      tr.forEach(p => { h += `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="5" fill="${C_TR}"/>`; });
      svg.innerHTML = h;
      // error chart: practice vs test for every degree
      const best = [...Array(DMAX)].map((_, i) => i + 1).reduce((a, d) => (res[d].te < res[a].te ? d : a), 1);
      const ymax = Math.max(res[1].tr, res[1].te, res[best].te * 3) * 1.15;
      const ex = d => 34 + (d - 1) / (DMAX - 1) * (EX - 48), ey = v => T + (1 - Math.min(v, ymax) / ymax) * (PY - T - 28);
      let g = `<rect x="34" y="${T}" width="${EX - 48}" height="${PY - T - 28}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
      g += `<rect x="${ex(deg) - 9}" y="${T}" width="18" height="${PY - T - 28}" fill="currentColor" opacity=".08"/>`;
      for (let d = 1; d <= DMAX; d++) g += `<text x="${ex(d)}" y="${PY - 12}" font-size="10" text-anchor="middle" fill="currentColor" opacity="${d === deg ? 1 : .6}" font-weight="${d === deg ? 700 : 400}">${d}</text>`;
      const line = (k, c, dash) => { let p = ""; for (let d = 1; d <= DMAX; d++) p += (d > 1 ? "L" : "M") + ex(d) + " " + ey(res[d][k]); let s = `<path d="${p}" fill="none" stroke="${c}" stroke-width="2.5" ${dash ? 'stroke-dasharray="6 3"' : ""}/>`; for (let d = 1; d <= DMAX; d++) s += res[d][k] > ymax ? `<text x="${ex(d)}" y="${T + 11}" font-size="11" text-anchor="middle" fill="${c}">▲</text>` : `<circle cx="${ex(d)}" cy="${ey(res[d][k])}" r="${d === deg ? 5 : 3}" fill="${c}"/>`; return s; };
      g += line("tr", C_TR) + line("te", C_TE, 1);
      g += `<text x="${EX - 16}" y="${PY - 0}" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">${esc(plain(u.ovDegShort))} →</text>`;
      es.innerHTML = g;
      el.querySelector(".ov-dv").textContent = deg;
      const verdict = deg === best ? u.ovGood : (deg > best && R.te > res[best].te * 1.3 ? u.ovOver : (deg < best && R.te > res[best].te * 1.3 ? u.ovUnder : u.ovOk));
      out.innerHTML = `<span>${rb(u.ovTr)}: ${rb(u.ovErr)} <b style="color:${C_TR}">${fmt(R.tr)}</b></span><span>${rb(u.ovTe)}: ${rb(u.ovErr)} <b style="color:${C_TE}">${fmt(R.te)}</b></span><span>→ ${rb(verdict)}</span>`;
      // calculation
      const nP = deg + 1, terms = ["w₀", "w₁·x", "w₂·x²", "w₃·x³", "w₄·x⁴", "w₅·x⁵", "w₆·x⁶", "w₇·x⁷", "w₈·x⁸", "w₉·x⁹"].slice(0, nP).join(" + ");
      const tab = a => `<div class="tr5 th"><span>x</span><span>y</span><span>ŷ</span><span>e = y − ŷ</span><span>e²</span></div>` +
        a.map(p => { const yh = R.f(p.x), e = p.y - yh; return `<div class="tr5"><span>${fmt(p.x)}</span><span>${fmt(p.y)}</span><span>${fmt(yh)}</span><span>${fmt(e)}</span><span>${fmt(e * e)}</span></div>`; }).join("") +
        `<div class="tr5 tot"><span>${rb(u.ovMean)}</span><span></span><span></span><span></span><span><b>${fmt(a.reduce((s, p) => s + (p.y - R.f(p.x)) ** 2, 0) / a.length)}</b></span></div>`;
      const sumE = a => a.map(p => fmt((p.y - R.f(p.x)) ** 2)).join(" + ");
      box.set([
        `<p class="cs-h">${rb(u.ovStep1)}</p><p class="mono">ŷ = ${terms}</p><p>${rb(fill(u.ovParams, { n: nP, k: tr.length }))}${nP >= tr.length ? " " + rb(u.ovMemo) : ""}</p>`,
        `<p class="cs-h">${rb(u.ovStep2)}</p>` + tab(tr) + (tr.length <= 10 ? `<p class="mono">(${sumE(tr)}) ÷ ${tr.length} = <b>${fmt(R.tr)}</b></p>` : ""),
        `<p class="cs-h">${rb(u.ovStep3)}</p>` + tab(te),
        `<p class="cs-h">${rb(u.ovStep4)}</p><p class="mono">${esc(plain(u.ovTe))} ${fmt(R.te)} − ${esc(plain(u.ovTr))} ${fmt(R.tr)} = <b>${fmt(R.te - R.tr)}</b></p><p>${rb(fill(u.ovBest, { n: best }))}</p>`
      ]);
    }
    el.querySelector(".ov-d").addEventListener("input", e => { deg = +e.target.value; draw(); });
    el.querySelectorAll(".ov-n").forEach(b => b.onclick = () => { nTr = +b.dataset.v; el.querySelectorAll(".ov-n").forEach(x => x.setAttribute("aria-pressed", x === b)); gen(); draw(); });
    el.querySelector(".ov-new").onclick = () => { seed++; gen(); draw(); };
    el.querySelector(".ov-te").onchange = e => { showTest = e.target.checked; draw(); };
    gen(); draw();
  }

  /* ---------- 3. biased data: few green apples in the training data ---------- */
  function bias(el, u) {
    const W = 400, H = 300, CELL = 10, K = 3, MAXG = 15;
    const sxp = v => v / 10 * W, syp = v => H - v / 10 * H;   // features on a 0–10 scale
    const GR = [{ k: "red", c: "#e0473c", e: "🍎", n: u.bsRed, lab: 0, cx: 6.6, cy: 7.8 }, { k: "green", c: "#3fa34d", e: "🍏", n: u.bsGreen, lab: 0, cx: 6.3, cy: 1.8 }, { k: "or", c: "#f2a516", e: "🍊", n: u.bsOr, lab: 1, cx: 3.4, cy: 4.6 }];
    const LAB = [{ c: "#e0473c", n: u.bsApple }, { c: "#f2a516", n: u.bsOrange }];
    let g = 0, showTest = true;
    const r = rng(2024), mk = (G, n) => [...Array(n)].map(() => ({ g: G, x: Math.max(0.2, Math.min(9.8, GR[G].cx + gauss(r) * 0.8)), y: Math.max(0.2, Math.min(9.8, GR[G].cy + gauss(r) * 0.8)) }));
    const trRed = mk(0, 15), trOr = mk(2, 15), trGreen = mk(1, MAXG);
    const test = [...mk(0, 30), ...mk(1, 6), ...mk(2, 30)];
    el.innerHTML = `<h3>${rb(u.bsTitle)}</h3><p class="help">${rb(u.bsHelp)}</p>
      <div class="ml-plot"><svg viewBox="0 0 ${W} ${H}" class="ml-svg" role="img" aria-label="${esc(plain(u.bsTitle))}"></svg><span class="ax ax-x">${rb(u.clX)} →</span><span class="ax ax-y">↑ ${rb(u.clY)}</span></div>
      <div class="ov-key">${GR.map(x => `<span>${x.e} ${rb(x.n)}</span>`).join("")}<span><i style="background:currentColor"></i>${rb(u.bsTrain)}</span><span><i class="ring"></i>${rb(u.bsTest)}</span><span>✕ ${rb(u.bsWrong)}</span></div>
      <label class="ml-slide">${rb(u.bsG)} <input type="range" min="0" max="${MAXG}" step="1" value="${g}" class="bs-g"> <b class="bs-gv"></b></label>
      <div class="ml-bar"><label class="ml-chk"><input type="checkbox" class="bs-te" checked> ${rb(u.bsShowTe)}</label></div>
      <div class="bs-bars" aria-live="polite"></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.bsNote)}</p>`;
    const svg = el.querySelector("svg"), bars = el.querySelector(".bs-bars");
    const box = calcBox(el.querySelector(".calc-host"), u);
    function draw() {
      const tr = [...trRed, ...trOr, ...trGreen.slice(0, g)];
      const near = (x, y) => tr.map(p => ({ p, d: Math.hypot(p.x - x, p.y - y) })).sort((a, b) => a.d - b.d).slice(0, K);
      const pred = (x, y) => { const n = near(x, y), c = [0, 0]; n.forEach(o => c[GR[o.p.g].lab]++); return { lab: c[0] > c[1] ? 0 : 1, n }; };
      let h = "";
      for (let y = 0; y < H; y += CELL) for (let x = 0; x < W; x += CELL) h += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" fill="${LAB[pred((x + CELL / 2) / W * 10, (H - y - CELL / 2) / H * 10).lab].c}" opacity=".15"/>`;
      h += `<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
      const rows = test.map(p => { const q = pred(p.x, p.y); return { p, q, ok: q.lab === GR[p.g].lab }; });
      if (showTest) rows.forEach(o => { const X = sxp(o.p.x), Y = syp(o.p.y); h += `<circle cx="${X}" cy="${Y}" r="5" fill="none" stroke="${GR[o.p.g].c}" stroke-width="2"/>`; if (!o.ok) h += `<path d="M${X - 6} ${Y - 6}L${X + 6} ${Y + 6}M${X + 6} ${Y - 6}L${X - 6} ${Y + 6}" stroke="currentColor" stroke-width="2"/>`; });
      tr.forEach(p => { h += `<circle cx="${sxp(p.x)}" cy="${syp(p.y)}" r="5.5" fill="${GR[p.g].c}" stroke="#fff" stroke-width="1"/>`; });
      svg.innerHTML = h;
      el.querySelector(".bs-gv").innerHTML = rb(fill(u.bsGN, { n: g }));
      const st = GR.map((x, i) => { const a = rows.filter(o => o.p.g === i); return { x, ok: a.filter(o => o.ok).length, n: a.length }; });
      const okAll = rows.filter(o => o.ok).length;
      const bar = (lab, ok, n, c) => `<div class="bs-row"><span>${lab}</span><div class="bs-bar"><i style="width:${ok / n * 100}%;background:${c}"></i></div><b>${pct(ok, n)}</b><small>${ok}/${n}</small></div>`;
      bars.innerHTML = st.map(s => bar(`${s.x.e} ${rb(s.x.n)}`, s.ok, s.n, s.x.c)).join("") + bar(`<b>${rb(u.bsAll)}</b>`, okAll, rows.length, "var(--ink)");
      const nm = i => esc(plain(LAB[i].n));
      const greens = rows.filter(o => o.p.g === 1);
      box.set([
        `<p class="cs-h">${rb(u.bsStep1)}</p>` + greens.map((o, i) => `<p class="mono">🍏${i + 1}: ${o.q.n.map(m => GR[m.p.g].e + " " + fmt(m.d, 2)).join(", ")} → ${nm(o.q.lab)} ${o.ok ? "✓" : "✗"}</p>`).join(""),
        `<p class="cs-h">${rb(u.bsStep2)}</p>` + st.map(s => `<p class="mono">${s.x.e} ${s.ok} ÷ ${s.n} = <b>${pct(s.ok, s.n)}</b></p>`).join(""),
        `<p class="cs-h">${rb(u.bsStep3)}</p><p class="mono">(${st.map(s => s.ok).join(" + ")}) ÷ ${rows.length} = <b>${pct(okAll, rows.length)}</b></p><p>${rb(u.bsHide)}</p>`
      ]);
    }
    el.querySelector(".bs-g").addEventListener("input", e => { g = +e.target.value; draw(); });
    el.querySelector(".bs-te").onchange = e => { showTest = e.target.checked; draw(); };
    draw();
  }

  return { cm, over, bias };
})();
