<script setup>
import { ref } from 'vue'
import { usePortal } from '../composables/usePortal'

const props = defineProps({ item: { type: Object, required: true } })
const { complaintCats, saveComplaint, removeComplaint, hasPerm } = usePortal()
const draft = ref(null)

function open() {
  const { cat, lokasi, desc, status } = props.item
  draft.value = { cat, lokasi, desc, status }
}
async function save() {
  if (await saveComplaint(props.item.id, draft.value)) draft.value = null
}
</script>

<template>
  <div class="card-actions">
    <button type="button" class="edit-btn icon" aria-label="Ubah" @click="open">edit</button>
    <button type="button" class="edit-btn icon" aria-label="Hapus" @click="removeComplaint(item.id)">delete</button>
  </div>

  <div v-if="draft" class="overlay" @click.self="draft = null">
    <form class="sheet" @submit.prevent="save">
      <span class="sheet-title">Ubah Laporan {{ item.no }}</span>
      <label class="field">Kategori
        <select v-model="draft.cat">
          <option v-for="k in complaintCats" :key="k.label">{{ k.label }}</option>
        </select>
      </label>
      <label class="field">Lokasi
        <input v-model="draft.lokasi" />
      </label>
      <label class="field">Deskripsi
        <textarea v-model="draft.desc" rows="4"></textarea>
      </label>
      <label v-if="hasPerm('adm_keluhan')" class="field">Status
        <select v-model="draft.status">
          <option>Diterima</option>
          <option>Diproses</option>
          <option>Selesai</option>
        </select>
      </label>
      <button type="submit" class="primary-btn">Simpan</button>
      <button type="button" class="ghost-btn" @click="draft = null">Batal</button>
    </form>
  </div>
</template>

<style scoped>
.card-actions { display: flex; gap: 6px; justify-content: flex-end; }
.edit-btn { width: 36px; height: 36px; flex-shrink: 0; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-ffffff); cursor: pointer; color: var(--fg-5e4b3c); font-size: 18px; }
.overlay { position: fixed; inset: 0; z-index: 50; background: rgba(42, 29, 20, .45); display: flex; align-items: center; justify-content: center; padding: 16px; }
.sheet { width: 100%; max-width: 480px; max-height: 92vh; overflow-y: auto; background: var(--bg-ffffff); border-radius: 20px; padding: 20px; display: flex; flex-direction: column; gap: 12px; }
.sheet-title { font-size: 17px; font-weight: 800; }
.field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; color: var(--fg-5e4b3c); }
.field input, .field select, .field textarea { padding: 12px 14px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-faf6f0); font: inherit; font-size: 14px; color: var(--fg-2a1d14); outline: none; }
.field textarea { resize: vertical; }
.primary-btn { padding: 13px 14px; border: 0; border-radius: 12px; background: #0A7C3A; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; }
.primary-btn:disabled { background: var(--bg-e6ddd0); color: var(--fg-a8998a); }
.ghost-btn { padding: 12px 14px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-ffffff); color: var(--fg-5e4b3c); font-size: 13px; font-weight: 700; cursor: pointer; }
@media (max-width: 560px) {
  .overlay { align-items: flex-end; padding: 0; }
  .sheet { max-width: none; border-radius: 20px 20px 0 0; }
}
</style>
