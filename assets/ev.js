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

  /* ---------- 0. why we need test data: a memoriser vs. an AI that learned the rule ---------- */
  function memo(el, u) {
    const r = rng(77), Q = [];
    while (Q.length < 20) { const a = 2 + Math.floor(r() * 8), b = 2 + Math.floor(r() * 8); if (!Q.some(q => q[0] === a && q[1] === b)) Q.push([a, b]); }
    const PR = Q.slice(0, 10), TE = Q.slice(10);
    let mode = "pr", cheat = false;
    el.innerHTML = `<h3>${rb(u.moTitle)}</h3><p class="help">${rb(u.moHelp)}</p>
      <div class="ml-bar"><button type="button" class="chip mo-m" data-m="pr" aria-pressed="true">📘 ${rb(u.moPr)}</button><button type="button" class="chip mo-m" data-m="te" aria-pressed="false">📝 ${rb(u.moTe)}</button>
        <label class="ml-chk"><input type="checkbox" class="mo-cheat"> 🙈 ${rb(u.moCheat)}</label></div>
      <div class="mo-grid"></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.moNote)}</p>`;
    const grid = el.querySelector(".mo-grid"), box = calcBox(el.querySelector(".calc-host"), u);
    function draw() {
      const qs = mode === "pr" ? PR : TE, known = cheat ? Q : PR;
      const memA = q => (known.some(k => k[0] === q[0] && k[1] === q[1]) ? q[0] * q[1] : null);
      const AIS = [{ e: "🤓", n: u.moMem, f: memA }, { e: "🧠", n: u.moRule, f: q => q[0] * q[1] }];
      const res = AIS.map(a => qs.map(q => { const v = a.f(q); return { v, ok: v === q[0] * q[1] }; }));
      grid.innerHTML = AIS.map((a, i) => { const ok = res[i].filter(x => x.ok).length; return `<div class="mo-ai"><div class="mo-h"><span class="em">${a.e}</span><b>${rb(a.n)}</b><span class="mo-sc">${ok} / ${qs.length}</span></div><div class="mo-qs">${qs.map((q, j) => `<span class="mo-q ${res[i][j].ok ? "ok" : "ng"}">${q[0]}×${q[1]} = <b>${res[i][j].v === null ? "？" : res[i][j].v}</b></span>`).join("")}</div></div>`; }).join("");
      box.set(AIS.map((a, i) => { const ok = res[i].filter(x => x.ok).length; return `<p class="cs-h">${a.e} ${rb(a.n)}</p><p class="mono">${ok} ÷ ${qs.length} = <b>${pct(ok, qs.length)}</b></p>`; }).concat([`<p>${rb(mode === "pr" ? u.moMsgPr : cheat ? u.moMsgCheat : u.moMsgTe)}</p>`]));
    }
    el.querySelectorAll(".mo-m").forEach(b => b.onclick = () => { mode = b.dataset.m; el.querySelectorAll(".mo-m").forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); });
    el.querySelector(".mo-cheat").onchange = e => { cheat = e.target.checked; draw(); };
    draw();
  }

  /* ---------- 1. accuracy is not enough: 100 mails sorted by the AI's score ---------- */
  function cm(el, u) {
    const N = 100;
    let rate = 10, th = 60, data = [], seed = 0;
    const gen = () => {
      const r = rng(11 + rate * 7 + seed * 101), ns = Math.round(N * rate / 100);
      data = [];
      for (let i = 0; i < N; i++) { const sp = i < ns; data.push({ sp, s: Math.max(0, Math.min(99, Math.round((sp ? 70 : 32) + gauss(r) * 14))) }); }
      data.sort((a, b) => a.s - b.s);
    };
    el.innerHTML = `<h3>${rb(u.cmTitle)}</h3><p class="help">${rb(u.cmHelp)}</p>
      <div class="ml-bar"><span>${rb(u.cmRate)}</span>${[30, 10, 2].map(v => `<button type="button" class="chip cm-rate" data-v="${v}" aria-pressed="${v === rate}">${v}%</button>`).join("")}<button type="button" class="btn cm-new">🎲 ${rb(u.cmNew)}</button></div>
      <div class="cm-key"><span><i class="k-no"></i>${rb(u.cmNo)}</span><span><i class="k-sp"></i>${rb(u.cmSp)}</span><span>🗑 ${rb(u.cmSaySp)}</span><span><i class="k-ng"></i>${rb(u.cmWrongKey)}</span></div>
      <div class="cm-grid" aria-live="polite"></div>
      <label class="ml-slide">${rb(u.cmTh)} <input type="range" min="0" max="101" step="1" value="${th}" class="cm-th"> <b class="cm-thv"></b></label>
      <div class="ml-bar"><button type="button" class="btn cm-lazy">😴 ${rb(u.cmLazy)}</button></div>
      <div class="cm-wrap"><div class="cm-mat"></div><div class="readout cm-out" aria-live="polite"></div></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.cmNote)}</p>`;
    const grid = el.querySelector(".cm-grid"), out = el.querySelector(".cm-out"), mat = el.querySelector(".cm-mat");
    const box = calcBox(el.querySelector(".calc-host"), u);
    function draw() {
      const judge = d => d.s >= th;
      const TP = data.filter(d => d.sp && judge(d)).length, FN = data.filter(d => d.sp && !judge(d)).length;
      const FP = data.filter(d => !d.sp && judge(d)).length, TN = data.filter(d => !d.sp && !judge(d)).length;
      grid.innerHTML = data.map(d => { const j = judge(d), ok = j === d.sp; return `<div class="cm-m ${d.sp ? "sp" : "no"} ${ok ? "" : "ng"}" title="${d.s}"><span>${d.s}</span>${j ? "<b>🗑</b>" : ""}</div>`; }).join("");
      el.querySelector(".cm-thv").innerHTML = th > 100 ? rb(u.cmAllNo) : th;
      const cell = (n, lab, ok) => `<div class="cm-c ${ok ? "ok" : "ng"}"><b>${n}</b><small>${rb(lab)}</small></div>`;
      mat.innerHTML = `<div></div><div class="cm-h">${rb(u.cmSaySp)}</div><div class="cm-h">${rb(u.cmSayNo)}</div>
        <div class="cm-h cm-r">${rb(u.cmIsSp)}</div>${cell(TP, u.cmTP, 1)}${cell(FN, u.cmFN, 0)}
        <div class="cm-h cm-r">${rb(u.cmIsNo)}</div>${cell(FP, u.cmFP, 0)}${cell(TN, u.cmTN, 1)}`;
      out.innerHTML = `<span>${rb(u.cmAcc)} <b>${pct(TP + TN, N)}</b></span><span>${rb(u.cmFN)} <b>${FN}</b> ${rb(u.cmUnit)}</span><span>${rb(u.cmFP)} <b>${FP}</b> ${rb(u.cmUnit)}</span>`;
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
    grid.addEventListener("click", e => { const c = e.target.closest(".cm-m"); if (c) setTh(+c.title); });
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
    const PX = 380, PY = 260, L = 34, T = 10, DMAX = 9;
    const truth = x => 40 + 30 * Math.sin(0.55 * x) + 2 * x;
    const sx = x => L + x / 10 * (PX - L - 10), sy = y => T + (1 - y / 100) * (PY - T - 28);
    let nTr = 10, mode = 1, seed = 28, tr = [], te = [], showTest = true, res = [], best = 3;
    const gen = () => {
      const r = rng(5 + seed * 31 + nTr);
      tr = [...Array(nTr)].map(() => { const x = 0.2 + r() * 9.6; return { x, y: Math.max(0, Math.min(100, truth(x) + gauss(r) * 8)) }; });
      const r2 = rng(99 + seed * 17); te = [...Array(20)].map(() => { const x = 0.2 + r2() * 9.6; return { x, y: Math.max(0, Math.min(100, truth(x) + gauss(r2) * 8)) }; });
      res = [];
      for (let d = 1; d <= DMAX; d++) {
        const w = lsq(tr.map(p => [...Array(d + 1)].map((_, j) => (p.x / 5 - 1) ** j)), tr.map(p => p.y));
        const f = x => w.reduce((s, c, j) => s + c * (x / 5 - 1) ** j, 0);
        const e = a => a.reduce((s, p) => s + (p.y - f(p.x)) ** 2, 0) / a.length;
        res[d] = { f, tr: e(tr), te: e(te) };
      }
      best = [2, 3, 4, 5].reduce((a, d) => (res[d].te < res[a].te ? d : a), 3);
    };
    const MODES = [{ k: "ovM1", e: "😪" }, { k: "ovM2", e: "😊" }, { k: "ovM3", e: "🤓" }];
    const degOf = m => [1, best, Math.min(DMAX, nTr - 1)][m];
    el.innerHTML = `<h3>${rb(u.ovTitle)}</h3><p class="help">${rb(u.ovHelp)}</p>
      <div class="ov-modes">${MODES.map((m, i) => `<button type="button" class="ov-mode" data-m="${i}" aria-pressed="${i === mode}"><span class="em">${m.e}</span><b>${rb(u[m.k])}</b><small></small></button>`).join("")}</div>
      <div class="ml-plot"><svg viewBox="0 0 ${PX} ${PY}" class="ml-svg ov-svg" role="img" aria-label="${esc(plain(u.ovTitle))}"></svg></div>
      <div class="ov-key"><span><i style="background:#2a7de1"></i>${rb(u.ovTr)}</span><span><i class="ring"></i>${rb(u.ovTe)}</span></div>
      <div class="ov-bars" aria-live="polite"></div>
      <div class="ml-bar"><span>${rb(u.ovN)}</span>${[10, 30].map(v => `<button type="button" class="chip ov-n" data-v="${v}" aria-pressed="${v === nTr}">${v}</button>`).join("")}
        <button type="button" class="btn ov-new">🎲 ${rb(u.ovNew)}</button><label class="ml-chk"><input type="checkbox" class="ov-te" checked> ${rb(u.ovShowTe)}</label></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.ovNote)}</p>`;
    const svg = el.querySelector(".ov-svg"), bars = el.querySelector(".ov-bars");
    const box = calcBox(el.querySelector(".calc-host"), u);
    const C_TR = "#2a7de1", C_TE = "#f08a00";
    function draw() {
      const deg = degOf(mode), R = res[deg];
      el.querySelectorAll(".ov-mode").forEach((b, i) => { b.setAttribute("aria-pressed", i === mode); b.querySelector("small").innerHTML = rb(fill(u.ovDegN, { n: degOf(i) })); });
      let h = `<defs><clipPath id="ovc"><rect x="${L}" y="${T}" width="${PX - L - 10}" height="${PY - T - 28}"/></clipPath></defs>`;
      h += `<rect x="${L}" y="${T}" width="${PX - L - 10}" height="${PY - T - 28}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
      for (let v = 0; v <= 100; v += 20) h += `<text x="${L - 4}" y="${sy(v) + 4}" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">${v}</text>`;
      for (let v = 0; v <= 10; v += 2) h += `<text x="${sx(v)}" y="${PY - 12}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".6">${v}</text>`;
      let pth = ""; for (let i = 0; i <= 300; i++) { const x = i / 30, y = Math.max(-500, Math.min(600, R.f(x))); pth += (i ? "L" : "M") + sx(x).toFixed(1) + " " + sy(y).toFixed(1); }
      h += `<path d="${pth}" fill="none" stroke="#e05a00" stroke-width="3" clip-path="url(#ovc)"/>`;
      if (showTest) te.forEach(p => { h += `<line x1="${sx(p.x)}" x2="${sx(p.x)}" y1="${sy(p.y)}" y2="${sy(Math.max(-50, Math.min(150, R.f(p.x))))}" stroke="${C_TE}" stroke-opacity=".6" stroke-dasharray="3 2" clip-path="url(#ovc)"/><circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="5" fill="none" stroke="${C_TE}" stroke-width="2.2"/>`; });
      tr.forEach(p => { h += `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="5" fill="${C_TR}"/>`; });
      svg.innerHTML = h;
      const mx = Math.max(...[0, 1, 2].map(m => Math.max(res[degOf(m)].tr, Math.min(res[degOf(m)].te, res[best].te * 4)))) * 1.05;
      const bar = (lab, v, c) => `<div class="bs-row"><span>${lab}</span><div class="bs-bar"><i style="width:${Math.min(100, v / mx * 100)}%;background:${c}"></i></div><b>${v > mx ? "▲ " : ""}${v > 9999 ? "9999+" : fmt(v)}</b></div>`;
      bars.innerHTML = `<p class="ov-verdict">${rb(u[["ovV1", "ovV2", "ovV3"][mode]])}</p>` + bar(`${rb(u.ovTr)} ${rb(u.ovErr)}`, R.tr, C_TR) + bar(`${rb(u.ovTe)} ${rb(u.ovErr)}`, R.te, C_TE);
      const nP = deg + 1, terms = ["w₀", "w₁·x", "w₂·x²", "w₃·x³", "w₄·x⁴", "w₅·x⁵", "w₆·x⁶", "w₇·x⁷", "w₈·x⁸", "w₉·x⁹"].slice(0, nP).join(" + ");
      const tab = a => `<div class="tr5 th"><span>x</span><span>y</span><span>ŷ</span><span>e = y − ŷ</span><span>e²</span></div>` +
        a.map(p => { const yh = R.f(p.x), e = p.y - yh; return `<div class="tr5"><span>${fmt(p.x)}</span><span>${fmt(p.y)}</span><span>${fmt(yh)}</span><span>${fmt(e)}</span><span>${fmt(e * e)}</span></div>`; }).join("") +
        `<div class="tr5 tot"><span>${rb(u.ovMean)}</span><span></span><span></span><span></span><span><b>${fmt(a.reduce((s, p) => s + (p.y - R.f(p.x)) ** 2, 0) / a.length)}</b></span></div>`;
      box.set([
        `<p class="cs-h">${rb(u.ovStep1)}</p><p class="mono">ŷ = ${terms}</p><p>${rb(fill(u.ovParams, { n: nP, k: tr.length }))}${nP >= tr.length ? " " + rb(u.ovMemo) : ""}</p>`,
        `<p class="cs-h">${rb(u.ovStep2)}</p>` + tab(tr),
        `<p class="cs-h">${rb(u.ovStep3)}</p>` + tab(te),
        `<p class="cs-h">${rb(u.ovStep4)}</p><p class="mono">${esc(plain(u.ovTe))} ${fmt(R.te)} − ${esc(plain(u.ovTr))} ${fmt(R.tr)} = <b>${fmt(R.te - R.tr)}</b></p>`
      ]);
    }
    el.querySelectorAll(".ov-mode").forEach(b => b.onclick = () => { mode = +b.dataset.m; draw(); });
    el.querySelectorAll(".ov-n").forEach(b => b.onclick = () => { nTr = +b.dataset.v; el.querySelectorAll(".ov-n").forEach(x => x.setAttribute("aria-pressed", x === b)); gen(); draw(); });
    el.querySelector(".ov-new").onclick = () => { seed++; gen(); draw(); };
    el.querySelector(".ov-te").onchange = e => { showTest = e.target.checked; draw(); };
    gen(); draw();
  }

  /* ---------- 3. biased data: the students build the training data, then test ---------- */
  function bias(el, u) {
    const W = 400, H = 300, CELL = 10, K = 3;
    const sxp = v => v / 10 * W, syp = v => H - v / 10 * H;   // weight and redness on a 0–10 scale
    const GR = [{ c: "#e0473c", e: "🍎", n: u.bsRed, lab: 0, cx: 6.6, cy: 7.8 }, { c: "#3fa34d", e: "🍏", n: u.bsGreen, lab: 0, cx: 6.3, cy: 1.8 }, { c: "#f2a516", e: "🍊", n: u.bsOr, lab: 1, cx: 3.4, cy: 4.6 }];
    const LAB = [{ c: "#e0473c", n: u.bsApple }, { c: "#f2a516", n: u.bsOrange }];
    const r = rng(2024), mk = (G, n) => [...Array(n)].map(() => ({ g: G, x: Math.max(0.2, Math.min(9.8, GR[G].cx + gauss(r) * 0.8)), y: Math.max(0.2, Math.min(9.8, GR[G].cy + gauss(r) * 0.8)) }));
    const base = [...mk(0, 10), ...mk(2, 10)], greens = mk(1, 6);
    const test = [...mk(0, 30), ...mk(1, 6), ...mk(2, 30)];
    let tr = base.slice(), put = 0, tested = false;
    el.innerHTML = `<h3>${rb(u.bsTitle)}</h3><p class="help">${rb(u.bsHelp)}</p>
      <div class="ml-bar"><span>${rb(u.bsPut)}</span>${GR.map((x, i) => `<button type="button" class="chip bs-put" data-g="${i}" aria-pressed="${i === put}">${x.e} ${rb(x.n)}</button>`).join("")}</div>
      <div class="ml-plot"><svg viewBox="0 0 ${W} ${H}" class="ml-svg" role="img" aria-label="${esc(plain(u.bsTitle))}"></svg><span class="ax ax-x">${rb(u.clX)} →</span><span class="ax ax-y">↑ ${rb(u.clY)}</span></div>
      <div class="ml-bar"><button type="button" class="btn primary bs-test">🧪 ${rb(u.bsRun)}</button><button type="button" class="btn bs-addg">＋🍏 ${rb(u.bsAddG)}</button><button type="button" class="btn bs-reset">↺ ${rb(u.bsReset)}</button><button type="button" class="btn bs-clear">🗑 ${rb(u.bsClear)}</button></div>
      <div class="ov-key"><span><i style="background:currentColor"></i>${rb(u.bsTrain)}</span><span><i class="ring" style="border-color:currentColor"></i>${rb(u.bsTest)}</span><span>✕ ${rb(u.bsWrong)}</span><span class="bs-count"></span></div>
      <div class="bs-bars" aria-live="polite"></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.bsNote)}</p>`;
    const svg = el.querySelector("svg"), bars = el.querySelector(".bs-bars");
    const box = calcBox(el.querySelector(".calc-host"), u);
    function draw() {
      const near = (x, y) => tr.map(p => ({ p, d: Math.hypot(p.x - x, p.y - y) })).sort((a, b) => a.d - b.d).slice(0, K);
      const pred = (x, y) => { const n = near(x, y), c = [0, 0]; n.forEach(o => c[GR[o.p.g].lab]++); return { lab: c[0] > c[1] ? 0 : 1, n }; };
      const ok3 = tr.length >= K && new Set(tr.map(p => GR[p.g].lab)).size === 2;
      let h = "";
      if (ok3) for (let y = 0; y < H; y += CELL) for (let x = 0; x < W; x += CELL) h += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" fill="${LAB[pred((x + CELL / 2) / W * 10, (H - y - CELL / 2) / H * 10).lab].c}" opacity=".15"/>`;
      h += `<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
      const rows = ok3 ? test.map(p => { const q = pred(p.x, p.y); return { p, q, ok: q.lab === GR[p.g].lab }; }) : [];
      if (tested && ok3) rows.forEach(o => { const X = sxp(o.p.x), Y = syp(o.p.y); h += `<circle cx="${X}" cy="${Y}" r="5" fill="none" stroke="${GR[o.p.g].c}" stroke-width="2"/>`; if (!o.ok) h += `<path d="M${X - 6} ${Y - 6}L${X + 6} ${Y + 6}M${X + 6} ${Y - 6}L${X - 6} ${Y + 6}" stroke="currentColor" stroke-width="2"/>`; });
      tr.forEach(p => { h += `<text x="${sxp(p.x)}" y="${syp(p.y) + 6}" font-size="17" text-anchor="middle">${GR[p.g].e}</text>`; });
      svg.innerHTML = h;
      el.querySelector(".bs-count").innerHTML = GR.map((x, i) => `${x.e}×${tr.filter(p => p.g === i).length}`).join("　");
      if (!tested || !ok3) { bars.innerHTML = `<p class="help">${rb(ok3 ? u.bsPress : u.bsNeed)}</p>`; box.set([`<p>${rb(ok3 ? u.bsPress : u.bsNeed)}</p>`]); return; }
      const st = GR.map((x, i) => { const a = rows.filter(o => o.p.g === i); return { x, ok: a.filter(o => o.ok).length, n: a.length }; });
      const okAll = rows.filter(o => o.ok).length;
      const bar = (lab, ok, n, c) => `<div class="bs-row"><span>${lab}</span><div class="bs-bar"><i style="width:${ok / n * 100}%;background:${c}"></i></div><b>${pct(ok, n)}</b><small>${ok}/${n}</small></div>`;
      bars.innerHTML = st.map(s => bar(`${s.x.e} ${rb(s.x.n)}`, s.ok, s.n, s.x.c)).join("") + bar(`<b>${rb(u.bsAll)}</b>`, okAll, rows.length, "var(--ink)");
      const nm = i => esc(plain(LAB[i].n));
      box.set([
        `<p class="cs-h">${rb(u.bsStep1)}</p>` + rows.filter(o => o.p.g === 1).map((o, i) => `<p class="mono">🍏${i + 1}: ${o.q.n.map(m => GR[m.p.g].e + " " + fmt(m.d, 2)).join(", ")} → ${nm(o.q.lab)} ${o.ok ? "✓" : "✗"}</p>`).join(""),
        `<p class="cs-h">${rb(u.bsStep2)}</p>` + st.map(s => `<p class="mono">${s.x.e} ${s.ok} ÷ ${s.n} = <b>${pct(s.ok, s.n)}</b></p>`).join(""),
        `<p class="cs-h">${rb(u.bsStep3)}</p><p class="mono">(${st.map(s => s.ok).join(" + ")}) ÷ ${rows.length} = <b>${pct(okAll, rows.length)}</b></p><p>${rb(u.bsHide)}</p>`
      ]);
    }
    svg.addEventListener("click", e => {
      const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 10, y = 10 - (e.clientY - b.top) / b.height * 10;
      const i = tr.findIndex(p => Math.hypot(p.x - x, p.y - y) < 0.3);
      if (i >= 0) tr.splice(i, 1); else tr.push({ g: put, x, y });
      draw();
    });
    el.querySelectorAll(".bs-put").forEach(b => b.onclick = () => { put = +b.dataset.g; el.querySelectorAll(".bs-put").forEach(x => x.setAttribute("aria-pressed", x === b)); });
    el.querySelector(".bs-test").onclick = () => { tested = true; draw(); };
    el.querySelector(".bs-addg").onclick = () => { greens.forEach(p => { if (!tr.includes(p)) tr.push(p); }); draw(); };
    el.querySelector(".bs-reset").onclick = () => { tr = base.slice(); tested = false; draw(); };
    el.querySelector(".bs-clear").onclick = () => { tr = []; tested = false; draw(); };
    draw();
  }

  return { memo, cm, over, bias };
})();
