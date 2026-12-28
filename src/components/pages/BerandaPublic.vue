<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { usePortal } from '../../composables/usePortal'
import MenuGrid from '../MenuGrid.vue'

const {
  openLogin, goKegiatan, go: goPage, services, publicAnnouncements, upcomingTop, contacts, heroImages,
  pengurusInti: pgInti, asetList, sosialList, content
} = usePortal()

const faqGroups = content.faqGroups
const faqTop = computed(() => faqGroups.value.flatMap(g => g.items).slice(0, 5))
const pillars = [
  { icon: 'campaign', title: 'Informasi terbuka', desc: 'Pengumuman, agenda kegiatan, dan laporan keuangan paguyuban dalam satu tempat.' },
  { icon: 'payments', title: 'Layanan warga', desc: 'Warga terdaftar dapat membayar IPL dan mengakses layanan lingkungan secara daring.' },
  { icon: 'groups', title: 'Komunitas', desc: 'Struktur paguyuban, fasilitas komplek, dan rekomendasi dari sesama warga.' }
]
const sections = [['tentang', 'Tentang'], ['layanan', 'Layanan'], ['kabar', 'Kabar'], ['paguyuban', 'Paguyuban'], ['fasilitas', 'Fasilitas'], ['faq', 'FAQ'], ['kontak', 'Kontak']]
const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

const SLIDE_MS = 5000
const current = ref(0)
const slideIndex = computed(() => (current.value < heroImages.value.length ? current.value : 0))
let timer = null

function go(i) {
  const n = heroImages.value.length
  if (n) current.value = (i + n) % n
  restart()
}
function restart() {
  clearInterval(timer)
  timer = null
  if (heroImages.value.length > 1) timer = setInterval(() => { current.value = (slideIndex.value + 1) % heroImages.value.length }, SLIDE_MS)
}
watch(() => heroImages.value.length, restart)
onMounted(restart)
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <section class="hero">
    <div class="hero-text">
      <span class="hero-tag">Portal Resmi Paguyuban Warga</span>
      <span class="hero-title">Selamat datang di Teras Country</span>
      <span class="hero-desc">Informasi kegiatan, pengurus paguyuban, fasilitas komplek, dan rekomendasi dari warga. Warga terdaftar dapat masuk untuk membayar IPL dan mengakses layanan lainnya.</span>
      <div class="hero-actions">
        <button class="btn-primary" @click="openLogin">Masuk Warga</button>
        <button class="btn-secondary" @click="goKegiatan">Lihat Kegiatan</button>
      </div>
    </div>
    <div class="hero-image" :class="{ 'has-image': heroImages.length }">
      <template v-if="heroImages.length">
        <img
          v-for="(img, i) in heroImages"
          :key="img.path || img.url"
          :src="img.url"
          :class="{ active: i === slideIndex }"
          :aria-hidden="i !== slideIndex"
          alt="Suasana Teras Country"
        />
        <template v-if="heroImages.length > 1">
          <button type="button" class="hero-nav prev" aria-label="Foto sebelumnya" @click="go(slideIndex - 1)"><span class="icon">chevron_left</span></button>
          <button type="button" class="hero-nav next" aria-label="Foto berikutnya" @click="go(slideIndex + 1)"><span class="icon">chevron_right</span></button>
          <div class="hero-dots">
            <button v-for="(img, i) in heroImages" :key="i" type="button" :class="{ active: i === slideIndex }" :aria-label="`Foto ${i + 1}`" @click="go(i)"></button>
          </div>
        </template>
      </template>
      <span v-else>Foto hero belum diunggah</span>
    </div>
  </section>

  <nav class="anchors" aria-label="Bagian halaman">
    <template v-for="[id, label] in sections" :key="id">
      <button v-if="(id !== 'paguyuban' || pgInti.length) && (id !== 'fasilitas' || asetList.length) && (id !== 'faq' || faqTop.length)" type="button" @click="scrollTo(id)">{{ label }}</button>
    </template>
  </nav>

  <section id="tentang" class="sec">
    <header class="sec-head">
      <span class="eyebrow">Tentang</span>
      <h2>Paguyuban Warga Teras Country</h2>
      <p>Portal resmi untuk informasi dan layanan lingkungan.</p>
    </header>
    <div class="grid3">
      <article v-for="x in pillars" :key="x.title" class="card">
        <span class="card-icon icon">{{ x.icon }}</span>
        <h3>{{ x.title }}</h3>
        <p>{{ x.desc }}</p>
      </article>
    </div>
  </section>

  <section id="layanan" class="sec band">
    <header class="sec-head">
      <span class="eyebrow">Layanan</span>
      <h2>Layanan untuk warga</h2>
      <p>Menu bertanda gembok perlu masuk sebagai warga.</p>
    </header>
    <MenuGrid :services="services" />
  </section>

  <section id="kabar" class="sec">
    <header class="sec-head">
      <span class="eyebrow">Kabar</span>
      <h2>Pengumuman dan kegiatan</h2>
      <p>Informasi terbaru dari lingkungan kita.</p>
    </header>
    <div class="grid2">
      <div class="card">
        <h3>Pengumuman</h3>
        <p v-if="!publicAnnouncements.length">Belum ada pengumuman.</p>
        <div v-for="a in publicAnnouncements" :key="a.id" class="list-item">
          <span class="meta">{{ a.date }}</span>
          <span class="item-title">{{ a.title }}</span>
          <span class="item-desc">{{ a.body }}</span>
        </div>
      </div>
      <div class="card">
        <div class="card-head">
          <h3>Kegiatan Terdekat</h3>
          <button class="link-btn" @click="goKegiatan">Lihat semua</button>
        </div>
        <p v-if="!upcomingTop.length">Belum ada kegiatan terjadwal.</p>
        <div v-for="(e, ei) in upcomingTop" :key="ei" class="event-row">
          <div class="event-date" :style="{ background: e.tint, color: e.color }">
            <span class="event-day">{{ e.day }}</span>
            <span class="event-mon">{{ e.mon }}</span>
          </div>
          <div class="list-item plain">
            <span class="item-title">{{ e.title }}</span>
            <span class="meta">{{ e.time }} · {{ e.place }}</span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section v-if="pgInti.length" id="paguyuban" class="sec band">
    <header class="sec-head">
      <span class="eyebrow">Paguyuban</span>
      <h2>Pengurus inti</h2>
      <p>Warga yang mengelola kegiatan dan layanan lingkungan.</p>
    </header>
    <div class="grid3">
      <div v-for="p in pgInti.slice(0, 6)" :key="p.id" class="card person">
        <span class="avatar" :style="{ background: p.tint, color: p.color }">{{ p.ini }}</span>
        <h3>{{ p.nama }}</h3>
        <p>{{ p.jabatan }}</p>
      </div>
    </div>
    <button class="btn-outline" @click="goPage('paguyuban')">Lihat struktur lengkap</button>
  </section>

  <section v-if="asetList.length" id="fasilitas" class="sec">
    <header class="sec-head">
      <span class="eyebrow">Fasilitas</span>
      <h2>Aset komplek</h2>
      <p>Fasilitas bersama dan kondisinya saat ini.</p>
    </header>
    <div class="grid3">
      <div v-for="a in asetList.slice(0, 6)" :key="a.nama" class="card">
        <span class="card-icon icon">{{ a.icon }}</span>
        <h3>{{ a.nama }}</h3>
        <p>{{ a.jml }} · {{ a.lokasi }}</p>
        <span class="tag" :style="{ background: a.bg, color: a.fg }">{{ a.kondisi }}</span>
      </div>
    </div>
    <button class="btn-outline" @click="goPage('aset')">Lihat semua fasilitas</button>
  </section>

  <section v-if="sosialList.length" class="sec">
    <header class="sec-head">
      <span class="eyebrow">Rekomendasi</span>
      <h2>Info sosial dari warga</h2>
      <p>Jasa dan tempat yang direkomendasikan tetangga.</p>
    </header>
    <div class="grid3">
      <div v-for="x in sosialList.slice(0, 3)" :key="x.nama" class="card">
        <span class="tag">{{ x.cat }}</span>
        <h3>{{ x.nama }}</h3>
        <p>{{ x.desc }}</p>
      </div>
    </div>
    <button class="btn-outline" @click="goPage('sosial')">Lihat semua rekomendasi</button>
  </section>

  <section v-if="faqTop.length" id="faq" class="sec band">
    <header class="sec-head">
      <span class="eyebrow">FAQ</span>
      <h2>Pertanyaan yang sering diajukan</h2>
    </header>
    <div class="faq">
      <details v-for="(q, qi) in faqTop" :key="qi">
        <summary><span>{{ q[0] }}</span><span class="icon">expand_more</span></summary>
        <p>{{ q[1] }}</p>
      </details>
    </div>
    <button class="btn-outline" @click="goPage('faq')">Lihat semua FAQ</button>
  </section>

  <section id="kontak" class="sec">
    <header class="sec-head">
      <span class="eyebrow">Kontak</span>
      <h2>Kontak penting</h2>
    </header>
    <div class="grid3">
      <div v-for="(c, ci) in contacts" :key="ci" class="card">
        <span class="card-icon icon">{{ c.icon }}</span>
        <h3>{{ c.label }}</h3>
        <p>{{ c.sub }}</p>
        <a href="tel:081200000000">{{ c.phone }}</a>
      </div>
    </div>
  </section>

  <section class="cta">
    <h2>Anda warga Teras Country?</h2>
    <p>Masuk untuk membayar IPL dan mengakses layanan warga.</p>
    <button @click="openLogin">Masuk Warga</button>
  </section>

  <footer class="page-footer">
    <span>© 2026 Paguyuban Warga Teras Country</span>
    <span>Sekretariat: Balai Warga, Blok A</span>
  </footer>
</template>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr));
  background: var(--bg-ffffff);
  border: 1px solid var(--bd-efe6da);
  border-radius: var(--card-radius);
  overflow: hidden;
}
.hero-text {
  padding: clamp(24px, 4vw, 44px);
  display: flex;
  flex-direction: column;
  gap: 18px;
  justify-content: center;
}
.hero-tag {
  align-self: flex-start;
  font-size: 12px;
  font-weight: 700;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--bg-f7efe5);
  color: var(--fg-a84503);
}
.hero-title {
  font-size: clamp(30px, 4vw, 46px);
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.1;
  text-wrap: pretty;
}
.hero-desc {
  font-size: 15px;
  color: var(--fg-5e4b3c);
  line-height: 1.65;
  text-wrap: pretty;
}
.hero-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.btn-primary {
  padding: 13px 20px;
  border: 0;
  border-radius: 8px;
  background: #A84503;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.btn-secondary {
  padding: 13px 20px;
  border: 1px solid var(--bd-efe6da);
  border-radius: 8px;
  background: var(--bg-ffffff);
  color: var(--fg-2a1d14);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.hero-image {
  position: relative;
  min-height: 260px;
  background: repeating-linear-gradient(135deg, var(--bg-f3ece2) 0 12px, var(--bg-ede3d6) 12px 24px);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: ui-monospace, monospace;
  font-size: 12px;
  color: var(--fg-8a7563);
}
.hero-image img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 0.6s ease;
}
.hero-image img.active { opacity: 1; }
.hero-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.85);
  color: var(--fg-2a1d14);
  cursor: pointer;
}
.hero-nav.prev { left: 12px; }
.hero-nav.next { right: 12px; }
.hero-dots {
  position: absolute;
  bottom: 12px;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  gap: 6px;
}
.hero-dots button {
  width: 8px;
  height: 8px;
  padding: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.6);
  cursor: pointer;
}
.hero-dots button.active { background: var(--bg-ffffff); width: 20px; border-radius: 4px; }
.hero-image.has-image { background: var(--bg-efe6da); }

.anchors { display: flex; gap: 8px; overflow-x: auto; justify-content: safe center; scrollbar-width: none; }
.anchors button { flex-shrink: 0; min-height: 36px; padding: 0 14px; border: 1px solid var(--bd-efe6da); border-radius: 999px; background: var(--bg-ffffff); color: var(--fg-5e4b3c); font-size: 13px; font-weight: 700; cursor: pointer; }

.sec { display: flex; flex-direction: column; gap: 24px; padding: 40px 0; scroll-margin-top: 72px; }
.band { padding: 40px clamp(16px, 4vw, 40px); border-radius: var(--card-radius); background: var(--bg-f7efe5); }
.sec-head { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; }
.eyebrow { font-size: 12px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: var(--fg-a84503); }
.sec-head h2, .cta h2 { margin: 0; font-size: clamp(24px, 3vw, 32px); letter-spacing: -0.02em; line-height: 1.2; }
.sec-head p, .cta p { margin: 0; font-size: 14px; color: var(--fg-6b5848); line-height: 1.6; }

.grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 16px; }
.grid3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 16px; }
.card { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 24px; border: 1px solid var(--bd-efe6da); border-radius: var(--card-radius); background: var(--bg-ffffff); }
.card h3 { margin: 0; font-size: 16px; }
.card p { margin: 0; font-size: 13px; color: var(--fg-5e4b3c); line-height: 1.6; }
.card a { font-size: 14px; font-weight: 700; }
.card-icon { font-size: 28px; color: var(--fg-a84503); }
.person { align-items: center; text-align: center; }
.avatar { width: 56px; height: 56px; display: grid; place-items: center; border-radius: 50%; font-weight: 800; }
.tag { align-self: flex-start; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 999px; background: var(--bg-f7efe5); color: var(--fg-a84503); }
.card-head { display: flex; justify-content: space-between; align-items: center; }
.link-btn { border: 0; background: none; color: var(--fg-a84503); font-size: 13px; font-weight: 700; cursor: pointer; }
.btn-outline { align-self: center; min-height: 44px; padding: 0 20px; border: 1px solid var(--bd-d9c7b2); border-radius: 8px; background: var(--bg-ffffff); color: var(--fg-2a1d14); font-size: 13px; font-weight: 700; cursor: pointer; }

.list-item { display: flex; flex-direction: column; gap: 4px; padding-top: 12px; border-top: 1px solid var(--bd-f3ece2); }
.list-item.plain { padding: 0; border: 0; min-width: 0; }
.meta { font-size: 12px; color: var(--fg-8a7563); }
.item-title { font-size: 14px; font-weight: 700; }
.item-desc { font-size: 13px; color: var(--fg-5e4b3c); line-height: 1.6; }
.event-row { display: flex; gap: 14px; align-items: center; }
.event-date { width: 52px; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; padding: 8px 0; border-radius: 8px; line-height: 1.1; }
.event-day { font-size: 18px; font-weight: 800; }
.event-mon { font-size: 11px; font-weight: 700; }

.faq { width: 100%; max-width: 760px; margin: 0 auto; display: flex; flex-direction: column; gap: 8px; }
.faq details { border: 1px solid var(--bd-efe6da); border-radius: var(--card-radius); background: var(--bg-ffffff); }
.faq summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; font-size: 14px; font-weight: 700; }
.faq summary::-webkit-details-marker { display: none; }
.faq details[open] summary .icon { transform: rotate(180deg); }
.faq p { margin: 0; padding: 0 16px 16px; font-size: 14px; line-height: 1.6; color: var(--fg-5e4b3c); }

.cta { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 48px 20px; border-radius: var(--card-radius); background: #7A3102; color: #fff; text-align: center; }
.cta p { color: #fff; }
.cta button { min-height: 44px; padding: 0 24px; border: 0; border-radius: 8px; background: #fff; color: #7A3102; font-size: 14px; font-weight: 700; cursor: pointer; }

.page-footer { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 12px; color: var(--fg-8a7563); }
@media (max-width: 599px) {
  .hero-actions { flex-wrap: nowrap; gap: 8px; }
  .hero-actions button { flex: 1; min-width: 0; padding: 10px 8px; font-size: 13px; white-space: nowrap; }
  .hero-image { order: -1; min-height: 200px; }
}
</style>
