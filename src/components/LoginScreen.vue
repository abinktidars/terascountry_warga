<script setup>
import { usePortal } from '../composables/usePortal'
import logoTc from '../assets/logo-tc.png'

const {
  wide, narrow, backHome,
  loginSub, loginTabs, state, setLoginId, setLoginPw, pwType, pwIcon, togglePw,
  loginBtn, loginLabel, loginPlaceholder, setLoginMode, setReg, doRegister, doLogin
} = usePortal()
</script>

<template>
  <div class="login-grid">
    <div v-if="wide" class="login-side">
      <div class="side-circle"></div>
      <div class="side-top">
        <img :src="logoTc" alt="Teras Country Warga" class="side-logo" />
        <span class="side-brand">Teras Country</span>
      </div>
      <div class="side-mid">
        <span class="side-title">Satu portal untuk semua urusan warga.</span>
        <span class="side-desc">Masuk untuk membayar IPL, melihat data warga, jadwal security, melapor keluhan, dan mengunduh surat pengantar.</span>
      </div>
      <span class="side-foot">© 2026 Paguyuban Warga Teras Country</span>
    </div>

    <div class="login-form-wrap">
      <div class="login-form">
        <button class="back-btn" @click="backHome">
          <span class="icon">arrow_back</span>Kembali ke beranda
        </button>

        <div class="title-block">
          <img v-if="narrow" :src="logoTc" alt="Teras Country Warga" class="narrow-logo" />
          <span class="title">Masuk</span>
          <span class="subtitle">{{ loginSub }}</span>
        </div>

        <div v-if="state.loginMode === 'masuk'" class="tabs">
          <button v-for="t in loginTabs" :key="t.label" class="tab" :style="{ background: t.bg, color: t.fg, boxShadow: t.sh }" @click="t.pick">{{ t.label }}</button>
        </div>

        <form v-if="state.loginMode === 'masuk'" class="fields" @submit.prevent="doLogin">
          <label class="field">{{ loginLabel }}
            <input :value="state.loginId" @input="setLoginId" :placeholder="loginPlaceholder" :inputmode="state.loginTab === 'pengurus' ? 'email' : 'tel'" autocomplete="username" />
          </label>
          <label class="field">Kata Sandi
            <div class="pw-wrap">
              <input :type="pwType" :value="state.loginPw" @input="setLoginPw" placeholder="••••••••" class="pw-input" autocomplete="current-password" />
              <button type="button" class="pw-toggle icon" aria-label="Tampilkan sandi" @click="togglePw">{{ pwIcon }}</button>
            </div>
          </label>
          <div v-if="state.loginErr" class="error"><span class="icon">error</span>{{ state.loginErr }}</div>
          <button type="submit" class="btn-primary">{{ loginBtn }}</button>
          <button v-if="state.loginTab === 'warga'" type="button" class="btn-demo" @click="setLoginMode('daftar')">Belum punya akun? Daftar</button>
        </form>

        <div v-else-if="state.regDone" class="fields">
          <div class="ok-box"><span class="icon">check_circle</span>Pendaftaran terkirim. Akun Anda aktif setelah disetujui pengurus. Silakan coba masuk beberapa saat lagi.</div>
          <button class="btn-primary" @click="setLoginMode('masuk')">Kembali ke halaman masuk</button>
        </div>

        <form v-else class="fields" @submit.prevent="doRegister">
          <label class="field">Nama Lengkap
            <input :value="state.reg.name" @input="setReg('name')($event)" placeholder="Nama sesuai KTP" />
          </label>
          <div class="two">
            <label class="field">Koridor
              <select :value="state.reg.koridor" @change="setReg('koridor')($event)">
                <option value="">Pilih</option>
                <option v-for="k in 5" :key="k" :value="String(k)">Koridor {{ k }}</option>
              </select>
            </label>
            <label class="field">No. Rumah
              <input :value="state.reg.blok" @input="setReg('blok')($event)" placeholder="mis. 14" />
            </label>
          </div>
          <label class="field">Nomor HP / WhatsApp
            <input inputmode="tel" :value="state.reg.phone" @input="setReg('phone')($event)" placeholder="0812xxxxxxxx" />
          </label>
          <label class="field">Kata Sandi
            <input type="password" :value="state.reg.password" @input="setReg('password')($event)" placeholder="Minimal 8 karakter" autocomplete="new-password" />
          </label>
          <div v-if="state.loginErr" class="error"><span class="icon">error</span>{{ state.loginErr }}</div>
          <button type="submit" class="btn-primary" :disabled="state.regBusy">{{ state.regBusy ? 'Mengirim…' : 'Kirim Pendaftaran' }}</button>
          <button type="button" class="btn-demo" @click="setLoginMode('masuk')">Sudah punya akun? Masuk</button>
        </form>

        <div class="help-box">Akun juga bisa dibuatkan sekretariat paguyuban. Lupa kata sandi? Hubungi sekretariat di Balai Warga atau WhatsApp <strong>0812-0000-0000</strong>.</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-grid {
  min-height: 100vh;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
}
.login-side {
  background: #A84503;
  color: #fff;
  padding: 48px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 40px;
  position: relative;
  overflow: hidden;
}
.side-circle {
  position: absolute;
  right: -120px;
  bottom: -120px;
  width: 420px;
  height: 420px;
  border-radius: 50%;
  border: 48px solid rgba(255, 255, 255, 0.07);
}
.side-top {
  display: flex;
  align-items: center;
  gap: 12px;
}
.side-logo {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--bg-ffffff);
}
.side-brand {
  font-weight: 800;
  font-size: 17px;
}
.side-mid {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 440px;
  position: relative;
}
.side-title {
  font-size: clamp(28px, 3vw, 40px);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.15;
  text-wrap: pretty;
}
.side-desc {
  font-size: 15px;
  line-height: 1.6;
  opacity: 0.9;
  text-wrap: pretty;
}
.side-foot {
  font-size: 13px;
  opacity: 0.75;
}
.login-form-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
}
.login-form {
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.back-btn {
  align-self: flex-start;
  display: flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: none;
  padding: 0;
  color: var(--fg-6b5848);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.back-btn .icon { font-size: 20px; }
.title-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.narrow-logo {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  margin-bottom: 8px;
}
.title {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.subtitle {
  font-size: 14px;
  color: var(--fg-6b5848);
  line-height: 1.5;
}
.tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 4px;
  background: var(--bg-f0e7db);
  border-radius: 12px;
}
.tab {
  padding: 10px;
  border: 0;
  border-radius: 9px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.fields {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
}
.field input {
  padding: 13px 14px;
  border: 1px solid var(--bd-e5d9c9);
  border-radius: 12px;
  background: var(--bg-ffffff);
  font-size: 15px;
  outline: none;
  color: var(--fg-2a1d14);
}
.pw-wrap {
  display: flex;
  align-items: center;
  border: 1px solid var(--bd-e5d9c9);
  border-radius: 12px;
  background: var(--bg-ffffff);
  padding-right: 6px;
}
.pw-input {
  flex: 1;
  min-width: 0;
  padding: 13px 14px;
  border: 0 !important;
  background: none;
  font-size: 15px;
  outline: none;
  color: var(--fg-2a1d14);
}
.pw-toggle {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 8px;
  background: none;
  cursor: pointer;
  color: var(--fg-8a7563);
  font-size: 20px;
}
.row-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.remember {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--fg-5e4b3c);
  cursor: pointer;
}
.remember input {
  accent-color: #A84503;
  width: 16px;
  height: 16px;
}
.forgot {
  font-size: 13px;
  font-weight: 600;
}
.error {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bg-fde9dc);
  color: var(--fg-9a3412);
  font-size: 13px;
  font-weight: 600;
}
.error .icon { font-size: 18px; }
.btn-primary {
  padding: 14px;
  border: 0;
  border-radius: 12px;
  background: #A84503;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.btn-primary:hover { background: #8F3A02; }
.btn-demo-login {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--bd-ddf1e4);
  border-radius: 12px;
  background: var(--bg-ddf1e4);
  color: var(--fg-0a5c2c);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.btn-demo-login:hover { background: var(--bg-c8e8d2); }
.btn-demo-warga {
  border-color: var(--bd-e4eaff);
  background: var(--bg-e4eaff);
  color: var(--fg-22357a);
}
.btn-demo-warga:hover { background: var(--bg-d4ddf8); }
.btn-demo {
  padding: 12px;
  border: 1px dashed var(--bd-d9c7b2);
  border-radius: 12px;
  background: none;
  color: var(--fg-6b5848);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.field select { padding: 13px 14px; border: 1px solid var(--bd-e5d9c9); border-radius: 12px; background: var(--bg-ffffff); font-size: 15px; color: var(--fg-2a1d14); outline: none; }
.ok-box { display: flex; gap: 8px; padding: 12px; border-radius: 10px; background: var(--bg-ddf1e4); color: var(--fg-0a5c2c); font-size: 13px; font-weight: 600; line-height: 1.5; }
.btn-primary:disabled { opacity: .6; cursor: progress; }
.help-box {
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--bg-f7efe5);
  font-size: 13px;
  color: var(--fg-5e4b3c);
  line-height: 1.6;
  text-wrap: pretty;
}
.help-box strong { color: var(--fg-2a1d14); }
</style>
