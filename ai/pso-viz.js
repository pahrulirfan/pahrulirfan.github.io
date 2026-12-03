/*!
 * pso-viz.js — Visualisasi interaktif Particle Swarm Optimization (PSO)
 * untuk materi Kecerdasan Buatan (MKL1303131), Pertemuan 15 (Sub-CPMK8), halaman materi-9.html.
 *
 * Memakai tampilan dasar (.viz, .viz-btn) dari style.css. Mesin ditulis ulang dengan JavaScript murni.
 * Contoh hitung dan algoritma sama dengan slide "09. PSO" dan berkas pso_rastrigin.py:
 *   - contoh 1 dimensi: f(x) = 20 − (x − 4)², w = 0,5, c1 = c2 = 2, partikel x = 1, 6, 9
 *   - contoh pupuk 2 dimensi: y(N, P) = 20 + 0,8N − 0,004N² + 0,6P − 0,006P²
 *   - percobaan: fungsi Rastrigin 2 dimensi pada [−5,12; 5,12]², minimisasi, f_min = 0 di (0, 0)
 * Angka percobaan di browser tidak harus sama dengan tabel slide (pembangkit bilangan acak berbeda dari
 * random Python); polanya sama.
 *
 *   data-viz="pso-1d"      hitung tangan 1 dimensi, iterasi demi iterasi
 *   data-viz="pso-vektor"  tiga tarikan (inersia, kognitif, sosial) pada contoh pupuk 2 dimensi
 *   data-viz="pso-swarm"   kawanan bergerak pada peta Rastrigin; atur N, w, c1, c2
 *   data-viz="pso-lab"     percobaan 30 kali dibanding tebakan acak
 */
(function (root) {
    'use strict';

    /* ---------------------------------------------------------------- util */
    const nf = (x, d) => {
        d = d === undefined ? 2 : d;
        return (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace('.', ',').replace('-', '−');
    };
    function mulberry32(a) {
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
    const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) * (x - m)))); };
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    let UID = 0;
    function slider(role, label, min, max, step, val) {
        const id = 'pv' + (++UID);
        return '<div class="pv-sl"><label for="' + id + '"><span>' + label + '</span><output data-o="' + role + '"></output></label>' +
            '<input type="range" id="' + id + '" data-s="' + role + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></div>';
    }
    function bindSliders(rootEl, st, render, fmt) {
        rootEl.querySelectorAll('input[data-s]').forEach(inp => {
            const k = inp.dataset.s;
            const sync = () => {
                st[k] = parseFloat(inp.value);
                const o = rootEl.querySelector('output[data-o="' + k + '"]');
                if (o) o.textContent = (fmt && fmt[k]) ? fmt[k](st[k]) : nf(st[k], 2);
            };
            inp.addEventListener('input', () => { sync(); render(k); });
            sync();
        });
    }
    function setSliders(rootEl, vals) {
        Object.keys(vals).forEach(k => {
            const inp = rootEl.querySelector('input[data-s="' + k + '"]');
            if (inp) { inp.value = vals[k]; inp.dispatchEvent(new Event('input')); }
        });
    }
    const $q = (el, role) => el.querySelector('[data-role="' + role + '"]');

    const CSS = [
        '.pv{font-size:.95em}',
        '.pv .pv-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 10px}',
        '.pv .pv-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px 18px;margin:0 0 10px}',
        '.pv .pv-sl label{display:flex;justify-content:space-between;gap:8px;font-size:.86em;font-weight:600;color:#1a2a4a}',
        '.pv .pv-sl output{font-variant-numeric:tabular-nums;color:#00838f}',
        '.pv .pv-sl input[type=range]{width:100%}',
        '.pv .pv-card{background:#fff;border:1px solid #e3e8f0;border-radius:10px;padding:10px 14px;margin:0 0 12px}',
        '.pv .pv-card h5{margin:0 0 6px;font-size:.95em;color:#1a2a4a}',
        '.pv table{width:100%;font-size:.88em;margin:6px 0}',
        '.pv th,.pv td{padding:6px 10px;text-align:right;font-variant-numeric:tabular-nums}',
        '.pv th:first-child,.pv td:first-child{text-align:left}',
        '.pv th{padding:8px 10px;font-size:.84em;font-weight:600}',
        '.pv tr.gb td{background:#e8f5e9;font-weight:700}',
        '.pv .pv-note{font-size:.84em;color:#607d8b;line-height:1.55;margin:6px 0 0}',
        '.pv .pv-msg{background:#f5f8ff;border-left:4px solid #00838f;border-radius:0 8px 8px 0;padding:8px 12px;line-height:1.55;margin:8px 0 0}',
        '.pv .pv-msg.warn{background:#fff8e1;border-left-color:#e65100}',
        '.pv .pv-msg.good{background:#e8f5e9;border-left-color:#2e7d32}',
        '.pv .pv-big{font-weight:700;font-size:1.12em;color:#00838f}',
        '.pv .pv-two{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:14px;align-items:start}',
        '.pv .pv-st{background:#fff;border:1px solid #e3e8f0;border-radius:10px;padding:6px}',
        '.pv .pv-st svg,.pv .pv-st canvas{display:block;width:100%;height:auto}',
        '.pv svg text{font-family:"Segoe UI",Tahoma,sans-serif}',
        '.pv .pv-leg{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:.82em;color:#546e7a;margin-top:4px}',
        '.pv .pv-leg span::before{content:"";display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:5px;vertical-align:-1px;background:var(--c)}',
        '.pv .pv-leg span.ln::before{border-radius:2px;height:4px;vertical-align:2px;width:16px}',
        '.pv .pv-kv{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;font-size:.9em}',
        '.pv .pv-kv b{color:#1a2a4a}',
        '@media (max-width:760px){.pv .pv-two{grid-template-columns:1fr}}'
    ].join('\n');
    function installCSS() {
        const st = root.document.createElement('style');
        st.textContent = CSS;
        root.document.head.appendChild(st);
    }

    /* ============================================================ 1. pso-1d */
    const f1 = x => 20 - (x - 4) * (x - 4);
    function sim1d(w, c1, c2, K) {
        let x = [1, 6, 9], v = [1, -1, -2];
        let pb = x.slice(), gb = x.reduce((b, xi) => (f1(xi) > f1(b) ? xi : b), x[0]);
        const log = [{ x: x.slice(), v: v.slice(), pb: pb.slice(), gb: gb, det: null }];
        for (let k = 1; k <= K; k++) {
            const rs = k === 1 ? [[0.5, 0.3], [0.5, 0.3], [0.5, 0.6]] : [[0.5, 0.4], [0.5, 0.4], [0.5, 0.4]];
            const det = [];
            const nv = [], nx = [];
            for (let i = 0; i < 3; i++) {
                const inr = w * v[i], kog = c1 * rs[i][0] * (pb[i] - x[i]), sos = c2 * rs[i][1] * (gb - x[i]);
                nv.push(inr + kog + sos); nx.push(x[i] + nv[i]);
                det.push({ inr: inr, kog: kog, sos: sos, r: rs[i] });
            }
            x = nx; v = nv;
            pb = pb.map((p, i) => (f1(x[i]) > f1(p) ? x[i] : p));
            gb = pb.reduce((b, p) => (f1(p) > f1(b) ? p : b), pb[0]);
            log.push({ x: x.slice(), v: v.slice(), pb: pb.slice(), gb: gb, det: det });
        }
        return log;
    }
    function init1d(rootEl) {
        const st = { w: 0.5, c1: 2, c2: 2, k: 1 };
        rootEl.classList.add('viz', 'pv');
        rootEl.innerHTML =
            '<div class="pv-grid">' + slider('w', 'Bobot inersia w', 0, 1.2, 0.05, 0.5) + slider('c1', 'Koefisien kognitif c1', 0, 3, 0.1, 2) + slider('c2', 'Koefisien sosial c2', 0, 3, 0.1, 2) + slider('k', 'Iterasi ke-', 0, 8, 1, 1) + '</div>' +
            '<div class="pv-row"><button type="button" class="viz-btn secondary" data-role="slide">Nilai pada slide (w = 0,5; c1 = c2 = 2)</button>' +
            '<span class="pv-note" style="margin:0">r1 dan r2 diberikan seperti pada slide: iterasi 1 memakai (0,5; 0,3), (0,5; 0,3), (0,5; 0,6); iterasi berikutnya (0,5; 0,4).</span></div>' +
            '<div class="pv-card"><h5>Posisi pada kurva f(x) = 20 − (x − 4)² (puncak di x = 4)</h5><div class="pv-st" data-role="plot"></div>' +
            '<div class="pv-leg"><span style="--c:#6a1b9a">P1</span><span style="--c:#e65100">P2</span><span style="--c:#00838f">P3</span><span class="ln" style="--c:#2e7d32">gbest</span><span class="ln" style="--c:#90a4ae">gerakan iterasi ini</span></div></div>' +
            '<div class="pv-card" data-role="tab"></div>';
        const warna = ['#6a1b9a', '#e65100', '#00838f'];
        function render() {
            const log = sim1d(st.w, st.c1, st.c2, st.k);
            const cur = log[st.k], prev = st.k > 0 ? log[st.k - 1] : null;
            const W = 640, H = 270, L = 40, R = 12, T = 12, B = 30, x0 = -6, x1 = 14, y0 = -30, y1 = 22;
            const X = x => L + (clamp(x, x0, x1) - x0) / (x1 - x0) * (W - L - R), Y = y => T + (1 - (clamp(y, y0, y1) - y0) / (y1 - y0)) * (H - T - B);
            let s = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
            for (let t = -4; t <= 12; t += 2) s += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#eceff1"/><text x="' + X(t) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="11" fill="#607d8b">' + t + '</text>';
            for (let t = -20; t <= 20; t += 10) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="#eceff1"/><text x="' + (L - 6) + '" y="' + (Y(t) + 4) + '" text-anchor="end" font-size="11" fill="#607d8b">' + t + '</text>';
            const pts = []; for (let xx = x0; xx <= x1 + 1e-9; xx += 0.2) pts.push(X(xx).toFixed(1) + ',' + Y(f1(xx)).toFixed(1));
            s += '<polyline fill="none" stroke="#546e7a" stroke-width="2" points="' + pts.join(' ') + '"/>';
            s += '<line x1="' + X(cur.gb) + '" x2="' + X(cur.gb) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#2e7d32" stroke-width="2" stroke-dasharray="5 4"/>';
            cur.x.forEach((xi, i) => {
                if (prev) s += '<line x1="' + X(prev.x[i]) + '" y1="' + Y(f1(prev.x[i])) + '" x2="' + X(xi) + '" y2="' + Y(f1(xi)) + '" stroke="#90a4ae" stroke-width="2" stroke-dasharray="3 3"/>';
                s += '<circle cx="' + X(xi) + '" cy="' + Y(f1(xi)) + '" r="9" fill="' + warna[i] + '" stroke="#fff" stroke-width="2"/><text x="' + X(xi) + '" y="' + (Y(f1(xi)) + 4) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">P' + (i + 1) + '</text>';
            });
            s += '</svg>';
            $q(rootEl, 'plot').innerHTML = s;
            const d = cur.det;
            let html = '<table><thead><tr><th>Partikel</th><th>x</th><th>v</th><th>f(x)</th><th>pbest</th><th>f(pbest)</th>' + (d ? '<th>r1, r2</th><th>w·v</th><th>kognitif</th><th>sosial</th>' : '') + '</tr></thead><tbody>' +
                cur.x.map((xi, i) => '<tr><td style="color:' + warna[i] + ';font-weight:700">P' + (i + 1) + '</td><td>' + nf(xi, 2) + '</td><td>' + nf(cur.v[i], 2) + '</td><td>' + nf(f1(xi), 2) + '</td><td>' + nf(cur.pb[i], 2) + '</td><td>' + nf(f1(cur.pb[i]), 2) + '</td>' +
                    (d ? '<td>' + nf(d[i].r[0], 1) + '; ' + nf(d[i].r[1], 1) + '</td><td>' + nf(d[i].inr, 2) + '</td><td>' + nf(d[i].kog, 2) + '</td><td>' + nf(d[i].sos, 2) + '</td>' : '') + '</tr>').join('') +
                '</tbody></table>' +
                '<p>gbest = <span class="pv-big">' + nf(cur.gb, 2) + '</span>, f(gbest) = <span class="pv-big">' + nf(f1(cur.gb), 4) + '</span> (optimum sebenarnya f(4) = 20).</p>';
            if (st.k === 0) html += '<p class="pv-note">Iterasi 0: keadaan awal. pbest sama dengan posisi awal, dan gbest adalah partikel dengan f terbaik (x = 6, f = 16).</p>';
            else html += '<p class="pv-note">v baru = w·v + c1·r1·(pbest − x) + c2·r2·(gbest − x), lalu x baru = x + v baru. Pada iterasi 1 pbest masih sama dengan x awal sehingga bagian kognitif partikel lama bernilai 0 untuk P1 dan P2 (tarikan hanya dari gbest awal).</p>';
            const out = cur.x.some(xx => xx < x0 || xx > x1);
            if (out) html += '<div class="pv-msg warn">Ada partikel di luar rentang gambar (kecepatannya terlalu besar). Inilah sebabnya PSO memakai batas kecepatan Vmax dan batas wilayah.</div>';
            else if (st.w >= 1) html += '<div class="pv-msg warn">Dengan w ≥ 1 kecepatan lama tidak pernah mengecil, jadi kawanan sulit berkumpul. Naikkan iterasi untuk melihatnya.</div>';
            $q(rootEl, 'tab').innerHTML = html;
        }
        bindSliders(rootEl, st, render, { w: v => nf(v, 2), c1: v => nf(v, 1), c2: v => nf(v, 1), k: v => String(v) });
        $q(rootEl, 'slide').addEventListener('click', () => setSliders(rootEl, { w: 0.5, c1: 2, c2: 2, k: 1 }));
        render();
    }

    /* ========================================================== 2. pso-vektor */
    const yP = (N, P) => 20 + 0.8 * N - 0.004 * N * N + 0.6 * P - 0.006 * P * P;
    function initVektor(rootEl) {
        const st = { w: 0.7, c1: 1.5, c2: 1.5, a1: 0.4, a2: 0.5, b1: 0.6, b2: 0.2 };
        rootEl.classList.add('viz', 'pv');
        rootEl.innerHTML =
            '<div class="pv-grid">' + slider('w', 'w', 0, 1.2, 0.05, 0.7) + slider('c1', 'c1', 0, 3, 0.1, 1.5) + slider('c2', 'c2', 0, 3, 0.1, 1.5) + '</div>' +
            '<div class="pv-grid">' + slider('a1', 'r1 dimensi N', 0, 1, 0.05, 0.4) + slider('a2', 'r2 dimensi N', 0, 1, 0.05, 0.5) + slider('b1', 'r1 dimensi P', 0, 1, 0.05, 0.6) + slider('b2', 'r2 dimensi P', 0, 1, 0.05, 0.2) + '</div>' +
            '<div class="pv-row"><button type="button" class="viz-btn secondary" data-role="slide">Nilai pada slide</button>' +
            '<button type="button" class="viz-btn secondary" data-role="nol">Matikan tarikan sosial (c2 = 0)</button>' +
            '<button type="button" class="viz-btn secondary" data-role="inersia">Hanya inersia (c1 = c2 = 0)</button></div>' +
            '<div class="pv-two"><div class="pv-st" data-role="plot"></div><div data-role="rinci"></div></div>' +
            '<div class="pv-leg"><span class="ln" style="--c:#4f46e5">inersia w·v</span><span class="ln" style="--c:#e65100">tarikan kognitif</span><span class="ln" style="--c:#00838f">tarikan sosial</span><span class="ln" style="--c:#141b2e">v baru (jumlah ketiganya)</span></div>' +
            '<p class="pv-note">Partikel A di (60, 30) bergerak dengan v = (12, 6). pbest = (70, 35) dengan y = 70,05 dan gbest = (80, 40) dengan y = 72,80. Garis lonjong abu-abu adalah garis tinggi y; puncaknya (100, 50) dengan y = 75.</p>';
        function render() {
            const A = [60, 30], v = [12, 6], pb = [70, 35], gb = [80, 40];
            const inr = [st.w * v[0], st.w * v[1]];
            const kog = [st.c1 * st.a1 * (pb[0] - A[0]), st.c1 * st.b1 * (pb[1] - A[1])];
            const sos = [st.c2 * st.a2 * (gb[0] - A[0]), st.c2 * st.b2 * (gb[1] - A[1])];
            const nv = [inr[0] + kog[0] + sos[0], inr[1] + kog[1] + sos[1]];
            const np = [A[0] + nv[0], A[1] + nv[1]];
            const W = 640, H = 400, L = 38, R = 12, T = 10, B = 32, xa = 50, xb = 110, ya = 22, yb = 58;
            const X = x => L + (x - xa) / (xb - xa) * (W - L - R), Y = y => T + (1 - (y - ya) / (yb - ya)) * (H - T - B);
            let s = '<svg viewBox="0 0 ' + W + ' ' + H + '"><defs>' +
                ['4f46e5', 'e65100', '00838f', '141b2e'].map(c => '<marker id="pva' + c + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#' + c + '"/></marker>').join('') + '</defs>';
            for (let t = 50; t <= 110; t += 10) s += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#eceff1"/><text x="' + X(t) + '" y="' + (H - 14) + '" text-anchor="middle" font-size="11" fill="#607d8b">' + t + '</text>';
            for (let t = 25; t <= 55; t += 5) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="#eceff1"/><text x="' + (L - 6) + '" y="' + (Y(t) + 4) + '" text-anchor="end" font-size="11" fill="#607d8b">' + t + '</text>';
            s += '<text x="' + (W - R) + '" y="' + (H - 2) + '" text-anchor="end" font-size="11.5" fill="#455a64">N (pupuk nitrogen)</text><text x="' + (L + 4) + '" y="' + (T + 10) + '" font-size="11.5" fill="#455a64">P (pupuk fosfor)</text>';
            [1, 3, 6, 9, 14].forEach(d => {
                const a = Math.sqrt(d / 0.004), b = Math.sqrt(d / 0.006);
                s += '<ellipse cx="' + X(100) + '" cy="' + Y(50) + '" rx="' + (a / (xb - xa) * (W - L - R)).toFixed(1) + '" ry="' + (b / (yb - ya) * (H - T - B)).toFixed(1) + '" fill="none" stroke="#cfd8dc" stroke-width="1.5"/>';
            });
            s += '<text x="' + X(100) + '" y="' + (Y(50) - 7) + '" text-anchor="middle" font-size="11" fill="#2e7d32" font-weight="700">★ optimum (100, 50) y = 75</text>';
            const arrow = (p, q, c, wd) => '<line x1="' + X(p[0]).toFixed(1) + '" y1="' + Y(p[1]).toFixed(1) + '" x2="' + X(q[0]).toFixed(1) + '" y2="' + Y(q[1]).toFixed(1) + '" stroke="#' + c + '" stroke-width="' + wd + '" marker-end="url(#pva' + c + ')"/>';
            const p1 = [A[0] + inr[0], A[1] + inr[1]], p2 = [p1[0] + kog[0], p1[1] + kog[1]], p3 = [p2[0] + sos[0], p2[1] + sos[1]];
            s += arrow(A, p1, '4f46e5', 3) + arrow(p1, p2, 'e65100', 3) + arrow(p2, p3, '00838f', 3) + arrow(A, np, '141b2e', 1.6).replace('stroke-width="1.6"', 'stroke-width="1.6" stroke-dasharray="6 4"');
            const dot = (p, c, t, dx, dy, bold) => '<circle cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="' + (bold ? 7 : 5.5) + '" fill="' + c + '" stroke="#fff" stroke-width="2"/><text x="' + (X(p[0]) + dx) + '" y="' + (Y(p[1]) + dy) + '" font-size="11.5" font-weight="700" fill="' + c + '">' + t + '</text>';
            s += dot(pb, '#e65100', 'pbest (70, 35)', 8, 18) + dot(gb, '#00838f', 'gbest (80, 40)', -8, -12).replace('<text ', '<text text-anchor="end" ') + dot(A, '#4f46e5', 'A (60, 30)', -4, 18, true) + dot(np, '#141b2e', 'posisi baru (' + nf(np[0], 1) + '; ' + nf(np[1], 1) + ')', 10, 20, true);
            s += '</svg>';
            $q(rootEl, 'plot').innerHTML = s;
            const row = (nm, a, b, c) => '<tr><td>' + nm + '</td><td>' + nf(a, 2) + '</td><td>' + nf(b, 2) + '</td><td>' + c + '</td></tr>';
            $q(rootEl, 'rinci').innerHTML = '<table><thead><tr><th>Bagian</th><th>N</th><th>P</th><th>Rumus (dimensi N)</th></tr></thead><tbody>' +
                row('Inersia', inr[0], inr[1], nf(st.w, 2) + ' × 12') +
                row('Kognitif', kog[0], kog[1], nf(st.c1, 1) + ' × ' + nf(st.a1, 2) + ' × (70 − 60)') +
                row('Sosial', sos[0], sos[1], nf(st.c2, 1) + ' × ' + nf(st.a2, 2) + ' × (80 − 60)') +
                '<tr class="gb"><td>v baru</td><td>' + nf(nv[0], 2) + '</td><td>' + nf(nv[1], 2) + '</td><td>jumlah</td></tr>' +
                '<tr class="gb"><td>posisi baru</td><td>' + nf(np[0], 2) + '</td><td>' + nf(np[1], 2) + '</td><td>x + v</td></tr></tbody></table>' +
                '<p>y(posisi baru) = <span class="pv-big">' + nf(yP(np[0], np[1]), 2) + '</span> <small>(sebelumnya y(A) = ' + nf(yP(A[0], A[1]), 2) + ')</small></p>' +
                '<p class="pv-note">Dengan nilai pada slide hasilnya v = (29,4; 11,7), posisi (89,4; 41,7), y ≈ 74,14. r1 dan r2 diundi terpisah untuk tiap dimensi, jadi arah tarikan bisa berbeda antar dimensi.</p>';
        }
        bindSliders(rootEl, st, render, { w: v => nf(v, 2), c1: v => nf(v, 1), c2: v => nf(v, 1), a1: v => nf(v, 2), a2: v => nf(v, 2), b1: v => nf(v, 2), b2: v => nf(v, 2) });
        $q(rootEl, 'slide').addEventListener('click', () => setSliders(rootEl, { w: 0.7, c1: 1.5, c2: 1.5, a1: 0.4, a2: 0.5, b1: 0.6, b2: 0.2 }));
        $q(rootEl, 'nol').addEventListener('click', () => setSliders(rootEl, { c2: 0 }));
        $q(rootEl, 'inersia').addEventListener('click', () => setSliders(rootEl, { c1: 0, c2: 0 }));
        render();
    }

    /* ============================================================ Rastrigin */
    const LO = -5.12, HI = 5.12;
    const ras = (x, y) => 20 + x * x - 10 * Math.cos(2 * Math.PI * x) + y * y - 10 * Math.cos(2 * Math.PI * y);
    /** PSO; mengembalikan keadaan yang dapat dilangkahkan satu iterasi. */
    function psoNew(rnd, N) {
        const vmax = 0.2 * (HI - LO);
        const X = [], V = [];
        for (let i = 0; i < N; i++) X.push([LO + rnd() * (HI - LO), LO + rnd() * (HI - LO)]);
        for (let i = 0; i < N; i++) V.push([-1 + 2 * rnd(), -1 + 2 * rnd()]);
        const PB = X.map(x => x.slice()), PF = X.map(x => ras(x[0], x[1]));
        let g = 0; for (let i = 1; i < N; i++) if (PF[i] < PF[g]) g = i;
        return { rnd: rnd, N: N, vmax: vmax, X: X, V: V, PB: PB, PF: PF, GB: PB[g].slice(), GF: PF[g], it: 0, curve: [PF[g]] };
    }
    function psoStep(S, w, c1, c2) {
        for (let i = 0; i < S.N; i++) {
            for (let d = 0; d < 2; d++) {
                const r1 = S.rnd(), r2 = S.rnd();
                S.V[i][d] = w * S.V[i][d] + c1 * r1 * (S.PB[i][d] - S.X[i][d]) + c2 * r2 * (S.GB[d] - S.X[i][d]);
                S.V[i][d] = clamp(S.V[i][d], -S.vmax, S.vmax);
                S.X[i][d] = clamp(S.X[i][d] + S.V[i][d], LO, HI);
            }
            const f = ras(S.X[i][0], S.X[i][1]);
            if (f < S.PF[i]) { S.PF[i] = f; S.PB[i] = S.X[i].slice(); }
            if (f < S.GF) { S.GF = f; S.GB = S.X[i].slice(); }
        }
        S.it++; S.curve.push(S.GF);
    }
    function psoRun(seed, o) {
        const S = psoNew(mulberry32(seed), o.N);
        for (let t = 0; t < o.T; t++) psoStep(S, o.w, o.c1, o.c2);
        return { best: S.GF, curve: S.curve };
    }
    function randRun(seed, evals, N, T) {
        const r = mulberry32(seed); let best = Infinity, n = 0; const curve = [];
        for (let t = 0; t <= T; t++) {
            while (n < (t + 1) * N) { const f = ras(LO + r() * (HI - LO), LO + r() * (HI - LO)); if (f < best) best = f; n++; }
            curve.push(best);
        }
        return { best: best, curve: curve };
    }

    /* ============================================================ 3. pso-swarm */
    function initSwarm(rootEl) {
        const st = { N: 20, w: 0.7, c1: 1.5, c2: 1.5 };
        let seed = 7, S = null, timer = null;
        rootEl.classList.add('viz', 'pv');
        rootEl.innerHTML =
            '<div class="pv-grid">' + slider('N', 'Jumlah partikel N', 5, 60, 5, 20) + slider('w', 'Bobot inersia w', 0, 1.2, 0.05, 0.7) + slider('c1', 'Kognitif c1', 0, 3, 0.1, 1.5) + slider('c2', 'Sosial c2', 0, 3, 0.1, 1.5) + '</div>' +
            '<div class="pv-row"><button type="button" class="viz-btn" data-role="step"><i class="fa-solid fa-forward-step"></i> Satu iterasi</button>' +
            '<button type="button" class="viz-btn" data-role="play"><i class="fa-solid fa-play"></i> Putar</button>' +
            '<button type="button" class="viz-btn secondary" data-role="reset"><i class="fa-solid fa-rotate-left"></i> Mulai ulang (seed sama)</button>' +
            '<button type="button" class="viz-btn secondary" data-role="seed"><i class="fa-solid fa-dice"></i> Seed baru</button></div>' +
            '<div class="pv-two"><div class="pv-st"><canvas width="520" height="520" data-role="cv" aria-label="Kawanan partikel pada peta fungsi Rastrigin"></canvas></div>' +
            '<div><div class="pv-card"><div class="pv-kv" data-role="info"></div></div><div class="pv-msg" data-role="msg"></div>' +
            '<div class="pv-leg"><span style="--c:#e65100">partikel (garis = kecepatan)</span><span style="--c:#2e7d32">gbest</span></div>' +
            '<p class="pv-note">Latar: nilai fungsi f. Biru tua = rendah (baik), terang = tinggi. Lembah paling dalam f = 0 di tengah; lembah di sekelilingnya (f ≈ 1, 2, ...) adalah jebakan lokal.</p></div></div>';
        const cv = $q(rootEl, 'cv'), ctx = cv.getContext('2d');
        const bg = document.createElement('canvas'); bg.width = bg.height = 260;
        (function () {
            const c = bg.getContext('2d'), img = c.createImageData(260, 260);
            for (let j = 0; j < 260; j++) for (let i = 0; i < 260; i++) {
                const x = LO + (i + 0.5) / 260 * (HI - LO), y = HI - (j + 0.5) / 260 * (HI - LO);
                const t = Math.min(ras(x, y) / 60, 1), k = (j * 260 + i) * 4;
                img.data[k] = Math.round(18 + t * 215); img.data[k + 1] = Math.round(40 + t * 200); img.data[k + 2] = Math.round(120 + t * 130); img.data[k + 3] = 255;
            }
            c.putImageData(img, 0, 0);
        })();
        const px = x => (x - LO) / (HI - LO) * 520, py = y => (HI - y) / (HI - LO) * 520;
        function draw() {
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(bg, 0, 0, 520, 520);
            ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(260, 0); ctx.lineTo(260, 520); ctx.moveTo(0, 260); ctx.lineTo(520, 260); ctx.stroke();
            S.X.forEach((p, i) => {
                const v = S.V[i];
                ctx.strokeStyle = 'rgba(255,152,0,.9)'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(px(p[0]), py(p[1])); ctx.lineTo(px(p[0] - v[0] * 1.3), py(p[1] - v[1] * 1.3)); ctx.stroke();
                ctx.fillStyle = '#e65100'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(px(p[0]), py(p[1]), 6, 0, 6.2832); ctx.fill(); ctx.stroke();
            });
            const g = S.GB;
            ctx.strokeStyle = '#69f0ae'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(px(g[0]), py(g[1]), 11, 0, 6.2832); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(px(g[0]) - 16, py(g[1])); ctx.lineTo(px(g[0]) + 16, py(g[1])); ctx.moveTo(px(g[0]), py(g[1]) - 16); ctx.lineTo(px(g[0]), py(g[1]) + 16); ctx.stroke();
            $q(rootEl, 'info').innerHTML = '<span>Iterasi</span><b>' + S.it + '</b><span>Evaluasi</span><b>' + (S.N * (S.it + 1)) + '</b><span>gbest (x, y)</span><b>(' + nf(S.GB[0], 2) + '; ' + nf(S.GB[1], 2) + ')</b><span>f(gbest)</span><b>' + nf(S.GF, 4) + '</b>';
            const msg = $q(rootEl, 'msg');
            if (S.GF < 0.01) { msg.className = 'pv-msg good'; msg.textContent = 'gbest sudah di dasar lembah terdalam (f < 0,01).'; }
            else if (S.it >= 30 && S.GF >= 0.5) { msg.className = 'pv-msg warn'; msg.textContent = 'Kawanan berkumpul di lembah lokal (f ≈ ' + nf(S.GF, 2) + '). PSO tidak menjamin menemukan optimum global; coba seed baru atau tambah jumlah partikel.'; }
            else { msg.className = 'pv-msg'; msg.textContent = 'Tekan “Putar” dan perhatikan kawanan menyebar dulu, lalu menyempit ke arah gbest.'; }
        }
        function reset() { S = psoNew(mulberry32(seed), Math.round(st.N)); draw(); }
        function stop() { if (timer) { clearInterval(timer); timer = null; $q(rootEl, 'play').innerHTML = '<i class="fa-solid fa-play"></i> Putar'; } }
        function stepOnce() { psoStep(S, st.w, st.c1, st.c2); draw(); }
        bindSliders(rootEl, st, k => { if (k === 'N') { stop(); reset(); } }, { N: v => String(Math.round(v)), w: v => nf(v, 2), c1: v => nf(v, 1), c2: v => nf(v, 1) });
        $q(rootEl, 'step').addEventListener('click', () => { stop(); stepOnce(); });
        $q(rootEl, 'play').addEventListener('click', () => {
            if (timer) { stop(); return; }
            $q(rootEl, 'play').innerHTML = '<i class="fa-solid fa-pause"></i> Jeda';
            timer = setInterval(() => { if (S.it >= 100) { stop(); return; } stepOnce(); }, 220);
        });
        $q(rootEl, 'reset').addEventListener('click', () => { stop(); reset(); });
        $q(rootEl, 'seed').addEventListener('click', () => { stop(); seed += 11; reset(); });
        reset();
    }

    /* ============================================================ 4. pso-lab */
    function stripSvg(rows, hi, wd) {
        const W = wd || 640, padL = 118, padR = 24, H = 60 + rows.length * 50 + 22;
        const X = v => padL + clamp(v, 0, hi) / hi * (W - padL - padR);
        let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Sebaran f akhir per percobaan">';
        for (let t = 0; t <= hi + 1e-9; t += 1) s += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="14" y2="' + (H - 26) + '" stroke="#eceff1"/><text x="' + X(t) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#607d8b">' + (t === hi ? '≥ ' + t : t) + '</text>';
        s += '<line x1="' + X(0) + '" x2="' + X(0) + '" y1="14" y2="' + (H - 26) + '" stroke="#2e7d32" stroke-width="2" stroke-dasharray="5 4"/><text x="' + (X(0) + 4) + '" y="10" font-size="11" font-weight="700" fill="#2e7d32">optimum f = 0</text>';
        rows.forEach((r, i) => {
            const y0 = 64 + i * 50;
            s += '<text x="' + (padL - 10) + '" y="' + (y0 + 4) + '" text-anchor="end" font-size="12" font-weight="700" fill="' + r.color + '">' + r.label + '</text>';
            const cnt = {};
            r.vals.slice().sort((a, b) => a - b).forEach(v => {
                const kk = Math.round(v / 0.12); cnt[kk] = (cnt[kk] || 0) + 1;
                const off = ((cnt[kk] - 1) % 4) - 1.5;
                s += '<circle cx="' + X(v).toFixed(1) + '" cy="' + (y0 + off * 7) + '" r="4.5" fill="' + r.color + '" fill-opacity=".6" stroke="' + r.color + '"/>';
            });
            const m = mean(r.vals);
            s += '<path d="M' + X(m).toFixed(1) + ',' + (y0 - 20) + ' l-5,-7 h10 z" fill="#1a2a4a"/><text x="' + X(m).toFixed(1) + '" y="' + (y0 - 30) + '" text-anchor="middle" font-size="10" fill="#1a2a4a">rata-rata ' + nf(m, 2) + '</text>';
        });
        return s + '</svg>';
    }
    function curveSvg(series, xmax, hi) {
        const W = 640, H = 240, L = 46, R = 14, T = 12, B = 38;
        const X = x => L + x / xmax * (W - L - R), Y = y => T + (1 - clamp(y, 0, hi) / hi) * (H - T - B);
        let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Kurva konvergensi">';
        for (let t = 0; t <= hi + 1e-9; t += hi / 4) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="#eceff1"/><text x="' + (L - 6) + '" y="' + (Y(t) + 4) + '" text-anchor="end" font-size="11" fill="#607d8b">' + nf(t, hi < 4 ? 1 : 0) + '</text>';
        for (let t = 0; t <= xmax; t += Math.max(1, Math.round(xmax / 5))) s += '<text x="' + X(t) + '" y="' + (H - 20) + '" text-anchor="middle" font-size="11" fill="#607d8b">' + t + '</text>';
        s += '<text x="' + (L + (W - L - R) / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="11.5" fill="#455a64">iterasi (evaluasi = N × (iterasi + 1))</text>';
        series.forEach(se => { s += '<polyline fill="none" stroke="' + se.color + '" stroke-width="2.4" points="' + se.vals.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ') + '"/>'; });
        return s + '</svg>';
    }
    function initLab(rootEl) {
        const st = { N: 20, w: 0.7, c1: 1.5, c2: 1.5, T: 50 };
        let seed = 100;
        const PRE = [
            ['Setelan dasar', { N: 20, w: 0.7, c1: 1.5, c2: 1.5, T: 50 }],
            ['w kecil (0,4)', { N: 20, w: 0.4, c1: 1.5, c2: 1.5, T: 50 }],
            ['w besar (0,9)', { N: 20, w: 0.9, c1: 1.5, c2: 1.5, T: 50 }],
            ['Partikel sedikit (5)', { N: 5, w: 0.7, c1: 1.5, c2: 1.5, T: 50 }],
            ['Partikel banyak (50)', { N: 50, w: 0.7, c1: 1.5, c2: 1.5, T: 50 }],
            ['Hanya kognitif (c2 = 0)', { N: 20, w: 0.7, c1: 2.5, c2: 0, T: 50 }],
            ['Hanya sosial (c1 = 0)', { N: 20, w: 0.7, c1: 0, c2: 2.5, T: 50 }]
        ];
        rootEl.classList.add('viz', 'pv');
        rootEl.innerHTML =
            '<div class="pv-row"><b>Coba setelan:</b>' + PRE.map((p, i) => '<button type="button" class="viz-btn secondary" data-pre="' + i + '">' + p[0] + '</button>').join('') + '</div>' +
            '<div class="pv-grid">' + slider('N', 'Jumlah partikel N', 5, 60, 5, 20) + slider('w', 'Bobot inersia w', 0, 1.2, 0.05, 0.7) + slider('c1', 'Kognitif c1', 0, 3, 0.1, 1.5) + slider('c2', 'Sosial c2', 0, 3, 0.1, 1.5) + slider('T', 'Jumlah iterasi', 10, 100, 10, 50) + '</div>' +
            '<div class="pv-row"><button type="button" class="viz-btn" data-role="ulang"><i class="fa-solid fa-dice"></i> Seed berikutnya</button><span class="pv-note" style="margin:0" data-role="seedinfo"></span></div>' +
            '<div class="pv-card" data-role="stat"></div>' +
            '<div class="pv-card"><h5>f akhir tiap percobaan (30 percobaan, jumlah evaluasi sama dengan tebakan acak)</h5><div data-role="strip"></div>' +
            '<div class="pv-leg"><span style="--c:#00838f">PSO</span><span style="--c:#e65100">tebak acak</span></div></div>' +
            '<div class="pv-card"><h5>Rata-rata f terbaik menurut iterasi</h5><div data-role="curve"></div><div class="pv-leg"><span style="--c:#00838f">PSO</span><span style="--c:#e65100">tebak acak</span></div></div>' +
            '<div class="pv-msg" data-role="msg"></div>';
        function render() {
            const R = 30, N = Math.round(st.N), T = st.T, evals = N * (T + 1);
            const pso = [], rs = [];
            for (let s = 0; s < R; s++) { pso.push(psoRun(seed + s, { N: N, T: T, w: st.w, c1: st.c1, c2: st.c2 })); rs.push(randRun(seed + 5000 + s, evals, N, T)); }
            const pv = pso.map(r => r.best), rv = rs.map(r => r.best);
            const row = (nm, v, c) => '<tr><td style="color:' + c + ';font-weight:700">' + nm + '</td><td>' + nf(mean(v), 3) + '</td><td>' + nf(sd(v), 3) + '</td><td>' + v.filter(x => x < 0.01).length + ' / 30</td><td>' + v.filter(x => x < 1).length + ' / 30</td><td>' + evals + '</td></tr>';
            $q(rootEl, 'stat').innerHTML = '<table><thead><tr><th>Metode</th><th>Rata-rata f</th><th>SD</th><th>f &lt; 0,01 (tepat)</th><th>f &lt; 1 (dekat)</th><th>Evaluasi</th></tr></thead><tbody>' + row('PSO', pv, '#00838f') + row('Tebak acak', rv, '#e65100') + '</tbody></table>' +
                '<p class="pv-note">Minimisasi: makin kecil f makin baik. “Tepat” berarti sampai dasar lembah terdalam; “dekat” berarti setidaknya masuk lembah terdalam atau tetangganya.</p>';
            $q(rootEl, 'strip').innerHTML = stripSvg([{ label: 'PSO', vals: pv, color: '#00838f' }, { label: 'Tebak acak', vals: rv, color: '#e65100' }], 4);
            const pc = [], rc = [];
            for (let t = 0; t <= T; t++) { pc.push(mean(pso.map(r => r.curve[t]))); rc.push(mean(rs.map(r => r.curve[t]))); }
            $q(rootEl, 'curve').innerHTML = curveSvg([{ vals: rc, color: '#e65100' }, { vals: pc, color: '#00838f' }], T, Math.max(4, Math.ceil(Math.max(pc[0], rc[0]))));
            const msg = $q(rootEl, 'msg'), hit = pv.filter(x => x < 0.01).length;
            let t, kls = 'pv-msg warn';
            if (N <= 8) t = 'Kawanan yang kecil kurang beragam: banyak percobaan terjebak di lembah lokal (f ≈ 1 atau 2). Sebarannya lebar, jadi satu percobaan tidak cukup untuk menyimpulkan.';
            else if (st.c2 === 0) t = 'Tanpa tarikan sosial partikel tidak saling belajar, sehingga PSO berubah menjadi N pencarian terpisah dan hasilnya jauh lebih buruk.';
            else if (st.w >= 0.85) t = 'Inersia besar membuat partikel terus melaju dan sulit menetap di dasar lembah: banyak percobaan berakhir dekat optimum (f < 1) tetapi sedikit yang tepat (f < 0,01).';
            else if (mean(pv) < mean(rv)) { t = 'PSO lebih baik daripada tebakan acak dengan jumlah evaluasi yang sama (rata-rata ' + nf(mean(pv), 3) + ' berbanding ' + nf(mean(rv), 3) + '), dengan ' + hit + ' dari 30 percobaan tepat. Tetap laporkan sebarannya, bukan hanya percobaan yang terbaik.'; kls = 'pv-msg good'; }
            else t = 'Pada setelan ini PSO tidak lebih baik daripada tebakan acak. Setelan perlu disesuaikan, dan perbandingan dengan pembanding sederhana tetap wajib.';
            msg.className = kls; msg.textContent = t;
            $q(rootEl, 'seedinfo').textContent = 'seed dasar = ' + seed + ' (percobaan ke-1 memakai ' + seed + ', ke-2 memakai ' + (seed + 1) + ', dan seterusnya)';
        }
        bindSliders(rootEl, st, render, { N: v => String(Math.round(v)), w: v => nf(v, 2), c1: v => nf(v, 1), c2: v => nf(v, 1), T: v => String(v) });
        rootEl.querySelectorAll('[data-pre]').forEach(b => b.addEventListener('click', () => setSliders(rootEl, PRE[+b.dataset.pre][1])));
        $q(rootEl, 'ulang').addEventListener('click', () => { seed += 100; render(); });
        render();
    }

    /* ---------------------------------------------------------------- init */
    const INIT = { 'pso-1d': init1d, 'pso-vektor': initVektor, 'pso-swarm': initSwarm, 'pso-lab': initLab };
    function boot() {
        const doc = root.document;
        const targets = Array.from(doc.querySelectorAll('[data-viz]')).filter(el => INIT[el.dataset.viz]);
        if (!targets.length) return;
        installCSS();
        targets.forEach(el => {
            try { INIT[el.dataset.viz](el); }
            catch (err) { if (root.console) root.console.error('pso-viz:', el.dataset.viz, err); }
        });
    }
    root.PSOViz = { ras: ras, psoRun: psoRun, randRun: randRun, sim1d: sim1d, yP: yP, mulberry32: mulberry32, INIT: INIT };
    if (typeof module !== 'undefined' && module.exports) module.exports = root.PSOViz;
    if (root.document) {
        if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot);
        else boot();
    }
})(typeof window !== 'undefined' ? window : globalThis);
