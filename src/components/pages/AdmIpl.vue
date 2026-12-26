<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { usePortal } from '../../composables/usePortal'
import FreeIplModal from '../FreeIplModal.vue'

const { state, iplExportOpen, iplExportShow, iplExportClose, iplExportView, iplStart, iplStop, iplPeriodLabel, iplMonthOpts, iplYears, iplIsNow, setIplPM, setIplPY, iplToNow, setIplQ, iplStatusFilters, iplKoridorFilters, iplSummary, iplList, iplPager, iplSheet, iplClose } = usePortal()
const freeOpen = ref(false)
onMounted(iplStart)
onUnmounted(iplStop)
</script>

<template>
  <section class="stats-grid">
    <div class="stat-card">
      <span class="stat-label"><span class="stat-dot" style="background:#0A7C3A"></span>Tagihan lunas · {{ iplPeriodLabel }}</span>
      <span class="stat-value">{{ iplSummary.collectedFmt }}</span>
      <div class="bar"><div class="bar-fill" :style="{ width: iplSummary.pct + '%' }"></div></div>
      <span class="stat-note">{{ iplSummary.pct }}% dari target {{ iplSummary.targetFmt }}</span>
    </div>
    <div class="stat-card">
      <span class="stat-label"><span class="stat-dot" style="background:#7048D6"></span>Kas masuk · {{ iplPeriodLabel }}</span>
      <span class="stat-value">{{ iplSummary.cashInFmt }}</span>
      <span class="stat-note">Uang diterima bulan ini, termasuk pembayaran susulan</span>
    </div>
    <div class="stat-card">
      <span class="stat-label"><span class="stat-dot" style="background:#C2410C"></span>Belum terkumpul</span>
      <span class="stat-value">{{ iplSummary.outstandingFmt }}</span>
      <span class="stat-note">{{ iplSummary.unpaid }} unit belum bayar</span>
    </div>
    <div class="stat-card">
      <span class="stat-label"><span class="stat-dot" style="background:#3554D1"></span>Unit lunas</span>
      <span class="stat-value">{{ iplSummary.paid }} / {{ iplSummary.total }}</span>
      <span class="stat-note">{{ iplSummary.free }} unit kosong · {{ iplSummary.exempt }} bebas iuran (tidak dihitung)</span>
    </div>
  </section>

  <section class="list-card">
    <div class="toolbar">
      <div class="search-box">
        <span class="icon search-icon">search</span>
        <input :value="state.iplQ" @input="setIplQ" placeholder="Cari nama atau blok…" />
      </div>
    </div>

    <div class="period-bar">
      <span class="filter-label">Periode</span>
      <select class="period-select" :value="state.iplPM" @change="setIplPM" aria-label="Bulan">
        <option v-for="m in iplMonthOpts" :key="m.i" :value="m.i">{{ m.label }}</option>
      </select>
      <select class="period-select" :value="state.iplPY" @change="setIplPY" aria-label="Tahun">
        <option v-for="y in iplYears" :key="y" :value="y">{{ y }}</option>
      </select>
      <button v-if="!iplIsNow" class="now-btn" @click="iplToNow">Bulan ini</button>
      <span class="spacer"></span>
      <button class="export-btn" @click="freeOpen = true"><span class="icon">volunteer_activism</span>Bebas IPL Pengurus</button>
      <button class="export-btn" @click="iplExportShow"><span class="icon">download</span>Export Laporan</button>
    </div>

    <div class="filter-panel">
      <div class="filter-row">
        <span class="filter-label">Status</span>
        <div class="chips">
          <button v-for="(f, fi) in iplStatusFilters" :key="fi" class="filter-chip" :style="{ borderColor: f.bd, background: f.bg, color: f.fg }" @click="f.pick">{{ f.label }}</button>
        </div>
      </div>
      <div class="filter-row">
        <span class="filter-label">Koridor</span>
        <div class="chips">
          <button v-for="(f, fi) in iplKoridorFilters" :key="fi" class="filter-chip" :style="{ borderColor: f.bd, background: f.bg, color: f.fg }" @click="f.pick">{{ f.label }}</button>
        </div>
      </div>
    </div>

    <div class="summary">Status {{ iplPeriodLabel }} · {{ iplList.length }} unit · Ketuk nama untuk mencatat pembayaran</div>

    <div class="rows">
      <button v-for="u in iplPager.rows" :key="u.id" class="row" @click="u.open">
        <div class="row-blok">{{ u.blok }}</div>
        <div class="row-info">
          <span class="row-nama">{{ u.nama }}</span>
          <span class="row-sub">{{ u.unit }} · {{ u.statusRumah }} · {{ u.rateFmt }}</span>
          <span class="row-sub">{{ u.note }}</span>
        </div>
        <span class="row-status" :style="{ background: u.bg, color: u.fg }">{{ u.status }}</span>
        <span class="icon chevron">chevron_right</span>
      </button>
      <div v-if="!iplList.length" class="empty">Tidak ada data yang cocok.</div>
      <div v-if="iplPager.show" class="pager">
        <span class="pager-info">{{ iplPager.info }}</span>
        <div class="pager-nav">
          <button class="pg" :disabled="iplPager.prevOff" @click="iplPager.prev">‹</button>
          <template v-for="it in iplPager.items" :key="it.key">
            <span v-if="it.gap" class="pg-gap">…</span>
            <button v-else class="pg" :class="{ on: it.on }" @click="it.go">{{ it.n }}</button>
          </template>
          <button class="pg" :disabled="iplPager.nextOff" @click="iplPager.next">›</button>
        </div>
      </div>
    </div>
  </section>

  <FreeIplModal v-if="freeOpen" @close="freeOpen = false" />

  <div v-if="iplExportOpen" class="overlay" @click.self="iplExportClose">
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-head">
        <div class="sheet-titles">
          <span class="sheet-title">Export Laporan Keuangan</span>
          <span class="sheet-sub">Cakupan: {{ iplExportView.scope }} (ikuti filter Koridor)</span>
        </div>
        <button class="close-btn icon" aria-label="Tutup" @click="iplExportClose">close</button>
      </div>
      <div class="step-label">1. Pilih cakupan</div>
      <div class="opt-grid">
        <button v-for="(k, ki) in iplExportView.kinds" :key="ki" class="opt" :class="{ on: k.on }" @click="k.pick">
          <b>{{ k.label }}</b><span>{{ k.sub }}</span>
        </button>
      </div>
      <div v-if="iplExportView.kind === 'quarter'" class="opt-grid q-grid">
        <button v-for="(q, qi) in iplExportView.quarters" :key="qi" class="opt" :class="{ on: q.on }" @click="q.pick">
          <b>{{ q.label }}</b><span>{{ q.sub }}</span>
        </button>
      </div>
      <div v-if="iplExportView.kind === 'range'" class="range-box">
        <div class="range-row">
          <span class="range-label">Dari</span>
          <select class="period-select" :value="iplExportView.from.m" @change="iplExportView.setFromM"><option v-for="m in iplMonthOpts" :key="m.i" :value="m.i">{{ m.label }}</option></select>
          <select class="period-select" :value="iplExportView.from.y" @change="iplExportView.setFromY"><option v-for="y in iplYears" :key="y" :value="y">{{ y }}</option></select>
        </div>
        <div class="range-row">
          <span class="range-label">Sampai</span>
          <select class="period-select" :value="iplExportView.to.m" @change="iplExportView.setToM"><option v-for="m in iplMonthOpts" :key="m.i" :value="m.i">{{ m.label }}</option></select>
          <select class="period-select" :value="iplExportView.to.y" @change="iplExportView.setToY"><option v-for="y in iplYears" :key="y" :value="y">{{ y }}</option></select>
        </div>
      </div>
      <div class="picked" :class="{ bad: iplExportView.error }">{{ iplExportView.error || ('Periode: ' + iplExportView.label) }}</div>
      <div class="step-label">2. Pilih format</div>
      <div class="fmt-list">
        <button v-for="(f, fi) in iplExportView.formats" :key="fi" class="fmt" :disabled="iplExportView.busy || !iplExportView.ready" @click="f.go">
          <span class="icon fmt-icon">{{ f.icon }}</span>
          <span class="fmt-text"><b>{{ f.label }}</b><span>{{ f.sub }}</span></span>
          <span class="icon">chevron_right</span>
        </button>
      </div>
      <div class="hint">PDF dan Infografis terbuka di tab baru. Pilih "Simpan sebagai PDF" di dialog cetak browser.</div>
    </div>
  </div>

  <div v-if="iplSheet" class="overlay" @click.self="iplClose">
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-head">
        <div class="sheet-titles">
          <span class="sheet-title">{{ iplSheet.title }}</span>
          <span class="sheet-sub">{{ iplSheet.sub }}</span>
        </div>
        <button class="close-btn icon" aria-label="Tutup" @click="iplClose">close</button>
      </div>

      <div class="step-label">1. Pilih tahun</div>
      <div class="chips">
        <button v-for="(y, yi) in iplSheet.years" :key="yi" class="filter-chip" :style="{ borderColor: y.bd, background: y.bg, color: y.fg }" @click="y.pick">{{ y.label }}</button>
      </div>

      <div class="step-label">2. Pilih bulan</div>
      <div class="month-grid">
        <button v-for="(m, mi) in iplSheet.months" :key="mi" class="month-btn" :class="{ paid: m.paid, on: m.on }" :title="m.full" @click="m.pick">
          <span class="icon check" v-if="m.paid">check_circle</span>{{ m.label }}
        </button>
      </div>
      <div v-if="iplSheet.hint" class="hint">{{ iplSheet.hint }}</div>

      <template v-if="iplSheet.showCustom">
        <div class="step-label">3. Uang diterima bulan</div>
        <div class="in-bar">
          <select class="period-select" :value="iplSheet.inM" @change="iplSheet.setInM" aria-label="Bulan diterima">
            <option v-for="m in iplMonthOpts" :key="m.i" :value="m.i">{{ m.label }}</option>
          </select>
          <select class="period-select" :value="iplSheet.inY" @change="iplSheet.setInY" aria-label="Tahun diterima">
            <option v-for="y in iplYears" :key="y" :value="y">{{ y }}</option>
          </select>
        </div>
        <div class="hint">Pembayaran dicatat sebagai <b>kas masuk</b> di {{ iplSheet.inLabel }}{{ iplSheet.inIsOther ? ' (pembayaran susulan).' : '.' }}</div>
      </template>

      <div class="step-label">{{ iplSheet.showCustom ? '4' : '3' }}. Nominal</div>
      <div v-if="iplSheet.showCustom" class="amt-box">
        <label class="amt-toggle"><input type="checkbox" :checked="iplSheet.custom" @change="iplSheet.toggleCustom" /> Nominal custom (tidak sesuai tarif {{ iplSheet.rateFmt }}/bulan)</label>
        <div v-if="iplSheet.custom" class="amt-field">
          <span class="amt-prefix">Rp</span>
          <input class="amt-input" inputmode="numeric" :value="iplSheet.customVal" @input="iplSheet.setCustomVal" placeholder="Nominal per bulan" />
        </div>
        <div v-if="iplSheet.customErr" class="amt-err">{{ iplSheet.customErr }}</div>
        <div v-else class="hint">{{ iplSheet.custom ? 'Nominal ini berlaku untuk setiap bulan yang dipilih.' : 'Memakai tarif standar.' }}</div>
      </div>
      <div v-else class="hint">Pilih bulan yang belum lunas untuk mengatur nominal.</div>

      <div class="step-label">{{ iplSheet.showCustom ? '5' : '4' }}. Konfirmasi</div>
      <div class="sheet-actions">
        <button class="primary-btn" :disabled="!iplSheet.canPay" @click="iplSheet.pay">{{ iplSheet.canPay ? iplSheet.payLabel : 'Tandai Lunas' }}</button>
        <button v-if="iplSheet.canUndo" class="ghost-btn" @click="iplSheet.undo">{{ iplSheet.undoLabel }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pager { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 16px; border-top: 1px solid var(--bd-f3ece2); }
.pager-info { font-size: 12px; color: var(--fg-8a7563); }
.pager-nav { display: flex; gap: 4px; align-items: center; }
.pg { min-width: 32px; height: 32px; padding: 0 8px; border: 1px solid var(--bd-efe6da); border-radius: 8px; background: var(--bg-ffffff); color: var(--fg-2a1d14); font-size: 13px; font-weight: 600; cursor: pointer; }
.pg.on { background: var(--bg-2a1d14); color: #fff; border-color: var(--bd-2a1d14); }
.pg:disabled { opacity: 0.4; cursor: default; }
.pg-gap { color: var(--fg-8a7563); padding: 0 2px; }
.stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 12px; }
.stat-card { background: var(--bg-ffffff); border: 1px solid var(--bd-efe6da); border-radius: 16px; padding: 18px; display: flex; flex-direction: column; gap: 6px; }
.stat-label { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--fg-8a7563); }
.stat-dot { width: 8px; height: 8px; border-radius: 50%; }
.stat-value { font-size: 24px; font-weight: 800; }
.stat-note { font-size: 12px; color: var(--fg-8a7563); }
.bar { height: 6px; border-radius: 999px; background: var(--bg-f3ece2); overflow: hidden; }
.bar-fill { height: 100%; background: #0A7C3A; border-radius: 999px; }

.list-card { background: var(--bg-ffffff); border: 1px solid var(--bd-efe6da); border-radius: 20px; padding: 20px; display: flex; flex-direction: column; gap: 16px; }
.toolbar { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
.search-box { flex: 1; min-width: 220px; display: flex; align-items: center; gap: 8px; padding: 0 14px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-faf6f0); }
.search-icon { font-size: 20px; color: var(--fg-8a7563); }
.search-box input { flex: 1; border: 0; background: none; padding: 12px 0; font-size: 14px; outline: none; color: var(--fg-2a1d14); }

.filter-panel { display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; background: var(--bg-faf6f0); border: 1px solid var(--bd-efe6da); border-radius: 14px; }
.filter-row { display: flex; align-items: center; gap: 12px; }
.filter-label { width: 56px; flex-shrink: 0; font-size: 12px; font-weight: 700; color: var(--fg-8a7563); }
.chips { display: flex; gap: 6px; flex-wrap: wrap; min-width: 0; }
.filter-chip { padding: 6px 12px; border-radius: 999px; border: 1px solid; font-size: 12px; font-weight: 600; cursor: pointer; }
.summary { font-size: 13px; font-weight: 600; color: var(--fg-5e4b3c); margin-bottom: -6px; }

.rows { display: flex; flex-direction: column; }
.row { width: 100%; text-align: left; background: none; border-left: 0; border-right: 0; border-bottom: 0; cursor: pointer; font: inherit; color: inherit; display: flex; align-items: center; gap: 14px; padding: 12px 0; border-top: 1px solid var(--bd-f3ece2); flex-wrap: wrap; }
.row-blok { min-width: 40px; height: 40px; padding: 0 6px; flex-shrink: 0; border-radius: 12px; background: var(--bg-f7efe5); color: var(--fg-a84503); display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 800; }
.row-info { flex: 1; min-width: 160px; display: flex; flex-direction: column; gap: 2px; }
.row-nama { font-size: 14px; font-weight: 700; }
.row-sub { font-size: 12px; color: var(--fg-8a7563); }
.row-status { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; white-space: nowrap; }
.row:hover { background: var(--bg-faf6f0); }
.chevron { color: var(--fg-b8a693); font-size: 20px; }
.empty { padding: 32px 0; text-align: center; font-size: 14px; color: var(--fg-8a7563); }
@media (max-width: 560px) {
  .list-card { padding: 14px; border-radius: 16px; }
  .row { flex-wrap: nowrap; gap: 10px; align-items: flex-start; }
  .row-blok { margin-top: 2px; }
  .row-info { min-width: 0; }
  .row-nama { overflow-wrap: anywhere; }
  .row-status { font-size: 11px; padding: 3px 8px; margin-top: 2px; }
  .chevron { display: none; }
  .pager { justify-content: center; padding: 12px 0 0; }
  .pager-info { width: 100%; text-align: center; }
  .filter-row { flex-direction: column; align-items: flex-start; gap: 6px; }
  .filter-label { width: auto; }
}
.overlay { position: fixed; inset: 0; z-index: 50; background: rgba(42, 29, 20, .45); display: flex; align-items: center; justify-content: center; padding: 16px; }
.sheet { width: 100%; max-width: 440px; max-height: 92vh; overflow-y: auto; background: var(--bg-ffffff); border-radius: 20px; padding: 20px; display: flex; flex-direction: column; gap: 10px; }
.sheet-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.sheet-titles { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.sheet-title { font-size: 17px; font-weight: 800; }
.sheet-sub { font-size: 12px; color: var(--fg-8a7563); }
.close-btn { width: 36px; height: 36px; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-ffffff); cursor: pointer; color: var(--fg-5e4b3c); font-size: 18px; flex-shrink: 0; }
.step-label { margin-top: 6px; font-size: 12px; font-weight: 700; color: var(--fg-8a7563); }
.month-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.month-btn { display: flex; align-items: center; justify-content: center; gap: 4px; padding: 10px 0; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-ffffff); font-size: 13px; font-weight: 700; color: var(--fg-5e4b3c); cursor: pointer; }
.month-btn .check { font-size: 16px; }
.month-btn.paid { background: var(--bg-ddf1e4); border-color: var(--bd-bfe3cb); color: var(--fg-0a5c2c); }
.month-btn.on { background: var(--bg-2a1d14); border-color: var(--bd-2a1d14); color: #fff; }
.hint { font-size: 12px; color: var(--fg-8a7563); }
.in-bar { display: flex; gap: 8px; }
.in-bar .period-select { flex: 1; }
.amt-box { display: flex; flex-direction: column; gap: 8px; }
.amt-toggle { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--fg-2a1d14); cursor: pointer; }
.amt-field { display: flex; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-faf6f0); }
.amt-prefix { font-size: 13px; font-weight: 700; color: var(--fg-8a7563); }
.amt-input { flex: 1; border: 0; background: none; padding: 11px 0; font-size: 14px; font-weight: 700; outline: none; color: var(--fg-2a1d14); }
.amt-err { font-size: 12px; font-weight: 600; color: var(--fg-9a3412); }
.sheet-actions { display: flex; flex-direction: column; gap: 8px; }
.primary-btn { padding: 13px 14px; border: 0; border-radius: 12px; background: #0A7C3A; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; }
.primary-btn:disabled { background: var(--bg-e6ddd0); color: var(--fg-a8998a); cursor: not-allowed; }
.ghost-btn { padding: 12px 14px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-ffffff); color: var(--fg-9a3412); font-size: 13px; font-weight: 700; cursor: pointer; }
@media (max-width: 560px) {
  .overlay { align-items: flex-end; padding: 0; }
  .sheet { max-width: none; border-radius: 20px 20px 0 0; }
}
.period-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.period-select { padding: 9px 12px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-ffffff); font-size: 13px; font-weight: 700; color: var(--fg-2a1d14); cursor: pointer; }
.now-btn { padding: 9px 12px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-faf6f0); font-size: 12px; font-weight: 700; color: var(--fg-a84503); cursor: pointer; }
.spacer { flex: 1; }
.export-btn { display: flex; align-items: center; gap: 6px; padding: 9px 12px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-2a1d14); color: #fff; font-size: 12px; font-weight: 700; cursor: pointer; }
.export-btn .icon { font-size: 16px; }
@media (max-width: 560px) { .spacer { display: none; } .export-btn { flex: 1; justify-content: center; } }
.opt-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.opt { display: flex; flex-direction: column; gap: 2px; text-align: left; padding: 12px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-ffffff); cursor: pointer; font: inherit; color: var(--fg-2a1d14); }
.opt span { font-size: 12px; color: var(--fg-8a7563); }
.opt.on { border-color: var(--bd-2a1d14); background: var(--bg-faf6f0); box-shadow: inset 0 0 0 1px #2A1D14; }
.q-grid { grid-template-columns: repeat(4, 1fr); }
.range-box { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; background: var(--bg-faf6f0); border: 1px solid var(--bd-efe6da); border-radius: 12px; }
.range-row { display: flex; align-items: center; gap: 8px; }
.range-label { width: 52px; font-size: 12px; font-weight: 700; color: var(--fg-8a7563); }
.range-row .period-select { flex: 1; }
.picked { font-size: 12px; font-weight: 700; color: var(--fg-0a5c2c); background: var(--bg-eaf6ee); border-radius: 10px; padding: 8px 10px; }
.picked.bad { color: var(--fg-9a3412); background: var(--bg-fde9dc); }
.fmt-list { display: flex; flex-direction: column; gap: 8px; }
.fmt { display: flex; align-items: center; gap: 12px; padding: 12px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-ffffff); cursor: pointer; text-align: left; font: inherit; color: var(--fg-2a1d14); }
.fmt:hover { background: var(--bg-faf6f0); }
.fmt:disabled { opacity: .6; cursor: progress; }
.fmt-icon { width: 40px; height: 40px; border-radius: 12px; background: var(--bg-f7efe5); color: var(--fg-a84503); display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; }
.fmt-text { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.fmt-text span { font-size: 12px; color: var(--fg-8a7563); }
</style>
