<script setup>
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { usePortal } from '../../composables/usePortal'
import ContentFormModal from '../ContentFormModal.vue'

const { content } = usePortal()
const route = useRoute()
const kind = computed(() => route.meta.content)
const view = computed(() => content.adminView(kind.value))
watch(kind, () => content.closeForm())
</script>

<template>
  <section v-if="view.isDefault && view.loaded" class="seed-card">
    <span class="seed-text">Belum ada data di database. Halaman warga sementara menampilkan data awal. Muat data awal ke database dulu agar bisa ditambah, diubah, dan dihapus.</span>
    <button class="add-btn" :disabled="content.store.busy" @click="content.seed(kind)">Isi data awal</button>
  </section>

  <section v-else class="list-card">
    <div class="toolbar">
      <span class="section-title">{{ view.cfg.label }} · {{ view.rows.length }}</span>
      <button class="add-btn" @click="content.openForm(kind)"><span class="icon">add</span>{{ view.cfg.addLabel }}</button>
    </div>
    <div class="rows">
      <div v-for="r in view.rows" :key="r.id" class="row">
        <div class="row-info">
          <span class="row-title">{{ r.title }}</span>
          <span v-if="r.sub" class="row-sub">{{ r.sub }}</span>
          <span class="row-badge" :style="{ background: r.tint, color: r.color }">{{ r.badge }}</span>
        </div>
        <button class="edit-btn icon" aria-label="Ubah" @click="content.openForm(kind, r.raw)">edit</button>
        <button class="edit-btn icon" aria-label="Hapus" @click="content.remove(kind, r.id)">delete</button>
      </div>
      <div v-if="!view.rows.length" class="empty">Belum ada data.</div>
    </div>
  </section>

  <ContentFormModal :kind="kind" />
</template>

<style scoped>
.seed-card { background: var(--bg-fff3d6); border: 1px solid var(--bd-f0dda8); border-radius: 16px; padding: 16px 20px; display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
.seed-text { flex: 1; min-width: 220px; font-size: 14px; color: var(--fg-8a5a00); }
.list-card { background: var(--bg-ffffff); border: 1px solid var(--bd-efe6da); border-radius: 20px; padding: 20px; display: flex; flex-direction: column; gap: 12px; }
.toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.section-title { font-size: 16px; font-weight: 800; }
.add-btn { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border: 0; border-radius: 12px; background: var(--bg-2a1d14); color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; }
.add-btn:disabled { opacity: .5; cursor: default; }
.rows { display: flex; flex-direction: column; }
.row { display: flex; align-items: flex-start; gap: 10px; padding: 12px 0; border-top: 1px solid var(--bd-f3ece2); }
.row-info { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }
.row-title { font-size: 14px; font-weight: 700; overflow-wrap: anywhere; }
.row-sub { font-size: 12px; color: var(--fg-8a7563); overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.row-badge { font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 999px; margin-top: 2px; }
.edit-btn { width: 36px; height: 36px; flex-shrink: 0; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-ffffff); cursor: pointer; color: var(--fg-5e4b3c); font-size: 18px; }
.edit-btn:hover { background: var(--bg-f7efe5); }
.empty { padding: 24px 0; text-align: center; font-size: 14px; color: var(--fg-8a7563); }
@media (max-width: 560px) {
  .list-card { padding: 14px; border-radius: 16px; }
}
</style>
