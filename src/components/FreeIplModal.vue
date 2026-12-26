<script setup>
import { computed, reactive, ref } from 'vue'
import { usePortal } from '../composables/usePortal'

const emit = defineEmits(['close'])
const { iplFreeMembers, iplFreeUnits, iplSetFree, iplMonthOpts, iplYears } = usePortal()

// cocokkan nama pengurus dengan data warga (abaikan gelar, sapaan, dan tanda baca)
const TITLES = ['h', 'hj', 'bpk', 'bapak', 'ibu', 'bu', 'pak', 'dr', 'drs', 'ir']
const words = n => String(n || '').split(',')[0].toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(w => w && !TITLES.includes(w))
function match(nama) {
  const key = words(nama).join(' ')
  const found = iplFreeUnits.value.filter(u => key && words(u.nama).join(' ') === key)
  return found.length === 1 ? found[0].id : ''
}

// pilihan manual pengurus; yang belum diubah memakai hasil pencocokan otomatis
const manual = reactive({})
const rows = computed(() => iplFreeMembers.value.map(p => ({ ...p, unitId: manual[p.id] ?? match(p.nama) })))
const unitIds = computed(() => [...new Set(rows.value.map(r => r.unitId).filter(Boolean))])
const unmatched = computed(() => rows.value.filter(r => !r.unitId).length)

const year = new Date().getFullYear()
const from = reactive({ m: 0, y: year }), to = reactive({ m: 11, y: year })
const validPeriod = computed(() => from.y * 12 + from.m <= to.y * 12 + to.m)
const busy = ref(false)
async function apply() {
  busy.value = true
  const ok = await iplSetFree(unitIds.value, from, to)
  busy.value = false
  if (ok) emit('close')
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="head">
        <span class="title">Bebas IPL Pengurus</span>
        <button class="close icon" @click="emit('close')">close</button>
      </div>

      <span class="label">1. Periode bebas IPL</span>
      <div v-for="(p, i) in [from, to]" :key="i" class="period">
        <span class="period-label">{{ i ? 'Sampai' : 'Dari' }}</span>
        <select v-model.number="p.m"><option v-for="m in iplMonthOpts" :key="m.i" :value="m.i">{{ m.label }}</option></select>
        <select v-model.number="p.y"><option v-for="y in iplYears" :key="y" :value="y">{{ y }}</option></select>
      </div>

      <span class="label">2. Cek rumah tiap pengurus</span>
      <span v-if="!rows.length" class="hint">Data pengurus belum diisi. Lengkapi dulu di menu Paguyuban.</span>
      <label v-for="r in rows" :key="r.id" class="member">
        <span class="name">{{ r.nama }} <small>{{ r.jabatan }}</small></span>
        <select :value="r.unitId" :class="{ empty: !r.unitId }" @change="manual[r.id] = $event.target.value">
          <option value="">Tidak dibebaskan / belum cocok</option>
          <option v-for="u in iplFreeUnits" :key="u.id" :value="u.id">Koridor {{ u.koridor }} No. {{ u.blok }} · {{ u.nama }}</option>
        </select>
      </label>

      <span v-if="unmatched" class="hint">{{ unmatched }} pengurus belum punya rumah yang cocok. Pilih manual bila perlu.</span>
      <span v-if="!validPeriod" class="hint err">Periode "Sampai" harus setelah "Dari".</span>
      <span class="hint">Bulan yang dipilih ditandai lunas Rp 0. Bulan yang sudah lunas tidak diubah.</span>
      <button class="apply" :disabled="busy || !unitIds.length || !validPeriod" @click="apply">{{ busy ? 'Menyimpan...' : 'Terapkan untuk ' + unitIds.length + ' rumah' }}</button>
    </div>
  </div>
</template>

<style scoped>
.overlay { position: fixed; inset: 0; z-index: 60; background: rgba(42, 29, 20, 0.45); display: flex; align-items: center; justify-content: center; padding: 16px; }
.sheet { width: 100%; max-width: 440px; max-height: 92vh; overflow-y: auto; background: var(--bg-ffffff); border-radius: 20px; padding: 20px; display: flex; flex-direction: column; gap: 10px; }
.head { display: flex; justify-content: space-between; align-items: center; }
.title { font-size: 17px; font-weight: 800; }
.close { width: 36px; height: 36px; border: 0; border-radius: 10px; background: var(--bg-f7efe5); cursor: pointer; }
.label { margin-top: 6px; font-size: 14px; font-weight: 700; }
.period { display: flex; align-items: center; gap: 8px; }
.period-label { width: 60px; font-size: 13px; }
.period select { flex: 1; }
.member { display: flex; flex-direction: column; gap: 4px; }
.name { font-size: 14px; font-weight: 700; }
.name small { font-weight: 500; color: var(--fg-8a7563); }
select { min-width: 0; padding: 10px; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-ffffff); color: var(--fg-2a1d14); font-size: 14px; }
select.empty { border-color: #D99A1E; background: var(--bg-fff9ea); }
.hint { font-size: 12px; color: var(--fg-8a7563); }
.err { color: var(--fg-9a3412); }
.apply { padding: 13px; border: 0; border-radius: 12px; background: #0A7C3A; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; }
.apply:disabled { background: var(--bg-e6ddd0); color: var(--fg-a8998a); cursor: not-allowed; }
</style>
