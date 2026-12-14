/* eval.js — lesson 9 tools: how to check a model, overfitting, and the accuracy trap.
 *   overfit : fit a curve of degree 1–9 to the training points (least squares) and compare the error on training data and on test data
 *   acc     : 100 emails, a few of them spam — "everything is normal" gets a high accuracy but finds no spam; a score threshold shows what was found, missed and wrongly stopped */
window.EV = (function () {
  const { rb, esc, fill, plain } = window.AI;
  const rng = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const gauss = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const f1 = v => (Math.round(v * 10) / 10).toFixed(1);

  /* ---------- least squares for a polynomial (x is scaled to −1…1 so high degrees stay stable) ---------- */
  const z = x => (x - 5) / 5;
  function polyFit(pts, deg) {
    const m = deg + 1, A = Array.from({ length: m }, () => new Array(m + 1).fill(0));
    pts.forEach(p => {
      const pw = []; for (let j = 0; j < m; j++) pw.push(Math.pow(z(p.x), j));
      for (let i = 0; i < m; i++) { for (let j = 0; j < m; j++) A[i][j] += pw[i] * pw[j]; A[i][m] += pw[i] * p.y; }
    });
    for (let i = 0; i < m; i++) A[i][i] += 1e-9;   // tiny ridge: keeps the solve stable
    for (let c = 0; c < m; c++) {                   // Gaussian elimination with partial pivoting
      let piv = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      [A[c], A[piv]] = [A[piv], A[c]];
      for (let r = 0; r < m; r++) if (r !== c) { const k = A[r][c] / A[c][c]; for (let j = c; j <= m; j++) A[r][j] -= k * A[c][j]; }
    }
    const w = A.map((row, i) => row[m] / row[i]);
    return x => w.reduce((s, wj, j) => s + wj * Math.pow(z(x), j), 0);
  }
  const rmse = (pts, g) => Math.sqrt(pts.reduce((s, p) => s + (g(p.x) - p.y) ** 2, 0) / pts.length);

  /* ---------- 1. overfitting ---------- */
  function overfit(el, u) {
    const PX = 380, PY = 260, L = 40, T = 12, CAP = 40, NTEST = 30, MAXN = 40;
    const sx = x => L + x / 10 * (PX - L - 10), sy = y => T + (1 - y / 100) * (PY - T - 30);
    const truth = x => 50 + 28 * Math.sin(0.62 * x - 1.2);           // the hidden true relation
    let seed = 32, train = [], test = [], nTrain = 10, deg = 1;
    const make = () => {
      const r = rng(seed), one = () => { const x = Math.round(r() * 1000) / 100; return { x, y: Math.max(0, Math.min(100, truth(x) + gauss(r) * 9)) }; };
      train = []; for (let i = 0; i < MAXN; i++) train.push(one());
      test = []; for (let i = 0; i < NTEST; i++) test.push(one());
    };
    el.innerHTML = `<h3>${rb(u.ofTitle)}</h3><p class="help">${rb(u.ofHelp)}</p>
      <div class="of-grid"><div class="ml-plot"><svg viewBox="0 0 ${PX} ${PY}" class="ml-svg of-plot" role="img" aria-label="${esc(plain(u.ofTitle))}"></svg></div>
        <figure class="of-curve"><figcaption>${rb(u.ofCurveH)}</figcaption><svg viewBox="0 0 220 150" class="of-err" aria-hidden="true"></svg><p class="note"><span class="of-k tr">━</span> ${rb(u.ofTrain)}　<span class="of-k te">━</span> ${rb(u.ofTest)}</p></figure></div>
      <label class="ml-slide">${rb(u.ofDeg)} <input type="range" min="1" max="9" step="1" value="1" class="of-deg"> <b class="of-dv"></b></label>
      <div class="ml-bar"><label class="ml-chk"><input type="checkbox" class="of-show"> ${rb(u.ofShowTest)}</label>
        <button type="button" class="btn of-more">＋10 ${rb(u.ofMore)}</button><button type="button" class="btn of-new">🎲 ${rb(u.ofNew)}</button></div>
      <div class="readout of-out" aria-live="polite"></div>
      <p class="note">${rb(u.ofNote)}</p>`;
    const svg = el.querySelector(".of-plot"), esvg = el.querySelector(".of-err"), out = el.querySelector(".of-out");
    const maxDeg = () => Math.min(9, tr().length - 1);
    const tr = () => train.slice(0, nTrain);
    function curvePath(g) {
      let d = "", pen = false;
      for (let i = 0; i <= 200; i++) {
        const x = i / 20, y = g(x);
        if (y < -5 || y > 105) { pen = false; continue; }
        d += (pen ? "L" : "M") + sx(x).toFixed(1) + " " + sy(y).toFixed(1); pen = true;
      }
      return d;
    }
    function draw() {
      const pts = tr(), d = Math.min(deg, maxDeg()), g = polyFit(pts, d), show = el.querySelector(".of-show").checked;
      let h = `<defs><clipPath id="of-clip"><rect x="${sx(0)}" y="${sy(100)}" width="${sx(10) - sx(0)}" height="${sy(0) - sy(100)}"/></clipPath></defs>`;
      for (let x = 0; x <= 10; x += 2) h += `<line x1="${sx(x)}" y1="${sy(0)}" x2="${sx(x)}" y2="${sy(100)}" stroke="currentColor" stroke-opacity=".08"/>`;
      for (let y = 0; y <= 100; y += 20) h += `<line x1="${sx(0)}" y1="${sy(y)}" x2="${sx(10)}" y2="${sy(y)}" stroke="currentColor" stroke-opacity=".08"/><text x="${sx(0) - 6}" y="${sy(y) + 4}" font-size="11" text-anchor="end" fill="currentColor" opacity=".6">${y}</text>`;
      h += `<text x="${(sx(0) + sx(10)) / 2}" y="${PY - 2}" font-size="12" text-anchor="middle" fill="currentColor" opacity=".8">${esc(plain(u.ofX))}</text>`;
      if (show) test.forEach(p => { h += `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="5" fill="none" stroke="#e8890c" stroke-width="2"/>`; });
      pts.forEach(p => { h += `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="5" fill="#2a7de1" stroke="#fff" stroke-width="1.5"/>`; });
      h += `<path d="${curvePath(g)}" fill="none" stroke="var(--acc)" stroke-width="3" clip-path="url(#of-clip)"/>`;
      svg.innerHTML = h;
      // error for every degree: training goes down, test goes down then up
      const E = []; for (let k = 1; k <= maxDeg(); k++) { const gk = polyFit(pts, k); E.push([k, rmse(pts, gk), rmse(test, gk)]); }
      const ex = k => 24 + (k - 1) / 8 * 186, ey = v => 10 + (1 - Math.min(v, CAP) / CAP) * 115;
      let e = `<line x1="24" y1="${ey(0)}" x2="210" y2="${ey(0)}" stroke="currentColor" stroke-opacity=".3"/>`;
      for (let v = 0; v <= CAP; v += 10) e += `<text x="20" y="${ey(v) + 3}" font-size="9" text-anchor="end" fill="currentColor" opacity=".6">${v}${v === CAP ? "+" : ""}</text>`;
      for (let k = 1; k <= 9; k++) e += `<text x="${ex(k)}" y="146" font-size="9" text-anchor="middle" fill="currentColor" opacity="${k <= maxDeg() ? .7 : .25}">${k}</text>`;
      e += `<rect x="${ex(d) - 8}" y="6" width="16" height="122" rx="4" fill="var(--acc)" opacity=".15"/>`;
      [[1, "#2a7de1"], [2, "#e8890c"]].forEach(([c, col]) => {
        e += `<polyline fill="none" stroke="${col}" stroke-width="2.5" points="${E.map(r => `${ex(r[0])},${ey(r[c])}`).join(" ")}"/>`;
        E.forEach(r => { e += `<circle cx="${ex(r[0])}" cy="${ey(r[c])}" r="${r[0] === d ? 4.5 : 2.5}" fill="${col}"/>`; });
      });
      esvg.innerHTML = e;
      const etr = rmse(pts, g), ete = rmse(test, g);
      el.querySelector(".of-dv").textContent = d + (d === 1 ? " " + plain(u.ofStraight) : "");
      el.querySelector(".of-deg").max = maxDeg();
      el.querySelector(".of-more").innerHTML = nTrain >= MAXN ? `↺ ${rb(u.ofBack)}` : `＋10 ${rb(u.ofMore)}`;
      const best = E.reduce((a, r) => (r[2] < a[2] ? r : a), E[0]);
      out.innerHTML = `<span>${rb(u.ofN)}: <b>${pts.length}</b></span><span>${rb(u.ofErrTrain)}: <b style="color:#2a7de1">${f1(etr)}</b></span><span>${rb(u.ofErrTest)}: <b style="color:#e8890c">${ete > 99 ? "99+" : f1(ete)}</b></span>`
        + `<span class="note">${rb(fill(d === best[0] ? u.ofBestNow : u.ofBest, { k: best[0] }))}</span>`;
    }
    el.querySelector(".of-deg").addEventListener("input", e => { deg = +e.target.value; draw(); });
    el.querySelector(".of-show").addEventListener("change", draw);
    el.querySelector(".of-more").addEventListener("click", () => { nTrain = nTrain >= MAXN ? 10 : nTrain + 10; draw(); });
    el.querySelector(".of-new").addEventListener("click", () => { seed = (seed * 7 + 11) % 997; nTrain = 10; make(); draw(); });
    make(); draw();
  }

  /* ---------- 2. the accuracy trap: 100 emails ---------- */
  function acc(el, u) {
    const N = 100;
    let nSpam = 5, th = 101, mails = [];
    const make = () => {
      const r = rng(9 + nSpam);
      mails = [];
      for (let i = 0; i < N; i++) {
        const spam = i < nSpam;
        mails.push({ spam, s: Math.max(0, Math.min(100, Math.round(spam ? 70 + gauss(r) * 13 : 35 + gauss(r) * 14))) });
      }
      for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [mails[i], mails[j]] = [mails[j], mails[i]]; }
    };
    el.innerHTML = `<h3>${rb(u.acTitle)}</h3><p class="help">${rb(u.acHelp)}</p>
      <label class="ml-slide">${rb(u.acSpam)} <input type="range" min="1" max="50" step="1" value="${nSpam}" class="ac-n"> <b class="ac-nv"></b></label>
      <label class="ml-slide">${rb(u.acTh)} <input type="range" min="0" max="101" step="1" value="${th}" class="ac-th"> <b class="ac-tv"></b></label>
      <div class="ac-grid" aria-hidden="true"></div>
      <p class="note ac-key"><span class="ac-c sp">✉</span> ${rb(u.acKeySpam)}　<span class="ac-c">✉</span> ${rb(u.acKeyOk)}　<span class="ac-c stop">✉</span> ${rb(u.acKeyStop)}</p>
      <div class="readout ac-out" aria-live="polite"></div>
      <p class="note">${rb(u.acNote)}</p>`;
    const grid = el.querySelector(".ac-grid"), out = el.querySelector(".ac-out");
    function draw() {
      let tp = 0, fn = 0, fp = 0, tn = 0;
      grid.innerHTML = mails.map(m => {
        const stop = m.s >= th;
        if (m.spam && stop) tp++; else if (m.spam) fn++; else if (stop) fp++; else tn++;
        return `<span class="ac-c ${m.spam ? "sp" : ""} ${stop ? "stop" : ""}">✉</span>`;
      }).join("");
      el.querySelector(".ac-nv").textContent = fill(plain(u.acOf), { n: nSpam, t: N });
      el.querySelector(".ac-tv").textContent = th > 100 ? plain(u.acAllOk) : fill(plain(u.acThV), { t: th });
      out.innerHTML = `<span>${rb(u.acAcc)}: <b>${tp + tn}%</b></span><span>${rb(u.acFound)}: <b style="color:#2a9d3a">${tp}</b> / ${nSpam}</span><span>${rb(u.acMissed)}: <b style="color:#e0473c">${fn}</b></span><span>${rb(u.acWrong)}: <b style="color:#e8890c">${fp}</b></span>`;
    }
    el.querySelector(".ac-n").addEventListener("input", e => { nSpam = +e.target.value; make(); draw(); });
    el.querySelector(".ac-th").addEventListener("input", e => { th = +e.target.value; draw(); });
    make(); draw();
  }

  return { overfit, acc };
})();
