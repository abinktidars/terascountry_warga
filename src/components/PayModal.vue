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
  background: var(--bg-ffffff);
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
  background: var(--bg-ddf1e4);
  color: var(--fg-0a7c3a);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34px;
}
.success-title { font-size: 20px; font-weight: 800; }
.success-desc { font-size: 14px; color: var(--fg-5e4b3c); }
.success-btn {
  margin-top: 8px;
  width: 100%;
  padding: 12px;
  border: 0;
  border-radius: 12px;
  background: var(--bg-2a1d14);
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
  background: var(--bg-f7efe5);
  cursor: pointer;
  font-size: 20px;
  color: var(--fg-2a1d14);
}
.section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.section-label { font-size: 13px; font-weight: 700; }
.chips {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.chip {
  min-height: 38px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.year-tabs { display: flex; gap: 8px; }
.year-tab {
  flex: 1;
  min-height: 38px;
  border: 1.5px solid var(--bd-efe6da);
  border-radius: 12px;
  background: var(--bg-ffffff);
  color: var(--fg-2a1d14);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.year-tab.on { background: var(--bg-2a1d14); border-color: var(--bd-2a1d14); color: #fff; }
.month-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.month {
  min-height: 46px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1.5px solid var(--bd-d9c7b2);
  border-radius: 12px;
  background: var(--bg-ffffff);
  color: var(--fg-2a1d14);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.month small { font-size: 11px; font-weight: 600; }
.month.on { background: #A84503; border-color: #A84503; color: #fff; }
.month.paid { background: var(--bg-ddf1e4); border-color: var(--bd-bfe3cb); color: var(--fg-0a5c2c); }
.month.wait { background: var(--bg-fff3d6); border-color: var(--bd-f0dfae); color: var(--fg-8a5a00); }
.month:disabled { cursor: default; }
.link-btn {
  min-height: 36px;
  border: 0;
  background: none;
  color: var(--fg-a84503);
  font-size: 13px;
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
  background: var(--bg-f7efe5);
}
.account-name { font-size: 13px; font-weight: 600; }
.account-num { font-size: 16px; font-weight: 800; }
.copy-btn {
  margin-top: 8px;
  min-height: 38px;
  border: 1.5px solid #A84503;
  border-radius: 10px;
  background: var(--bg-ffffff);
  color: var(--fg-a84503);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.hint { font-size: 12px; color: var(--fg-5e4b3c); }
.total-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 14px;
  border-top: 1px solid var(--bd-f3ece2);
}
.total-label { font-size: 14px; color: var(--fg-5e4b3c); }
.total-value { font-size: 22px; font-weight: 800; }
.pay-btn {
  min-height: 46px;
  border: 0;
  border-radius: 12px;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
</style>
