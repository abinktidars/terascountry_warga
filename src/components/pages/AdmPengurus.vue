<script setup>
import { onMounted, onUnmounted } from 'vue'
import { usePortal } from '../../composables/usePortal'

const { pengurusAdmin, usersStart, usersStop } = usePortal()
onMounted(usersStart)
onUnmounted(usersStop)
</script>

<template>
  <section class="card">
    <div class="head">
      <span class="title">Tambah Pengurus</span>
      <span class="sub">Cari akun warga yang sudah terdaftar (nama, unit, atau email), lalu jadikan pengurus. Akun baru belum punya akses menu apa pun — atur hak aksesnya di bawah.</span>
    </div>
    <div class="search-box">
      <span class="icon search-icon">search</span>
      <input :value="pengurusAdmin.q" @input="pengurusAdmin.setQ" placeholder="Ketik minimal 2 huruf…" />
    </div>
    <div v-if="pengurusAdmin.candidates.length" class="rows">
      <div v-for="c in pengurusAdmin.candidates" :key="c.uid" class="cand">
        <div class="who"><b>{{ c.name }}</b><span>{{ c.sub }}</span></div>
        <button class="add-btn" @click="c.add">Jadikan Pengurus</button>
      </div>
    </div>
    <div v-else-if="pengurusAdmin.q.trim().length >= 2" class="empty">Tidak ada akun warga yang cocok. Akun harus sudah pernah masuk ke portal.</div>
  </section>

  <section class="card">
    <div class="head">
      <span class="title">Pengurus & Hak Akses ({{ pengurusAdmin.list.length }})</span>
      <span class="sub">Centang menu yang boleh dikelola masing-masing pengurus. Perubahan langsung tersimpan dan berlaku di kunci sisi server.</span>
    </div>
    <div v-if="!pengurusAdmin.list.length" class="empty">Belum ada pengurus.</div>
    <article v-for="p in pengurusAdmin.list" :key="p.uid" class="pg">
      <div class="pg-head">
        <div class="avatar">{{ p.ini }}</div>
        <div class="who">
          <b>{{ p.name }} <em v-if="p.self">(Anda)</em></b>
          <span>{{ p.sub }}</span>
          <span class="count">{{ p.count }}<template v-if="p.legacy"> · akses penuh (belum diatur)</template></span>
        </div>
      </div>
      <div v-for="g in p.groups" :key="g.title" class="grp">
        <span class="grp-title">{{ g.title }}</span>
        <div class="perms">
          <button v-for="it in g.items" :key="it.key" class="perm" :class="{ on: it.on, locked: it.locked }" @click="it.toggle">
            <span class="icon">{{ it.on ? 'check_circle' : 'radio_button_unchecked' }}</span>{{ it.label }}
          </button>
        </div>
      </div>
      <div class="acts">
        <button class="ghost" @click="p.allOn">Beri semua akses</button>
        <button class="ghost" @click="p.allOff">Cabut semua akses</button>
        <span class="spacer"></span>
        <button class="ghost danger" @click="p.remove">Cabut status pengurus</button>
      </div>
    </article>
  </section>
</template>

<style scoped>
.card { background: var(--bg-ffffff); border: 1px solid var(--bd-efe6da); border-radius: 20px; padding: 20px; display: flex; flex-direction: column; gap: 14px; }
.head { display: flex; flex-direction: column; gap: 4px; }
.title { font-size: 16px; font-weight: 800; }
.sub { font-size: 12px; color: var(--fg-8a7563); }
.search-box { display: flex; align-items: center; gap: 8px; padding: 0 14px; border: 1px solid var(--bd-efe6da); border-radius: 12px; background: var(--bg-faf6f0); }
.search-icon { font-size: 20px; color: var(--fg-8a7563); }
.search-box input { flex: 1; border: 0; background: none; padding: 12px 0; font-size: 14px; outline: none; color: var(--fg-2a1d14); }
.rows { display: flex; flex-direction: column; }
.cand { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid var(--bd-f3ece2); }
.who { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.who b { font-size: 14px; }
.who em { font-style: normal; font-weight: 600; color: var(--fg-8a7563); }
.who span { font-size: 12px; color: var(--fg-8a7563); overflow-wrap: anywhere; }
.who .count { color: var(--fg-a84503); font-weight: 700; }
.add-btn { padding: 9px 12px; border: 0; border-radius: 10px; background: #0A7C3A; color: #fff; font-size: 12px; font-weight: 700; cursor: pointer; }
.empty { padding: 12px 0; text-align: center; font-size: 13px; color: var(--fg-8a7563); }
.pg { display: flex; flex-direction: column; gap: 12px; padding: 14px; border: 1px solid var(--bd-efe6da); border-radius: 16px; background: var(--bg-faf6f0); }
.pg-head { display: flex; align-items: center; gap: 12px; }
.avatar { width: 40px; height: 40px; border-radius: 12px; background: var(--bg-2a1d14); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 800; flex-shrink: 0; }
.grp { display: flex; flex-direction: column; gap: 6px; }
.grp-title { font-size: 12px; font-weight: 700; color: var(--fg-8a7563); }
.perms { display: flex; flex-wrap: wrap; gap: 6px; }
.perm { display: flex; align-items: center; gap: 4px; padding: 7px 12px 7px 8px; border: 1px solid var(--bd-efe6da); border-radius: 999px; background: var(--bg-ffffff); color: var(--fg-5e4b3c); font-size: 12px; font-weight: 600; cursor: pointer; }
.perm .icon { font-size: 16px; }
.perm.on { background: var(--bg-ddf1e4); border-color: var(--bd-bfe3cb); color: var(--fg-0a5c2c); }
.perm.locked { cursor: not-allowed; opacity: .75; }
.acts { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.spacer { flex: 1; }
.ghost { padding: 8px 12px; border: 1px solid var(--bd-efe6da); border-radius: 10px; background: var(--bg-ffffff); color: var(--fg-5e4b3c); font-size: 12px; font-weight: 700; cursor: pointer; }
.ghost.danger { color: var(--fg-9a3412); }
@media (max-width: 560px) { .card { padding: 14px; border-radius: 16px; } .spacer { display: none; } }
</style>
