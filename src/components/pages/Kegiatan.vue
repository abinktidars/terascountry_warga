<script setup>
import { computed } from 'vue'
import { usePortal } from '../../composables/usePortal'
import ContentFormModal from '../ContentFormModal.vue'

const { events, pastEvents, content, hasPerm } = usePortal()

const canManage = computed(() => hasPerm('adm_kegiatan'))
const view = computed(() => content.adminView('events'))
// data awal (belum tersimpan di database) tidak bisa diubah sebelum dimuat
const editable = computed(() => canManage.value && !view.value.isDefault)
const raw = id => view.value.rows.find(r => r.id === id)?.raw
</script>

<template>
  <div v-if="canManage && view.loaded" class="manage-bar">
    <template v-if="view.isDefault">
      <span class="manage-text">Yang tampil masih data awal. Muat ke database dulu agar bisa ditambah, diubah, dan dihapus.</span>
      <button class="add-btn" :disabled="content.store.busy" @click="content.seed('events')">Isi data awal</button>
    </template>
    <button v-else class="add-btn" @click="content.openForm('events')"><span class="icon">add</span>Tambah Kegiatan</button>
  </div>

  <section class="section">
    <span class="section-title">Akan Datang</span>
    <div class="events-grid">
      <div v-for="(e, ei) in events" :key="ei" class="event-card">
        <div class="event-top">
          <div class="event-date" :style="{ background: e.tint, color: e.color }">
            <span class="event-day">{{ e.day }}</span>
            <span class="event-mon">{{ e.mon }}</span>
          </div>
          <div class="event-info">
            <span class="event-cat" :style="{ color: e.color }">{{ e.cat }}</span>
            <span class="event-title">{{ e.title }}</span>
            <span class="event-meta">{{ e.time }} · {{ e.place }}</span>
          </div>
          <div v-if="editable" class="card-actions">
            <button class="edit-btn icon" aria-label="Ubah" @click="content.openForm('events', raw(e.id))">edit</button>
            <button class="edit-btn icon" aria-label="Hapus" @click="content.remove('events', e.id)">delete</button>
          </div>
        </div>
        <button class="event-btn" :style="{ borderColor: e.btnBd, background: e.btnBg, color: e.btnFg }" @click="e.join">{{ e.btnLabel }}</button>
      </div>
    </div>
  </section>

  <section class="section">
    <span class="section-title">Telah Berlangsung</span>
    <div class="past-grid">
      <div v-for="(e, ei) in pastEvents" :key="ei" class="past-card">
        <div class="past-image">foto kegiatan</div>
        <div class="past-text">
          <span class="past-title">{{ e.title }}</span>
          <span class="past-date">{{ e.date }}</span>
          <div v-if="editable" class="card-actions">
            <button class="edit-btn icon" aria-label="Ubah" @click="content.openForm('events', raw(e.id))">edit</button>
            <button class="edit-btn icon" aria-label="Hapus" @click="content.remove('events', e.id)">delete</button>
          </div>
        </div>
      </div>
    </div>
  </section>

  <ContentFormModal v-if="canManage" kind="events" />
</template>

<style scoped>
.section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.section-title { font-size: 16px; font-weight: 800; }
.events-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 12px;
}
.event-card {
  background: var(--bg-ffffff);
  border: 1px solid var(--bd-efe6da);
  border-radius: 16px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.event-top {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}
.event-date {
  width: 56px;
  flex-shrink: 0;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 0;
  line-height: 1.1;
}
.event-day { font-size: 20px; font-weight: 800; }
.event-mon { font-size: 11px; font-weight: 700; }
.event-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.event-cat {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.event-title { font-size: 15px; font-weight: 700; text-wrap: pretty; }
.event-meta { font-size: 12px; color: var(--fg-8a7563); }
.event-btn {
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.past-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
  gap: 12px;
}
.past-card {
  background: var(--bg-ffffff);
  border: 1px solid var(--bd-efe6da);
  border-radius: 16px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.past-image {
  aspect-ratio: 16 / 9;
  background: repeating-linear-gradient(135deg, var(--bg-f3ece2) 0 10px, var(--bg-ede3d6) 10px 20px);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: ui-monospace, monospace;
  font-size: 11px;
  color: var(--fg-8a7563);
}
.past-text {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.past-title { font-size: 14px; font-weight: 700; }
.past-date { font-size: 12px; color: var(--fg-8a7563); }
.manage-bar { display: flex; align-items: center; justify-content: flex-end; gap: 12px; flex-wrap: wrap; }
.manage-text { flex: 1; min-width: 220px; font-size: 13px; color: var(--fg-8a5a00); }
.add-btn { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border: 0; border-radius: 12px; background: var(--bg-2a1d14); color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; }
.add-btn:disabled { opacity: .5; cursor: default; }
.card-actions { display: flex; gap: 6px; margin-left: auto; }
.edit-btn { width: 36px; height: 36px; flex-shrink: 0; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-ffffff); cursor: pointer; color: var(--fg-5e4b3c); font-size: 18px; }
</style>
