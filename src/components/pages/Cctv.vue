<script setup>
import { onMounted, onUnmounted, reactive } from 'vue'
import { usePortal } from '../../composables/usePortal'

const { state, isAdmin, cctvStart, cctvStop, cctvList, cctvForm, setCctvField, cctvFormNew, cctvFormClose, cctvSave } = usePortal()
onMounted(cctvStart)
onUnmounted(cctvStop)

// iframe baru dimuat saat "Tonton" ditekan, supaya tidak membuka semua stream sekaligus
const live = reactive({})
</script>

<template>
  <section class="cctv-wrap">
    <div v-if="isAdmin" class="admin-bar">
      <span class="admin-note">Tempel link embed (https) dari Bardi untuk tiap kamera.</span>
      <button class="add-btn" @click="cctvFormNew"><span class="icon">add</span>Tambah Kamera</button>
    </div>

    <form v-if="cctvForm" class="cam-form" @submit.prevent="cctvSave">
      <input :value="cctvForm.name" placeholder="Nama kamera, mis. Gerbang Utama" @input="setCctvField('name')($event)" />
      <input :value="cctvForm.url" placeholder="https://… (link embed Bardi)" inputmode="url" @input="setCctvField('url')($event)" />
      <div class="form-actions">
        <button type="submit" class="btn-dark">Simpan</button>
        <button type="button" class="btn-outline" @click="cctvFormClose">Batal</button>
      </div>
    </form>

    <div v-if="cctvList.length" class="cam-grid">
      <div v-for="c in cctvList" :key="c.id" class="cam-tile">
        <iframe v-if="live[c.id]" :src="c.url" :title="c.name" allow="fullscreen; autoplay" allowfullscreen referrerpolicy="no-referrer"></iframe>
        <button v-else class="play" @click="live[c.id] = true"><span class="icon">play_circle</span>Tonton</button>
        <div class="cam-bar">
          <span class="cam-name">{{ c.name }}</span>
          <span v-if="isAdmin" class="cam-actions">
            <button class="mini icon" aria-label="Ubah" @click="c.edit">edit</button>
            <button class="mini icon" aria-label="Hapus" @click="c.del">delete</button>
          </span>
        </div>
      </div>
    </div>
    <div v-else-if="state.cctvLoaded" class="empty">
      <span class="icon empty-icon">videocam_off</span>
      <span>Belum ada kamera yang ditambahkan.</span>
    </div>
  </section>
</template>

<style scoped>
.cctv-wrap { display: flex; flex-direction: column; gap: 14px; }
.admin-bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.admin-note { font-size: 13px; color: var(--fg-8a7563); }
.add-btn { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border: 0; border-radius: 12px; background: var(--bg-2a1d14); color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; }
.add-btn .icon { font-size: 18px; }
.cam-form { display: flex; flex-direction: column; gap: 10px; padding: 16px; background: var(--bg-ffffff); border: 1px solid var(--bd-efe6da); border-radius: 16px; }
.cam-form input { padding: 12px 14px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-faf6f0); font-size: 14px; color: var(--fg-2a1d14); outline: none; }
.form-actions { display: flex; gap: 8px; }
.btn-dark { padding: 11px 18px; border: 0; border-radius: 12px; background: #0A7C3A; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; }
.btn-outline { padding: 11px 18px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-ffffff); color: var(--fg-2a1d14); font-size: 14px; font-weight: 600; cursor: pointer; }
.cam-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 12px; }
.cam-tile { position: relative; aspect-ratio: 16 / 10; border-radius: 16px; overflow: hidden; background: repeating-linear-gradient(135deg, #3A2C22 0 10px, #33261D 10px 20px); }
.cam-tile iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.play { position: absolute; inset: 0; width: 100%; border: 0; background: none; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; font-size: 13px; font-weight: 700; cursor: pointer; }
.play .icon { font-size: 44px; }
.cam-bar { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 10px; background: linear-gradient(transparent, rgba(0, 0, 0, .65)); color: #fff; pointer-events: none; }
.cam-name { font-size: 12px; font-weight: 700; }
.cam-actions { display: flex; gap: 6px; pointer-events: auto; }
.mini { width: 30px; height: 30px; border: 0; border-radius: 8px; background: rgba(255, 255, 255, .9); color: var(--fg-2a1d14); font-size: 16px; cursor: pointer; }
.empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 48px 0; font-size: 14px; color: var(--fg-8a7563); background: var(--bg-ffffff); border: 1px solid var(--bd-efe6da); border-radius: 20px; }
.empty-icon { font-size: 36px; }
</style>
