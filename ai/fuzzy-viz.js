/*!
 * fuzzy-viz.js — simulasi interaktif logika fuzzy untuk halaman materi-7.html
 * (Kecerdasan Buatan, MKL1303131, Pertemuan 12–13, Sub-CPMK7).
 * Data sama dengan slide "07. Fuzzy v2.3".
 *   data-viz="fz-umur"       himpunan tegas dan fuzzy untuk umur
 *   data-viz="fz-suhu"       lima himpunan fuzzy temperatur
 *   data-viz="fz-operasi"    AND, OR, NOT
 *   data-viz="fz-tsukamoto"  produksi makanan kaleng ABC
 */
(function (root) {
    'use strict';

    const nf = (x, d) => String(Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).replace('.', ',');
    const ribu = x => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const naik = (x, a, b) => x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
    const turun = (x, a, b) => 1 - naik(x, a, b);
    const tri = (x, a, b, c) => x <= b ? naik(x, a, b) : turun(x, b, c);

    const UMUR = [
        { n: 'MUDA', c: '#4f46e5', f: x => turun(x, 25, 45) },
        { n: 'PAROBAYA', c: '#0d9488', f: x => tri(x, 25, 45, 65) },
        { n: 'TUA', c: '#d97706', f: x => naik(x, 45, 65) }
    ];
    const SUHU = [
        { n: 'DINGIN', c: '#4f46e5', f: x => turun(x, 15, 20) },
        { n: 'SEJUK', c: '#0d9488', f: x => tri(x, 15, 20, 25) },
        { n: 'NORMAL', c: '#16a34a', f: x => tri(x, 20, 25, 30) },
        { n: 'HANGAT', c: '#d97706', f: x => tri(x, 25, 30, 35) },
        { n: 'PANAS', c: '#e11d48', f: x => naik(x, 30, 35) }
    ];

    function tsukamoto(pmt, psd) {
        const turunP = turun(pmt, 1000, 5000), naikP = naik(pmt, 1000, 5000);
        const sedikit = turun(psd, 100, 600), banyak = naik(psd, 100, 600);
        const kurang = a => 7000 - 5000 * a, tambah = a => 2000 + 5000 * a;
        const rules = [
            ['R1', 'TURUN ∧ BANYAK → BERKURANG', turunP, banyak, kurang],
            ['R2', 'TURUN ∧ SEDIKIT → BERKURANG', turunP, sedikit, kurang],
            ['R3', 'NAIK ∧ BANYAK → BERTAMBAH', naikP, banyak, tambah],
            ['R4', 'NAIK ∧ SEDIKIT → BERTAMBAH', naikP, sedikit, tambah]
        ].map(r => { const a = Math.min(r[2], r[3]); return { id: r[0], teks: r[1], alpha: a, z: r[4](a) }; });
        const sa = rules.reduce((s, r) => s + r.alpha, 0);
        const saz = rules.reduce((s, r) => s + r.alpha * r.z, 0);
        return { turun: turunP, naik: naikP, sedikit: sedikit, banyak: banyak, rules: rules, sa: sa, saz: saz, z: saz / sa };
    }

    function slider(key, label, min, max, step, val) {
        return '<label class="fz-sl"><span>' + label + ' <output data-o="' + key + '"></output></span>' +
            '<input type="range" data-s="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></label>';
    }

    function grafik(sets, xmin, xmax, ticks, x, satuan) {
        const W = 640, H = 240, L = 36, R = 14, T = 24, B = 40;
        const px = v => L + (v - xmin) / (xmax - xmin) * (W - L - R);
        const py = m => H - B - m * (H - T - B);
        let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Grafik derajat keanggotaan">';
        s += '<path d="M' + L + ' ' + (T - 8) + 'V' + py(0) + 'H' + (W - R) + '" fill="none" stroke="#37474f"/>';
        s += '<text x="' + (L - 8) + '" y="' + (py(1) + 4) + '" class="fz-t" text-anchor="end">1</text>';
        s += '<text x="' + (L - 8) + '" y="' + (py(0) + 4) + '" class="fz-t" text-anchor="end">0</text>';
        ticks.forEach(t => { s += '<text x="' + px(t) + '" y="' + (py(0) + 16) + '" class="fz-t" text-anchor="middle">' + t + '</text>'; });
        s += '<text x="' + (W / 2) + '" y="' + (H - 4) + '" class="fz-t" text-anchor="middle">' + satuan + '</text>';
        sets.forEach(h => {
            let d = '';
            for (let i = 0; i <= 240; i++) {
                const v = xmin + (xmax - xmin) * i / 240;
                d += (i ? 'L' : 'M') + px(v).toFixed(1) + ' ' + py(h.f(v)).toFixed(1);
            }
            s += '<path d="' + d + '" fill="none" stroke="' + h.c + '" stroke-width="2.2"/>';
        });
        s += '<path d="M' + px(x) + ' ' + py(0) + 'V' + (T - 8) + '" stroke="#111827" stroke-dasharray="4 4"/>';
        sets.forEach(h => {
            const m = h.f(x);
            if (m > 0) s += '<circle cx="' + px(x) + '" cy="' + py(m) + '" r="4.5" fill="' + h.c + '"/>';
        });
        return s + '</svg>';
    }

    const batang = sets => x => sets.map(h => {
        const m = h.f(x);
        return '<div class="fz-bar"><span style="color:' + h.c + '">' + h.n + '</span><i><b style="width:' + (m * 100) + '%;background:' + h.c + '"></b></i><em>' + nf(m, 3) + '</em></div>';
    }).join('');

    function siapkan(el, kontrol, render) {
        el.classList.add('viz', 'fz');
        el.innerHTML = '<div class="fz-kontrol">' + kontrol + '</div><div class="fz-isi"></div>';
        const st = {};
        const inputs = el.querySelectorAll('input[data-s]');
        const jalan = () => {
            inputs.forEach(i => {
                st[i.dataset.s] = parseFloat(i.value);
                el.querySelector('output[data-o="' + i.dataset.s + '"]').textContent = String(st[i.dataset.s]).replace('.', ',');
            });
            el.querySelector('.fz-isi').innerHTML = render(st);
        };
        inputs.forEach(i => i.addEventListener('input', jalan));
        jalan();
    }

    const INIT = {
        'fz-umur': el => siapkan(el, slider('x', 'Umur (tahun):', 15, 75, 1, 40), st => {
            const tegas = st.x < 35 ? 'MUDA' : st.x <= 55 ? 'PAROBAYA' : 'TUA';
            return grafik(UMUR, 15, 75, [25, 35, 45, 55, 65], st.x, 'umur (tahun)') +
                '<p><b>Himpunan tegas:</b> ' + tegas + ' (satu kategori saja).</p><p><b>Himpunan fuzzy:</b></p>' + batang(UMUR)(st.x);
        }),
        'fz-suhu': el => siapkan(el, slider('x', 'Temperatur (°C):', 0, 40, 0.5, 22), st =>
            grafik(SUHU, 0, 40, [0, 15, 20, 25, 30, 35, 40], st.x, 'temperatur (°C)') + batang(SUHU)(st.x)),
        'fz-operasi': el => siapkan(el, slider('a', 'µ MUDA:', 0, 1, 0.05, 0.6) + slider('b', 'µ GAJI TINGGI:', 0, 1, 0.05, 0.8), st =>
            '<table class="small-table"><thead><tr><th>Operasi</th><th>Hitungan</th><th>Hasil</th></tr></thead><tbody>' +
            '<tr><td>MUDA AND gaji TINGGI</td><td>min(' + nf(st.a, 2) + '; ' + nf(st.b, 2) + ')</td><td><b>' + nf(Math.min(st.a, st.b), 2) + '</b></td></tr>' +
            '<tr><td>MUDA OR gaji TINGGI</td><td>max(' + nf(st.a, 2) + '; ' + nf(st.b, 2) + ')</td><td><b>' + nf(Math.max(st.a, st.b), 2) + '</b></td></tr>' +
            '<tr><td>TIDAK MUDA</td><td>1 − ' + nf(st.a, 2) + '</td><td><b>' + nf(1 - st.a, 2) + '</b></td></tr></tbody></table>'),
        'fz-tsukamoto': el => siapkan(el, slider('p', 'Permintaan:', 1000, 5000, 100, 4000) + slider('s', 'Persediaan:', 100, 600, 10, 300), st => {
            const h = tsukamoto(st.p, st.s);
            return '<p>Fuzzifikasi: µTURUN = ' + nf(h.turun, 3) + ', µNAIK = ' + nf(h.naik, 3) + ', µSEDIKIT = ' + nf(h.sedikit, 3) + ', µBANYAK = ' + nf(h.banyak, 3) + '</p>' +
                '<div class="tbl-wrap"><table class="small-table"><thead><tr><th>Rule</th><th>Isi</th><th>α</th><th>z</th><th>α · z</th></tr></thead><tbody>' +
                h.rules.map(r => '<tr><td>' + r.id + '</td><td>' + r.teks + '</td><td>' + nf(r.alpha, 3) + '</td><td>' + ribu(r.z) + '</td><td>' + nf(r.alpha * r.z, 1) + '</td></tr>').join('') +
                '</tbody></table></div><p class="fz-hasil">z = ' + nf(h.saz, 1) + ' / ' + nf(h.sa, 3) + ' = <b>' + ribu(h.z) + ' kemasan</b></p>';
        })
    };

    const CSS = '.fz .fz-kontrol{display:flex;flex-wrap:wrap;gap:12px 24px;margin-bottom:12px}' +
        '.fz .fz-sl{flex:1 1 220px;font-size:.9em;font-weight:600;color:#1a2a4a}.fz .fz-sl input{width:100%}.fz .fz-sl output{color:#1565c0}' +
        '.fz svg{display:block;width:100%;height:auto;background:#fff;border:1px solid #e3e8f0;border-radius:10px}.fz .fz-t{font-size:12px;fill:#455a64}' +
        '.fz .fz-bar{display:grid;grid-template-columns:100px 1fr 52px;gap:10px;align-items:center;margin:6px 0;font-size:.88em;font-weight:700}' +
        '.fz .fz-bar i{display:block;background:#eceff1;border-radius:6px;height:16px}.fz .fz-bar i b{display:block;height:100%;border-radius:6px}' +
        '.fz .fz-bar em{font-style:normal;text-align:right}.fz .fz-hasil{font-size:1.05em}';

    function boot() {
        const doc = root.document;
        const style = doc.createElement('style');
        style.textContent = CSS;
        doc.head.appendChild(style);
        doc.querySelectorAll('[data-viz]').forEach(el => { if (INIT[el.dataset.viz]) INIT[el.dataset.viz](el); });
    }

    if (typeof module !== 'undefined' && module.exports) module.exports = { tsukamoto: tsukamoto, UMUR: UMUR, SUHU: SUHU };
    if (root.document) {
        if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot);
        else boot();
    }
})(typeof window !== 'undefined' ? window : globalThis);
