// Laporan keuangan IPL: susun data → Excel (.xlsx), PDF (cetak), Infografis (cetak/simpan PDF).
// units: [{ id, koridor, blok, nama, statusLabel, rate }]  ·  paidOf(id, year) → [indeks bulan lunas]

const rpf = n => 'Rp ' + Number(n).toLocaleString('id-ID')
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// periods: [{ y, m }] berurutan · satu periode = laporan bulanan, lebih dari satu = rekap
export function buildReport({ periods, label, units, paidOf, amountOf = (id, y, m, rate) => rate, scope, months, now }) {
  const nowY = now.getFullYear(), nowM = now.getMonth()
  const single = periods.length === 1, P = periods.length
  const isDue = p => p.y < nowY || (p.y === nowY && p.m <= nowM)
  const rows = units.map(u => {
    const flags = periods.map(p => paidOf(u.id, p.y).includes(p.m))
    const paidCount = flags.filter(Boolean).length
    const paidAmt = periods.reduce((a, p, i) => a + (flags[i] ? amountOf(u.id, p.y, p.m, u.rate) : 0), 0)
    const lateP = periods.filter((p, i) => isDue(p) && !flags[i])
    const late = lateP.length
    // keterangan: bulan yang belum dibayar, dikelompokkan per tahun → "Sep, Okt 2026; Jan 2027"
    const byYear = {}
    lateP.forEach(p => { (byYear[p.y] ||= []).push(months[p.m].slice(0, 3)) })
    const lateNote = Object.keys(byYear).map(y => byYear[y].join(', ') + ' ' + y).join('; ')
    // bebas IPL: lunas dengan nominal 0, tidak masuk target
    const free = periods.filter((p, i) => flags[i] && amountOf(u.id, p.y, p.m, u.rate) === 0).length
    return { ...u, flags, free, paidCount, paidAmt, late, lateNote, isPaid: flags[0], nama: u.nama === '—' ? '' : u.nama }
  })

  const koridors = [...new Set(rows.map(r => r.koridor))].sort((a, b) => a - b).map(k => {
    const g = rows.filter(r => r.koridor === k)
    const target = g.reduce((a, r) => a + r.rate * (P - r.free), 0)
    const collected = g.reduce((a, r) => a + r.paidAmt, 0)
    return { k, total: g.length, paidUnits: g.filter(r => r.isPaid).length, target, collected, pct: target ? Math.round(collected / target * 100) : 0 }
  })

  // grafik tren: satu periode → 12 bulan di tahun itu; beberapa periode → periode yang dipilih
  const multiYear = new Set(periods.map(p => p.y)).size > 1
  const trendPeriods = single ? months.map((_, m) => ({ y: periods[0].y, m })) : periods
  const trend = trendPeriods.map(p => {
    const target = rows.reduce((a, r) => a + (paidOf(r.id, p.y).includes(p.m) && amountOf(r.id, p.y, p.m, r.rate) === 0 ? 0 : r.rate), 0)
    const collected = rows.filter(r => paidOf(r.id, p.y).includes(p.m)).reduce((a, r) => a + amountOf(r.id, p.y, p.m, r.rate), 0)
    return { label: months[p.m].slice(0, 3) + (multiYear ? " '" + String(p.y).slice(2) : ''), target, collected, pct: target ? Math.round(collected / target * 100) : 0, cur: single && p.m === periods[0].m }
  })

  const target = koridors.reduce((a, k) => a + k.target, 0)
  const collected = koridors.reduce((a, k) => a + k.collected, 0)
  const first = periods[0], last = periods[P - 1]
  return {
    single, periods, rows, koridors, trend, months, scope, P,
    title: single ? 'Laporan Keuangan IPL' : 'Rekap Keuangan IPL',
    period: label,
    fileBase: 'ipl-' + first.y + String(first.m + 1).padStart(2, '0') + (single ? '' : '-sd-' + last.y + String(last.m + 1).padStart(2, '0')),
    summary: {
      units: rows.length, target, collected, outstanding: target - collected,
      pct: target ? Math.round(collected / target * 100) : 0,
      paidUnits: rows.filter(r => r.isPaid).length, unpaidUnits: rows.filter(r => !r.isPaid).length,
      arrears: rows.reduce((a, r) => a + r.rate * r.late, 0)
    }
  }
}

function save(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// ───────────────────────── Excel ─────────────────────────
export async function exportExcel(rep) {
  const { default: ExcelJS } = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Teras Country Residence'
  const ws = wb.addWorksheet(rep.single ? 'Laporan Bulan' : 'Rekap', { views: [{ state: 'frozen', ySplit: 5 }] })
  const money = '"Rp" #,##0'
  const S = rep.single, n = rep.P
  const multiYear = new Set(rep.periods.map(p => p.y)).size > 1
  const plabel = p => rep.months[p.m].slice(0, 3) + (multiYear ? " '" + String(p.y).slice(2) : '')
  const head = S
    ? ['Koridor', 'Blok', 'Nama', 'Status Rumah', 'Tarif', 'Status Bayar', 'Terbayar', 'Jumlah Bulan Tunggakan', 'Keterangan (Bulan Belum Bayar)']
    : ['Koridor', 'Blok', 'Nama', 'Status Rumah', 'Tarif', ...rep.periods.map(plabel), 'Bulan Lunas', 'Jumlah Bulan Tunggakan', 'Total Terbayar', 'Tunggakan', 'Keterangan (Bulan Belum Bayar)']
  const cols = head.length
  const cPaid = 5 + n + 3, cArrears = 5 + n + 4 // kolom Total Terbayar & Tunggakan (mode rekap)

  ws.addRow([rep.title.toUpperCase() + ' · TERAS COUNTRY RESIDENCE']); ws.mergeCells(1, 1, 1, cols)
  ws.addRow(['Periode: ' + rep.period + '   ·   Cakupan: ' + rep.scope]); ws.mergeCells(2, 1, 2, cols)
  ws.addRow([`Target ${rpf(rep.summary.target)}   ·   Terkumpul ${rpf(rep.summary.collected)} (${rep.summary.pct}%)   ·   ${S ? 'Belum terkumpul' : 'Tunggakan'} ${rpf(S ? rep.summary.outstanding : rep.summary.arrears)}`]); ws.mergeCells(3, 1, 3, cols)
  ws.addRow([])
  ws.getRow(1).font = { bold: true, size: 15, color: { argb: 'FF2A1D14' } }
  ws.getRow(2).font = { size: 11, color: { argb: 'FF5E4B3C' } }
  ws.getRow(3).font = { bold: true, size: 11, color: { argb: 'FF0A5C2C' } }

  const hr = ws.addRow(head)
  hr.eachCell(c => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2A1D14' } }
    c.alignment = { vertical: 'middle', horizontal: 'center' }
  })
  hr.height = 22

  rep.rows.forEach(r => {
    const row = S
      ? ws.addRow([r.koridor, r.blok, r.nama, r.statusLabel, r.rate, r.isPaid ? 'Lunas' : 'Belum Bayar', r.paidAmt, r.late, r.lateNote])
      : ws.addRow([r.koridor, r.blok, r.nama, r.statusLabel, r.rate, ...r.flags.map(f => (f ? 'Lunas' : 'Belum')), r.paidCount, r.late, r.paidAmt, r.rate * r.late, r.lateNote])
    row.getCell(S ? 9 : cArrears + 1).alignment = { wrapText: true, vertical: 'top' }
    row.getCell(5).numFmt = money
    const lc = row.getCell(S ? 8 : 5 + n + 2)
    lc.alignment = { horizontal: 'center' }
    if (r.late) lc.font = { bold: true, color: { argb: 'FF9A3412' } }
    if (S) {
      row.getCell(7).numFmt = money
      const c = row.getCell(6)
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: r.isPaid ? 'FFDDF1E4' : 'FFFDE9DC' } }
      c.font = { bold: true, color: { argb: r.isPaid ? 'FF0A5C2C' : 'FF9A3412' } }
      c.alignment = { horizontal: 'center' }
    } else {
      r.flags.forEach((ok, i) => {
        const c = row.getCell(6 + i)
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ok ? 'FFDDF1E4' : 'FFF7F3EE' } }
        c.font = { size: 9, color: { argb: ok ? 'FF0A5C2C' : 'FFA8998A' } }
        c.alignment = { horizontal: 'center' }
      })
      row.getCell(cPaid).numFmt = money; row.getCell(cArrears).numFmt = money
    }
  })

  const total = S
    ? ws.addRow(['', '', 'TOTAL', rep.rows.length + ' unit', rep.rows.reduce((a, r) => a + r.rate, 0), rep.summary.paidUnits + ' lunas', rep.summary.collected, rep.rows.reduce((a, r) => a + r.late, 0)])
    : ws.addRow(['', '', 'TOTAL', rep.rows.length + ' unit', '', ...rep.periods.map(() => ''), '', rep.rows.reduce((a, r) => a + r.late, 0), rep.summary.collected, rep.summary.arrears])
  total.font = { bold: true }
  total.eachCell({ includeEmpty: true }, c => { c.border = { top: { style: 'medium' } } })
  total.getCell(5).numFmt = money
  if (S) total.getCell(7).numFmt = money
  else { total.getCell(cPaid).numFmt = money; total.getCell(cArrears).numFmt = money }

  ws.columns = S
    ? [{ width: 9 }, { width: 8 }, { width: 34 }, { width: 22 }, { width: 14 }, { width: 15 }, { width: 14 }, { width: 14 }, { width: 38 }]
    : [{ width: 9 }, { width: 8 }, { width: 34 }, { width: 22 }, { width: 13 }, ...rep.periods.map(() => ({ width: 8 })), { width: 11 }, { width: 14 }, { width: 16 }, { width: 16 }, { width: 38 }]
  ws.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5, column: cols } }

  const buf = await wb.xlsx.writeBuffer()
  save(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), rep.fileBase + '.xlsx')
}

// ───────────────────────── PDF / Infografis (HTML siap cetak) ─────────────────────────
const BASE_CSS = `
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,"Segoe UI",Roboto,sans-serif;color:#2A1D14;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{max-width:900px;margin:0 auto;padding:28px}
.bar-top{position:sticky;top:0;background:#2A1D14;color:#fff;padding:10px 20px;display:flex;justify-content:space-between;align-items:center;font-size:13px}
.bar-top button{background:#fff;color:#2A1D14;border:0;border-radius:8px;padding:8px 14px;font-weight:700;cursor:pointer}
h1{font-size:24px;margin:0}.sub{color:#8A7563;font-size:13px;margin-top:4px}
@media print{.bar-top{display:none}.page{padding:0}@page{margin:14mm}}`

function openPrint(title, body, css) {
  const w = window.open('', '_blank')
  if (!w) return false
  w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${BASE_CSS}${css}</style></head><body>
<div class="bar-top"><span>Pratinjau · pilih "Simpan sebagai PDF" di dialog cetak</span><button onclick="window.print()">Cetak / Simpan PDF</button></div>
<div class="page">${body}</div></body></html>`)
  w.document.close()
  w.focus()
  setTimeout(() => w.print(), 400)
  return true
}

export function exportPdf(rep) {
  const isM = rep.single
  const s = rep.summary
  const head = isM
    ? ['Koridor', 'Blok', 'Nama', 'Status Rumah', 'Tarif', 'Status', 'Terbayar', 'Bln Tunggak', 'Keterangan']
    : ['Koridor', 'Blok', 'Nama', 'Tarif', 'Lunas', 'Bln Tunggak', 'Terbayar', 'Tunggakan', 'Keterangan']
  const tr = rep.rows.map(r => isM
    ? `<tr><td>${r.koridor}</td><td>${esc(r.blok)}</td><td>${esc(r.nama) || '—'}</td><td>${esc(r.statusLabel)}</td><td class="n">${rpf(r.rate)}</td><td class="${r.isPaid ? 'ok' : 'no'}">${r.isPaid ? 'Lunas' : 'Belum'}</td><td class="n">${rpf(r.paidAmt)}</td><td class="${r.late ? 'no' : ''}">${r.late}</td><td class="kt">${esc(r.lateNote) || '—'}</td></tr>`
    : `<tr><td>${r.koridor}</td><td>${esc(r.blok)}</td><td>${esc(r.nama) || '—'}</td><td class="n">${rpf(r.rate)}</td><td>${r.paidCount}/${rep.P}</td><td class="${r.late ? 'no' : ''}">${r.late}</td><td class="n">${rpf(r.paidAmt)}</td><td class="n ${r.late ? 'no' : ''}">${rpf(r.rate * r.late)}</td><td class="kt">${esc(r.lateNote) || '—'}</td></tr>`).join('')
  const body = `
<h1>${esc(rep.title)}</h1><div class="sub">Teras Country Residence · ${esc(rep.period)} · ${esc(rep.scope)}</div>
<div class="sum"><div><b>${rpf(s.collected)}</b><span>Terkumpul (${s.pct}%)</span></div><div><b>${rpf(s.target)}</b><span>Target</span></div><div><b>${rpf(isM ? s.outstanding : s.arrears)}</b><span>${isM ? 'Belum terkumpul' : 'Tunggakan'}</span></div><div><b>${s.units}</b><span>Unit ditagih</span></div></div>
<table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${tr}</tbody></table>
<div class="foot">Dicetak ${esc(new Date().toLocaleString('id-ID'))}</div>`
  return openPrint(rep.title + ' ' + rep.period, body, `
.sum{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0}
.sum div{border:1px solid #EFE6DA;border-radius:10px;padding:10px 12px;background:#FAF6F0}.sum b{display:block;font-size:15px}.sum span{font-size:11px;color:#8A7563}
table{width:100%;border-collapse:collapse;font-size:11px}th{background:#2A1D14;color:#fff;text-align:left;padding:6px 8px}thead{display:table-header-group}
td{padding:5px 8px;border-bottom:1px solid #F3ECE2}tr{page-break-inside:avoid}.n{text-align:right;white-space:nowrap}.kt{font-size:10px;color:#5E4B3C;max-width:150px}.ok{color:#0A5C2C;font-weight:700}.no{color:#9A3412;font-weight:700}
.foot{margin-top:14px;font-size:10px;color:#8A7563}`)
}

export function exportInfographic(rep) {
  const s = rep.summary, isM = rep.single
  const R = 54, C = 2 * Math.PI * R
  const donut = `<svg viewBox="0 0 140 140" width="150" height="150"><circle cx="70" cy="70" r="${R}" fill="none" stroke="#F3ECE2" stroke-width="16"/><circle cx="70" cy="70" r="${R}" fill="none" stroke="#0A7C3A" stroke-width="16" stroke-linecap="round" stroke-dasharray="${(C * s.pct / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 70 70)"/><text x="70" y="68" text-anchor="middle" font-size="26" font-weight="800" fill="#2A1D14">${s.pct}%</text><text x="70" y="88" text-anchor="middle" font-size="10" fill="#8A7563">terkumpul</text></svg>`
  const kor = rep.koridors.map(k => `<div class="hb"><span class="hl">Koridor ${k.k}</span><div class="ht"><div class="hf" style="width:${k.pct}%"></div></div><span class="hv">${k.pct}%</span><span class="hs">${rpf(k.collected)} / ${rpf(k.target)}</span></div>`).join('')
  const maxM = Math.max(1, ...rep.trend.map(m => m.target))
  const trend = rep.trend.map(m => `<div class="vc ${m.cur ? 'cur' : ''}"><span class="vv">${m.pct}%</span><div class="vt"><div class="vf" style="height:${Math.round(m.collected / maxM * 100)}%"></div></div><span class="vl">${esc(m.label)}</span></div>`).join('')
  const kpi = (v, l, c) => `<div class="kpi" style="border-top:4px solid ${c}"><b>${v}</b><span>${l}</span></div>`
  const body = `
<div class="hero"><div><div class="eyebrow">TERAS COUNTRY RESIDENCE</div><h1>${esc(rep.title)}</h1><div class="sub">${esc(rep.period)} · ${esc(rep.scope)}</div></div>${donut}</div>
<div class="kpis">${kpi(rpf(s.collected), 'Terkumpul', '#0A7C3A')}${kpi(rpf(s.target), 'Target', '#3554D1')}${kpi(rpf(isM ? s.outstanding : s.arrears), isM ? 'Belum terkumpul' : 'Tunggakan', '#C2410C')}${kpi(isM ? s.paidUnits + ' / ' + s.units : s.units, isM ? 'Unit lunas' : 'Unit ditagih', '#7048D6')}</div>
<h2>Capaian per Koridor</h2><div class="hbs">${kor}</div>
<h2>${isM ? 'Tren Pembayaran ' + rep.periods[0].y : 'Pembayaran per Bulan'}</h2><div class="vcs">${trend}</div>
<div class="foot">Dihitung dari unit berpenghuni, kontrak, dan menempatkan barang. Unit kosong bebas IPL. Dicetak ${esc(new Date().toLocaleString('id-ID'))}</div>`
  return openPrint('Infografis ' + rep.title + ' ' + rep.period, body, `
.hero{display:flex;justify-content:space-between;align-items:center;gap:16px;background:linear-gradient(135deg,#FAF6F0,#F7EFE5);border:1px solid #EFE6DA;border-radius:20px;padding:24px}
.eyebrow{font-size:11px;font-weight:800;letter-spacing:.14em;color:#A84503;margin-bottom:6px}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:16px 0}
.kpi{background:#fff;border:1px solid #EFE6DA;border-radius:14px;padding:14px}.kpi b{display:block;font-size:18px}.kpi span{font-size:12px;color:#8A7563}
h2{font-size:15px;margin:24px 0 10px}
.hb{display:grid;grid-template-columns:90px 1fr 44px;align-items:center;gap:6px 10px;margin-bottom:10px}.hl{font-size:13px;font-weight:700}.hv{font-size:13px;font-weight:800;text-align:right}
.ht{height:14px;background:#F3ECE2;border-radius:999px;overflow:hidden}.hf{height:100%;background:linear-gradient(90deg,#0A7C3A,#3FB56B);border-radius:999px}
.hs{grid-column:2/4;font-size:11px;color:#8A7563;margin-top:-4px}
.vcs{display:flex;align-items:flex-end;gap:6px;height:190px;padding:10px 0;border-bottom:1px solid #EFE6DA}
.vc{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px}.vt{width:100%;flex:1;display:flex;align-items:flex-end;background:#FAF6F0;border-radius:6px 6px 0 0}
.vf{width:100%;background:#4D74FF;border-radius:6px 6px 0 0}.vc.cur .vf{background:#A84503}.vv{font-size:10px;font-weight:700}.vl{font-size:10px;color:#8A7563}
.foot{margin-top:18px;font-size:10px;color:#8A7563}
@media(max-width:640px){.kpis{grid-template-columns:repeat(2,1fr)}.hero{flex-direction:column;align-items:flex-start}}`)
}
