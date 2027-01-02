<script setup>
import { computed, onBeforeUnmount } from 'vue'
import { usePortal } from '../composables/usePortal'

const props = defineProps({ kind: { type: String, required: true } })
const { content } = usePortal()
const form = computed(() => (content.store.form?.kind === props.kind ? content.store.form : null))
const formCfg = computed(() => (form.value ? content.adminView(props.kind).cfg : null))
onBeforeUnmount(content.closeForm)
</script>

<template>
  <div v-if="form" class="overlay" @click.self="content.closeForm">
    <form class="sheet" @submit.prevent="content.save">
      <div class="sheet-head">
        <span class="sheet-title">{{ form.id ? 'Ubah' : 'Tambah' }} {{ formCfg.label }}</span>
        <button type="button" class="close-btn icon" aria-label="Tutup" @click="content.closeForm">close</button>
      </div>
      <label v-for="f in formCfg.fields" :key="f.key" class="field">
        {{ f.label }}<span v-if="f.required" class="req"> *</span>
        <select v-if="f.type === 'select'" :value="form.values[f.key]" @change="content.setField(f.key, $event.target.value)">
          <option v-for="o in f.options" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
        <textarea v-else-if="f.type === 'textarea'" rows="4" :value="form.values[f.key]" @input="content.setField(f.key, $event.target.value)"></textarea>
        <input v-else :type="f.type" :value="form.values[f.key]" :placeholder="f.placeholder" @input="content.setField(f.key, $event.target.value)" />
      </label>
      <div class="sheet-actions">
        <button type="submit" class="primary-btn" :disabled="content.store.busy">Simpan</button>
        <button type="button" class="ghost-btn" @click="content.closeForm">Batal</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.overlay { position: fixed; inset: 0; z-index: 50; background: rgba(42, 29, 20, .45); display: flex; align-items: center; justify-content: center; padding: 16px; }
.sheet { width: 100%; max-width: 480px; max-height: 92vh; overflow-y: auto; background: var(--bg-ffffff); border-radius: 20px; padding: 20px; display: flex; flex-direction: column; gap: 12px; }
.sheet-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.sheet-title { font-size: 17px; font-weight: 800; }
.close-btn { width: 36px; height: 36px; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-ffffff); cursor: pointer; color: var(--fg-5e4b3c); font-size: 18px; }
.field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; color: var(--fg-5e4b3c); }
.req { color: var(--fg-b4460f); }
.field input, .field select, .field textarea { padding: 12px 14px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-faf6f0); font: inherit; font-size: 14px; color: var(--fg-2a1d14); outline: none; }
.field textarea { resize: vertical; }
.sheet-actions { display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
.primary-btn { padding: 13px 14px; border: 0; border-radius: 12px; background: #0A7C3A; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; }
.primary-btn:disabled { background: var(--bg-e6ddd0); color: var(--fg-a8998a); }
.ghost-btn { padding: 12px 14px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-ffffff); color: var(--fg-5e4b3c); font-size: 13px; font-weight: 700; cursor: pointer; }
@media (max-width: 560px) {
  .overlay { align-items: flex-end; padding: 0; }
  .sheet { max-width: none; border-radius: 20px 20px 0 0; }
}
</style>
