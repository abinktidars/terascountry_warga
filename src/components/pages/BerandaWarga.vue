<script setup>
import { usePortal } from '../../composables/usePortal'

const {
  greeting, user, iplReady, outstanding, iplStatus, outstandingFmt, outstandingNote, openPay, goIpl,
  services, wargaAnnouncements, goKegiatan, upcomingTop, onDuty, heroImages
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
    <div class="services-grid">
      <button v-for="s in services" :key="s.label" class="service" @click="s.go">
        <span class="service-icon" :style="{ background: s.tint, color: s.color }">
          <span class="icon">{{ s.icon }}</span>
        </span>
        <span class="service-label">{{ s.label }}</span>
      </button>
    </div>
  </section>

  <section class="bottom-grid">
    <div class="col">
      <div class="card">
        <h2 class="section-title">Pengumuman</h2>
        <p v-if="!wargaAnnouncements.length" class="empty">Belum ada pengumuman.</p>
        <article v-for="a in wargaAnnouncements" :key="a.id" class="ann-item">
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
        <p v-if="!upcomingTop.length" class="empty">Belum ada kegiatan terjadwal.</p>
        <div v-for="(e, ei) in upcomingTop" :key="ei" class="event-row">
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
      <div class="card duty">
        <span class="duty-icon icon">shield_person</span>
        <div class="duty-info">
          <span class="duty-title">Security bertugas · Shift {{ onDuty.shift }}</span>
          <span class="duty-names">{{ onDuty.names }}</span>
        </div>
        <a href="tel:081200000000" class="duty-call"><span class="icon">call</span>Hubungi Pos</a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  height: clamp(200px, 32vw, 300px);
  border-radius: 24px;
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
  border-radius: 20px;
  border: 1px solid #EFE6DA;
  background: #fff;
}
.ipl-card.ok { background: #F1FAF4; border-color: #CDEBD7; }
.ipl-card.due { background: #FFF5EE; border-color: #F9D9C4; }
.ipl-main { display: flex; gap: 14px; align-items: flex-start; flex: 1; min-width: 220px; }
.ipl-badge {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #fff;
  font-size: 24px;
  color: #8A7563;
}
.ok .ipl-badge { color: #0A7C3A; }
.due .ipl-badge { color: #C2500F; }
.ipl-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ipl-label { font-size: 13px; font-weight: 700; color: #5E4B3C; }
.ipl-amount { font-size: 26px; font-weight: 800; }
.ipl-note { font-size: 13px; color: #6B5848; line-height: 1.5; }
.ipl-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.btn-primary, .btn-outline { min-height: 44px; padding: 0 18px; border-radius: 12px; font-size: 14px; font-weight: 700; cursor: pointer; }
.btn-primary { border: 0; background: #C2500F; color: #fff; }
.btn-outline { border: 1px solid #E6D9C8; background: #fff; color: #2A1D14; }

.block { display: flex; flex-direction: column; gap: 12px; }
.section-title { margin: 0; font-size: 16px; font-weight: 800; }
.services-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 10px; }
.service {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 14px 8px;
  border: 1px solid #F1E9DE;
  border-radius: 16px;
  background: #fff;
  color: #2A1D14;
  text-align: center;
  cursor: pointer;
}
.service:hover { border-color: #D9C7B2; }
.service-icon { width: 48px; height: 48px; border-radius: 16px; display: flex; align-items: center; justify-content: center; }
.service-icon .icon { font-size: 24px; }
.service-label { font-size: 12px; font-weight: 700; line-height: 1.3; }

.bottom-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 16px; align-items: start; }
.col { display: flex; flex-direction: column; gap: 16px; }
.card { display: flex; flex-direction: column; gap: 12px; padding: 20px; border: 1px solid #F1E9DE; border-radius: 20px; background: #fff; }
.card-head { display: flex; justify-content: space-between; align-items: center; }
.empty { margin: 0; font-size: 13px; color: #8A7563; }
.link-btn { border: 0; background: none; color: #A84503; font-size: 13px; font-weight: 700; cursor: pointer; }
.ann-item { display: flex; flex-direction: column; gap: 4px; padding-top: 12px; border-top: 1px solid #F3ECE2; }
.ann-date-row { display: flex; gap: 8px; align-items: center; }
.ann-date { font-size: 12px; color: #8A7563; }
.ann-badge { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: #F7EFE5; color: #A84503; }
.ann-title { font-size: 14px; font-weight: 700; }
.ann-body { font-size: 13px; color: #5E4B3C; line-height: 1.6; }
.event-row { display: flex; gap: 14px; align-items: center; }
.event-date { width: 48px; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; padding: 8px 0; border-radius: 12px; line-height: 1.1; }
.event-day { font-size: 18px; font-weight: 800; }
.event-mon { font-size: 11px; font-weight: 700; }
.event-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.event-title { font-size: 14px; font-weight: 700; }
.event-meta { font-size: 12px; color: #8A7563; }
.duty { flex-direction: row; flex-wrap: wrap; align-items: center; }
.duty-icon { font-size: 28px; color: #0A7C3A; }
.duty-info { flex: 1; min-width: 160px; display: flex; flex-direction: column; gap: 2px; }
.duty-title { font-size: 12px; color: #8A7563; }
.duty-names { font-size: 14px; font-weight: 700; }
.duty-call { display: flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border-radius: 12px; background: #0A7C3A; color: #fff; font-size: 13px; font-weight: 700; }
.duty-call:hover { color: #fff; text-decoration: none; }
.duty-call .icon { font-size: 18px; }
</style>
