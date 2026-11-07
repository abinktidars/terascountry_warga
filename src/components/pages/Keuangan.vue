<script setup>
import { onMounted, onUnmounted } from 'vue'
import { usePortal } from '../../composables/usePortal'

const { finStart, finStop, finPubView } = usePortal()
onMounted(() => finStart(false))
onUnmounted(finStop)
</script>

<template>
  <section class="months">
    <button v-for="(y, yi) in finPubView.years" :key="'y' + yi" class="month-chip" :class="{ on: y.bg !== '#fff' }" @click="y.pick">{{ y.label }}</button>
  </section>
  <section class="months">
    <button v-for="(m, i) in finPubView.months" :key="i" class="month-chip" :class="{ on: m.on, off: !m.has }" @click="m.pick">{{ m.label }}</button>
  </section>

  <section v-if="finPubView.has" class="summary">
    <div v-for="(s, i) in finPubView.summary" :key="i" class="sum-card">
      <span class="sum-label">{{ s.label }}</span>
      <span class="sum-value" :style="{ color: s.color }">{{ s.value }}</span>
      <span class="sum-sub">{{ s.sub }}</span>
    </div>
  </section>

  <section v-if="finPubView.has && finPubView.hasOther" class="panel">
    <div class="panel-head">
      <span class="panel-title">Rincian pemasukan · {{ finPubView.label }}</span>
    </div>
    <div v-for="(r, i) in finPubView.incomeRows" :key="'in' + i" class="inc-row">
      <span class="row-name">{{ r.nama }}</span>
      <span class="row-value">{{ r.value }}</span>
    </div>
  </section>

  <section v-if="finPubView.has" class="panel">
    <div class="panel-head">
      <span class="panel-title">Alokasi dana keluar · {{ finPubView.label }}</span>
    </div>
    <div v-for="(r, i) in finPubView.rows" :key="i" class="row">
      <span class="row-icon icon" :style="{ background: r.tint, color: r.color }">{{ r.icon }}</span>
      <div class="row-body">
        <div class="row-top">
          <span class="row-name">{{ r.nama }}</span>
          <span class="row-value">{{ r.value }}</span>
        </div>
        <div class="bar"><div class="bar-fill" :style="{ width: r.width, background: r.color }"></div></div>
        <span class="row-pct">{{ r.pct }}% dari total pengeluaran</span>
        <details v-if="r.details.length" class="detail-box">
          <summary>Lihat rincian ({{ r.details.length }})</summary>
          <div v-for="(d, di) in r.details" :key="di" class="detail-line">
            <span>{{ d.nama }}</span><span class="detail-val">{{ d.value }}</span>
          </div>
        </details>
      </div>
    </div>
    <p v-if="finPubView.note" class="note-box">{{ finPubView.note }}</p>
  </section>

  <section v-else class="panel empty">
    <span class="icon empty-icon">receipt_long</span>
    <b>Laporan {{ finPubView.label }} belum tersedia</b>
    <span>Bulan yang sudah ada laporannya ditandai lebih tegas pada pilihan bulan di atas.</span>
  </section>

  <p class="note">Angka resmi disusun bendahara paguyuban. Pertanyaan lebih lanjut dapat disampaikan ke sekretariat.</p>
</template>

<style scoped>
.months { display: flex; gap: 6px; flex-wrap: wrap; }
.month-chip {
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid #EFE6DA;
  background: #fff;
  color: #5E4B3C;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.month-chip.on { background: #2A1D14; border-color: #2A1D14; color: #fff; }
.summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
  gap: 12px;
}
.sum-card {
  background: #fff;
  border: 1px solid #EFE6DA;
  border-radius: 16px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sum-label { font-size: 12px; font-weight: 600; color: #8A7563; }
.sum-value { font-size: 22px; font-weight: 800; }
.sum-sub { font-size: 12px; color: #8A7563; }
.panel {
  background: #fff;
  border: 1px solid #EFE6DA;
  border-radius: 16px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.panel-title { font-size: 15px; font-weight: 700; }
.row { display: flex; gap: 12px; align-items: flex-start; }
.row-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  flex-shrink: 0;
}
.row-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.row-top { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.row-name { font-size: 14px; font-weight: 600; }
.row-value { font-size: 14px; font-weight: 700; }
.bar { height: 8px; border-radius: 999px; background: #F3ECE2; overflow: hidden; }
.bar-fill { height: 100%; border-radius: 999px; }
.row-pct { font-size: 12px; color: #8A7563; }
.note { font-size: 12px; color: #8A7563; margin: 0; }
.month-chip.off { opacity: .45; }
.note-box { margin: 0; padding: 12px 14px; background: #FAF6F0; border: 1px solid #EFE6DA; border-radius: 12px; font-size: 13px; color: #5E4B3C; }
.empty { align-items: center; text-align: center; padding: 36px 20px; color: #8A7563; font-size: 13px; }
.empty b { color: #2A1D14; font-size: 15px; }
.empty-icon { font-size: 36px; color: #D9CBB8; }
.detail-box { margin-top: 2px; font-size: 13px; }
.detail-box summary { cursor: pointer; font-weight: 700; color: #A84503; font-size: 12px; }
.detail-line { display: flex; justify-content: space-between; gap: 10px; padding: 6px 0; border-top: 1px solid #F3ECE2; color: #5E4B3C; }
.detail-line:first-of-type { margin-top: 6px; }
.detail-val { font-weight: 700; white-space: nowrap; color: #2A1D14; }
.inc-row { display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; border-top: 1px solid #F3ECE2; }
.inc-row:first-of-type { border-top: 0; }
</style>
