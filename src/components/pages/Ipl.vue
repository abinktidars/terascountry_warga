<script setup>
import { usePortal } from '../../composables/usePortal'

const { iplReady, outstanding, outstandingFmt, outstandingNote, openPay, iplFeeFmt, iplYearTabs, iplViewYear, iplPaidCount, iplRows } = usePortal()
</script>

<template>
  <section class="due-card">
    <span class="due-label">{{ outstanding ? 'Yang harus dibayar' : 'Tagihan Anda' }}</span>
    <span class="due-value">{{ !iplReady ? '—' : outstanding ? outstandingFmt : 'Tidak ada tunggakan' }}</span>
    <span class="due-note">{{ outstandingNote }}</span>
    <button v-if="iplReady" class="pay-btn" @click="openPay()">{{ outstanding ? 'Bayar Sekarang' : 'Bayar di Muka' }}</button>
    <span class="due-fee">Iuran {{ iplFeeFmt }} per bulan</span>
  </section>

  <section v-if="iplReady" class="history-card">
    <h2 class="history-head">Riwayat Tagihan</h2>
    <div class="year-tabs">
      <button v-for="t in iplYearTabs" :key="t.year" class="year-tab" :class="{ on: t.on }" :aria-pressed="t.on" @click="t.pick">{{ t.year }}</button>
    </div>
    <p class="history-sum">Sudah lunas {{ iplPaidCount }} dari 12 bulan di tahun {{ iplViewYear }}</p>
    <div v-for="r in iplRows" :key="r.month" class="history-row">
      <span class="history-icon icon" :class="r.tone">{{ r.icon }}</span>
      <div class="history-info">
        <span class="history-month">{{ r.month }}</span>
        <span class="history-note">{{ r.note }}</span>
      </div>
      <span class="history-status" :class="r.tone">{{ r.status }}</span>
    </div>
  </section>
</template>

<style scoped>
.due-card {
  background: #2A1D14;
  color: #fff;
  border-radius: 20px;
  padding: 24px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.due-label { font-size: 13px; }
.due-value { font-size: 26px; font-weight: 800; }
.due-note, .due-fee { font-size: 12px; line-height: 1.5; color: #EFE6DA; }
.pay-btn {
  margin: 8px 0 4px;
  min-height: 42px;
  border: 0;
  border-radius: 12px;
  background: #C2500F;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.history-card {
  background: #fff;
  border: 1px solid #EFE6DA;
  border-radius: 20px;
  padding: 20px;
}
.history-head { margin: 0 0 12px; font-size: 16px; font-weight: 800; }
.year-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.year-tab {
  min-height: 38px;
  border: 1.5px solid #EFE6DA;
  border-radius: 12px;
  background: #fff;
  color: #2A1D14;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.year-tab.on { background: #2A1D14; border-color: #2A1D14; color: #fff; }
.history-sum { margin: 12px 0; font-size: 13px; color: #5E4B3C; }
.history-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 0;
  border-top: 1px solid #F3ECE2;
}
.history-icon { font-size: 22px; }
.history-icon.paid { color: #0A7C3A; }
.history-icon.wait { color: #8A5A00; }
.history-icon.late { color: #B4460F; }
.history-icon.next { color: #8A7563; }
.history-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.history-month { font-size: 14px; font-weight: 700; }
.history-note { font-size: 12px; color: #6B5848; }
.history-status {
  font-size: 12px;
  font-weight: 700;
  padding: 6px 10px;
  border-radius: 999px;
  text-align: center;
}
.history-status.paid { background: #DDF1E4; color: #0A5C2C; }
.history-status.wait { background: #FFF3D6; color: #8A5A00; }
.history-status.late { background: #FEEBDD; color: #9A3A0C; }
.history-status.next { background: #F3ECE2; color: #6B5848; }
</style>
