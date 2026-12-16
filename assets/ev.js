/* ev.js — lesson 9 tools: evaluation, overfitting and biased data.
 * Each tool has a picture and "🧮 show the calculation" (ML.calcBox from ml.js) with the real numbers put in.
 *   memo  : a memoriser vs. an AI that learned the rule, tested on practice questions and on new questions
 *   cm    : a spam filter's score and a threshold → the 4 boxes (confusion matrix) → accuracy, precision, recall
 *   fish  : a fishing net in a pond → recall (fish caught ÷ all fish) and precision (fish ÷ everything in the net)
 *   drill : a new word problem every time (spam, illness test, factory check) → the 4 boxes → the asked number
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

  /* ---------- 3. precision and recall with a fishing net ---------- */
  function fish(el, u) {
    const W = 400, H = 260, NF = 12, NT = 18, MINR = 15, MAXR = 230;
    let seed = 0, items = [], cx = 200, cy = 130, R = 70, drag = false;
    const gen = () => {
      const r = rng(41 + seed * 29); items = [];
      const fx = 130 + r() * 140, fy = 95 + r() * 70;            // the fish swim together around one spot
      const free = (x, y) => items.every(p => Math.hypot(p.x - x, p.y - y) > 24);
      for (let g = 0; items.length < NF && g < 4000; g++) { const x = fx + gauss(r) * 62, y = fy + gauss(r) * 46; if (x > 16 && x < W - 16 && y > 16 && y < H - 16 && free(x, y)) items.push({ f: 1, x, y }); }
      for (let g = 0; items.length < NF + NT && g < 8000; g++) { const x = 16 + r() * (W - 32), y = 16 + r() * (H - 32); if (free(x, y)) items.push({ f: 0, x, y }); }
      cx = fx; cy = fy; R = 70;
    };
    el.innerHTML = `<h3>${rb(u.fiTitle)}</h3><p class="help">${rb(u.fiHelp)}</p>
      <div class="ml-plot fi-plot"><svg viewBox="0 0 ${W} ${H}" class="ml-svg" role="img" aria-label="${esc(plain(u.fiTitle))}"></svg></div>
      <div class="fi-key"><span><i class="k-tp"></i>${rb(u.fiTP)}</span><span><i class="k-fn"></i>${rb(u.fiFN)}</span><span><i class="k-fp"></i>${rb(u.fiFP)}</span></div>
      <label class="ml-slide">${rb(u.fiSize)} <input type="range" min="${MINR}" max="${MAXR}" step="1" class="fi-r"></label>
      <div class="ml-bar"><button type="button" class="btn fi-big">🕸️ ${rb(u.fiBig)}</button><button type="button" class="btn fi-small">🎯 ${rb(u.fiSmall)}</button><button type="button" class="btn fi-new">🎲 ${rb(u.fiNew)}</button></div>
      <div class="readout fi-out" aria-live="polite"></div>
      <div class="calc-host"></div>
      <p class="note">${rb(u.fiNote)}</p>`;
    const svg = el.querySelector("svg"), out = el.querySelector(".fi-out"), slider = el.querySelector(".fi-r");
    const box = calcBox(el.querySelector(".calc-host"), u);
    function draw() {
      const inN = p => Math.hypot(p.x - cx, p.y - cy) <= R;
      const TP = items.filter(p => p.f && inN(p)).length, FN = items.filter(p => p.f && !inN(p)).length;
      const FP = items.filter(p => !p.f && inN(p)).length, TN = items.filter(p => !p.f && !inN(p)).length;
      slider.value = R;
      let h = `<defs><pattern id="fimesh" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H12M0 0V12" stroke="#1d3c63" stroke-width="1.2" opacity=".35"/></pattern>
        <linearGradient id="fiwater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9e8f8"/><stop offset="1" stop-color="#86c6ea"/></linearGradient><clipPath id="ficlip"><rect x="0" y="0" width="${W}" height="${H}" rx="14"/></clipPath></defs>`;
      h += `<rect x="0" y="0" width="${W}" height="${H}" rx="14" fill="url(#fiwater)"/>`;
      h += `<g clip-path="url(#ficlip)"><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#fimesh)" stroke="#1d3c63" stroke-width="3" stroke-dasharray="7 5"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="#ffffff" opacity=".18"/></g>`;
      items.forEach(p => {
        const i = inN(p);
        if (i) h += `<circle cx="${p.x}" cy="${p.y}" r="14" fill="${p.f ? "#2fa36b" : "#d23a2f"}" opacity=".45"/>`;
        else if (p.f) h += `<circle cx="${p.x}" cy="${p.y}" r="14" fill="none" stroke="#e07000" stroke-width="2.5" stroke-dasharray="4 3"/>`;
        h += `<text x="${p.x}" y="${p.y + 7}" font-size="20" text-anchor="middle" opacity="${!p.f && !i ? .5 : 1}">${p.f ? "🐟" : "🥫"}</text>`;
      });
      svg.innerHTML = h;
      out.innerHTML = `<span>${rb(u.cmRec)} <b>${pct(TP, TP + FN)}</b> <small>${TP} / ${TP + FN}</small></span><span>${rb(u.cmPre)} <b>${pct(TP, TP + FP)}</b> <small>${TP} / ${TP + FP}</small></span>`;
      const m = s => `<p class="mono">${s}</p>`;
      box.set([
        `<p class="cs-h">${rb(u.fiStep1)}</p>` + m(`🐟 ${esc(plain(u.fiTP))} = ${TP}　🐟 ${esc(plain(u.fiFN))} = ${FN}`) + m(`🥫 ${esc(plain(u.fiFP))} = ${FP}　🥫 ${esc(plain(u.fiTN))} = ${TN}`),
        `<p class="cs-h">${rb(u.fiStep2)}</p>` + m(`${TP} ÷ (${TP} + ${FN}) = <b>${pct(TP, TP + FN)}</b>`),
        `<p class="cs-h">${rb(u.fiStep3)}</p>` + (TP + FP ? m(`${TP} ÷ (${TP} + ${FP}) = <b>${pct(TP, TP + FP)}</b>`) : `<p>${rb(u.fiZero)}</p>`),
        `<p class="cs-h">${rb(u.fiStep4)}</p><p>${rb(u.fiMap)}</p>`
      ]);
    }
    const toSvg = e => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
    const moveTo = e => { [cx, cy] = toSvg(e); cx = Math.max(0, Math.min(W, cx)); cy = Math.max(0, Math.min(H, cy)); draw(); };
    svg.addEventListener("pointerdown", e => { drag = true; svg.setPointerCapture(e.pointerId); moveTo(e); });
    svg.addEventListener("pointermove", e => { if (drag) moveTo(e); });
    svg.addEventListener("pointerup", () => { drag = false; });
    slider.addEventListener("input", () => { R = +slider.value; draw(); });
    el.querySelector(".fi-big").onclick = () => {   // centre of the fish, just big enough for every fish
      const F = items.filter(p => p.f); cx = F.reduce((s, p) => s + p.x, 0) / F.length; cy = F.reduce((s, p) => s + p.y, 0) / F.length;
      R = Math.min(MAXR, Math.ceil(Math.max(...F.map(p => Math.hypot(p.x - cx, p.y - cy)))) + 2); draw();
    };
    el.querySelector(".fi-small").onclick = () => {   // the spot where the most fish are close together, with a small net
      const F = items.filter(p => p.f), rr = 42;
      let best = F[0], bn = -1;
      F.forEach(p => { const n = F.filter(q => Math.hypot(q.x - p.x, q.y - p.y) <= rr).length - items.filter(q => !q.f && Math.hypot(q.x - p.x, q.y - p.y) <= rr).length * 2; if (n > bn) { bn = n; best = p; } });
      cx = best.x; cy = best.y; R = rr; draw();
    };
    el.querySelector(".fi-new").onclick = () => { seed++; gen(); draw(); };
    gen(); draw();
  }

  /* ---------- 4. practice: a new calculation problem every time ---------- */
  function drill(el, u) {
    const CTX = ["spam", "ill", "fac"], KIND = ["acc", "acc", "rec", "rec", "rec", "pre", "pre", "pre", "fn", "fp"];   // recall and precision come up most often
    const RF = [[1, 2], [3, 5], [3, 4], [4, 5], [9, 10], [1, 1]], PF = [[1, 2], [3, 5], [3, 4], [4, 5], [1, 1]];   // recall and precision come out as whole %
    const gcd = (a, b) => (b ? gcd(b, a % b) : a), lcm = (a, b) => a / gcd(a, b) * b;
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const EX = { ctx: "spam", N: 100, P: 16, Q: 15, TP: 12, kind: "rec" };   // the worked example comes first
    let pb = EX, no = 0, done = false, shown = false;
    const score = { ok: 0, n: 0 };
    function make() {
      let kind = pick(KIND);
      while (kind === pb.kind) kind = pick(KIND);   // the same kind of question never comes twice in a row
      for (let g = 0; g < 500; g++) {
        const [rn, rd] = pick(RF), [pn, pd] = pick(PF);
        if (rn === rd && pn === pd) continue;
        if ((kind === "fn" && rn === rd) || (kind === "fp" && pn === pd)) continue;   // "0 misses" / "0 false alarms" is too easy
        if ((rn === rd || pn === pd) && Math.random() < 0.6) continue;   // 100% is allowed, but only now and then
        const base = lcm(rn, pn), ms = [];
        for (let m = 1; base * m <= 40; m++) if (base * m >= 4) ms.push(m);
        if (!ms.length) continue;
        const TP = base * pick(ms), P = TP * rd / rn, Q = TP * pd / pn;
        if (P + Q - TP > 60) continue;
        const N = P + Q - TP <= 22 && Math.random() < 0.4 ? 50 : 100;
        return { ctx: pick(CTX), N, P, Q, TP, kind };
      }
      return EX;
    }
    const solve = p => {
      const FN = p.P - p.TP, FP = p.Q - p.TP, TN = p.N - p.TP - FN - FP;
      const v = { acc: (p.TP + TN) / p.N * 100, rec: p.TP / p.P * 100, pre: p.TP / p.Q * 100, fn: FN, fp: FP }[p.kind];
      return { FN, FP, TN, v: Math.round(v * 10) / 10 };
    };
    const isPct = k => k === "acc" || k === "rec" || k === "pre";
    el.innerHTML = `<h3>${rb(u.drTitle)}</h3><p class="help">${rb(u.drHelp)}</p>
      <div class="dr-card"><p class="dr-no"></p><p class="dr-story"></p><p class="dr-q"></p>
        <div class="dr-ans"><input type="text" inputmode="decimal" autocomplete="off" class="dr-in"><span class="dr-unit"></span><button type="button" class="btn primary dr-check">${rb(u.drCheck)}</button></div>
        <p class="dr-fb" aria-live="polite"></p>
        <div class="ml-bar"><button type="button" class="btn dr-hint" aria-expanded="false">💡 ${rb(u.drHint)}</button><button type="button" class="btn dr-how">🧮 ${rb(u.drHow)}</button><button type="button" class="btn dr-next">${rb(u.drNext)} ▶</button></div>
        <div class="dr-tbl-wrap" hidden></div></div>
      <p class="dr-score" aria-live="polite"></p>
      <div class="calc-host dr-calc"></div>
      <p class="note">${rb(u.drNote)}</p>`;
    const $ = s => el.querySelector(s), input = $(".dr-in"), fb = $(".dr-fb"), tbl = $(".dr-tbl-wrap");
    const box = calcBox($(".calc-host"), u);
    const table = (p, s, full) => {
      const pos = u["drPos_" + p.ctx], neg = u["drNeg_" + p.ctx], q = v => (full ? `<b>${v}</b>` : "？");
      return `<table class="dr-tbl"><tr><th class="corner">${rb(u.drSays)}<br>${rb(u.drReal)}</th><th>${rb(pos)}</th><th>${rb(neg)}</th><th>${rb(u.drTotal)}</th></tr>
        <tr><th>${rb(pos)}</th><td>${p.TP}<small>${rb(u.cmTP)}</small></td><td class="q">${q(s.FN)}<small>${rb(u.cmFN)}</small></td><td>${p.P}</td></tr>
        <tr><th>${rb(neg)}</th><td class="q">${q(s.FP)}<small>${rb(u.cmFP)}</small></td><td class="q">${q(s.TN)}<small>${rb(u.drTN)}</small></td><td>${full ? p.N - p.P : "？"}</td></tr>
        <tr><th>${rb(u.drTotal)}</th><td>${p.Q}</td><td>${full ? p.N - p.Q : "？"}</td><td>${p.N}</td></tr></table>`;
    };
    const unit = p => (isPct(p.kind) ? "%" : u["drUnit_" + p.ctx]);
    function steps() {
      const p = pb, s = solve(p), m = x => `<p class="mono">${x}</p>`, n = k => esc(plain(u[k]));
      const s1 = `<p class="cs-h">${rb(u.drS1)}</p>` + m(`${n("cmFN")} = ${p.P} − ${p.TP} = <b>${s.FN}</b>`) + m(`${n("cmFP")} = ${p.Q} − ${p.TP} = <b>${s.FP}</b>`) + m(`${n("drTN")} = ${p.N} − ${p.TP} − ${s.FN} − ${s.FP} = <b>${s.TN}</b>`) + `<div class="dr-tbl-wrap">${table(p, s, true)}</div>`;
      const f = { acc: `(${p.TP} + ${s.TN}) ÷ ${p.N} = <b>${s.v}%</b>`, rec: `${p.TP} ÷ ${p.P} = <b>${s.v}%</b>`, pre: `${p.TP} ÷ ${p.Q} = <b>${s.v}%</b>`, fn: `${p.P} − ${p.TP} = <b>${s.v}</b>`, fp: `${p.Q} − ${p.TP} = <b>${s.v}</b>` }[p.kind];
      return [s1, `<p class="cs-h">${rb(u.drS2)}</p><p>${rb(u["drF_" + p.kind])}</p>` + m(f)];
    }
    const reveal = () => { shown = true; box.set(steps()); $(".calc").open = true; };
    function draw() {
      const p = pb, s = solve(p);
      $(".dr-no").innerHTML = no ? rb(fill(u.drPr, { n: no })) : rb(u.drEx);
      $(".dr-story").innerHTML = rb(fill(u["drStory_" + p.ctx], { N: p.N, P: p.P, Q: p.Q, TP: p.TP }));
      $(".dr-q").innerHTML = rb(u["drQ_" + p.kind]);
      $(".dr-unit").innerHTML = rb(unit(p));
      input.setAttribute("aria-label", plain(u["drQ_" + p.kind]));
      tbl.innerHTML = table(p, s, false);
      $(".dr-score").innerHTML = score.n ? rb(fill(u.drScore, { a: score.ok, n: score.n })) : "";
      if (!shown) box.set([`<p>${rb(u.drAfter)}</p>`]);
    }
    function check() {
      const raw = input.value.replace(/[０-９．，]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(",", ".").replace(/[%％\s]/g, "");
      if (raw === "" || isNaN(+raw)) { fb.className = "dr-fb ng"; fb.innerHTML = rb(u.drEmpty); input.focus(); return; }
      const s = solve(pb), ok = Math.abs(+raw - s.v) < 0.51;
      if (!done) { score.n++; if (ok) score.ok++; done = true; }
      fb.className = "dr-fb " + (ok ? "ok" : "ng");
      fb.innerHTML = ok ? "✓ " + rb(u.drRight) : "✗ " + rb(fill(u.drWrong, { a: isPct(pb.kind) ? s.v + "%" : s.v + (u.drSp != null ? u.drSp : " ") + plain(unit(pb)) }));
      reveal(); draw();
    }
    $(".dr-check").onclick = check;
    input.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
    $(".dr-hint").onclick = () => { tbl.hidden = !tbl.hidden; $(".dr-hint").setAttribute("aria-expanded", String(!tbl.hidden)); };
    $(".dr-how").onclick = reveal;
    $(".dr-next").onclick = () => {
      pb = make(); no++; done = false; shown = false;
      input.value = ""; fb.className = "dr-fb"; fb.innerHTML = ""; tbl.hidden = true; $(".dr-hint").setAttribute("aria-expanded", "false"); $(".calc").open = false;
      draw();
    };
    draw();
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

  return { memo, cm, fish, drill, over, bias };
})();
