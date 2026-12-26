<script setup>
import { onMounted, onUnmounted } from 'vue'
import { usePortal } from '../../composables/usePortal'

const { finStart, finStop, iplStart, iplStop, finAdmin, setFinAmount, setFinName, addFinItem, delFinItem, toggleFinDetail, addFinDetail, delFinDetail, setFinDetailName, setFinDetailAmount, setFinIncAmount, setFinIncName, addFinInc, delFinInc, setFinNote, finCopyPrev, finSave } = usePortal()
onMounted(() => { iplStart(); finStart(true) })
onUnmounted(() => { iplStop(); finStop() })
</script>

<template>
  <section class="period-card">
    <div class="period-top">
      <div class="period-titles">
        <span class="period-title">{{ finAdmin.periodLabel }}</span>
        <span class="badge" :style="{ background: finAdmin.statusBg, color: finAdmin.statusFg }">{{ finAdmin.status }}</span>
        <span v-if="finAdmin.dirty" class="badge dirty">Belum disimpan</span>
      </div>
      <div class="chips">
        <button v-for="(y, yi) in finAdmin.years" :key="yi" class="chip" :style="{ borderColor: y.bd, background: y.bg, color: y.fg }" @click="y.pick">{{ y.label }}</button>
      </div>
    </div>
    <div class="months">
      <button v-for="(m, mi) in finAdmin.months" :key="mi" class="month" :class="{ on: m.on }" @click="m.pick">
        <span class="dot" :style="{ background: m.dot }"></span>{{ m.label }}
      </button>
    </div>
    <div class="legend"><span><i style="background:#0A7C3A"></i>Dipublikasikan</span><span><i style="background:#D99A1E"></i>Draft</span><span><i style="background:#E6DDD0"></i>Belum dibuat</span></div>
  </section>

  <section class="cards">
    <div v-for="(c, ci) in finAdmin.cards" :key="ci" class="card">
      <span class="card-label">{{ c.label }}</span>
      <span class="card-value" :style="{ color: c.color }">{{ c.value }}</span>
      <span class="card-sub">{{ c.sub }}</span>
    </div>
  </section>

  <section class="panel">
    <div class="panel-head">
      <span class="panel-title">Pemasukan Lainnya · {{ finAdmin.periodLabel }}</span>
    </div>
    <p class="hint">Selain iuran IPL (otomatis), catat pemasukan lain, misalnya sewa fasilitas, donasi, atau bunga bank.</p>
    <div v-for="r in finAdmin.incomes" :key="'in' + r.i" class="item">
      <span class="item-icon icon" style="background:#DDF3F3;color:#0E8F8F">add_card</span>
      <div class="item-fields">
        <input class="name-input" :value="r.name" placeholder="Sumber pemasukan (mis. Sewa Balai Warga)" maxlength="60" @input="e => setFinIncName(r.i, e)" />
        <div class="amount-wrap">
          <span class="prefix">Rp</span>
          <input class="amount-input" inputmode="numeric" placeholder="0" :value="r.amount" @input="e => setFinIncAmount(r.i, e)" />
        </div>
        <span class="amount-fmt">{{ r.fmt }}</span>
      </div>
      <button class="del icon" aria-label="Hapus pemasukan" @click="delFinInc(r.i)">delete</button>
    </div>
    <button class="add" @click="addFinInc"><span class="icon">add</span>Tambah pemasukan lainnya</button>
  </section>

  <section class="panel">
    <div class="panel-head">
      <span class="panel-title">Pengeluaran · {{ finAdmin.periodLabel }}</span>
      <button class="ghost" @click="finCopyPrev"><span class="icon">content_copy</span>Salin dari bulan lalu</button>
    </div>

    <div v-for="r in finAdmin.rows" :key="r.i" class="item-block">
      <div class="item">
        <span class="item-icon icon" :style="{ background: r.tint, color: r.color }">{{ r.icon }}</span>
        <div class="item-fields">
          <input v-if="r.custom" class="name-input" :value="r.name" placeholder="Nama pos pengeluaran" maxlength="60" @input="e => setFinName(r.i, e)" />
          <span v-else class="item-name">{{ r.name }}</span>
          <div class="amount-wrap" :class="{ locked: r.locked }">
            <span class="prefix">Rp</span>
            <input class="amount-input" inputmode="numeric" placeholder="0" :value="r.amount" :readonly="r.locked" @input="e => setFinAmount(r.i, e)" />
          </div>
          <button class="detail-btn" :class="{ on: r.open || r.locked }" @click="r.locked || r.open ? toggleFinDetail(r.i) : addFinDetail(r.i)">
            <span class="icon">{{ r.open ? 'expand_less' : 'list_alt' }}</span>{{ r.detailLabel }}
          </button>
          <span class="amount-fmt">{{ r.locked ? 'Total dari rincian · ' : '' }}{{ r.fmt }}</span>
        </div>
        <button v-if="r.custom" class="del icon" aria-label="Hapus pos" @click="delFinItem(r.i)">delete</button>
      </div>
      <div v-if="r.open" class="details">
        <div v-for="d in r.details" :key="d.k" class="detail-row">
          <input class="name-input" :value="d.name" placeholder="Rincian (mis. Ganti lampu jalan Koridor 2)" maxlength="80" @input="e => setFinDetailName(r.i, d.k, e)" />
          <div class="amount-wrap">
            <span class="prefix">Rp</span>
            <input class="amount-input" inputmode="numeric" placeholder="0" :value="d.amount" @input="e => setFinDetailAmount(r.i, d.k, e)" />
          </div>
          <button class="del icon" aria-label="Hapus rincian" @click="delFinDetail(r.i, d.k)">close</button>
        </div>
        <button class="add small" @click="addFinDetail(r.i)"><span class="icon">add</span>Tambah rincian</button>
        <span v-if="r.locked" class="hint">Jumlah pos otomatis mengikuti total rincian. Hapus semua rincian untuk mengisi jumlah manual.</span>
      </div>
    </div>

    <button class="add" @click="addFinItem"><span class="icon">add</span>Tambah pos pengeluaran</button>

    <label class="note-label" for="fin-note">Catatan untuk warga (opsional)</label>
    <textarea id="fin-note" class="note-input" rows="3" maxlength="500" placeholder="Contoh: Pemeliharaan fasilitas naik karena perbaikan pompa air." :value="finAdmin.note" @input="setFinNote"></textarea>
  </section>

  <section class="actions">
    <button class="btn-secondary" @click="finSave()">Simpan Draft</button>
    <button v-if="!finAdmin.published" class="btn-primary" @click="finSave(true)"><span class="icon">publish</span>Simpan &amp; Publikasikan</button>
    <template v-else>
      <button class="btn-primary" @click="finSave(true)"><span class="icon">sync</span>Perbarui Laporan Terbit</button>
      <button class="btn-danger" @click="finSave(false)">Tarik dari Warga</button>
    </template>
  </section>
  <p class="foot">Pemasukan IPL dihitung otomatis dari data IPL (pemasukan lainnya diisi manual) dan disimpan sebagai snapshot setiap kali laporan disimpan. Warga hanya melihat laporan yang berstatus Dipublikasikan.</p>
</template>

<style scoped>
.period-card, .panel { background: var(--bg-ffffff); border: 1px solid var(--bd-efe6da); border-radius: 20px; padding: 20px; display: flex; flex-direction: column; gap: 14px; }
.period-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.period-titles { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.period-title { font-size: 18px; font-weight: 800; }
.badge { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
.badge.dirty { background: var(--bg-fde9dc); color: var(--fg-9a3412); }
.chips { display: flex; gap: 6px; flex-wrap: wrap; }
.chip { padding: 6px 12px; border-radius: 999px; border: 1px solid; font-size: 12px; font-weight: 600; cursor: pointer; }
.months { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
.month { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 9px 0; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-ffffff); font-size: 13px; font-weight: 700; color: var(--fg-5e4b3c); cursor: pointer; }
.month.on { background: var(--bg-2a1d14); border-color: var(--bd-2a1d14); color: #fff; }
.dot { width: 8px; height: 8px; border-radius: 50%; }
.legend { display: flex; gap: 14px; flex-wrap: wrap; font-size: 11px; color: var(--fg-8a7563); }
.legend i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; }

.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 12px; }
.card { background: var(--bg-ffffff); border: 1px solid var(--bd-efe6da); border-radius: 16px; padding: 18px; display: flex; flex-direction: column; gap: 4px; }
.card-label { font-size: 12px; font-weight: 600; color: var(--fg-8a7563); }
.card-value { font-size: 22px; font-weight: 800; }
.card-sub { font-size: 12px; color: var(--fg-8a7563); }

.panel-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
.panel-title { font-size: 15px; font-weight: 800; }
.ghost { display: flex; align-items: center; gap: 6px; padding: 8px 12px; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-ffffff); font-size: 12px; font-weight: 700; color: var(--fg-5e4b3c); cursor: pointer; }
.ghost .icon { font-size: 16px; }
.item { display: flex; align-items: center; gap: 12px; padding-top: 12px; border-top: 1px solid var(--bd-f3ece2); }
.item-icon { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; }
.item-fields { flex: 1; min-width: 0; display: grid; grid-template-columns: 1fr minmax(150px, 200px); gap: 4px 12px; align-items: center; }
.item-name { font-size: 14px; font-weight: 600; }
.name-input { padding: 9px 12px; border: 1px solid var(--bd-efe6da); border-radius: 10px; font-size: 14px; background: var(--bg-faf6f0); outline: none; }
.amount-wrap { display: flex; align-items: center; gap: 6px; padding: 0 12px; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-faf6f0); }
.prefix { font-size: 13px; font-weight: 700; color: var(--fg-8a7563); }
.amount-input { flex: 1; min-width: 0; border: 0; background: none; padding: 10px 0; font-size: 14px; font-weight: 700; text-align: right; outline: none; color: var(--fg-2a1d14); }
.amount-fmt { grid-column: 2; font-size: 11px; color: var(--fg-8a7563); text-align: right; min-height: 14px; }
.del { width: 36px; height: 36px; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-ffffff); cursor: pointer; color: var(--fg-9a3412); font-size: 18px; flex-shrink: 0; }
.add { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 11px; border: 1px dashed var(--bd-d9cbb8); border-radius: 12px; background: var(--bg-faf6f0); font-size: 13px; font-weight: 700; color: var(--fg-a84503); cursor: pointer; }
.note-label { font-size: 12px; font-weight: 700; color: var(--fg-8a7563); }
.note-input { padding: 10px 12px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-faf6f0); font: inherit; font-size: 14px; resize: vertical; outline: none; }

.actions { display: flex; gap: 10px; flex-wrap: wrap; }
.btn-primary, .btn-secondary, .btn-danger { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 13px 18px; border-radius: 12px; font-size: 14px; font-weight: 700; cursor: pointer; border: 1px solid transparent; }
.btn-primary { background: #0A7C3A; color: #fff; }
.btn-secondary { background: var(--bg-ffffff); border-color: var(--bd-efe6da); color: var(--fg-2a1d14); }
.btn-danger { background: var(--bg-ffffff); border-color: var(--bd-f3c7b3); color: var(--fg-9a3412); }
.foot { font-size: 12px; color: var(--fg-8a7563); margin: 0; }
@media (max-width: 560px) {
  .months { grid-template-columns: repeat(4, 1fr); }
  .item-fields { grid-template-columns: 1fr; }
  .amount-fmt { grid-column: 1; text-align: left; }
  .details { margin-left: 0; }
  .detail-row { grid-template-columns: 1fr auto; }
  .detail-row .name-input { grid-column: 1 / -1; }
  .actions > button { flex: 1; }
}
.item-block { display: flex; flex-direction: column; gap: 10px; }
.item-block .item { width: 100%; }
.detail-btn { display: flex; align-items: center; gap: 4px; padding: 6px 10px; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-ffffff); font-size: 12px; font-weight: 700; color: var(--fg-a84503); cursor: pointer; justify-self: start; }
.detail-btn .icon { font-size: 16px; }
.detail-btn.on { background: var(--bg-fde9dc); border-color: var(--bd-f3c7b3); }
.amount-wrap.locked { background: var(--bg-f3ece2); }
.details { margin-left: 52px; padding: 12px; background: var(--bg-faf6f0); border: 1px solid var(--bd-efe6da); border-radius: 14px; display: flex; flex-direction: column; gap: 8px; }
.detail-row { display: grid; grid-template-columns: 1fr minmax(130px, 180px) auto; gap: 8px; align-items: center; }
.detail-row .name-input { background: var(--bg-ffffff); }
.detail-row .amount-wrap { background: var(--bg-ffffff); }
.add.small { padding: 8px; font-size: 12px; background: var(--bg-ffffff); }
.hint { margin: 0; font-size: 12px; color: var(--fg-8a7563); }
</style>
