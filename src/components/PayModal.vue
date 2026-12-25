<script setup>
import { usePortal } from '../composables/usePortal'

const { payOpen, paySuccess, payForm, closePay, stop, payMonths, payKoridorOpts, payAccount, copyAccount, payYearTabs, payYear, paySelectedNote, canPayYear, selectPayYear, payTotalFmt, payBtnBg, confirmPay } = usePortal()
</script>

<template>
  <div v-if="payOpen" class="overlay" @click="closePay">
    <div class="modal" @click="stop">
      <div v-if="paySuccess" class="success">
        <span class="success-icon icon">check</span>
        <span class="success-title">Menunggu Verifikasi</span>
        <span class="success-desc">Terima kasih, transfer Anda akan dicek oleh Koordinator Koridor.</span>
        <button class="success-btn" @click="closePay">Selesai</button>
      </div>
      <template v-if="payForm">
        <div class="head">
          <span class="head-title">Bayar IPL</span>
          <button class="close-btn icon" @click="closePay">close</button>
        </div>
        <div class="section">
          <span class="section-label">1. Pilih bulan</span>
          <div class="year-tabs">
            <button v-for="t in payYearTabs" :key="t.year" class="year-tab" :class="{ on: t.on }" @click="t.pick">{{ t.year }}</button>
          </div>
          <div class="month-grid">
            <button v-for="m in payMonths" :key="m.label" class="month" :class="m.tone" :disabled="m.disabled" :aria-pressed="m.on" @click="m.toggle">
              <span>{{ m.label }}</span>
              <small v-if="m.note">{{ m.note }}</small>
            </button>
          </div>
          <button v-if="canPayYear" class="link-btn" @click="selectPayYear">Pilih semua bulan {{ payYear }}</button>
        </div>
        <div class="section">
          <span class="section-label">2. Transfer ke Koordinator Koridor Anda</span>
          <div v-if="payKoridorOpts.length" class="chips">
            <button v-for="k in payKoridorOpts" :key="k.label" class="chip" :style="{ borderColor: k.bd, background: k.bg, color: k.fg }" @click="k.pick">{{ k.label }}</button>
          </div>
          <div v-if="payAccount" class="account">
            <span class="account-name">{{ payAccount.nama }}</span>
            <span class="account-num">{{ payAccount.rekening }}</span>
            <button v-if="payAccount.number" class="copy-btn" @click="copyAccount">Salin nomor rekening</button>
          </div>
          <span v-else class="hint">Ketuk nomor koridor rumah Anda.</span>
        </div>
        <div class="total-row">
          <span class="total-label">Total transfer</span>
          <span class="total-value">{{ payTotalFmt }}</span>
          <span class="hint">{{ paySelectedNote }}</span>
        </div>
        <div class="section">
          <span class="section-label">3. Setelah transfer, ketuk tombol ini</span>
          <button class="pay-btn" :style="{ background: payBtnBg }" @click="confirmPay">Saya Sudah Transfer</button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(42, 29, 20, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.modal {
  width: 100%;
  max-width: 440px;
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  background: #fff;
  border-radius: 24px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.success {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
  padding: 12px 0;
}
.success-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #DDF1E4;
  color: #0A7C3A;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34px;
}
.success-title { font-size: 20px; font-weight: 800; }
.success-desc { font-size: 14px; color: #5E4B3C; }
.success-btn {
  margin-top: 8px;
  width: 100%;
  padding: 12px;
  border: 0;
  border-radius: 12px;
  background: #2A1D14;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.head-title { font-size: 18px; font-weight: 800; }
.close-btn {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 10px;
  background: #F7EFE5;
  cursor: pointer;
  font-size: 20px;
  color: #2A1D14;
}
.section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.section-label { font-size: 16px; font-weight: 700; }
.chips {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.chip {
  min-height: 44px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.year-tabs { display: flex; gap: 8px; }
.year-tab {
  flex: 1;
  min-height: 44px;
  border: 1.5px solid #EFE6DA;
  border-radius: 12px;
  background: #fff;
  color: #2A1D14;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
}
.year-tab.on { background: #2A1D14; border-color: #2A1D14; color: #fff; }
.month-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.month {
  min-height: 56px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1.5px solid #D9C7B2;
  border-radius: 12px;
  background: #fff;
  color: #2A1D14;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.month small { font-size: 12px; font-weight: 600; }
.month.on { background: #A84503; border-color: #A84503; color: #fff; }
.month.paid { background: #DDF1E4; border-color: #BFE3CB; color: #0A5C2C; }
.month.wait { background: #FFF3D6; border-color: #F0DFAE; color: #8A5A00; }
.month:disabled { cursor: default; }
.link-btn {
  min-height: 44px;
  border: 0;
  background: none;
  color: #A84503;
  font-size: 15px;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}
.account {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px;
  border-radius: 12px;
  background: #F7EFE5;
}
.account-name { font-size: 15px; font-weight: 600; }
.account-num { font-size: 20px; font-weight: 800; }
.copy-btn {
  margin-top: 8px;
  min-height: 44px;
  border: 1.5px solid #A84503;
  border-radius: 10px;
  background: #fff;
  color: #A84503;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.hint { font-size: 14px; color: #5E4B3C; }
.total-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 14px;
  border-top: 1px solid #F3ECE2;
}
.total-label { font-size: 15px; color: #5E4B3C; }
.total-value { font-size: 28px; font-weight: 800; }
.pay-btn {
  min-height: 52px;
  border: 0;
  border-radius: 12px;
  color: #fff;
  font-size: 17px;
  font-weight: 700;
  cursor: pointer;
}
</style>
