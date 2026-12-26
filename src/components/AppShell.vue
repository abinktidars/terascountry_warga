<script setup>
import { computed, ref, watch } from 'vue'
import { usePortal } from '../composables/usePortal'
import logoTc from '../assets/logo-tc.png'
import PayModal from './PayModal.vue'
import WargaFormModal from './WargaFormModal.vue'

import PaguyubanFormModal from './PaguyubanFormModal.vue'

const {
  state, go, isDesktop, isCompact, roleLabel, user, isPublic, isLogged, isAdmin, logout, openLogin,
  navGroups, pageTitle, crumb, toggleNotif, notifOpen, notifs, openDrawer,
  bottomNav, drawerOpen, closeDrawer, stop
} = usePortal()

// halaman warga tampil seperti situs komunitas: tanpa sidebar, navigasi di atas. Pengurus tetap pakai sidebar (kecuali Beranda).
const isSite = computed(() => state.page === 'beranda' || !isAdmin.value)
const collapsed = ref(false)
try { collapsed.value = localStorage.getItem('sidebarCollapsed') === '1' } catch {}
watch(collapsed, (v) => {
  try { localStorage.setItem('sidebarCollapsed', v ? '1' : '0') } catch {}
})

// grup menu yang ditutup, disimpan per judul grup
const closed = ref([])
try { closed.value = JSON.parse(localStorage.getItem('navGroupsClosed')) || [] } catch {}
const isClosed = (g) => !!g.title && closed.value.includes(g.title)
function toggleGroup(title) {
  closed.value = closed.value.includes(title) ? closed.value.filter(t => t !== title) : [...closed.value, title]
  try { localStorage.setItem('navGroupsClosed', JSON.stringify(closed.value)) } catch {}
}
const theme = ref(document.documentElement.dataset.theme || 'light')
function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = theme.value
  try { localStorage.setItem('theme', theme.value) } catch {}
}
const groupBadge = (g) => g.items.reduce((n, it) => n + (Number(it.badge) || 0), 0)
</script>

<template>
  <div class="shell" :class="{ site: isSite }">
    <aside v-if="isDesktop && !isSite" class="sidebar" :class="{ collapsed }">
      <div class="brand">
        <img :src="logoTc" alt="Teras Country Warga" class="brand-logo" />
        <div class="brand-text">
          <span class="brand-name">Teras Country</span>
          <span class="brand-sub">{{ roleLabel }}</span>
        </div>
      </div>
      <nav class="nav">
        <div v-for="(g, gi) in navGroups" :key="gi" class="nav-group">
          <button v-if="g.title" class="nav-group-title" :aria-expanded="!isClosed(g)" @click="toggleGroup(g.title)">
            <span class="nav-label">{{ g.title }}</span>
            <span v-if="isClosed(g) && groupBadge(g)" class="nav-badge">{{ groupBadge(g) }}</span>
            <span class="icon">{{ isClosed(g) ? 'expand_more' : 'expand_less' }}</span>
          </button>
          <button v-for="(item, ii) in g.items" v-show="collapsed || !isClosed(g)" :key="ii" class="nav-item" :title="collapsed ? item.label : undefined" :style="{ background: item.navBg, color: item.navFg, fontWeight: item.navW }" @click="item.go">
            <span class="icon">{{ item.icon }}</span>
            <span class="nav-label">{{ item.label }}</span>
            <span v-if="item.locked" class="icon nav-lock">lock</span>
            <span v-if="item.soon" class="nav-soon">SOON</span>
            <span v-if="item.badge" class="nav-badge">{{ item.badge }}</span>
          </button>
        </div>
      </nav>
      <div v-if="isPublic" class="sidebar-cta">
        <span class="cta-title">Anda warga Teras Country?</span>
        <span class="cta-desc">Masuk untuk membuka IPL, data warga, surat, dan fitur lainnya.</span>
        <button class="cta-btn" @click="openLogin">Masuk Warga</button>
      </div>
      <div v-if="isLogged" class="sidebar-user">
        <button class="user-profile-btn" title="Profil saya" @click="go('profil')">
          <div class="user-avatar" :style="{ background: user.color }">{{ user.ini }}</div>
          <div class="user-info">
            <span class="user-name">{{ user.name }}</span>
            <span class="user-sub">{{ user.sub }}</span>
          </div>
        </button>
        <button class="user-logout icon" aria-label="Keluar" title="Keluar" @click="logout">logout</button>
      </div>
    </aside>

    <div class="content-col">
      <header class="header">
        <button v-if="isDesktop && !isSite" class="header-icon-btn" :aria-label="collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'" :title="collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'" @click="collapsed = !collapsed">
          <span class="icon">{{ collapsed ? 'menu' : 'menu_open' }}</span>
        </button>
        <img v-if="isCompact || isSite" :src="logoTc" alt="Teras Country Warga" class="header-logo" />
        <div v-if="isSite" class="header-title">
          <button class="header-home" title="Ke Beranda" @click="go('beranda')">Teras Country</button>
        </div>
        <div v-else class="header-title">
          <span class="header-crumb">{{ crumb }}</span>
          <span class="header-page">{{ pageTitle }}</span>
        </div>
        <nav v-if="isSite && isDesktop" class="top-nav" aria-label="Menu utama">
          <button v-for="b in bottomNav.filter(x => x.label !== 'Masuk')" :key="b.label" class="top-link" :class="{ on: b.bg !== 'transparent' }" @click="b.go">{{ b.label }}</button>
        </nav>
        <span v-if="isAdmin" class="header-badge">Pengurus</span>
        <button class="header-icon-btn" :aria-label="theme === 'dark' ? 'Pakai mode terang' : 'Pakai mode gelap'" @click="toggleTheme">
          <span class="icon">{{ theme === 'dark' ? 'light_mode' : 'dark_mode' }}</span>
        </button>
        <button v-if="isPublic" class="header-login" @click="openLogin">
          <span class="icon">login</span>Masuk
        </button>
        <button v-if="isLogged" class="header-icon-btn" @click="toggleNotif">
          <span class="icon">notifications</span>
          <span class="notif-dot"></span>
        </button>
        <button v-if="isCompact || (isSite && isPublic)" class="header-icon-btn" aria-label="Menu" @click="openDrawer">
          <span class="icon">menu</span>
        </button>
      </header>

      <div v-if="notifOpen" class="notif-dropdown">
        <div v-for="(n, ni) in notifs" :key="ni" class="notif-item" :class="{ link: n.go }" @click="n.go && n.go()">
          <span class="icon notif-icon">{{ n.icon }}</span>
          <div class="notif-text">
            <span class="notif-msg">{{ n.text }}</span>
            <span class="notif-time">{{ n.time }}</span>
          </div>
        </div>
      </div>

      <main class="main">
        <div v-if="isSite && state.page !== 'beranda'" class="page-head">
          <button class="back-btn" @click="go('beranda')"><span class="icon">arrow_back</span>Beranda</button>
          <h1 class="page-title">{{ pageTitle }}</h1>
        </div>
        <router-view />
      </main>
    </div>

    <nav v-if="isCompact" class="bottom-nav">
      <button v-for="(b, bi) in bottomNav" :key="bi" class="bottom-item" :style="{ background: b.bg, color: b.fg }" @click="b.go">
        <span class="icon">{{ b.icon }}</span>
        <span class="bottom-label">{{ b.label }}</span>
      </button>
    </nav>

    <div v-if="drawerOpen" class="drawer-overlay" @click="closeDrawer">
      <div class="drawer" @click="stop">
        <div class="drawer-head">
          <img :src="logoTc" alt="Teras Country Warga" class="drawer-logo" />
          <div class="drawer-brand">
            <span class="brand-name">Teras Country</span>
            <span class="brand-sub">{{ roleLabel }}</span>
          </div>
          <button class="drawer-close icon" @click="closeDrawer">close</button>
        </div>
        <nav class="nav">
          <div v-for="(g, gi) in navGroups" :key="gi" class="nav-group">
            <button v-if="g.title" class="nav-group-title" :aria-expanded="!isClosed(g)" @click="toggleGroup(g.title)">
              <span class="nav-label">{{ g.title }}</span>
              <span v-if="isClosed(g) && groupBadge(g)" class="nav-badge">{{ groupBadge(g) }}</span>
              <span class="icon">{{ isClosed(g) ? 'expand_more' : 'expand_less' }}</span>
            </button>
            <button v-for="(item, ii) in g.items" v-show="!isClosed(g)" :key="ii" class="nav-item drawer-nav-item" :style="{ background: item.navBg, color: item.navFg, fontWeight: item.navW }" @click="item.go">
              <span class="icon">{{ item.icon }}</span>
              <span class="nav-label">{{ item.label }}</span>
              <span v-if="item.locked" class="icon nav-lock">lock</span>
              <span v-if="item.soon" class="nav-soon">SOON</span>
              <span v-if="item.badge" class="nav-badge">{{ item.badge }}</span>
            </button>
          </div>
        </nav>
        <button v-if="isPublic" class="drawer-login" @click="openLogin">Masuk Warga</button>
        <div v-if="isLogged" class="drawer-user">
          <button class="user-profile-btn" @click="go('profil')">
            <div class="user-avatar" :style="{ background: user.color }">{{ user.ini }}</div>
            <div class="user-info">
              <span class="user-name">{{ user.name }}</span>
              <span class="user-sub">{{ user.sub }}</span>
            </div>
          </button>
          <button class="drawer-logout" @click="logout">Keluar</button>
        </div>
      </div>
    </div>

    <PayModal />
    <WargaFormModal />
    <PaguyubanFormModal />
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  min-height: 100vh;
}
.sidebar {
  width: 264px;
  transition: width 0.2s ease;
  flex-shrink: 0;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
  background: var(--bg-ffffff);
  border-right: 1px solid var(--bd-efe6da);
  padding: 24px 16px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.sidebar.collapsed { width: 76px; padding: 24px 10px; overflow-x: hidden; }
.sidebar.collapsed .brand { justify-content: center; padding: 0; }
.sidebar.collapsed .brand-text,
.sidebar.collapsed .nav-label,
.sidebar.collapsed .nav-soon,
.sidebar.collapsed .nav-lock,
.sidebar.collapsed .nav-group-title,
.sidebar.collapsed .sidebar-cta,
.sidebar.collapsed .user-info,
.sidebar.collapsed .user-logout { display: none; }
.sidebar.collapsed .nav-item { justify-content: center; padding: 10px 0; position: relative; }
.sidebar.collapsed .nav-badge { position: absolute; top: 2px; right: 6px; min-width: 16px; font-size: 10px; padding: 1px 4px; }
.sidebar.collapsed .sidebar-user { padding: 8px 0; justify-content: center; background: none; }
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 8px;
}
.brand-logo {
  width: 44px;
  height: 44px;
  border-radius: 50%;
}
.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}
.brand-name {
  font-weight: 800;
  font-size: 16px;
  letter-spacing: -0.01em;
}
.brand-sub {
  font-size: 12px;
  color: var(--fg-8a7563);
}
.nav {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.nav-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.nav-group-title {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 4px 12px 6px;
  border: 0;
  border-radius: 8px;
  background: none;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--fg-a8927d);
  text-transform: uppercase;
}
.nav-group-title:hover { background: var(--bg-f7efe5); }
.nav-group-title .icon { font-size: 18px; line-height: 1; }
.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 0;
  border-radius: 10px;
  font-size: 14px;
  cursor: pointer;
  text-align: left;
  width: 100%;
}
.nav-item:hover { background: var(--bg-f7efe5); }
.nav-item .icon { font-size: 20px; line-height: 1; }
.nav-label { flex: 1; }
.nav-lock { font-size: 16px; color: var(--fg-b8a693); }
.nav-soon {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--bg-efe8e0);
  color: var(--fg-6b5848);
}
.nav-badge {
  font-size: 11px;
  font-weight: 800;
  min-width: 20px;
  padding: 2px 6px;
  border-radius: 999px;
  background: #F7702E;
  color: #fff;
  text-align: center;
}
.sidebar-cta {
  margin-top: auto;
  padding: 16px;
  border-radius: 14px;
  background: var(--bg-f7efe5);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.cta-title { font-size: 13px; font-weight: 700; }
.cta-desc { font-size: 12px; color: var(--fg-6b5848); line-height: 1.5; }
.cta-btn {
  padding: 10px;
  border: 0;
  border-radius: 10px;
  background: #A84503;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.sidebar-user {
  margin-top: auto;
  padding: 12px;
  border-radius: 14px;
  background: var(--bg-f7efe5);
  display: flex;
  align-items: center;
  gap: 10px;
}
.user-avatar {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 50%;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 13px;
}
.user-profile-btn {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.sidebar.collapsed .user-profile-btn { flex: 0; }
.user-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  line-height: 1.3;
  min-width: 0;
}
.user-name { font-size: 13px; font-weight: 700; }
.user-sub { font-size: 12px; color: var(--fg-8a7563); }
.user-logout {
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 8px;
  background: none;
  cursor: pointer;
  color: var(--fg-8a7563);
  font-size: 20px;
}
.user-logout:hover { background: var(--bg-efe3d4); }

.content-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.header {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--header-bg);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--bd-efe6da);
  padding: 14px 20px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.header-logo {
  width: 36px;
  height: 36px;
  border-radius: 50%;
}
.header-title {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}
.header-crumb { font-size: 12px; color: var(--fg-8a7563); }
.header-page { font-size: 18px; font-weight: 800; letter-spacing: -0.01em; }
.header-badge {
  font-size: 12px;
  font-weight: 700;
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--bg-2a1d14);
  color: #fff;
}
.header-login {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border: 0;
  border-radius: 12px;
  background: #A84503;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.header-login .icon { font-size: 18px; }
.header-icon-btn {
  position: relative;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  border: 1px solid var(--bd-efe6da);
  background: var(--bg-ffffff);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--fg-2a1d14);
}
.header-icon-btn .icon { font-size: 22px; }
.notif-dot {
  position: absolute;
  top: 8px;
  right: 9px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #F7702E;
  border: 2px solid var(--bd-ffffff);
}

.notif-dropdown {
  position: fixed;
  top: 68px;
  right: 16px;
  z-index: 40;
  width: min(340px, calc(100vw - 32px));
  background: var(--bg-ffffff);
  border: 1px solid var(--bd-efe6da);
  border-radius: 16px;
  box-shadow: 0 12px 40px rgba(42, 29, 20, 0.12);
  padding: 8px;
}
.notif-item {
  display: flex;
  gap: 12px;
  padding: 12px;
  border-radius: 10px;
}
.notif-icon { font-size: 20px; color: var(--fg-a84503); }
.notif-item.link { cursor: pointer; }
.notif-item.link:hover { background: var(--bg-faf6f0); }
.notif-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.notif-msg { font-size: 13px; font-weight: 600; text-wrap: pretty; }
.notif-time { font-size: 12px; color: var(--fg-8a7563); }

.main {
  flex: 1;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 20px 120px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.bottom-nav {
  position: fixed;
  left: 12px;
  right: 12px;
  bottom: 12px;
  z-index: 30;
  background: var(--bg-ffffff);
  border: 1px solid var(--bd-efe6da);
  border-radius: 20px;
  box-shadow: 0 8px 30px rgba(42, 29, 20, 0.12);
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  padding: 6px;
}
.bottom-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 0;
  min-height: 52px;
  border: 0;
  border-radius: 14px;
  cursor: pointer;
}
.bottom-item .icon { font-size: 22px; line-height: 1; }
.bottom-label { font-size: 11px; font-weight: 700; }

.drawer-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(42, 29, 20, 0.4);
  display: flex;
  justify-content: flex-end;
}
.drawer {
  width: min(320px, 86vw);
  height: 100%;
  background: var(--bg-ffffff);
  padding: 20px 16px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.drawer-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 8px;
}
.drawer-logo {
  width: 40px;
  height: 40px;
  border-radius: 50%;
}
.drawer-brand {
  flex: 1;
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}
.drawer-close {
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 12px;
  background: var(--bg-f7efe5);
  cursor: pointer;
  font-size: 20px;
  color: var(--fg-2a1d14);
}
.drawer-nav-item {
  padding: 12px;
  min-height: 44px;
  font-size: 15px;
}
.drawer-login {
  margin-top: auto;
  padding: 14px;
  border: 0;
  border-radius: 12px;
  background: #A84503;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.drawer-user {
  margin-top: auto;
  padding: 12px;
  border-radius: 14px;
  background: var(--bg-f7efe5);
  display: flex;
  align-items: center;
  gap: 10px;
}
.drawer-logout {
  padding: 8px 12px;
  border: 0;
  border-radius: 10px;
  background: var(--bg-ffffff);
  cursor: pointer;
  color: var(--fg-9a3412);
  font-size: 13px;
  font-weight: 700;
}
.site .header-title { flex: 1; }
.top-nav { display: flex; gap: 4px; margin-right: 8px; }
.top-link { padding: 8px 14px; border: 0; border-radius: 999px; background: none; color: var(--fg-5e4b3c); font-size: 14px; font-weight: 700; cursor: pointer; }
.top-link:hover { background: var(--bg-f7efe5); }
.top-link.on { color: var(--fg-a84503); }
.site .header { padding-inline: max(20px, calc((100% - 1080px) / 2)); }
.site .main { max-width: 1120px; }
.header-home { border: 0; padding: 0; background: none; color: var(--fg-2a1d14); font-size: 18px; font-weight: 800; text-align: left; cursor: pointer; }
.page-head { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
.back-btn { display: flex; align-items: center; gap: 4px; min-height: 32px; border: 0; padding: 0; background: none; color: var(--fg-a84503); font-size: 13px; font-weight: 700; cursor: pointer; }
.back-btn .icon { font-size: 18px; }
.page-title { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.02em; }
@media (max-width: 599px) {
  /* bawah tetap longgar agar konten tidak tertutup menu bawah */
  .main, .site .main { padding: 16px 16px 96px; }
}
@media (max-width: 599px) {
  .header-login { display: none; }
}
</style>
