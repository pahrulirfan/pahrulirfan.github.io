/*!
 * ga-viz.js — Visualisasi interaktif Algoritma Genetika (GA)
 * untuk materi Kecerdasan Buatan (MKL1303131), Pertemuan 14 (Sub-CPMK8), halaman materi-8.html.
 *
 * Memakai tampilan dasar (.viz, .viz-btn) dari style.css. Mesin ditulis ulang dengan JavaScript murni.
 * Data dan algoritma sama dengan slide "08. Algoritma Genetika" dan berkas ga_knapsack.py:
 *   - contoh hitung: 5 proyek perbaikan jalan (biaya 4,3,5,2,6; manfaat 7,5,9,3,11; anggaran 10)
 *   - percobaan: 24 proyek buatan (seed 2026), anggaran 198, optimum pasti 478
 * Angka percobaan di browser tidak harus sama dengan tabel slide, karena pembangkit bilangan acaknya
 * berbeda dari random Python; polanya (rata-rata, sebaran, perbandingan dengan tebakan acak) sama.
 *
 * Pemakaian: <div data-viz="..."> lalu muat file ini.
 *   data-viz="ga-kromosom"  menyusun kromosom 5 bit, menghitung biaya, manfaat, kebugaran; daftar 32 kombinasi
 *   data-viz="ga-generasi"  satu generasi lengkap: roulette, crossover, mutasi, generasi baru
 *   data-viz="ga-lab"       percobaan 30 kali: pm, ukuran populasi, pc, elitisme; dibanding tebakan acak
 */
(function (root) {
    'use strict';

    /* ---------------------------------------------------------------- util */
    const nf = (x, d) => {
        d = d === undefined ? 2 : d;
        return (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace('.', ',').replace('-', '−');
    };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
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
    let UID = 0;
    function slider(role, label, min, max, step, val) {
        const id = 'og' + (++UID);
        return '<div class="og-sl"><label for="' + id + '"><span>' + label + '</span><output data-o="' + role + '"></output></label>' +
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
            inp.addEventListener('input', () => { sync(); render(); });
            sync();
        });
    }
    function setSliders(rootEl, vals) {
        Object.keys(vals).forEach(k => {
            const inp = rootEl.querySelector('input[data-s="' + k + '"]');
            if (inp) { inp.value = vals[k]; inp.dispatchEvent(new Event('input')); }
        });
    }
    const bitsHtml = (arr, cls) => '<span class="og-bits ' + (cls || '') + '">' + arr.map(b => '<i class="b' + b + '">' + b + '</i>').join('') + '</span>';
    const $q = (el, role) => el.querySelector('[data-role="' + role + '"]');

    const CSS = [
        '.og{font-size:.95em}',
        '.og .og-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 10px}',
        '.og .og-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px 18px;margin:0 0 10px}',
        '.og .og-sl label{display:flex;justify-content:space-between;gap:8px;font-size:.86em;font-weight:600;color:#1a2a4a}',
        '.og .og-sl output{font-variant-numeric:tabular-nums;color:#1565c0}',
        '.og .og-sl input[type=range]{width:100%}',
        '.og .og-bits{display:inline-flex;gap:3px;vertical-align:middle}',
        '.og .og-bits i{display:inline-flex;align-items:center;justify-content:center;width:1.55em;height:1.55em;border-radius:5px;font-style:normal;font-weight:700;font-family:Consolas,Monaco,monospace;border:1.5px solid #b0c4de;background:#fff;color:#607d8b}',
        '.og .og-bits i.b1{background:#1565c0;border-color:#1565c0;color:#fff}',
        '.og .og-bits.sm i{width:1.3em;height:1.3em;font-size:.88em;border-radius:4px}',
        '.og .og-bits i.mut{outline:3px solid #e65100;outline-offset:1px}',
        '.og .og-bits i.cutL{margin-right:5px}',
        '.og .og-pick{display:inline-flex;gap:6px;flex-wrap:wrap}',
        '.og button.og-bit{display:inline-flex;flex-direction:column;align-items:center;min-width:64px;padding:6px 8px;border:2px solid #b0c4de;border-radius:10px;background:#fff;color:#607d8b;font:inherit;cursor:pointer}',
        '.og button.og-bit b{font-size:1.25em;font-family:Consolas,Monaco,monospace}',
        '.og button.og-bit small{font-size:.74em;line-height:1.3}',
        '.og button.og-bit.on{background:#1565c0;border-color:#1565c0;color:#fff}',
        '.og button.og-bit:hover{border-color:#1565c0}',
        '.og .og-card{background:#fff;border:1px solid #e3e8f0;border-radius:10px;padding:10px 14px;margin:0 0 12px}',
        '.og .og-card h5{margin:0 0 6px;font-size:.95em;color:#1a2a4a}',
        '.og .og-card h5 span{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#1a2a4a;color:#fff;font-size:.8em;margin-right:6px}',
        '.og table{width:100%;font-size:.9em;margin:6px 0}',
        '.og th,.og td{padding:6px 10px;text-align:right}',
        '.og th:first-child,.og td:first-child{text-align:left}',
        '.og th{padding:8px 10px;font-size:.84em;font-weight:600}',
        '.og tr.hl td{background:#fff8e1}',
        '.og tr.bad td{color:#b0b8c4}',
        '.og tr.best td{background:#e8f5e9;font-weight:700}',
        '.og .og-big{font-weight:700;font-size:1.15em;color:#1565c0}',
        '.og .og-ok{color:#2e7d32;font-weight:700}.og .og-no{color:#c62828;font-weight:700}',
        '.og .og-nw td,.og .og-nw th{white-space:nowrap}',
        '.og .og-note{font-size:.84em;color:#607d8b;line-height:1.55;margin:6px 0 0}',
        '.og .og-stripwrap{position:relative;margin:26px 0 6px}',
        '.og .og-strip{display:flex;height:30px;border-radius:6px;overflow:hidden;border:1px solid #b0c4de}',
        '.og .og-strip>div{display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:.82em;white-space:nowrap}',
        '.og .og-stripwrap .mk{position:absolute;top:-4px;bottom:-4px;width:0;border-left:2px dashed #e65100;pointer-events:none}',
        '.og .og-stripwrap .mk b{position:absolute;top:-19px;left:-12px;font-size:.74em;color:#e65100;background:#fff;padding:0 4px;border-radius:3px;border:1px solid #ffcc80}',
        '.og .og-msg{background:#f5f8ff;border-left:4px solid #1565c0;border-radius:0 8px 8px 0;padding:8px 12px;line-height:1.55;margin:8px 0 0}',
        '.og .og-msg.warn{background:#fff8e1;border-left-color:#e65100}',
        '.og .og-msg.good{background:#e8f5e9;border-left-color:#2e7d32}',
        '.og .og-cmp{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
        '.og .og-det{margin:8px 0 0}.og .og-det>summary{cursor:pointer;font-weight:600;color:#1565c0}',
        '.og .og-scroll{max-height:340px;overflow:auto;margin-top:6px}',
        '.og svg text{font-family:"Segoe UI",Tahoma,sans-serif}',
        '.og .og-leg{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:.82em;color:#546e7a;margin-top:4px}',
        '.og .og-leg span::before{content:"";display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:5px;vertical-align:-1px;background:var(--c)}',
        '@media (max-width:760px){.og .og-cmp{grid-template-columns:1fr}}'
    ].join('\n');

    function installCSS() {
        const st = root.document.createElement('style');
        st.textContent = CSS;
        root.document.head.appendChild(st);
    }

    /* ======================================================= 1. kromosom */
    const BIAYA = [4, 3, 5, 2, 6], MANFAAT = [7, 5, 9, 3, 11], NAMA = 'ABCDE', ANGGARAN = 10;
    function evalK(bits) {
        let c = 0, m = 0;
        bits.forEach((b, i) => { if (b) { c += BIAYA[i]; m += MANFAAT[i]; } });
        return { c: c, m: m, ok: c <= ANGGARAN, f: c <= ANGGARAN ? m : 0 };
    }
    const toBits = s => s.split('').map(Number);
    const semua32 = (function () {
        const out = [];
        for (let n = 0; n < 32; n++) {
            const bits = [4, 3, 2, 1, 0].map(k => (n >> k) & 1);
            out.push({ bits: bits, e: evalK(bits) });
        }
        return out;
    })();

    function initKromosom(rootEl) {
        let bits = toBits('10100');
        rootEl.classList.add('viz', 'og');
        rootEl.innerHTML =
            '<div class="og-row"><b>Pilih proyek (klik untuk mengubah 0 / 1):</b></div>' +
            '<div class="og-row og-pick" data-role="pick">' + NAMA.split('').map((n, i) =>
                '<button type="button" class="og-bit" data-i="' + i + '"><small>Proyek ' + n + '</small><b></b><small>biaya ' + BIAYA[i] + ' · manfaat ' + MANFAAT[i] + '</small></button>').join('') + '</div>' +
            '<div class="og-row"><span style="font-size:.86em;color:#607d8b">Contoh cepat:</span>' +
            ['10100', '10001', '11111', '00000', '11010'].map(s => '<button type="button" class="viz-btn secondary" data-pre="' + s + '">' + s + '</button>').join('') + '</div>' +
            '<div class="og-card" data-role="out"></div>' +
            '<details class="og-det"><summary>Lihat seluruh 32 kombinasi (pencarian menyeluruh / exhaustive search)</summary><div class="og-scroll" data-role="all"></div>' +
            '<p class="og-note">Dengan 5 proyek, komputer cukup memeriksa 2⁵ = 32 kombinasi. Dengan 24 proyek sudah 2²⁴ = 16.777.216 kombinasi, dan dengan 50 proyek sekitar 1,1 × 10¹⁵: pemeriksaan satu per satu tidak lagi layak. Itulah alasan memakai GA.</p></details>';
        function render() {
            const e = evalK(bits);
            rootEl.querySelectorAll('.og-bit').forEach((b, i) => {
                b.classList.toggle('on', !!bits[i]);
                b.querySelector('b').textContent = bits[i];
            });
            const dipilih = bits.map((b, i) => b ? NAMA[i] : null).filter(Boolean);
            $q(rootEl, 'out').innerHTML =
                '<p>Kromosom ' + bitsHtml(bits) + ' berarti mengerjakan proyek <b>' + (dipilih.length ? dipilih.join(', ') : '(tidak ada)') + '</b>.</p>' +
                '<table><tbody>' +
                '<tr><td>Total biaya</td><td>' + (bits.map((b, i) => b ? BIAYA[i] : null).filter(x => x !== null).join(' + ') || '0') + ' = <b>' + e.c + '</b> (anggaran ' + ANGGARAN + ')</td></tr>' +
                '<tr><td>Total manfaat</td><td>' + (bits.map((b, i) => b ? MANFAAT[i] : null).filter(x => x !== null).join(' + ') || '0') + ' = <b>' + e.m + '</b></td></tr>' +
                '<tr><td>Layak?</td><td>' + (e.ok ? '<span class="og-ok">layak (' + e.c + ' ≤ ' + ANGGARAN + ')</span>' : '<span class="og-no">melebihi anggaran (' + e.c + ' &gt; ' + ANGGARAN + ')</span>') + '</td></tr>' +
                '<tr><td>Kebugaran f</td><td><span class="og-big">' + e.f + '</span>' + (e.ok ? '' : ' <small>(dibuat 0: penalti paling sederhana untuk solusi tidak layak)</small>') + '</td></tr>' +
                '</tbody></table>' +
                (e.f === 18 ? '<div class="og-msg good">Ini optimum pasti: tidak ada kombinasi layak lain yang manfaatnya lebih besar dari 18.</div>' : '');
            const urut = semua32.slice().sort((a, b) => b.e.f - a.e.f || a.bits.join('').localeCompare(b.bits.join('')));
            const jmlLayak = semua32.filter(x => x.e.ok).length;
            const key = bits.join('');
            $q(rootEl, 'all').innerHTML = '<p class="og-note" style="margin-top:0">' + jmlLayak + ' dari 32 kombinasi layak. Diurutkan dari kebugaran tertinggi.</p><table><thead><tr><th>Kromosom</th><th>Biaya</th><th>Manfaat</th><th>Kebugaran</th></tr></thead><tbody>' +
                urut.map((x, i) => '<tr class="' + (x.bits.join('') === key ? 'hl ' : '') + (!x.e.ok ? 'bad ' : '') + (i === 0 ? 'best' : '') + '"><td>' + bitsHtml(x.bits, 'sm') + '</td><td>' + x.e.c + '</td><td>' + x.e.m + '</td><td>' + x.e.f + '</td></tr>').join('') + '</tbody></table>';
        }
        rootEl.querySelectorAll('.og-bit').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i; bits[i] = 1 - bits[i]; render(); }));
        rootEl.querySelectorAll('[data-pre]').forEach(b => b.addEventListener('click', () => { bits = toBits(b.dataset.pre); render(); }));
        render();
    }

    /* ======================================================= 2. satu generasi */
    function initGenerasi(rootEl) {
        const POP0 = ['10100', '01001', '11010', '00110'].map(toBits);
        const PRESET = { r0: 0.10, r1: 0.45, r2: 0.60, r3: 0.15, c0: 0.35, c1: 0.90, pc: 0.8, t0: 2, t1: 2 };
        const st = Object.assign({}, PRESET);
        let flips = { '1-3': true };
        rootEl.classList.add('viz', 'og');
        rootEl.innerHTML =
            '<div class="og-row"><button type="button" class="viz-btn" data-role="slide">Angka pada slide</button>' +
            '<button type="button" class="viz-btn secondary" data-role="acak">Undi bilangan acak baru</button>' +
            '<span class="og-note" style="margin:0">Populasi awal diberikan (bukan diacak) agar hitungannya dapat diikuti. N = 4, anggaran 10.</span></div>' +
            '<div class="og-card"><h5><span>1</span>Hitung kebugaran dan peluang pilih</h5><div data-role="s1"></div></div>' +
            '<div class="og-card"><h5><span>2</span>Seleksi roulette: empat putaran, tiap putaran satu bilangan R di antara 0 dan 1</h5>' +
            '<div class="og-grid">' + [0, 1, 2, 3].map(i => slider('r' + i, 'R putaran ' + (i + 1), 0, 0.99, 0.01, PRESET['r' + i])).join('') + '</div>' +
            '<div data-role="s2"></div></div>' +
            '<div class="og-card"><h5><span>3</span>Crossover satu titik: pasangan 1 = induk 1 × 2, pasangan 2 = induk 3 × 4</h5>' +
            '<div class="og-grid">' + slider('pc', 'Peluang crossover pc', 0, 1, 0.05, PRESET.pc) + slider('c0', 'R pasangan 1', 0, 0.99, 0.01, PRESET.c0) + slider('c1', 'R pasangan 2', 0, 0.99, 0.01, PRESET.c1) +
            slider('t0', 'Titik potong pasangan 1', 1, 4, 1, PRESET.t0) + slider('t1', 'Titik potong pasangan 2', 1, 4, 1, PRESET.t1) + '</div>' +
            '<div data-role="s3"></div></div>' +
            '<div class="og-card"><h5><span>4</span>Mutasi: klik sebuah gen untuk membaliknya (pm = 0,05 per gen, jadi biasanya hanya sekitar satu gen)</h5><div data-role="s4"></div></div>' +
            '<div class="og-card"><h5><span>5</span>Generasi 2</h5><div data-role="s5"></div></div>';

        function pilihInduk(R, cum) { for (let j = 0; j < cum.length; j++) if (R <= cum[j]) return j; return cum.length - 1; }
        function render() {
            const E = POP0.map(evalK);
            const tot = E.reduce((s, e) => s + e.f, 0);
            const p = E.map(e => e.f / tot);
            const cum = []; p.reduce((s, x, i) => (cum[i] = s + x, s + x), 0);
            $q(rootEl, 's1').innerHTML = '<table><thead><tr><th>Kromosom</th><th>Biaya</th><th>Manfaat</th><th>f</th><th>Peluang p = f/Σf</th><th>Kumulatif</th></tr></thead><tbody>' +
                POP0.map((k, i) => '<tr><td>' + bitsHtml(k, 'sm') + '</td><td>' + E[i].c + '</td><td>' + E[i].m + '</td><td><b>' + E[i].f + '</b></td><td>' + nf(p[i], 4) + '</td><td>' + nf(cum[i], 4) + '</td></tr>').join('') +
                '</tbody></table><p class="og-note">Σf = ' + tot + ', rata-rata = ' + nf(tot / 4, 2) + ', terbaik = ' + Math.max.apply(null, E.map(e => e.f)) + '.</p>';
            const warna = ['#1565c0', '#00838f', '#6a1b9a', '#e65100'];
            const rs = [st.r0, st.r1, st.r2, st.r3];
            const par = rs.map(R => pilihInduk(R, cum));
            $q(rootEl, 's2').innerHTML = '<div class="og-stripwrap"><div class="og-strip">' + p.map((x, i) => '<div style="width:' + (x * 100).toFixed(2) + '%;background:' + warna[i] + '">' + POP0[i].join('') + '</div>').join('') + '</div>' +
                rs.map((R, i) => '<span class="mk" style="left:' + (R * 100).toFixed(1) + '%"><b>R' + (i + 1) + '</b></span>').join('') + '</div>' +
                '<p class="og-note" style="margin-top:8px">Lebar tiap potongan sebanding dengan peluangnya. Bilangan R jatuh pada potongan yang menentukan induk terpilih.</p>' +
                '<table><thead><tr><th>Putaran</th><th>R</th><th>Jatuh di</th><th>Induk terpilih</th></tr></thead><tbody>' +
                rs.map((R, i) => '<tr><td>' + (i + 1) + '</td><td>' + nf(R, 2) + '</td><td>≤ ' + nf(cum[par[i]], 4) + '</td><td>' + bitsHtml(POP0[par[i]], 'sm') + '</td></tr>').join('') + '</tbody></table>';
            const pars = par.map(j => POP0[j]);
            const kids = [], ket = [];
            [0, 1].forEach(q => {
                const a = pars[2 * q], b = pars[2 * q + 1], R = st['c' + q], t = st['t' + q];
                const jadi = R < st.pc;
                if (jadi) { kids.push(a.slice(0, t).concat(b.slice(t)), b.slice(0, t).concat(a.slice(t))); }
                else { kids.push(a.slice(), b.slice()); }
                ket.push({ a: a, b: b, R: R, t: t, jadi: jadi });
            });
            $q(rootEl, 's3').innerHTML = '<div style="overflow-x:auto"><table class="og-nw"><thead><tr><th>Pasangan</th><th>Induk</th><th>R</th><th>Crossover?</th><th>Anak</th></tr></thead><tbody>' +
                ket.map((k, q) => '<tr><td>' + (q + 1) + '</td><td>' + bitsHtml(k.a, 'sm') + ' × ' + bitsHtml(k.b, 'sm') + '</td><td>' + nf(k.R, 2) + (k.R < st.pc ? ' &lt; ' : ' ≥ ') + nf(st.pc, 2) + '</td><td>' +
                    (k.jadi ? '<span class="og-ok">ya, potong setelah gen ke-' + k.t + '</span>' : '<span class="og-no">tidak, anak = salinan induk</span>') + '</td><td>' +
                    bitsHtml(kids[2 * q], 'sm') + ' ' + bitsHtml(kids[2 * q + 1], 'sm') + '</td></tr>').join('') + '</tbody></table></div>';
            const fin = kids.map((k, c) => k.map((g, j) => flips[c + '-' + j] ? 1 - g : g));
            $q(rootEl, 's4').innerHTML = '<table><tbody>' + kids.map((k, c) =>
                '<tr><td>Anak ' + (c + 1) + '</td><td><span class="og-bits">' + k.map((g, j) =>
                    '<i class="b' + (flips[c + '-' + j] ? 1 - g : g) + (flips[c + '-' + j] ? ' mut' : '') + '" data-c="' + c + '" data-j="' + j + '" style="cursor:pointer" title="klik untuk membalik gen ini">' + (flips[c + '-' + j] ? 1 - g : g) + '</i>').join('') + '</span></td>' +
                '<td>' + (k.some((g, j) => flips[c + '-' + j]) ? bitsHtml(k, 'sm') + ' → ' + bitsHtml(fin[c], 'sm') : 'tidak berubah') + '</td></tr>').join('') + '</tbody></table>' +
                '<p class="og-note">Gen yang bergaris oranye telah dibalik. Pada contoh slide hanya gen ke-4 anak ke-2 yang mendapat R = 0,03 &lt; 0,05, sehingga 01100 menjadi 01110.</p>';
            $q(rootEl, 's4').querySelectorAll('i[data-c]').forEach(el => el.addEventListener('click', () => {
                const key = el.dataset.c + '-' + el.dataset.j;
                if (flips[key]) delete flips[key]; else flips[key] = true;
                render();
            }));
            const E2 = fin.map(evalK), tot2 = E2.reduce((s, e) => s + e.f, 0), best2 = Math.max.apply(null, E2.map(e => e.f));
            const best1 = Math.max.apply(null, E.map(e => e.f));
            $q(rootEl, 's5').innerHTML = '<table><thead><tr><th>Kromosom</th><th>Biaya</th><th>Manfaat</th><th>Kebugaran f</th></tr></thead><tbody>' +
                fin.map((k, i) => '<tr class="' + (E2[i].f === best2 && best2 > 0 ? 'best' : '') + '"><td>' + bitsHtml(k, 'sm') + '</td><td>' + E2[i].c + '</td><td>' + E2[i].m + '</td><td>' + E2[i].f + (E2[i].ok ? '' : ' <small>(melebihi anggaran)</small>') + '</td></tr>').join('') + '</tbody></table>' +
                '<div class="og-cmp"><p>Generasi 1: Σf = <b>' + tot + '</b>, rata-rata <b>' + nf(tot / 4, 2) + '</b>, terbaik <b>' + best1 + '</b></p><p>Generasi 2: Σf = <b>' + tot2 + '</b>, rata-rata <b>' + nf(tot2 / 4, 2) + '</b>, terbaik <b>' + best2 + '</b></p></div>' +
                '<div class="og-msg ' + (tot2 > tot ? 'good' : 'warn') + '">' +
                (tot2 > tot ? 'Rata-rata kebugaran naik dari ' + nf(tot / 4, 2) + ' menjadi ' + nf(tot2 / 4, 2) + '. ' : 'Pada satu generasi ini rata-rata kebugaran tidak naik. ') +
                'GA bersifat acak: satu generasi bisa naik atau turun. Klik “Undi bilangan acak baru” beberapa kali untuk melihatnya. Yang diharapkan adalah tren setelah banyak generasi.' +
                (best2 === 18 ? ' Anak terbaik sudah mencapai optimum pasti (18).' : '') + '</div>';
        }
        bindSliders(rootEl, st, render, { r0: v => nf(v, 2), r1: v => nf(v, 2), r2: v => nf(v, 2), r3: v => nf(v, 2), c0: v => nf(v, 2), c1: v => nf(v, 2), pc: v => nf(v, 2), t0: v => 'setelah gen ' + v, t1: v => 'setelah gen ' + v });
        $q(rootEl, 'slide').addEventListener('click', () => { flips = { '1-3': true }; setSliders(rootEl, PRESET); render(); });
        $q(rootEl, 'acak').addEventListener('click', () => {
            const r = () => Math.round(Math.random() * 99) / 100;
            flips = {};
            for (let c = 0; c < 4; c++) for (let j = 0; j < 5; j++) if (Math.random() < 0.05) flips[c + '-' + j] = true;
            setSliders(rootEl, { r0: r(), r1: r(), r2: r(), r3: r(), c0: r(), c1: r(), t0: 1 + Math.floor(Math.random() * 4), t1: 1 + Math.floor(Math.random() * 4) });
            render();
        });
        render();
    }

    /* ======================================================= 3. laboratorium */
    const W24 = [8, 15, 21, 21, 25, 8, 12, 24, 24, 22, 18, 30, 23, 22, 28, 29, 29, 20, 29, 29, 23, 19, 12, 5];
    const V24 = [49, 15, 17, 28, 16, 38, 10, 53, 41, 53, 30, 23, 35, 26, 32, 32, 34, 57, 42, 50, 14, 56, 31, 15];
    const CAP = 198, OPT = 478, NG = 24;
    function fit24(k) {
        let w = 0, v = 0;
        for (let i = 0; i < NG; i++) if (k[i]) { w += W24[i]; v += V24[i]; }
        return w <= CAP ? v : 0;
    }
    /** Satu proses GA (roulette, crossover satu titik, mutasi per gen, elitisme opsional).
     *  Mengembalikan {best, curve}; curve[g] = terbaik sejauh ini setelah generasi g (g = 0..G). */
    function gaRun(rnd, o) {
        const N = o.N, G = o.G;
        let pop = [];
        for (let i = 0; i < N; i++) { const k = new Array(NG); for (let j = 0; j < NG; j++) k[j] = rnd() < 0.5 ? 0 : 1; pop.push(k); }
        let best = 0; const curve = [];
        for (let g = 0; g <= G; g++) {
            const f = pop.map(fit24);
            let ib = 0;
            for (let i = 0; i < N; i++) { if (f[i] > f[ib]) ib = i; }
            if (f[ib] > best) best = f[ib];
            curve.push(best);
            if (g === G) break;
            const elite = o.elit ? pop[ib].slice() : null;
            const tot = f.reduce((s, x) => s + x, 0);
            const pilih = () => {
                if (tot === 0) return pop[Math.floor(rnd() * N)];
                const x = rnd() * tot; let s = 0;
                for (let i = 0; i < N; i++) { s += f[i]; if (x <= s) return pop[i]; }
                return pop[N - 1];
            };
            const induk = []; for (let i = 0; i < N; i++) induk.push(pilih());
            const anak = [];
            for (let i = 0; i < N; i += 2) {
                let a = induk[i].slice(), b = induk[(i + 1) % N].slice();
                if (rnd() < o.pc) {
                    const t = 1 + Math.floor(rnd() * (NG - 1));
                    const a2 = a.slice(0, t).concat(b.slice(t)), b2 = b.slice(0, t).concat(a.slice(t));
                    a = a2; b = b2;
                }
                anak.push(a, b);
            }
            pop = anak.slice(0, N).map(k => k.map(x => (rnd() < o.pm ? 1 - x : x)));
            if (elite) pop[0] = elite;
        }
        return { best: best, curve: curve };
    }
    function randRun(rnd, evals, N, G) {
        let best = 0; const curve = [];
        let n = 0;
        for (let g = 0; g <= G; g++) {
            const sampai = (g + 1) * N;
            while (n < sampai) {
                const k = new Array(NG); for (let j = 0; j < NG; j++) k[j] = rnd() < 0.5 ? 0 : 1;
                const f = fit24(k); if (f > best) best = f; n++;
            }
            curve.push(best);
        }
        return { best: best, curve: curve };
    }
    function stripSvg(rows, lo, hi, opt, wd) {
        const W = wd || 640, padL = 118, padR = 20, H = 60 + rows.length * 50 + 22;
        const X = v => padL + (v - lo) / (hi - lo) * (W - padL - padR);
        let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Sebaran hasil terbaik per percobaan">';
        const step = (hi - lo) > 160 ? 40 : 20;
        for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) s += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="14" y2="' + (H - 26) + '" stroke="#eceff1"/><text x="' + X(t) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#607d8b">' + t + '</text>';
        s += '<line x1="' + X(opt) + '" x2="' + X(opt) + '" y1="14" y2="' + (H - 26) + '" stroke="#2e7d32" stroke-width="2" stroke-dasharray="5 4"/><text x="' + X(opt) + '" y="10" text-anchor="middle" font-size="11" font-weight="700" fill="#2e7d32">optimum ' + opt + '</text>';
        rows.forEach((r, i) => {
            const y0 = 64 + i * 50;
            s += '<text x="' + (padL - 10) + '" y="' + (y0 + 4) + '" text-anchor="end" font-size="12" font-weight="700" fill="' + r.color + '">' + esc(r.label) + '</text>';
            const cnt = {};
            r.vals.slice().sort((a, b) => a - b).forEach(v => {
                const kk = Math.round(v / 4); cnt[kk] = (cnt[kk] || 0) + 1;
                const off = (cnt[kk] - 1) % 3 - 1;
                s += '<circle cx="' + X(v).toFixed(1) + '" cy="' + (y0 + off * 9) + '" r="4.5" fill="' + r.color + '" fill-opacity=".6" stroke="' + r.color + '"/>';
            });
            const m = mean(r.vals);
            s += '<path d="M' + X(m).toFixed(1) + ',' + (y0 - 20) + ' l-5,-7 h10 z" fill="#1a2a4a"/><text x="' + X(m).toFixed(1) + '" y="' + (y0 - 30) + '" text-anchor="middle" font-size="10" fill="#1a2a4a">rata-rata ' + nf(m, 1) + '</text>';
        });
        return s + '</svg>';
    }
    function curveSvg(series, xmax, lo, hi, xlabel) {
        const W = 640, H = 250, L = 52, R = 14, T = 12, B = 38;
        const X = x => L + x / xmax * (W - L - R), Y = y => T + (1 - (y - lo) / (hi - lo)) * (H - T - B);
        let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Kurva konvergensi">';
        const step = (hi - lo) > 160 ? 40 : 20;
        for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="#eceff1"/><text x="' + (L - 6) + '" y="' + (Y(t) + 4) + '" text-anchor="end" font-size="11" fill="#607d8b">' + t + '</text>';
        for (let t = 0; t <= xmax; t += Math.max(1, Math.round(xmax / 5))) s += '<text x="' + X(t) + '" y="' + (H - 20) + '" text-anchor="middle" font-size="11" fill="#607d8b">' + t + '</text>';
        s += '<text x="' + (L + (W - L - R) / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="11.5" fill="#455a64">' + xlabel + '</text>';
        if (OPT <= hi) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(OPT) + '" y2="' + Y(OPT) + '" stroke="#2e7d32" stroke-dasharray="5 4"/>';
        series.forEach(se => {
            s += '<polyline fill="none" stroke="' + se.color + '" stroke-width="2.4" points="' + se.vals.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ') + '"/>';
        });
        return s + '</svg>';
    }

    function initLab(rootEl) {
        const st = { pm: 0.05, N: 30, pc: 0.8, G: 50 };
        let elit = false, seed = 1000;
        const PRE = [
            ['Tanpa mutasi (pm = 0)', { pm: 0, N: 30, pc: 0.8 }],
            ['Mutasi kecil (0,01)', { pm: 0.01, N: 30, pc: 0.8 }],
            ['Mutasi sedang (0,05)', { pm: 0.05, N: 30, pc: 0.8 }],
            ['Mutasi besar (0,30)', { pm: 0.3, N: 30, pc: 0.8 }],
            ['Populasi kecil (10)', { pm: 0.01, N: 10, pc: 0.8 }],
            ['Populasi besar (100)', { pm: 0.01, N: 100, pc: 0.8 }]
        ];
        rootEl.classList.add('viz', 'og');
        rootEl.innerHTML =
            '<div class="og-row"><b>Coba setelan:</b>' + PRE.map((p, i) => '<button type="button" class="viz-btn secondary" data-pre="' + i + '">' + p[0] + '</button>').join('') + '</div>' +
            '<div class="og-grid">' + slider('pm', 'Peluang mutasi pm (per gen)', 0, 0.5, 0.005, 0.05) + slider('N', 'Ukuran populasi N', 10, 100, 2, 30) + slider('pc', 'Peluang crossover pc', 0, 1, 0.05, 0.8) + slider('G', 'Jumlah generasi', 10, 100, 10, 50) + '</div>' +
            '<div class="og-row"><label class="vz-check" style="display:inline-flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-role="elit"> Elitisme (individu terbaik selalu ikut ke generasi berikutnya)</label>' +
            '<button type="button" class="viz-btn" data-role="ulang"><i class="fa-solid fa-dice"></i> Seed berikutnya</button><span class="og-note" style="margin:0" data-role="seedinfo"></span></div>' +
            '<div class="og-card" data-role="stat"></div>' +
            '<div class="og-card"><h5>Hasil terbaik tiap percobaan (30 percobaan, masing-masing dengan jumlah evaluasi yang sama)</h5><div data-role="strip"></div>' +
            '<div class="og-leg"><span style="--c:#1565c0">GA</span><span style="--c:#e65100">tebak acak</span><span style="--c:#2e7d32">garis hijau = optimum pasti (478, dari pemrograman dinamis)</span></div></div>' +
            '<div class="og-card"><h5>Rata-rata kebugaran terbaik menurut generasi</h5><div data-role="curve"></div>' +
            '<div class="og-leg"><span style="--c:#1565c0">GA</span><span style="--c:#e65100">tebak acak (jumlah evaluasi sama)</span></div></div>' +
            '<div class="og-msg" data-role="msg"></div>';
        function render() {
            const R = 30, G = st.G, N = Math.round(st.N);
            const o = { N: N, G: G, pc: st.pc, pm: st.pm, elit: elit };
            const ga = [], rs = [];
            for (let s = 0; s < R; s++) {
                ga.push(gaRun(mulberry32(seed + s), o));
                rs.push(randRun(mulberry32(seed + 5000 + s), (G + 1) * N, N, G));
            }
            const gv = ga.map(r => r.best), rv = rs.map(r => r.best);
            const evals = (G + 1) * N;
            const row = (nama, v, c) => '<tr><td style="color:' + c + ';font-weight:700">' + nama + '</td><td>' + nf(mean(v), 1) + ' ± ' + nf(sd(v), 1) + '</td><td>' + Math.min.apply(null, v) + '</td><td>' + Math.max.apply(null, v) + '</td><td>' + v.filter(x => x === OPT).length + ' / 30</td><td>' + evals + '</td></tr>';
            $q(rootEl, 'stat').innerHTML = '<table><thead><tr><th>Metode</th><th>Rata-rata ± SD</th><th>Min</th><th>Maks</th><th>Tepat optimum</th><th>Evaluasi</th></tr></thead><tbody>' + row('GA', gv, '#1565c0') + row('Tebak acak', rv, '#e65100') + '</tbody></table>';
            const lo = Math.max(0, Math.floor(Math.min.apply(null, gv.concat(rv)) / 20) * 20 - 20);
            $q(rootEl, 'strip').innerHTML = stripSvg([{ label: 'GA', vals: gv, color: '#1565c0' }, { label: 'Tebak acak', vals: rv, color: '#e65100' }], lo, 490, OPT);
            const gc = [], rc = [];
            for (let g = 0; g <= G; g++) { gc.push(mean(ga.map(r => r.curve[g]))); rc.push(mean(rs.map(r => r.curve[g]))); }
            const lo2 = Math.max(0, Math.floor(Math.min(gc[0], rc[0]) / 20) * 20 - 20);
            $q(rootEl, 'curve').innerHTML = curveSvg([{ vals: rc, color: '#e65100' }, { vals: gc, color: '#1565c0' }], G, lo2, 490, 'generasi');
            const sel = mean(gv) - mean(rv);
            const msg = $q(rootEl, 'msg');
            let t;
            if (st.pm === 0) t = 'Tanpa mutasi, populasi kehilangan keragaman: gen yang sudah hilang dari seluruh populasi tidak pernah muncul lagi, dan kurva mendatar di bawah optimum. Pada setelan ini GA bisa kalah dari tebakan acak.';
            else if (N <= 12) t = 'Populasi yang kecil hanya mengevaluasi sedikit calon solusi, dan keragamannya cepat habis. Perhatikan sebaran yang lebar (SD besar) dan rata-rata yang rendah.';
            else if (st.pm >= 0.25) t = 'Mutasi yang terlalu besar mengacak ulang hampir seluruh kromosom, sehingga pencarian mendekati tebakan acak dan solusi baik ikut rusak.';
            else if (sel > 0) t = 'Pada setelan ini GA unggul ' + nf(sel, 1) + ' poin dari tebakan acak dengan jumlah evaluasi yang sama. Tetapi hasil terbaik tiap percobaan berbeda-beda, jadi laporkan rata-rata, SD, dan sebarannya, bukan satu percobaan yang beruntung.';
            else t = 'Pada setelan ini GA tidak lebih baik daripada tebakan acak. GA bukan jaminan: parameter harus disetel dan hasilnya selalu dibandingkan dengan pembanding sederhana.';
            msg.className = 'og-msg' + (sel > 0 && st.pm > 0 && N > 12 && st.pm < 0.25 ? ' good' : ' warn');
            msg.textContent = t;
            $q(rootEl, 'seedinfo').textContent = 'seed dasar = ' + seed + ' (percobaan ke-1 memakai ' + seed + ', ke-2 memakai ' + (seed + 1) + ', dan seterusnya)';
        }
        bindSliders(rootEl, st, render, { pm: v => nf(v, 3), N: v => String(Math.round(v)), pc: v => nf(v, 2), G: v => String(v) });
        rootEl.querySelectorAll('[data-pre]').forEach(b => b.addEventListener('click', () => { setSliders(rootEl, PRE[+b.dataset.pre][1]); }));
        $q(rootEl, 'elit').addEventListener('change', e => { elit = e.target.checked; render(); });
        $q(rootEl, 'ulang').addEventListener('click', () => { seed += 100; render(); });
        render();
    }

    /* ---------------------------------------------------------------- init */
    const INIT = { 'ga-kromosom': initKromosom, 'ga-generasi': initGenerasi, 'ga-lab': initLab };
    function boot() {
        const doc = root.document;
        const targets = Array.from(doc.querySelectorAll('[data-viz]')).filter(el => INIT[el.dataset.viz]);
        if (!targets.length) return;
        installCSS();
        targets.forEach(el => {
            try { INIT[el.dataset.viz](el); }
            catch (err) { if (root.console) root.console.error('ga-viz:', el.dataset.viz, err); }
        });
    }
    root.GAViz = { evalK: evalK, gaRun: gaRun, randRun: randRun, fit24: fit24, W24: W24, V24: V24, CAP: CAP, OPT: OPT, mulberry32: mulberry32, INIT: INIT };
    if (typeof module !== 'undefined' && module.exports) module.exports = root.GAViz;
    if (root.document) {
        if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot);
        else boot();
    }
})(typeof window !== 'undefined' ? window : globalThis);
