<script setup>
import { ref } from 'vue'

defineProps({ services: { type: Array, required: true } })
const open = ref(false)
function pick(s) { open.value = false; s.go() }
</script>

<template>
  <div class="grid">
    <!-- di HP hanya 7 menu + kartu "Lihat Semua" -->
    <button v-for="(s, i) in services" :key="s.label" class="item" :class="{ extra: services.length > 8 && i >= 7 }" @click="pick(s)">
      <span v-if="s.locked" class="lock icon">lock</span>
      <span class="item-icon" :style="{ background: s.tint, color: s.color }"><span class="icon">{{ s.icon }}</span></span>
      <span class="label">{{ s.label }}</span>
    </button>
    <button v-if="services.length > 8" class="item more" aria-haspopup="dialog" @click="open = true">
      <span class="item-icon"><span class="icon">apps</span></span>
      <span class="label">Lihat Semua</span>
    </button>
  </div>

  <div v-if="open" class="overlay" @click.self="open = false">
    <div class="sheet" role="dialog" aria-modal="true" aria-label="Semua menu">
      <div class="head">
        <span class="title">Semua Menu</span>
        <button class="close icon" aria-label="Tutup" @click="open = false">close</button>
      </div>
      <div class="modal-grid">
        <button v-for="s in services" :key="s.label" class="item" @click="pick(s)">
          <span v-if="s.locked" class="lock icon">lock</span>
          <span class="item-icon" :style="{ background: s.tint, color: s.color }"><span class="icon">{{ s.icon }}</span></span>
          <span class="label">{{ s.label }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: 104px;
  padding: 16px 6px;
  border: 1px solid var(--bd-f1e9de);
  border-radius: var(--card-radius);
  background: var(--bg-ffffff);
  color: var(--fg-2a1d14);
  text-align: center;
  cursor: pointer;
}
.item:hover { border-color: var(--bd-d9c7b2); }
.item-icon { width: 48px; height: 48px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 8px; background: var(--bg-f7efe5); color: var(--fg-a84503); }
.item-icon .icon { font-size: 26px; }
.label { font-size: 13px; font-weight: 700; line-height: 1.3; }
.lock { position: absolute; top: 6px; right: 6px; font-size: 14px; color: var(--fg-b8a693); }
.more { display: none; }
.overlay { position: fixed; inset: 0; z-index: 60; display: flex; align-items: flex-end; justify-content: center; background: rgba(42, 29, 20, 0.45); }
.sheet { width: 100%; max-width: 520px; max-height: 85vh; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding: 16px 16px 24px; border-radius: 16px 16px 0 0; background: var(--bg-faf6f0); }
.head { display: flex; justify-content: space-between; align-items: center; }
.title { font-size: 16px; font-weight: 800; }
.close { width: 36px; height: 36px; border: 0; border-radius: 8px; background: var(--bg-f7efe5); cursor: pointer; font-size: 20px; }
.modal-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
@media (max-width: 599px) {
  .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .item { padding: 12px 2px; }
  .grid .label { font-size: 12px; }
  .grid .extra { display: none; }
  .grid .more { display: flex; }
}
</style>
