<script setup>
import { usePortal } from '../../composables/usePortal'

const { wargaStats, state, setQ, isAdminWarga, addWarga, wargaFilters, koridorFilters, wargaSortOpts, wargaSummary, wargaList, wargaEmpty } = usePortal()
</script>

<template>
  <section class="stats-grid">
    <div v-for="(st, si) in wargaStats" :key="si" class="stat-card">
      <span class="stat-label"><span class="stat-dot" :style="{ background: st.color }"></span>{{ st.label }}</span>
      <span class="stat-value">{{ st.value }}</span>
    </div>
  </section>

  <section class="list-card">
    <div class="toolbar">
      <div class="search-box">
        <span class="icon search-icon">search</span>
        <input :value="state.q" @input="setQ" placeholder="Cari nama atau blok…" />
      </div>
      <button v-if="isAdminWarga" class="add-btn" @click="addWarga">
        <span class="icon">person_add</span>Tambah Warga
      </button>
    </div>

    <div class="filter-panel">
      <div class="filter-row">
        <span class="filter-label">Status</span>
        <div class="chips">
          <button v-for="(f, fi) in wargaFilters" :key="fi" class="filter-chip" :style="{ borderColor: f.bd, background: f.bg, color: f.fg }" @click="f.pick">{{ f.label }}</button>
        </div>
      </div>
      <div class="filter-row">
        <span class="filter-label">Koridor</span>
        <div class="chips">
          <button v-for="(f, fi) in koridorFilters" :key="fi" class="filter-chip" :style="{ borderColor: f.bd, background: f.bg, color: f.fg }" @click="f.pick">{{ f.label.replace('Semua Koridor', 'Semua') }}</button>
        </div>
      </div>
      <div class="filter-row">
        <span class="filter-label">Urutkan</span>
        <div class="chips">
          <button v-for="(f, fi) in wargaSortOpts" :key="fi" class="filter-chip" :style="{ borderColor: f.bd, background: f.bg, color: f.fg }" @click="f.pick">{{ f.label }}</button>
        </div>
      </div>
    </div>

    <div class="summary">{{ wargaSummary }}</div>
    <div class="rows">
      <div v-for="(w, wi) in wargaList" :key="wi" class="row">
        <div class="row-blok">{{ w.blok }}</div>
        <div class="row-info">
          <span class="row-nama">{{ w.nama }}</span>
          <span class="row-sub">{{ w.unit }} · {{ w.jml }}</span>
        </div>
        <span v-if="isAdminWarga" class="row-phone">{{ w.phone }}</span>
        <span class="row-status" :style="{ background: w.bg, color: w.fg }">{{ w.status }}</span>
        <div v-if="isAdminWarga" class="row-actions">
          <button class="edit-btn icon" aria-label="Ubah" @click="w.edit">edit</button>
          <button class="edit-btn icon" aria-label="Hapus" @click="w.del">delete</button>
        </div>
      </div>
      <div v-if="wargaEmpty" class="empty">Tidak ada data yang cocok.</div>
    </div>
  </section>
</template>

<style scoped>
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
  gap: 12px;
}
.stat-card {
  background: var(--bg-ffffff);
  border: 1px solid var(--bd-efe6da);
  border-radius: 16px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.stat-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--fg-8a7563);
}
.stat-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.stat-value { font-size: 26px; font-weight: 800; }

.list-card {
  background: var(--bg-ffffff);
  border: 1px solid var(--bd-efe6da);
  border-radius: 20px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.toolbar {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
}
.search-box {
  flex: 1;
  min-width: 220px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  border: 1px solid var(--bd-efe6da);
  border-radius: 12px;
  background: var(--bg-faf6f0);
}
.search-icon { font-size: 20px; color: var(--fg-8a7563); }
.search-box input {
  flex: 1;
  border: 0;
  background: none;
  padding: 12px 0;
  font-size: 14px;
  outline: none;
  color: var(--fg-2a1d14);
}
.add-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 11px 14px;
  border: 0;
  border-radius: 12px;
  background: var(--bg-2a1d14);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.filters {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.filter-chip {
  padding: 8px 12px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.rows {
  display: flex;
  flex-direction: column;
}
.row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 0;
  border-top: 1px solid var(--bd-f3ece2);
  flex-wrap: wrap;
}
.row-blok {
  min-width: 40px;
  height: 40px;
  padding: 0 6px;
  flex-shrink: 0;
  border-radius: 12px;
  background: var(--bg-f7efe5);
  color: var(--fg-a84503);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 800;
}
.row-actions { display: flex; gap: 8px; }
.row-info {
  flex: 1;
  min-width: 150px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.row-nama { font-size: 14px; font-weight: 700; }
.row-sub { font-size: 12px; color: var(--fg-8a7563); }
.row-phone { font-size: 12px; color: var(--fg-5e4b3c); min-width: 110px; }
.row-status {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
  white-space: nowrap;
}
.edit-btn {
  width: 36px;
  height: 36px;
  border: 1px solid var(--bd-efe6da);
  border-radius: 10px;
  background: var(--bg-ffffff);
  cursor: pointer;
  color: var(--fg-5e4b3c);
  font-size: 18px;
}
.edit-btn:hover { background: var(--bg-f7efe5); }
.empty {
  padding: 32px 0;
  text-align: center;
  font-size: 14px;
  color: var(--fg-8a7563);
}
.filter-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  background: var(--bg-faf6f0);
  border: 1px solid var(--bd-efe6da);
  border-radius: 14px;
}
.filter-row { display: flex; align-items: center; gap: 12px; }
.filter-label {
  width: 56px;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
  color: var(--fg-8a7563);
}
.chips {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}
.filter-panel .filter-chip { padding: 6px 12px; font-size: 12px; }
.summary {
  font-size: 13px;
  font-weight: 600;
  color: var(--fg-5e4b3c);
  margin-bottom: -6px;
}
@media (max-width: 560px) {
  .row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: "blok info status" ". phone actions";
    align-items: center;
    gap: 6px 12px;
  }
  .row-blok { grid-area: blok; }
  .row-info { grid-area: info; min-width: 0; }
  .row-nama { overflow-wrap: anywhere; }
  .row-status { grid-area: status; font-size: 11px; padding: 3px 8px; align-self: start; }
  .row-phone { grid-area: phone; min-width: 0; align-self: center; }
  .row-actions { grid-area: actions; }
  .row:not(:has(.row-phone)) { grid-template-areas: "blok info status"; }
  .filter-row { flex-direction: column; align-items: flex-start; gap: 6px; }
  .filter-label { width: auto; }
  .add-btn { width: 100%; justify-content: center; }
}
</style>
