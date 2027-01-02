<script setup>
import { usePortal } from '../../composables/usePortal'
import MenuGrid from '../MenuGrid.vue'

const {
  greeting, user, iplReady, outstanding, iplStatus, outstandingFmt, outstandingNote, openPay, goIpl,
  services, wargaAnnouncements, goKegiatan, events, todayShifts, heroImages, go, pengurusInti: pgInti, sosialList, asetList
} = usePortal()

</script>

<template>
  <header class="hero">
    <div v-if="heroImages.length" class="hero-track">
      <img v-for="(img, i) in heroImages" :key="img.url" :src="img.url" :alt="'Foto lingkungan ' + (i + 1)" />
    </div>
    <div class="hero-text">
      <span class="greeting">{{ greeting }},</span>
      <h1 class="full-name">{{ user.full }}</h1>
      <span class="unit">{{ user.unit }}</span>
    </div>
    <span v-if="heroImages.length > 1" class="hero-hint">Geser foto ›</span>
  </header>

  <section class="ipl-card" :class="{ ok: iplReady && !outstanding, due: iplReady && outstanding }">
    <div class="ipl-main">
      <span class="ipl-badge icon">{{ !iplReady ? 'hourglass_empty' : outstanding ? 'receipt_long' : 'check_circle' }}</span>
      <div class="ipl-text">
        <span class="ipl-label">Iuran IPL · {{ iplStatus.label }}</span>
        <span class="ipl-amount">{{ !iplReady ? '—' : outstanding ? outstandingFmt : 'Sudah lunas' }}</span>
        <span class="ipl-note">{{ outstandingNote }}</span>
      </div>
    </div>
    <div class="ipl-actions">
      <button v-if="iplReady && outstanding" class="btn-primary" @click="openPay()">Bayar Sekarang</button>
      <button class="btn-outline" @click="goIpl">Lihat Riwayat</button>
    </div>
  </section>

  <section class="block">
    <h2 class="section-title">Menu</h2>
    <MenuGrid :services="services" />
  </section>

  <section class="bottom-grid">
    <div class="col">
      <div class="card">
        <h2 class="section-title">Pengumuman</h2>
        <p v-if="!wargaAnnouncements.length" class="empty">Belum ada pengumuman.</p>
        <article v-for="a in wargaAnnouncements.slice(0, 3)" :key="a.id" class="ann-item">
          <div class="ann-date-row">
            <span class="ann-date">{{ a.date }}</span>
            <span v-if="a.wargaOnly" class="ann-badge">Khusus warga</span>
          </div>
          <span class="ann-title">{{ a.title }}</span>
          <span class="ann-body">{{ a.body }}</span>
        </article>
      </div>
    </div>
    <div class="col">
      <div class="card">
        <div class="card-head">
          <h2 class="section-title">Kegiatan Terdekat</h2>
          <button class="link-btn" @click="goKegiatan">Lihat semua</button>
        </div>
        <p v-if="!events.length" class="empty">Belum ada kegiatan terjadwal.</p>
        <div v-for="(e, ei) in events.slice(0, 3)" :key="ei" class="event-row">
          <div class="event-date" :style="{ background: e.tint, color: e.color }">
            <span class="event-day">{{ e.day }}</span>
            <span class="event-mon">{{ e.mon }}</span>
          </div>
          <div class="event-info">
            <span class="event-title">{{ e.title }}</span>
            <span class="event-meta">{{ e.time }} · {{ e.place }}</span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="block">
    <div class="card-head">
      <h2 class="section-title">Jadwal Security Hari Ini</h2>
      <button class="link-btn" @click="go('piket')">Lihat jadwal</button>
    </div>
    <div class="tiles two">
      <div v-for="t in todayShifts" :key="t.name" class="tile row">
        <span class="tile-icon icon" :style="{ background: t.tint, color: t.color }">{{ t.icon }}</span>
        <div class="tile-text">
          <span class="tile-sub">Shift {{ t.name }} · {{ t.hours }}<b v-if="t.now" class="now"> · Sedang bertugas</b></span>
          <span class="tile-title">{{ t.names }}</span>
        </div>
      </div>
    </div>
    <a href="tel:081200000000" class="duty-call"><span class="icon">call</span>Hubungi Pos</a>
  </section>

  <section v-if="pgInti.length" class="block">
    <div class="card-head">
      <h2 class="section-title">Struktur Paguyuban</h2>
      <button class="link-btn" @click="go('paguyuban')">Lihat semua</button>
    </div>
    <div class="tiles">
      <div v-for="p in pgInti.slice(0, 3)" :key="p.id" class="tile row">
        <span class="avatar" :style="{ background: p.tint, color: p.color }">{{ p.ini }}</span>
        <div class="tile-text">
          <span class="tile-title">{{ p.nama }}</span>
          <span class="tile-sub">{{ p.jabatan }}</span>
        </div>
      </div>
    </div>
  </section>

  <section v-if="sosialList.length" class="block">
    <div class="card-head">
      <h2 class="section-title">Info Sosial</h2>
      <button class="link-btn" @click="go('sosial')">Lihat semua</button>
    </div>
    <div class="tiles">
      <button v-for="x in sosialList.slice(0, 3)" :key="x.nama" class="tile" @click="go('sosial')">
        <span class="tile-tag">{{ x.cat }}</span>
        <span class="tile-title">{{ x.nama }}</span>
        <span class="tile-sub clamp">{{ x.desc }}</span>
      </button>
    </div>
  </section>

  <section v-if="asetList.length" class="block">
    <div class="card-head">
      <h2 class="section-title">Aset Komplek</h2>
      <button class="link-btn" @click="go('aset')">Lihat semua</button>
    </div>
    <div class="tiles">
      <button v-for="a in asetList.slice(0, 3)" :key="a.nama" class="tile row" @click="go('aset')">
        <span class="tile-icon icon">{{ a.icon }}</span>
        <div class="tile-text">
          <span class="tile-title">{{ a.nama }}</span>
          <span class="tile-sub">{{ a.jml }} · {{ a.lokasi }}</span>
        </div>
        <span class="tile-tag" :style="{ background: a.bg, color: a.fg }">{{ a.kondisi }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  height: clamp(200px, 32vw, 300px);
  border-radius: var(--card-radius);
  overflow: hidden;
  background: linear-gradient(135deg, #C2500F, #7A3102);
  color: #fff;
}
.hero-track { display: flex; height: 100%; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
.hero-track::-webkit-scrollbar { display: none; }
.hero-track img { flex: 0 0 100%; width: 100%; height: 100%; object-fit: cover; scroll-snap-align: start; }
.hero-text {
  position: absolute;
  inset: auto 0 0 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 48px 20px 18px;
  background: linear-gradient(transparent, rgba(30, 18, 10, 0.82));
  pointer-events: none;
}
.greeting { font-size: 14px; }
.full-name { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.02em; }
.unit { font-size: 13px; }
.hero-hint {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(30, 18, 10, 0.55);
  font-size: 12px;
  font-weight: 700;
  pointer-events: none;
}

.ipl-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px;
  border-radius: var(--card-radius);
  border: 1px solid var(--bd-efe6da);
  background: var(--bg-ffffff);
}
.ipl-card.ok { background: var(--bg-f1faf4); border-color: var(--bd-cdebd7); }
.ipl-card.due { background: var(--bg-fff5ee); border-color: var(--bd-f9d9c4); }
.ipl-main { display: flex; gap: 14px; align-items: flex-start; flex: 1; min-width: 220px; }
.ipl-badge {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--bg-ffffff);
  font-size: 24px;
  color: var(--fg-8a7563);
}
.ok .ipl-badge { color: var(--fg-0a7c3a); }
.due .ipl-badge { color: var(--fg-c2500f); }
.ipl-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ipl-label { font-size: 13px; font-weight: 700; color: var(--fg-5e4b3c); }
.ipl-amount { font-size: 26px; font-weight: 800; }
.ipl-note { font-size: 13px; color: var(--fg-6b5848); line-height: 1.5; }
.ipl-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.btn-primary, .btn-outline { min-height: 44px; padding: 0 18px; border-radius: 8px; font-size: 14px; font-weight: 700; cursor: pointer; }
.btn-primary { border: 0; background: #C2500F; color: #fff; }
.btn-outline { border: 1px solid var(--bd-e6d9c8); background: var(--bg-ffffff); color: var(--fg-2a1d14); }

.block { display: flex; flex-direction: column; gap: 12px; }
.section-title { margin: 0; font-size: 16px; font-weight: 800; }

.bottom-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 16px; align-items: start; }
.col { display: flex; flex-direction: column; gap: 16px; }
.card { display: flex; flex-direction: column; gap: 12px; padding: 20px; border: 1px solid var(--bd-f1e9de); border-radius: var(--card-radius); background: var(--bg-ffffff); }
.card-head { display: flex; justify-content: space-between; align-items: center; }
.empty { margin: 0; font-size: 13px; color: var(--fg-8a7563); }
.link-btn { border: 0; background: none; color: var(--fg-a84503); font-size: 13px; font-weight: 700; cursor: pointer; }
.ann-item { display: flex; flex-direction: column; gap: 4px; padding-top: 12px; border-top: 1px solid var(--bd-f3ece2); }
.ann-date-row { display: flex; gap: 8px; align-items: center; }
.ann-date { font-size: 12px; color: var(--fg-8a7563); }
.ann-badge { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: var(--bg-f7efe5); color: var(--fg-a84503); }
.ann-title { font-size: 14px; font-weight: 700; }
.ann-body { font-size: 13px; color: var(--fg-5e4b3c); line-height: 1.6; }
.event-row { display: flex; gap: 14px; align-items: center; }
.event-date { width: 48px; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; padding: 8px 0; border-radius: 8px; line-height: 1.1; }
.event-day { font-size: 18px; font-weight: 800; }
.event-mon { font-size: 11px; font-weight: 700; }
.event-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.event-title { font-size: 14px; font-weight: 700; }
.event-meta { font-size: 12px; color: var(--fg-8a7563); }
.tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.tiles.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.tile { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-width: 0; padding: 16px; border: 1px solid var(--bd-f1e9de); border-radius: var(--card-radius); background: var(--bg-ffffff); color: var(--fg-2a1d14); text-align: left; }
button.tile { cursor: pointer; }
.tile.row { flex-direction: row; align-items: center; gap: 12px; }
.tile-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.tile-title { font-size: 14px; font-weight: 700; }
.tile-sub { font-size: 12px; color: var(--fg-8a7563); }
.clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.tile-tag { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: var(--bg-f7efe5); color: var(--fg-a84503); }
.tile-icon, .avatar { width: 40px; height: 40px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 8px; background: var(--bg-f7efe5); color: var(--fg-a84503); }
.tile-icon { font-size: 22px; }
.avatar { border-radius: 50%; font-size: 13px; font-weight: 800; }
.now { color: var(--fg-0a7c3a); }
.duty-call { align-self: flex-start; display: flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border-radius: 8px; background: #0A7C3A; color: #fff; font-size: 13px; font-weight: 700; }
.duty-call:hover { color: #fff; text-decoration: none; }
.duty-call .icon { font-size: 18px; }
@media (max-width: 599px) {
  .tiles, .tiles.two { grid-template-columns: minmax(0, 1fr); gap: 8px; }
}
</style>
