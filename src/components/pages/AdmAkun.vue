<script setup>
import { usePortal } from '../../composables/usePortal'

const { akunAdmin, flash } = usePortal()

async function copy(text) {
  try { await navigator.clipboard.writeText(text); flash && flash('Pesan disalin') } catch (e) { window.prompt('Salin pesan ini:', text) }
}
</script>

<template>
  <section class="card">
    <div class="head">
      <span class="title">Menunggu Persetujuan ({{ akunAdmin.pending.length }})</span>
      <span class="sub">Warga yang mendaftar sendiri lewat halaman masuk. Pilih unit yang sesuai, lalu setujui.</span>
    </div>
    <div v-if="!akunAdmin.pending.length" class="empty">Tidak ada pendaftar yang menunggu.</div>
    <article v-for="p in akunAdmin.pending" :key="p.uid" class="item">
      <div class="who"><b>{{ p.name }}</b><span>{{ p.phone }} · mengaku {{ p.unit }}</span></div>
      <select class="sel" :value="p.sel" @change="p.pick">
        <option value="">— Pilih unit —</option>
        <option v-for="o in p.options" :key="o.id" :value="o.id">{{ o.label }}</option>
      </select>
      <div class="acts">
        <button class="primary" :disabled="!p.sel" @click="p.approve">Setujui</button>
        <button class="ghost danger" @click="p.reject">Tolak</button>
      </div>
    </article>
  </section>

  <section class="card">
    <div class="head">
      <span class="title">Buat Akun untuk Unit</span>
      <span class="sub">Satu unit satu akun. Login memakai nomor HP/WhatsApp dan kata sandi awal yang kamu bagikan ke warga.</span>
    </div>
    <div class="search-box">
      <span class="icon search-icon">search</span>
      <input :value="akunAdmin.q" @input="akunAdmin.setQ" placeholder="Cari blok atau nama…" />
    </div>
    <div class="chips">
      <button v-for="(k, ki) in akunAdmin.koridors" :key="ki" class="chip-btn" :style="{ borderColor: k.bd, background: k.bg, color: k.fg }" @click="k.pick">{{ k.label }}</button>
    </div>
    <div class="chips">
      <button v-for="(s, si) in akunAdmin.statuses" :key="si" class="chip-btn" :style="{ borderColor: s.bd, background: s.bg, color: s.fg }" @click="s.pick">{{ s.label }}</button>
    </div>
    <span class="sub">Kata sandi tidak bisa dilihat setelah akun dibuat. Nomor login tidak bisa diubah; kalau perlu ganti nomor atau sandi, cabut akunnya lalu buat akun baru.</span>
    <span class="sub">{{ akunAdmin.summary }} · menampilkan {{ akunAdmin.rows.length }} dari {{ akunAdmin.total }} unit</span>
    <div v-for="r in akunAdmin.rows" :key="r.id" class="item">
      <div class="line">
        <div class="who"><b>{{ r.nama }}</b><span>{{ r.label }}</span></div>
        <span v-if="r.linked" class="chip ok">Punya akun</span>
        <button v-else-if="!r.editing" class="ghost" @click="r.open">Buat akun</button>
      </div>
      <div v-if="r.showCreds && akunAdmin.creds" class="creds">
        <span class="title">Akun berhasil dibuat</span>
        <pre class="msg">{{ akunAdmin.creds.text }}</pre>
        <span class="sub">Kata sandi hanya tampil sekarang. Kirim ke warga sebelum menutup kotak ini.</span>
        <div class="acts">
          <a class="primary" :href="akunAdmin.waLink" target="_blank" rel="noopener">Kirim via WhatsApp</a>
          <button class="ghost" @click="copy(akunAdmin.creds.text)">Salin pesan</button>
          <button class="ghost" @click="akunAdmin.creds.close">Tutup</button>
        </div>
      </div>
      <div v-if="r.linked" class="login-info">
        <span class="li-line"><span class="icon">phone_iphone</span>Login: <b>{{ r.phone || 'nomor tidak tercatat' }}</b><em v-if="r.phoneUnsure"> (nomor dari data warga, mungkin berbeda dari nomor login)</em></span>
        <div class="acts">
          <button class="ghost" @click="r.rename">Edit nama akun</button>
          <button class="ghost danger" @click="r.revoke">Cabut akun</button>
        </div>
        <div v-if="r.share" class="acts">
          <a class="ghost" :href="r.wa" target="_blank" rel="noopener">Kirim via WhatsApp</a>
          <button class="ghost" @click="copy(r.text)">Salin info login</button>
        </div>
      </div>
      <form v-if="r.editing" class="form" autocomplete="off" @submit.prevent="akunAdmin.form.submit">
        <input class="inp" inputmode="tel" :value="akunAdmin.form.phone" @input="akunAdmin.form.setPhone" placeholder="Nomor HP/WhatsApp, mis. 0812xxxxxxxx" />
        <div class="pwrow">
          <input class="inp" :value="akunAdmin.form.password" @input="akunAdmin.form.setPw" placeholder="Kata sandi awal" />
          <button type="button" class="ghost" @click="akunAdmin.form.newPin">Sandi acak</button>
        </div>
        <div v-if="akunAdmin.form.err" class="err">{{ akunAdmin.form.err }}</div>
        <div class="acts">
          <button class="primary" type="submit" :disabled="akunAdmin.form.busy">{{ akunAdmin.form.busy ? 'Membuat…' : 'Buat Akun' }}</button>
          <button class="ghost" type="button" @click="akunAdmin.form.cancel">Batal</button>
        </div>
      </form>
    </div>
    <div v-if="!akunAdmin.rows.length" class="empty">Tidak ada unit yang cocok.</div>
    <button v-if="akunAdmin.hasMore" class="ghost more" @click="akunAdmin.more">Tampilkan lebih banyak</button>
  </section>
</template>

<style scoped>
.card { background: var(--bg-ffffff); border: 1px solid var(--bd-efe6da); border-radius: 20px; padding: 20px; display: flex; flex-direction: column; gap: 14px; }
.creds { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid var(--bd-bfe3cb); border-radius: 12px; background: var(--bg-eaf6ee); }
a.primary { text-decoration: none; display: inline-block; }
.msg { margin: 0; padding: 12px; background: var(--bg-ffffff); border-radius: 12px; font: 13px/1.5 inherit; white-space: pre-wrap; }
.head { display: flex; flex-direction: column; gap: 4px; }
.title { font-size: 16px; font-weight: 800; }
.sub { font-size: 12px; color: var(--fg-8a7563); }
.empty { padding: 12px 0; text-align: center; font-size: 13px; color: var(--fg-8a7563); }
.item { display: flex; flex-direction: column; gap: 10px; padding: 12px; border: 1px solid var(--bd-efe6da); border-radius: 14px; background: var(--bg-faf6f0); }
.line { display: flex; align-items: center; gap: 12px; }
.who { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.who b { font-size: 14px; }
.who span { font-size: 12px; color: var(--fg-8a7563); overflow-wrap: anywhere; }
.chip.ok { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: var(--bg-ddf1e4); color: var(--fg-0a5c2c); white-space: nowrap; }
.sel, .inp { padding: 11px 12px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-ffffff); font-size: 14px; color: var(--fg-2a1d14); outline: none; }
.form { display: flex; flex-direction: column; gap: 8px; }
.pwrow { display: flex; gap: 8px; }
.pwrow .inp { flex: 1; min-width: 0; }
.err { font-size: 12px; font-weight: 600; color: var(--fg-9a3412); }
.acts { display: flex; gap: 8px; flex-wrap: wrap; }
.primary { padding: 10px 14px; border: 0; border-radius: 10px; background: #0A7C3A; color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; }
.primary:disabled { background: var(--bg-e6ddd0); color: var(--fg-a8998a); cursor: not-allowed; }
.ghost { padding: 9px 12px; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-ffffff); color: var(--fg-5e4b3c); font-size: 12px; font-weight: 700; cursor: pointer; text-decoration: none; }
.ghost.danger { color: var(--fg-9a3412); }
.login-info { display: flex; flex-direction: column; gap: 8px; }
.li-line { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; color: var(--fg-5e4b3c); }
.li-line .icon { font-size: 16px; color: var(--fg-8a7563); }
.li-line em { font-style: normal; color: var(--fg-8a7563); }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip-btn { padding: 6px 12px; border-radius: 999px; border: 1px solid var(--bd-efe6da); background: var(--bg-ffffff); color: var(--fg-5e4b3c); font-size: 12px; font-weight: 600; cursor: pointer; }
.chip-btn.free { background: #0A7C3A; border-color: #0A7C3A; color: #fff; }
.more { align-self: center; }
.search-box { display: flex; align-items: center; gap: 8px; padding: 0 14px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-faf6f0); }
.search-icon { font-size: 20px; color: var(--fg-8a7563); }
.search-box input { flex: 1; border: 0; background: none; padding: 12px 0; font-size: 14px; outline: none; color: var(--fg-2a1d14); }
@media (max-width: 560px) { .card { padding: 14px; border-radius: 16px; } }
</style>
