import { reactive, computed, watch } from 'vue'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { writeBatch, doc, getDoc, setDoc, collection, onSnapshot, addDoc, updateDoc, deleteDoc, arrayUnion, arrayRemove, deleteField, query, where } from 'firebase/firestore'
import { deleteObject, getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage'
import { auth, db, storage, createAccountSeparately, registerPending } from '../firebase'
import { router, routes } from '../router'
import { createContent } from './content'
import { buildReport, exportExcel, exportPdf, exportInfographic } from './iplReport'

// ───────────────────────── constants ─────────────────────────
// menu terkunci untuk publik = route non-admin dengan meta.auth (lihat router/index.js)
const SENSITIVE = routes.filter(r => r.meta?.auth && !r.meta.admin).map(r => r.name)
const FEE = 75000
// Rekening Koordinator Koridor tujuan transfer IPL — ISI dengan data asli.
const KOORDINATOR = {
  1: { nama: 'Koordinator Koridor 1', bank: '', rekening: '' },
  2: { nama: 'Koordinator Koridor 2', bank: '', rekening: '' },
  3: { nama: 'Koordinator Koridor 3', bank: '', rekening: '' },
  4: { nama: 'Koordinator Koridor 4', bank: '', rekening: '' },
  5: { nama: 'Koordinator Koridor 5', bank: '', rekening: '' }
}
const MAX_HERO_IMAGES = 5
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const TODAY = new Date()
const CUR_MONTH = TODAY.getMonth(), CUR_YEAR = TODAY.getFullYear()

// [key, label, icon, sub, color, tint]
const MODS = [
  ['beranda', 'Beranda', 'home', '', '#A84503', '#F7EFE5'],
  ['ipl', 'Pembayaran IPL', 'payments', 'Bayar iuran', '#D45A1A', '#FEEBDD'],
  ['keuangan', 'Laporan Keuangan', 'receipt_long', 'Alokasi dana bulanan', '#0A7C3A', '#DDF1E4'],
  ['warga', 'Data Warga', 'groups', 'Status huni', '#3554D1', '#E4EAFF'],
  ['kegiatan', 'Kegiatan Warga', 'event', 'Agenda komplek', '#B8325F', '#FDE6EE'],
  ['piket', 'Jadwal Security', 'shield_person', 'Piket & shift', '#0A7C3A', '#DDF1E4'],
  ['cctv', 'CCTV', 'videocam', 'Pantau komplek', '#5B4A3E', '#EFE8E0'],
  ['aset', 'Aset Komplek', 'inventory_2', 'Fasilitas & inventaris', '#0A7C3A', '#DDF1E4'],
  ['surat', 'Unduh Surat', 'description', 'Pengantar RT/RW', '#3554D1', '#E4EAFF'],
  ['sosial', 'Info Sosial', 'diversity_3', 'Rekomendasi warga', '#7048D6', '#EEE8FD'],
  ['keluhan', 'Lapor Keluhan', 'campaign', 'Sampaikan masalah', '#C2410C', '#FDE9DC'],
  ['paguyuban', 'Struktur Paguyuban', 'account_tree', 'Struktur pengurus', '#7048D6', '#EEE8FD'],
  ['faq', 'FAQ', 'help', 'Tata tertib & info IPL', '#3554D1', '#E4EAFF']
]

// menu yang disembunyikan sementara (halaman & route tetap ada)
const HIDDEN_MODS = ['surat', 'cctv']

const PAGE_TITLES = { profil: 'Profil Saya' }
const ADM_TITLES = { adm_dash: 'Dashboard Pengurus', adm_ipl: 'IPL', adm_keuangan: 'Laporan Keuangan', adm_keluhan: 'Keluhan', adm_warga: 'Data Warga', adm_paguyuban: 'Paguyuban', adm_info: 'Pengumuman', adm_piket: 'Jadwal Piket', adm_kegiatan: 'Kegiatan', adm_aset: 'Aset Komplek', adm_sosial: 'Info Sosial', adm_faq: 'FAQ', adm_pengurus: 'Admin Pengurus', adm_akun: 'Akun Warga' }

// [blok, unit, nama]  (default status is derived separately so the C2 No. 14
// special-case from the original prototype — which flips with the paid months — can
// be reproduced exactly)
const RAW_UNITS = [
  ['A1', 'A1 No. 02', 'Budi Santoso'], ['A1', 'A1 No. 05', 'Siti Rahmawati'], ['A2', 'A2 No. 11', 'Hendra Wijaya'],
  ['B3', 'B3 No. 01', 'Rina Kusuma'], ['B4', 'B4 No. 08', 'Yusuf Maulana'], ['C2', 'C2 No. 14', 'Andi Pratama'],
  ['C2', 'C2 No. 16', 'Dimas Saputra'], ['C4', 'C4 No. 09', 'Lestari Dewi'], ['D2', 'D2 No. 12', 'Agus Firmansyah'], ['D3', 'D3 No. 05', 'Bambang Haryanto']
]
const UNIT_DEFAULT_STATUS = {
  'A1 No. 02': 'Lunas', 'A1 No. 05': 'Menunggu', 'A2 No. 11': 'Belum',
  'B3 No. 01': 'Lunas', 'B4 No. 08': 'Menunggu',
  'C2 No. 16': 'Belum', 'C4 No. 09': 'Lunas', 'D2 No. 12': 'Menunggu', 'D3 No. 05': 'Belum'
}

const ST = { Pemilik: ['Dihuni Pemilik', '#DDF1E4', '#0A5C2C'], Kontrak: ['Kontrak/Sewa', '#E4EAFF', '#22357A'], Barang: ['Menempatkan Barang', '#FFF1D6', '#8A5A00'], Kosong: ['Kosong', '#F3ECE2', '#6B5848'] }
const WARGA_FILTER_MAP = { 'Semua': null, 'Dihuni Pemilik': 'Pemilik', 'Kontrak/Sewa': 'Kontrak', 'Menempatkan Barang': 'Barang', 'Kosong': 'Kosong' }

const PIKET_DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
const PIKET_SECURITY = ['Pena', 'Boray', 'Eli', 'Benny', 'Roy', 'Nosin', 'Rudi']
const DEFAULT_PIKET_GUARDS = PIKET_SECURITY.map(name => ({ id: name.toLowerCase(), name, phone: '' }))
const DEFAULT_PIKET_ROWS = PIKET_DAYS.map((day, dayIndex) => {
  const crew = Array.from({ length: 6 }, (_, i) => PIKET_SECURITY[(dayIndex + i) % PIKET_SECURITY.length])
  return {
    day,
    shifts: [0, 2].map(shiftIndex => crew.slice(shiftIndex * 2, shiftIndex * 2 + 2).join(' & '))
  }
})
const DEFAULT_PIKET_RANGE = '29 Sep – 5 Okt 2026'
const SHIFTS = [
  { name: 'Pagi', hours: '06.00 – 18.00', icon: 'wb_sunny', color: '#D45A1A', tint: '#FEEBDD' },
  { name: 'Malam', hours: '18.00 – 06.00', icon: 'dark_mode', color: '#3554D1', tint: '#E4EAFF' }
]

const CS = { Diterima: ['#FEEBDD', '#B4460F'], Diproses: ['#E4EAFF', '#22357A'], Selesai: ['#DDF1E4', '#0A5C2C'] }

const US = { Lunas: ['Lunas', '#DDF1E4', '#0A5C2C', 'Dibayar via VA'], Menunggu: ['Menunggu Verifikasi', '#FFF3D6', '#8A5A00', 'Bukti transfer diunggah'], Belum: ['Belum Bayar', '#FEEBDD', '#B4460F', 'Jatuh tempo 10 Okt'] }
const UNIT_FILTER_MAP = { 'Semua': null, 'Lunas': 'Lunas', 'Menunggu Verifikasi': 'Menunggu', 'Belum Bayar': 'Belum' }

// [title, meta]
const LETTERS = [
  ['Surat Pengantar RT', 'DOCX · 24 KB'], ['Surat Pengantar RW', 'DOCX · 24 KB'], ['Surat Keterangan Domisili', 'DOCX · 28 KB'],
  ['Surat Pengantar Nikah (N1)', 'PDF · 112 KB'], ['Surat Keterangan Usaha', 'DOCX · 26 KB'], ['Izin Renovasi Rumah', 'PDF · 86 KB'],
  ['Izin Keramaian / Acara', 'DOCX · 22 KB'], ['Surat Pindah Domisili', 'DOCX · 25 KB']
]

const CONTACTS = [
  { icon: 'shield_person', label: 'Pos Security', sub: 'Gerbang Utama · 24 jam', phone: '0812-0000-1111' },
  { icon: 'apartment', label: 'Sekretariat Paguyuban', sub: 'Balai Warga · 09.00–16.00', phone: '0812-0000-0000' },
  { icon: 'local_hospital', label: 'Ambulans Kelurahan', sub: 'Darurat', phone: '0812-0000-2222' }
]

const PENGURUS_INTI = [
  { ini: 'HS', nama: 'H. Sutrisno', jabatan: 'Ketua Paguyuban', blok: 'Blok A1 No. 01', color: '#A84503', tint: '#F7EFE5' },
  { ini: 'RK', nama: 'Rina Kusuma', jabatan: 'Wakil Ketua', blok: 'Blok B3 No. 01', color: '#7048D6', tint: '#EEE8FD' },
  { ini: 'DS', nama: 'Dimas Saputra', jabatan: 'Sekretaris', blok: 'Blok C2 No. 16', color: '#3554D1', tint: '#E4EAFF' },
  { ini: 'LD', nama: 'Lestari Dewi', jabatan: 'Bendahara', blok: 'Blok C4 No. 09', color: '#0A7C3A', tint: '#DDF1E4' }
]
const PENGURUS_BIDANG = [
  { bidang: 'Koordinator Keamanan', nama: 'Agus Firmansyah' }, { bidang: 'Koordinator Kebersihan & Lingkungan', nama: 'Budi Santoso' },
  { bidang: 'Koordinator Sosial & Kerohanian', nama: 'Siti Rahmawati' }, { bidang: 'Koordinator Olahraga & Pemuda', nama: 'Hendra Wijaya' },
]
const PG_GROUPS = { inti: 'Struktur Kepengurusan', koridor: 'Ketua Koridor', bidang: 'Koordinator Bidang' }
const PG_COLORS = [['#A84503', '#F7EFE5'], ['#7048D6', '#EEE8FD'], ['#3554D1', '#E4EAFF'], ['#0A7C3A', '#DDF1E4']]
// data awal paguyuban (dipakai sebagai tampilan default & tombol "Isi data awal")
const PG_DEFAULTS = [
  ...PENGURUS_INTI.map(p => ({ group: 'inti', jabatan: p.jabatan, nama: p.nama, blok: p.blok })),
  ...[1, 2, 3, 4, 5].map(n => ({ group: 'koridor', jabatan: 'Ketua Koridor ' + n, nama: '—', blok: '' })),
  ...PENGURUS_BIDANG.map(b => ({ group: 'bidang', jabatan: b.bidang, nama: b.nama, blok: '' }))
].map((d, i) => ({ ...d, order: i, id: 'default-' + i }))


// ───────────────────────── reactive state (singleton) ─────────────────────────
const state = reactive({
  role: 'public', screen: 'app', redirect: null, page: 'beranda',
  w: typeof window !== 'undefined' ? window.innerWidth : 1280,
  drawer: false, pay: false, paid: false, payMonths: null, payKoridor: 0, payYear: CUR_YEAR, iplViewYear: CUR_YEAR, pendingPay: [], myIpl: {}, myIplFree: [], myIplLoaded: false, myIplError: false,
  q: '', wf: 'Semua', kf: 0, ipl: {}, iplAmt: {}, iplPaidAt: {}, iplLoaded: false, pgUsers: [], pgUserQ: '', akunUsers: [], akunQ: '', akunK: 0, akunMore: 1, akunS: 'semua', akunSel: {}, akunForm: { rid: null, phone: '', password: '' }, akunBusy: false, akunErr: '', akunCreds: null, iplCustom: false, iplCustomVal: '', fin: {}, finM: new Date().getMonth(), finY: new Date().getFullYear(), finForm: { items: [], incomes: [], note: '', published: false, dirty: false }, finPick: null, iplExp: { open: false, kind: 'month', busy: false, q: 1, from: { m: 0, y: new Date().getFullYear() }, to: { m: 0, y: new Date().getFullYear() } }, iplPM: new Date().getMonth(), iplPY: new Date().getFullYear(), iplSheet: null, iplYear: new Date().getFullYear(), iplInM: new Date().getMonth(), iplInY: new Date().getFullYear(), iplSel: [], iplK: 0, iplS: 'Semua', iplQ: '', iplPage: 1, wsort: 'blok', af: 'Semua', sf: 'Semua', uf: 'Semua', cf: 'Semua', joined: {},
  loginTab: 'warga', loginMode: 'masuk', reg: { name: '', koridor: '', blok: '', phone: '', password: '' }, regBusy: false, regDone: false, loginId: '', loginPw: '', showPw: false, loginErr: '',
  form: { cat: 'Keamanan', lokasi: '', desc: '' }, ann: { title: '', body: '', aud: 'publik' }, toast: '',
  complaints: [],
  announcements: [
    { id: 1, date: '1 Okt 2026', aud: 'publik', title: 'Penyesuaian jam buka gerbang belakang', body: 'Mulai 7 Oktober, gerbang belakang dibuka pukul 05.00–22.00. Di luar jam tersebut gunakan gerbang utama.' },
    { id: 2, date: '30 Sep 2026', aud: 'warga', title: 'Laporan keuangan paguyuban Q3 tersedia', body: 'Ringkasan pemasukan IPL dan pengeluaran Juli–September dapat diminta di sekretariat atau dilihat saat rapat pleno.' },
    { id: 3, date: '27 Sep 2026', aud: 'publik', title: 'Pemadaman listrik terjadwal', body: 'PLN akan melakukan pemeliharaan jaringan Sabtu, 11 Oktober pukul 09.00–13.00 untuk Blok C dan D.' },
    { id: 4, date: '20 Sep 2026', aud: 'warga', title: 'Pendataan ulang kendaraan warga', body: 'Mohon perbarui data kendaraan di pos security untuk penerbitan stiker akses baru.' }
  ],
  units: {},
  residents: [],
  wargaForm: { id: null, blok: '', unit: '', nama: '', jumlah: 0, status: 'Pemilik', phone: '' },
  wargaFormOpen: false,
  paguyuban: [], pgLoaded: false,
  pgForm: { id: null, group: 'inti', jabatan: '', nama: '', blok: '', order: 0 },
  pgFormOpen: false,
  profile: null, profileForm: { name: '', phone: '', unit: '', jabatan: '' }, profileSaving: false,
  heroImages: [], heroImageUploading: false, cctv: [], cctvLoaded: false, cctvForm: null,
  piketRange: DEFAULT_PIKET_RANGE, piketRows: DEFAULT_PIKET_ROWS.map(row => ({ ...row, shifts: [...row.shifts] })),
  piketGuards: DEFAULT_PIKET_GUARDS.map(guard => ({ ...guard })), piketSaving: false
})

let toastTimer = null
let onResizeHandler = null
let unsubscribeAuth = null
let unsubscribeResidents = null
const content = createContent({ flash: msg => flash(msg) })
let unsubscribePaguyuban = null
let unsubscribeHomepageContent = null
let unsubscribePiket = null
let authInitialized = false

// ───────────────────────── small helpers ─────────────────────────
const rp = n => 'Rp ' + n.toLocaleString('id-ID')
const chip = a => (a ? { bg: 'var(--bg-2a1d14)', fg: '#ffffff', bd: 'var(--bd-2a1d14)' } : { bg: 'var(--bg-ffffff)', fg: 'var(--fg-5e4b3c)', bd: 'var(--bd-efe6da)' })

function flash(msg) {
  clearTimeout(toastTimer)
  state.toast = msg
  toastTimer = setTimeout(() => { state.toast = '' }, 2400)
}

function authErrorMessage(code) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-email':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Nomor HP/email atau kata sandi salah.'
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Coba lagi nanti.'
    default:
      return 'Gagal masuk. Coba lagi.'
  }
}

async function loadProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid))
  state.profile = snap.exists() ? snap.data() : null
  return state.profile
}

// ── hak akses pengurus ──
// users/{uid}.perms = daftar kunci menu yang boleh diakses. Pengurus lama tanpa field `perms` = akses penuh.
// 'adm_pengurus' = boleh mengatur pengurus & hak akses. Dashboard selalu bisa dibuka.
const ADM_PERM_GROUPS = [
  ['Operasional', [['adm_ipl', 'IPL'], ['adm_keuangan', 'Laporan Keuangan']]],
  ['Konten', [['adm_info', 'Pengumuman'], ['adm_kegiatan', 'Kegiatan'], ['adm_sosial', 'Info Sosial'], ['adm_keluhan', 'Keluhan']]],
  ['Data', [['adm_warga', 'Warga'], ['adm_paguyuban', 'Paguyuban'], ['adm_aset', 'Aset'], ['adm_piket', 'Jadwal Piket'], ['adm_faq', 'FAQ'], ['adm_akun', 'Akun Warga']]],
  ['Pengaturan', [['adm_pengurus', 'Admin Pengurus']]]
]
const ADM_ALL_PERMS = ADM_PERM_GROUPS.flatMap(g => g[1].map(x => x[0]))
const permsOf = p => (p && Array.isArray(p.perms) ? p.perms : ADM_ALL_PERMS)
const canAccess = (role, profile, key) => role === 'pengurus' && (key === 'adm_dash' || permsOf(profile).includes(key))
const hasPerm = key => canAccess(state.role, state.profile, key)
const homeFor = role => role === 'pengurus' ? 'adm_dash' : 'beranda'

function applyRole(role) {
  if (!['public', 'warga', 'pengurus'].includes(role)) role = 'public'
  state.role = role
  const cur = router.currentRoute.value
  // landing awal: pengurus yang membuka "/" diarahkan ke dashboard; sesi berakhir di halaman terlindungi → beranda
  if (role === 'pengurus' && cur.name === 'beranda') router.replace({ name: 'adm_dash' })
  else if (role === 'public' && (cur.meta.auth || cur.meta.admin)) router.replace({ name: 'beranda' })
}

// arahkan ke login dan ingat tujuan awal
function requireLogin(name) {
  state.redirect = name || null; state.loginErr = ''; state.loginTab = 'warga'; state.drawer = false
  router.push({ name: 'login' })
}

function go(p) { router.push({ name: p }) }

// ── guard: tunggu status auth awal, lalu cek login/role per route ──
let resolveAuthReady
const authReady = new Promise(r => { resolveAuthReady = r })

router.beforeEach(async to => {
  await authReady
  if (to.name === 'login') return state.role === 'public' ? true : { name: homeFor(state.role) }
  if (to.meta.auth && state.role === 'public') { state.redirect = to.name; state.loginErr = ''; state.loginTab = 'warga'; return { name: 'login' } }
  if (to.meta.admin && state.role !== 'pengurus') return { name: 'beranda' }
  if (to.meta.admin && !hasPerm(to.name)) return { name: 'adm_dash' }
})

router.afterEach(to => {
  state.page = to.name
  state.screen = to.name === 'login' ? 'login' : 'app'
  state.drawer = false
  if (to.name === 'profil') resetProfileForm()
})

function watchResidents(active) {
  if (unsubscribeResidents) { unsubscribeResidents(); unsubscribeResidents = null }
  state.residents = []
  if (!active) return
  unsubscribeResidents = onSnapshot(collection(db, 'residents'), snap => {
    state.residents = snap.docs.map(d => ({ id: d.id, ...d.data() }))
  }, () => { /* no access, keep empty */ })
}

function watchPaguyuban() {
  if (unsubscribePaguyuban) unsubscribePaguyuban()
  unsubscribePaguyuban = onSnapshot(collection(db, 'paguyuban'), snap => {
    state.paguyuban = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    state.pgLoaded = true
  }, () => { state.pgLoaded = true })
}

function watchHomepageContent() {
  if (unsubscribeHomepageContent) unsubscribeHomepageContent()
  unsubscribeHomepageContent = onSnapshot(doc(db, 'siteContent', 'homepage'), snap => {
    const data = snap.exists() ? snap.data() : {}
    if (Array.isArray(data.heroImages)) state.heroImages = data.heroImages.filter(img => img?.url)
    else if (data.heroImageUrl) state.heroImages = [{ url: data.heroImageUrl, path: data.heroImagePath || '' }]
    else state.heroImages = []
  }, () => {
    state.heroImages = []
  })
}

function watchPiket() {
  if (unsubscribePiket) unsubscribePiket()
  unsubscribePiket = onSnapshot(doc(db, 'piket', 'current'), snap => {
    if (!snap.exists()) {
      state.piketRange = DEFAULT_PIKET_RANGE
      state.piketRows = DEFAULT_PIKET_ROWS.map(row => ({ ...row, shifts: [...row.shifts] }))
      state.piketGuards = DEFAULT_PIKET_GUARDS.map(guard => ({ ...guard }))
      return
    }
    const data = snap.data()
    state.piketRange = typeof data.range === 'string' ? data.range : DEFAULT_PIKET_RANGE
    state.piketRows = PIKET_DAYS.map((day, i) => ({
      day,
      shifts: SHIFTS.map((_, shiftIndex) => {
        // data lama punya 3 shift (pagi, siang, malam): ambil pagi & malam saja
        const stored = data.rows?.[i]?.shifts
        const name = (Array.isArray(stored) && stored.length === 3 ? [stored[0], stored[2]] : stored)?.[shiftIndex]
        return typeof name === 'string' ? name : DEFAULT_PIKET_ROWS[i].shifts[shiftIndex]
      })
    }))
    state.piketGuards = Array.isArray(data.guards)
      ? data.guards
        .filter(guard => guard && typeof guard.name === 'string' && guard.name.trim())
        .map((guard, i) => ({
          id: typeof guard.id === 'string' ? guard.id : `guard-${i}`,
          name: guard.name.trim(),
          phone: typeof guard.phone === 'string' ? guard.phone : ''
        }))
      : DEFAULT_PIKET_GUARDS.map(guard => ({ ...guard }))
  }, () => flash('Gagal memuat jadwal piket'))
}

function initApp() {
  onResizeHandler = () => { state.w = window.innerWidth }
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', onResizeHandler)
    onResizeHandler()
  }
  watchPaguyuban()
  content.start()
  watchHomepageContent()
  watchPiket()
  unsubscribeAuth = onAuthStateChanged(auth, async fbUser => {
    watchResidents(!!fbUser)
    if (!fbUser) state.profile = null
    const wasInitialized = authInitialized
    authInitialized = true
    if (!wasInitialized) {
      try {
        if (!fbUser) state.role = 'public'
        else {
          const data = await loadProfile(fbUser.uid)
          state.role = data ? data.role : 'warga'
        }
      } catch (e) {
        state.role = 'public'
      }
      resolveAuthReady()
      applyRole(state.role)
      return
    }
    // perubahan berikutnya (login/logout) sudah ditangani langsung oleh doLogin()/logout();
    // di sini cukup jaga-jaga kalau sesi berakhir di luar aksi logout eksplisit
    if (!fbUser) applyRole('public')
  })
}

function teardownApp() {
  if (typeof window !== 'undefined' && onResizeHandler) window.removeEventListener('resize', onResizeHandler)
  if (unsubscribeAuth) unsubscribeAuth()
  if (unsubscribeResidents) unsubscribeResidents()
  if (unsubscribePaguyuban) unsubscribePaguyuban()
  content.stop()
  if (unsubscribeHomepageContent) unsubscribeHomepageContent()
  if (unsubscribePiket) unsubscribePiket()
  clearTimeout(toastTimer)
}

// ───────────────────────── derived / computed values ─────────────────────────
const isDesktop = computed(() => state.w >= 1024)
const isCompact = computed(() => !isDesktop.value)
const wide = computed(() => state.w >= 900)
const narrow = computed(() => !wide.value)

const isPublic = computed(() => state.role === 'public')
const isAdmin = computed(() => state.role === 'pengurus')
const isLogged = computed(() => !isPublic.value)
const heroImages = computed(() => state.heroImages)
const heroImageUploading = computed(() => state.heroImageUploading)

const initials = n => n.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()
const user = computed(() => {
  const base = isAdmin.value
    ? { ini: 'HS', name: 'H. Sutrisno', full: 'Bapak H. Sutrisno', sub: 'Ketua Paguyuban', unit: 'Blok A1 No. 01 · RT 01 / RW 07', color: '#2A1D14' }
    : { ini: 'AP', name: 'Andi Pratama', full: 'Bapak Andi Pratama', sub: 'Blok C2 No. 14', unit: 'Blok C2 No. 14 · RT 03 / RW 07', color: '#A84503' }
  const p = state.profile
  if (!p) return base
  const name = (p.name || '').trim() || base.name
  const unit = (p.unit || '').trim()
  const jabatan = (p.jabatan || '').trim()
  return {
    ...base, name, ini: initials(name), full: p.name ? name : base.full,
    unit: unit || base.unit,
    sub: isAdmin.value ? (jabatan || base.sub) : (unit || base.sub)
  }
})

const roleLabel = computed(() => isAdmin.value ? 'Panel Pengurus' : isPublic.value ? 'Portal Warga' : 'Portal Warga · Masuk')

const UNITS = computed(() => RAW_UNITS.map(u => {
  const unit = u[1]
  const defStatus = unit === 'C2 No. 14' ? 'Belum' : UNIT_DEFAULT_STATUS[unit]
  return { blok: u[0], unit, nama: u[2], status: state.units[unit] || defStatus }
}))
const pendingCount = computed(() => UNITS.value.filter(u => u.status === 'Menunggu').length)
const openComplaints = computed(() => state.complaints.filter(c => c.status !== 'Selesai').length)

function mk(key, label, icon, extra) {
  const active = state.page === key
  return {
    key, label, icon,
    go: () => go(key),
    navBg: active ? 'var(--bg-f7efe5)' : 'transparent',
    navFg: active ? 'var(--fg-a84503)' : 'var(--fg-4a3828)',
    navW: active ? 700 : 500,
    locked: isPublic.value && SENSITIVE.includes(key),
    soon: key === 'cctv',
    badge: false,
    ...(extra || {})
  }
}
const portalItems = computed(() => MODS.filter(m => !HIDDEN_MODS.includes(m[0])).map(m => mk(m[0], m[1], m[2])))
const navGroups = computed(() => isAdmin.value
  ? ([
      { title: 'Ringkasan', items: [mk('adm_dash', 'Dashboard', 'space_dashboard')] },
      { title: 'Operasional', items: [mk('adm_ipl', 'IPL', 'account_balance_wallet', { badge: pendingCount.value || false }), mk('adm_keuangan', 'Laporan Keuangan', 'receipt_long')] },
      { title: 'Konten', items: [mk('adm_info', 'Pengumuman', 'campaign'), mk('adm_kegiatan', 'Kegiatan', 'event'), mk('adm_sosial', 'Info Sosial', 'diversity_3'), mk('adm_keluhan', 'Keluhan', 'support_agent', { badge: openComplaints.value || false })] },
      { title: 'Data', items: [mk('adm_warga', 'Warga', 'manage_accounts'), mk('adm_paguyuban', 'Paguyuban', 'account_tree'), mk('adm_aset', 'Aset', 'inventory_2'), mk('adm_piket', 'Jadwal Piket', 'event_note'), mk('adm_faq', 'FAQ', 'help'), mk('adm_akun', 'Akun Warga', 'how_to_reg', { badge: akunPendingCount.value || false }), mk('adm_pengurus', 'Admin Pengurus', 'admin_panel_settings')] },
      { title: '', items: [mk('beranda', 'Lihat tampilan warga', 'visibility')] }
    ]).map(g => ({ ...g, items: g.items.filter(it => !String(it.key).startsWith('adm_') || hasPerm(it.key)) })).filter(g => g.items.length)
  : [{ title: '', items: portalItems.value }])

const services = computed(() => MODS.slice(1).filter(m => !HIDDEN_MODS.includes(m[0])).map(([key, label, icon, sub, color, tint]) => ({ label, icon, sub, color, tint, locked: isPublic.value && SENSITIVE.includes(key), go: () => go(key) })))

function bnItem(k, l, i) {
  return { label: l, icon: i, go: () => go(k), bg: state.page === k ? 'var(--bg-f7efe5)' : 'transparent', fg: state.page === k ? 'var(--fg-a84503)' : 'var(--fg-6b5848)' }
}
function moreItem() {
  return { label: 'Lainnya', icon: 'apps', go: () => { state.drawer = true }, bg: state.drawer ? 'var(--bg-f7efe5)' : 'transparent', fg: 'var(--fg-6b5848)' }
}
const bottomNav = computed(() => isAdmin.value
  ? [bnItem('adm_dash', 'Dashboard', 'space_dashboard'), bnItem('adm_ipl', 'IPL', 'account_balance_wallet'), bnItem('adm_keluhan', 'Keluhan', 'support_agent'), bnItem('adm_info', 'Info', 'campaign'), moreItem()]
  : isPublic.value
    ? [bnItem('beranda', 'Beranda', 'home'), bnItem('kegiatan', 'Kegiatan', 'event'), bnItem('paguyuban', 'Pengurus', 'account_tree'), bnItem('faq', 'FAQ', 'help'), { label: 'Masuk', icon: 'login', go: () => requireLogin(null), bg: 'transparent', fg: 'var(--fg-a84503)' }]
    : [bnItem('beranda', 'Beranda', 'home'), bnItem('ipl', 'IPL', 'payments'), bnItem('kegiatan', 'Kegiatan', 'event'), bnItem('faq', 'FAQ', 'help'), moreItem()])

const cur = computed(() => MODS.find(m => m[0] === state.page))
const pageTitle = computed(() => ADM_TITLES[state.page] || PAGE_TITLES[state.page] || (state.page === 'beranda' ? 'Beranda' : cur.value ? cur.value[1] : ''))
const crumb = computed(() => state.page.startsWith('adm_') || (state.page === 'profil' && isAdmin.value) ? 'Panel Pengurus' : 'Portal Warga Teras Country')
const greeting = computed(() => {
  const hr = new Date().getHours()
  return hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 18 ? 'Selamat sore' : 'Selamat malam'
})

const is = computed(() => Object.fromEntries([...MODS.map(m => m[0]), ...Object.keys(ADM_TITLES), ...Object.keys(PAGE_TITLES)].map(k => [k, state.page === k])))
const showPublicHome = computed(() => state.page === 'beranda' && isPublic.value)
const showWargaHome = computed(() => state.page === 'beranda' && isLogged.value)
const showWargaData = computed(() => state.page === 'warga' || state.page === 'adm_warga')
const isAdminWarga = computed(() => state.page === 'adm_warga')

// screen / navigation actions
function openLogin() { requireLogin(null) }
function backHome() { router.push({ name: homeFor(state.role) }) }
async function logout() {
  await signOut(auth)
  state.role = 'public'
  router.push({ name: 'beranda' })
  flash('Anda telah keluar')
}

// login
const loginSub = computed(() => state.loginMode === 'daftar' ? 'Daftar dengan nomor HP/WhatsApp. Akun aktif setelah disetujui pengurus.' : state.redirect ? 'Halaman ini berisi data warga. Silakan masuk untuk melanjutkan.' : state.loginTab === 'pengurus' ? 'Masuk dengan email pengurus.' : 'Masuk dengan nomor HP/WhatsApp yang terdaftar.')
const loginTabs = computed(() => [['warga', 'Warga'], ['pengurus', 'Pengurus']].map(([k, l]) => ({
  label: l,
  bg: state.loginTab === k ? 'var(--bg-ffffff)' : 'transparent',
  fg: state.loginTab === k ? 'var(--fg-2a1d14)' : 'var(--fg-6b5848)',
  sh: state.loginTab === k ? '0 1px 3px rgba(42,29,20,0.12)' : 'none',
  pick: () => { state.loginTab = k; state.loginErr = '' }
})))
function setLoginId(e) { state.loginId = e.target.value; state.loginErr = '' }
function setLoginPw(e) { state.loginPw = e.target.value; state.loginErr = '' }
const pwType = computed(() => state.showPw ? 'text' : 'password')
const pwIcon = computed(() => state.showPw ? 'visibility_off' : 'visibility')
function togglePw() { state.showPw = !state.showPw }
const loginBtn = computed(() => state.loginTab === 'pengurus' ? 'Masuk sebagai Pengurus' : 'Masuk')
// Nomor HP → email sintetis (tanpa SMS). 0812…/+62812…/62812… semuanya jadi 62812…
function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '')
  if (d.startsWith('0')) d = '62' + d.slice(1)
  else if (d.startsWith('8')) d = '62' + d
  return /^628\d{7,12}$/.test(d) ? d : ''
}
const phoneEmail = p => p + '@warga.terascountry.id'
const loginPlaceholder = computed(() => state.loginTab === 'pengurus' ? 'nama@terascountry.id' : '0812xxxxxxxx')
const loginLabel = computed(() => state.loginTab === 'pengurus' ? 'Email' : 'Nomor HP / WhatsApp')
// isian berisi '@' dianggap email, selain itu nomor HP
// akun yang dibuat ulang setelah dicabut memakai alamat alternatif; petanya ada di phoneIndex/{nomor}
const phoneAlias = (p, gen) => p + '-' + gen + '@warga.terascountry.id'
async function loginEmailFromInput() {
  const v = state.loginId.trim()
  if (v.includes('@')) return v
  const p = normalizePhone(v)
  if (!p) return ''
  try {
    const snap = await getDoc(doc(db, 'phoneIndex', p))
    if (snap.exists() && snap.data().email) return snap.data().email
  } catch (e) { /* pakai alamat bawaan */ }
  return phoneEmail(p)
}
function setLoginMode(m) { state.loginMode = m; state.loginErr = ''; state.regDone = false }
const setReg = k => e => { state.reg = { ...state.reg, [k]: e.target.value }; state.loginErr = '' }
async function doRegister() {
  const f = state.reg, phone = normalizePhone(f.phone)
  if (!f.name.trim() || !f.koridor || !f.blok.trim() || !f.password) { state.loginErr = 'Lengkapi nama, koridor, nomor rumah, dan kata sandi.'; return }
  if (!phone) { state.loginErr = 'Nomor HP tidak valid. Contoh: 0812xxxxxxxx'; return }
  if (f.password.length < 8) { state.loginErr = 'Kata sandi minimal 8 karakter.'; return }
  state.regBusy = true; state.loginErr = ''
  try {
    const st = await registerPending(phoneEmail(phone), f.password, { name: f.name.trim(), phone, unit: 'Koridor ' + f.koridor + ' No. ' + f.blok.trim(), jabatan: '' })
    if (st === 'warga' || st === 'pengurus') { state.loginErr = 'Nomor ini sudah punya akun aktif. Silakan masuk.'; return }
    if (st === 'ditolak') { state.loginErr = 'Pendaftaran sebelumnya ditolak. Hubungi sekretariat.'; return }
    state.reg = { name: '', koridor: '', blok: '', phone: '', password: '' }
    state.regDone = true
  } catch (e) {
    state.loginErr = e.code === 'auth/invalid-credential' || e.code === 'auth/wrong-password' || e.code === 'auth/email-already-in-use' ? 'Nomor HP ini sudah terdaftar dengan kata sandi berbeda. Pakai sandi yang dulu, atau hubungi sekretariat.' : e.code === 'auth/weak-password' ? 'Kata sandi terlalu lemah.' : 'Pendaftaran gagal. Coba lagi.'
  } finally {
    state.regBusy = false
  }
}
function fillDemo() {
  state.loginId = state.loginTab === 'pengurus' ? 'ketua@terascountry.id' : 'andi@terascountry.id'
  state.loginPw = 'demo1234'
  state.loginErr = ''
}
async function loginDemoPengurus() {
  state.loginTab = 'pengurus'
  fillDemo()
  await doLogin()
}
async function loginDemoWarga() {
  state.loginTab = 'warga'
  fillDemo()
  await doLogin()
}
async function doLogin() {
  if (!state.loginId.trim() || !state.loginPw.trim()) { state.loginErr = state.loginTab === 'pengurus' ? 'Isi email dan kata sandi.' : 'Isi nomor HP dan kata sandi.'; return }
  const email = await loginEmailFromInput()
  if (!email) { state.loginErr = 'Nomor HP tidak valid. Contoh: 0812xxxxxxxx'; return }
  state.loginErr = ''
  try {
    const cred = await signInWithEmailAndPassword(auth, email, state.loginPw)
    const data = await loadProfile(cred.user.uid)
    const role = data ? data.role : ''
    if (role !== 'warga' && role !== 'pengurus') {
      await signOut(auth)
      state.loginErr = role === 'pending' ? 'Akun Anda menunggu persetujuan pengurus. Silakan coba lagi nanti.' : role === 'ditolak' ? 'Akun ini ditolak atau sudah dinonaktifkan. Hubungi sekretariat.' : 'Akun belum terdaftar di portal. Hubungi sekretariat.'
      return
    }
    const dest = state.redirect && !(state.redirect.startsWith('adm_') && role !== 'pengurus') ? state.redirect : homeFor(role)
    state.role = role; state.redirect = null; state.loginPw = ''
    await router.push({ name: dest })
    flash(role === 'pengurus' ? 'Masuk sebagai Pengurus' : 'Selamat datang')
  } catch (e) {
    state.loginErr = authErrorMessage(e.code)
  }
}

// drawer
const drawerOpen = computed(() => state.drawer)
function openDrawer() { state.drawer = true }
function closeDrawer() { state.drawer = false }
function stop(e) { e.stopPropagation() }

// ipl (tampilan warga) — 1 bulan = 1 angka (tahun * 12 + bulan) agar bisa lintas tahun
const monthKey = (y, m) => y * 12 + m
const keyLabel = k => MONTHS[k % 12] + ' ' + Math.floor(k / 12)
const NOW_KEY = monthKey(CUR_YEAR, CUR_MONTH)
// riwayat: 2023 s.d. dua tahun ke depan (bertambah sendiri tiap ganti tahun)
const IPL_FIRST_YEAR = 2023
const IPL_YEARS = Array.from({ length: CUR_YEAR + 2 - IPL_FIRST_YEAR + 1 }, (_, i) => IPL_FIRST_YEAR + i)
// tunggakan baru dihitung mulai tahun ini; sebelumnya hanya riwayat
const IPL_BILL_START = 2026
// data dari koleksi `ipl` (diisi pengurus) untuk unit yang tertaut ke akun (users/{uid}.unitId)
const myUnitId = computed(() => state.profile?.unitId || '')
const myUnit = computed(() => state.residents.find(r => r.id === myUnitId.value))
const myRate = computed(() => myUnit.value ? iplRate(myUnit.value.status) : 0)
const iplReady = computed(() => !!myUnit.value && state.myIplLoaded)
const iplNotice = computed(() => iplReady.value ? ''
  : !myUnitId.value ? 'Akun Anda belum terhubung ke data rumah. Hubungi pengurus.'
    : state.myIplError ? 'Data IPL tidak bisa dibuka. Hubungi pengurus.' : 'Memuat data...')
let unsubscribeMyIpl = null
watch(myUnitId, id => {
  if (unsubscribeMyIpl) { unsubscribeMyIpl(); unsubscribeMyIpl = null }
  state.myIpl = {}; state.myIplFree = []; state.myIplLoaded = false; state.myIplError = false; state.pendingPay = []; state.payMonths = null; state.pay = false
  if (!id) return
  unsubscribeMyIpl = onSnapshot(query(collection(db, 'ipl'), where('unitId', '==', id)), snap => {
    state.myIpl = Object.fromEntries(snap.docs.map(d => [d.data().year, d.data().paid || []]))
    state.myIplFree = snap.docs.flatMap(d => Object.entries(d.data().amounts || {}).filter(([, v]) => Number(v) === 0).map(([m]) => d.data().year * 12 + Number(m)))
    state.myIplLoaded = true
  }, () => { state.myIplLoaded = false; state.myIplError = true })
}, { immediate: true })
const isPaidKey = k => (state.myIpl[Math.floor(k / 12)] || []).includes(k % 12)
const isOpenKey = k => k >= monthKey(IPL_BILL_START, 0) && iplReady.value && myRate.value > 0 && !isPaidKey(k) && !state.pendingPay.includes(k)
const yearKeys = y => MONTHS.map((_, m) => monthKey(y, m))
const allKeys = IPL_YEARS.flatMap(yearKeys)
const unpaid = computed(() => allKeys.filter(k => isOpenKey(k) && k <= NOW_KEY))
const outstanding = computed(() => unpaid.value.length * myRate.value)
const outstandingFmt = computed(() => rp(outstanding.value))
const outstandingNote = computed(() => iplNotice.value || (unpaid.value.length ? unpaid.value.length + ' bulan · ' + unpaid.value.map(keyLabel).join(', ') : state.pendingPay.length ? 'Menunggu verifikasi koordinator' : 'Semua tagihan sudah lunas'))
const iplStatus = computed(() => !iplReady.value ? { label: 'Belum Tersedia', bg: 'var(--bg-f3ece2)', fg: 'var(--fg-6b5848)' } : outstanding.value ? { label: 'Belum Lunas', bg: 'var(--bg-feebdd)', fg: 'var(--fg-b4460f)' } : state.pendingPay.length ? { label: 'Menunggu Verifikasi', bg: 'var(--bg-fff3d6)', fg: 'var(--fg-8a5a00)' } : { label: 'Lunas', bg: 'var(--bg-ddf1e4)', fg: 'var(--fg-0a5c2c)' })
const iplFeeFmt = computed(() => rp(myUnit.value ? myRate.value : FEE))
const yearTabs = (current, pick, years = IPL_YEARS) => years.map(y => ({ year: y, on: current === y, pick: () => pick(y) }))
const iplYearTabs = computed(() => yearTabs(state.iplViewYear, y => { state.iplViewYear = y }))
const iplViewYear = computed(() => state.iplViewYear)
const iplPaidCount = computed(() => yearKeys(state.iplViewYear).filter(isPaidKey).length)
// urut Januari → Desember
const iplRows = computed(() => !iplReady.value ? [] : yearKeys(state.iplViewYear).map((k, i) => {
  const short = MONTHS[i].slice(0, 3)
  const late = k < NOW_KEY || (k === NOW_KEY && TODAY.getDate() > 10)
  const st = isPaidKey(k) ? ['paid', 'Lunas', 'check_circle', state.myIplFree.includes(k) ? 'Bebas iuran' : 'Sudah dibayar']
    : state.pendingPay.includes(k) ? ['wait', 'Dicek', 'hourglass_top', 'Menunggu dicek koordinator']
      : k < monthKey(IPL_BILL_START, 0) ? ['next', 'Tidak Ada Data', 'remove_circle_outline', 'Belum ada catatan pembayaran']
      : late ? ['late', 'Belum Bayar', 'error', 'Lewat tanggal 10 ' + short]
        : k === NOW_KEY ? ['late', 'Belum Bayar', 'error', 'Bayar sebelum 10 ' + short]
          : ['next', 'Belum Waktunya', 'schedule', 'Tagihan mulai 1 ' + short]
  return { month: MONTHS[i], tone: st[0], status: st[1], icon: st[2], note: st[3] }
}))

function openPay(year) {
  // tombol "Bayar" memanggil tanpa tahun (atau dengan event klik)
  const picked = typeof year === 'number' ? year : null
  const first = allKeys.find(k => isOpenKey(k) && (!picked || Math.floor(k / 12) === picked))
  if (first === undefined) return flash(iplNotice.value || 'Tidak ada bulan yang perlu dibayar')
  state.payYear = Math.floor(first / 12)
  state.payMonths = null
  state.paid = false
  state.pay = true
}
function closePay() { state.pay = false }
function goIpl() { go('ipl') }
function goKegiatan() { go('kegiatan') }

// default: tunggakan; jika tidak ada, bulan terdekat yang belum dibayar
const sel = computed(() => state.payMonths || (unpaid.value.length ? unpaid.value : allKeys.filter(isOpenKey).slice(0, 1)))
const payYearTabs = computed(() => yearTabs(state.payYear, y => { state.payYear = y }, IPL_YEARS.filter(y => y >= IPL_BILL_START)))
const payMonths = computed(() => yearKeys(state.payYear).map((k, i) => {
  const open = isOpenKey(k), on = open && sel.value.includes(k)
  return {
    label: MONTHS[i], on, disabled: !open,
    note: isPaidKey(k) ? 'Lunas' : !open ? 'Dicek' : on ? 'Dipilih' : '',
    tone: isPaidKey(k) ? 'paid' : !open ? 'wait' : on ? 'on' : '',
    toggle: () => { state.payMonths = on ? sel.value.filter(x => x !== k) : [...sel.value, k] }
  }
}))
const paySelectedNote = computed(() => sel.value.length ? sel.value.length + ' bulan: ' + [...sel.value].sort((a, b) => a - b).map(keyLabel).join(', ') : 'Belum ada bulan dipilih')
const canPayYear = computed(() => yearKeys(state.payYear).some(isOpenKey))
function selectPayYear() { state.payMonths = [...new Set([...sel.value, ...yearKeys(state.payYear).filter(isOpenKey)])] }
const payYear = computed(() => state.payYear)
// koridor diambil dari unit akun ("Koridor 2 No. B1"); jika tidak ada, warga memilih sendiri
const profileKoridor = computed(() => Number(myUnit.value?.koridor) || Number((/Koridor\s*(\d+)/i.exec(state.profile?.unit || '') || [])[1]) || 0)
const payKoridor = computed(() => profileKoridor.value || state.payKoridor)
const payKoridorOpts = computed(() => profileKoridor.value ? [] : Object.keys(KOORDINATOR).map(Number).map(k => ({ label: 'Koridor ' + k, ...chip(state.payKoridor === k), pick: () => { state.payKoridor = k } })))
const payAccount = computed(() => {
  const k = KOORDINATOR[payKoridor.value]
  return k ? { nama: k.nama, bank: k.bank, number: k.rekening, rekening: k.rekening ? k.bank + ' ' + k.rekening : 'Nomor rekening belum tersedia' } : null
})
async function copyAccount() {
  try { await navigator.clipboard.writeText(payAccount.value.number); flash('Nomor rekening disalin') } catch { flash('Gagal menyalin, silakan catat manual') }
}
const payTotal = computed(() => sel.value.length * myRate.value)
const payTotalFmt = computed(() => rp(payTotal.value))
const payBtnBg = computed(() => payTotal.value && payAccount.value ? '#A84503' : '#D9C7B2')
const payOpen = computed(() => state.pay)
const paySuccess = computed(() => state.paid)
const payForm = computed(() => !state.paid)
function confirmPay() {
  if (!payTotal.value) return
  if (!payAccount.value) return flash('Pilih koridor Anda terlebih dahulu')
  state.pendingPay = [...state.pendingPay, ...sel.value]
  state.payMonths = null
  state.paid = true
}

// warga data
const q = computed(() => state.q)
function setQ(e) { state.q = e.target.value }
const wargaFilters = computed(() => Object.keys(WARGA_FILTER_MAP).map(l => ({ label: l, ...chip(state.wf === l), pick: () => { state.wf = l } })))
const koridorFilters = computed(() => [0, ...KORIDOR_OPTS].map(k => ({ label: k ? 'Koridor ' + k : 'Semua Koridor', ...chip(state.kf === k), pick: () => { state.kf = k } })))
const wargaSortOpts = computed(() => [['blok', 'Nomor Rumah'], ['nama', 'Abjad (A–Z)']].map(([k, label]) => ({ label, ...chip(state.wsort === k), pick: () => { state.wsort = k } })))
const cmp = (a, b) => String(a).localeCompare(String(b), 'id', { numeric: true, sensitivity: 'base' })
const wargaList = computed(() => {
  const query = state.q.trim().toLowerCase()
  return state.residents.filter(r => (!state.kf || Number(r.koridor) === state.kf) && (!WARGA_FILTER_MAP[state.wf] || r.status === WARGA_FILTER_MAP[state.wf]) && (!query || (r.koridor + ' ' + r.blok + ' ' + r.nama).toLowerCase().includes(query)))
    .sort((a, b) => {
      if (state.wsort === 'nama') {
        const ea = a.nama === '—', eb = b.nama === '—'
        if (ea !== eb) return ea ? 1 : -1
        return cmp(a.nama, b.nama) || (Number(a.koridor) - Number(b.koridor)) || cmp(a.blok, b.blok)
      }
      return (Number(a.koridor) - Number(b.koridor)) || cmp(a.blok, b.blok)
    })
    .map(r => ({
      id: r.id, blok: r.blok || '—', unit: 'Koridor ' + (r.koridor || '—') + ' No. ' + r.blok,
      nama: r.nama === '—' ? 'Belum berpenghuni' : r.nama,
      jml: r.jumlah ? r.jumlah + ' penghuni' : 'Tidak ada penghuni',
      phone: r.phone || '—',
      status: (ST[r.status] || ST.Kosong)[0], bg: (ST[r.status] || ST.Kosong)[1], fg: (ST[r.status] || ST.Kosong)[2],
      edit: () => openWargaForm(r),
      del: () => deleteWarga(r.id)
    }))
})
const wargaSummary = computed(() => {
  const n = wargaList.value.length
  const huni = wargaList.value.filter(w => w.status !== 'Kosong').length
  return (state.kf ? 'Koridor ' + state.kf : 'Semua koridor') + ': ' + n + ' unit · ' + huni + ' terisi · ' + (n - huni) + ' kosong'
})
const wargaEmpty = computed(() => wargaList.value.length === 0)
const wargaStats = computed(() => [
  { label: 'Total Unit', value: state.residents.length, color: '#A84503' },
  { label: 'Dihuni Pemilik', value: state.residents.filter(r => r.status === 'Pemilik').length, color: '#0A7C3A' },
  { label: 'Kontrak/Sewa', value: state.residents.filter(r => r.status === 'Kontrak').length, color: '#4D74FF' },
  { label: 'Menempatkan Barang', value: state.residents.filter(r => r.status === 'Barang').length, color: '#D99A1E' },
  { label: 'Kosong', value: state.residents.filter(r => r.status === 'Kosong').length, color: '#B8A693' }
])

const KORIDOR_OPTS = [1, 2, 3, 4, 5]

function openWargaForm(r) {
  state.wargaForm = r
    ? { id: r.id, blok: r.blok, koridor: r.koridor || 1, nama: r.nama === '—' ? '' : r.nama, jumlah: r.jumlah || 0, status: r.status, phone: r.phone === '—' ? '' : (r.phone || '') }
    : { id: null, blok: '', koridor: 1, nama: '', jumlah: 0, status: 'Pemilik', phone: '' }
  state.wargaFormOpen = true
}
function addWarga() { openWargaForm(null) }
function closeWargaForm() { state.wargaFormOpen = false }
const wargaForm = computed(() => state.wargaForm)
function setWfBlok(e) { state.wargaForm = { ...state.wargaForm, blok: e.target.value } }
function setWfNama(e) { state.wargaForm = { ...state.wargaForm, nama: e.target.value } }
function setWfJumlah(e) { state.wargaForm = { ...state.wargaForm, jumlah: e.target.value } }
function setWfPhone(e) { state.wargaForm = { ...state.wargaForm, phone: e.target.value } }
const wfKoridorOpts = computed(() => KORIDOR_OPTS.map(k => ({
  label: 'Koridor ' + k, bd: state.wargaForm.koridor === k ? '#a84503' : 'var(--bd-efe6da)',
  pick: () => { state.wargaForm = { ...state.wargaForm, koridor: k } }
})))
const wfStatusOpts = computed(() => Object.keys(ST).map(k => ({
  label: ST[k][0], bd: state.wargaForm.status === k ? '#a84503' : 'var(--bd-efe6da)',
  pick: () => { state.wargaForm = { ...state.wargaForm, status: k } }
})))
const canSaveWarga = computed(() => !!state.wargaForm.blok.trim())
const wargaFormTitle = computed(() => state.wargaForm.id ? 'Ubah Data Warga' : 'Tambah Warga')
async function saveWargaForm() {
  if (!canSaveWarga.value) { flash('Lengkapi nomor blok rumah'); return }
  const f = state.wargaForm
  const data = { blok: f.blok.trim(), koridor: Number(f.koridor) || 1, nama: f.nama.trim() || '—', jumlah: Number(f.jumlah) || 0, status: f.status, phone: f.phone.trim() || '—' }
  try {
    if (f.id) await updateDoc(doc(db, 'residents', f.id), data)
    else await addDoc(collection(db, 'residents'), data)
    state.wargaFormOpen = false
    flash(f.id ? 'Data warga diperbarui' : 'Warga baru ditambahkan')
  } catch (e) {
    flash('Gagal menyimpan data warga')
  }
}
async function deleteWarga(id) {
  try {
    await deleteDoc(doc(db, 'residents', id))
    flash('Data warga dihapus')
  } catch (e) {
    flash('Gagal menghapus data warga')
  }
}

// paguyuban
const pgIsDefault = computed(() => state.paguyuban.length === 0)
const pgSource = computed(() => pgIsDefault.value ? PG_DEFAULTS : state.paguyuban)
function pgInitials(d) {
  if (d.group === 'koridor') return 'K' + ((d.jabatan || '').match(/\d+/) || ['?'])[0]
  const nm = d.nama && d.nama !== '—' ? d.nama.replace(/^H\.\s*/, '') : d.jabatan || '?'
  return nm.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('')
}
function pgItems(group) {
  return pgSource.value.filter(d => d.group === group).sort((a, b) => (a.order || 0) - (b.order || 0)).map((d, i) => {
    const [color, tint] = group === 'inti' ? PG_COLORS[i % PG_COLORS.length] : PG_COLORS[0]
    return {
      id: d.id, ini: pgInitials(d), nama: d.nama, jabatan: d.jabatan, blok: d.blok || '', bidang: d.jabatan, color, tint,
      edit: () => openPgForm(d), del: () => deletePg(d)
    }
  })
}
const pgInti = computed(() => pgItems('inti'))
const pgKoridor = computed(() => pgItems('koridor'))
const pgBidang = computed(() => pgItems('bidang'))

function openPgForm(d, group) {
  state.pgForm = d && d.id && !String(d.id).startsWith('default-')
    ? { id: d.id, group: d.group, jabatan: d.jabatan || '', nama: d.nama === '—' ? '' : (d.nama || ''), blok: d.blok || '', order: d.order || 0 }
    : { id: null, group: d ? d.group : (group || 'inti'), jabatan: d ? d.jabatan : '', nama: '', blok: '', order: d ? d.order : 0 }
  state.pgFormOpen = true
}
function addPg(group) { openPgForm(null, group) }
function closePgForm() { state.pgFormOpen = false }
const pgForm = computed(() => state.pgForm)
function setPgField(key, e) { state.pgForm = { ...state.pgForm, [key]: e.target.value } }
const setPgJabatan = e => setPgField('jabatan', e)
const setPgNama = e => setPgField('nama', e)
const setPgBlok = e => setPgField('blok', e)
const pgGroupOpts = computed(() => Object.keys(PG_GROUPS).map(k => ({
  label: PG_GROUPS[k], bd: state.pgForm.group === k ? '#a84503' : 'var(--bd-efe6da)',
  pick: () => { state.pgForm = { ...state.pgForm, group: k } }
})))
const pgShowBlok = computed(() => true)
const canSavePg = computed(() => !!state.pgForm.jabatan.trim())
const pgFormTitle = computed(() => state.pgForm.id ? 'Ubah Pengurus' : 'Tambah Pengurus')
async function savePgForm() {
  if (!canSavePg.value) { flash('Lengkapi jabatan'); return }
  const f = state.pgForm
  const order = f.id ? f.order : Math.max(-1, ...state.paguyuban.map(d => d.order || 0)) + 1
  const data = { group: f.group, jabatan: f.jabatan.trim(), nama: f.nama.trim() || '—', blok: f.blok.trim(), order }
  try {
    if (f.id) await updateDoc(doc(db, 'paguyuban', f.id), data)
    else await addDoc(collection(db, 'paguyuban'), data)
    state.pgFormOpen = false
    flash(f.id ? 'Data pengurus diperbarui' : 'Pengurus ditambahkan')
  } catch (e) {
    flash('Gagal menyimpan data pengurus')
  }
}
async function deletePg(d) {
  if (typeof window !== 'undefined' && !window.confirm('Hapus ' + (d.jabatan || 'data ini') + '?')) return
  try {
    await deleteDoc(doc(db, 'paguyuban', d.id))
    flash('Data pengurus dihapus')
  } catch (e) {
    flash('Gagal menghapus data pengurus')
  }
}
async function seedPg() {
  try {
    await Promise.all(PG_DEFAULTS.map(({ id, ...d }) => addDoc(collection(db, 'paguyuban'), d)))
    flash('Data awal paguyuban dimuat')
  } catch (e) {
    flash('Gagal memuat data awal')
  }
}

// kegiatan
const events = computed(() => content.eventsUpcoming.value.map(e => {
  const j = !!state.joined[e.id]
  return {
    ...e,
    btnLabel: isPublic.value ? 'Masuk untuk ikut' : j ? 'Terdaftar ✓' : 'Ikut Kegiatan',
    btnBg: j ? '#DDF1E4' : '#fff', btnFg: j ? '#0A5C2C' : '#2A1D14', btnBd: j ? '#DDF1E4' : '#EFE6DA',
    join: () => {
      if (isPublic.value) { requireLogin('kegiatan'); return }
      state.joined = { ...state.joined, [e.id]: !j }
      if (!j) flash('Anda terdaftar di ' + e.title)
    }
  }
}))
const upcomingTop = computed(() => events.value.slice(0, 3))
const pastEvents = computed(() => content.eventsPast.value.map(e => ({ id: e.id, title: e.title, date: e.dateLabel })))

// piket
const shiftIdx = computed(() => { const h = new Date().getHours(); return h >= 6 && h < 18 ? 0 : 1 })
const todayIdx = computed(() => (new Date().getDay() + 6) % 7)
const piketEditor = computed(() => ({ range: state.piketRange, rows: state.piketRows }))
const securityGuards = computed(() => state.piketGuards)
function setPiketRange(event) { state.piketRange = event.target.value }
async function savePiketSchedule() {
  if (!state.piketRange.trim()) { flash('Isi rentang tanggal jadwal'); return }
  state.piketSaving = true
  try {
    await setDoc(doc(db, 'piket', 'current'), {
      range: state.piketRange.trim(),
      rows: state.piketRows.map(row => ({
        day: row.day,
        shifts: row.shifts.map(name => name.trim())
      }))
    }, { merge: true })
    flash('Jadwal piket diperbarui')
  } catch (e) {
    flash('Gagal menyimpan jadwal piket')
  } finally {
    state.piketSaving = false
  }
}
async function savePiketGuard(id, name, phone) {
  const cleanName = name.trim()
  if (!cleanName) { flash('Isi nama satpam'); return false }
  if (state.piketGuards.some(guard => guard.id !== id && guard.name.toLowerCase() === cleanName.toLowerCase())) {
    flash('Nama satpam sudah ada')
    return false
  }

  const guards = [...state.piketGuards]
  const existingIndex = guards.findIndex(guard => guard.id === id)
  const guardId = id || `guard-${Date.now()}`
  const oldName = existingIndex >= 0 ? guards[existingIndex].name : ''
  const updatedGuard = { id: guardId, name: cleanName, phone: phone.trim() }
  if (existingIndex >= 0) guards[existingIndex] = updatedGuard
  else guards.push(updatedGuard)

  const rows = oldName && oldName !== cleanName
    ? state.piketRows.map(row => ({
      ...row,
      shifts: row.shifts.map(shift => shift.split(' & ').map(person => person === oldName ? cleanName : person).join(' & '))
    }))
    : state.piketRows

  try {
    await setDoc(doc(db, 'piket', 'current'), {
      guards,
      ...(rows !== state.piketRows ? { rows: rows.map(row => ({ day: row.day, shifts: row.shifts })) } : {})
    }, { merge: true })
    state.piketGuards = guards
    if (rows !== state.piketRows) state.piketRows = rows
    flash(existingIndex >= 0 ? 'Data satpam diperbarui' : 'Satpam ditambahkan')
    return true
  } catch (e) {
    flash('Gagal menyimpan data satpam')
    return false
  }
}
async function deletePiketGuard(id) {
  const guard = state.piketGuards.find(item => item.id === id)
  if (!guard) return
  const guards = state.piketGuards.filter(item => item.id !== id)
  const rows = state.piketRows.map(row => ({
    ...row,
    shifts: row.shifts.map(shift => {
      const remaining = shift.split(' & ').filter(person => person !== guard.name)
      return remaining.length ? remaining.join(' & ') : '—'
    })
  }))

  try {
    await setDoc(doc(db, 'piket', 'current'), {
      guards,
      rows: rows.map(row => ({ day: row.day, shifts: row.shifts }))
    }, { merge: true })
    state.piketGuards = guards
    state.piketRows = rows
    flash('Data satpam dihapus')
  } catch (e) {
    flash('Gagal menghapus data satpam')
  }
}
function piketPhoneDigits(phone) {
  const digits = phone.replace(/\D/g, '')
  if (!digits) return ''
  const international = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('8') ? `62${digits}` : digits
  return international.length >= 8 && international.length <= 15 ? international : ''
}
const piketCells = computed(() => {
  const cells = []
  PIKET_DAYS.forEach((d, i) => {
    const t = i === todayIdx.value
    cells.push({ text: d + (t ? ' · Hari ini' : ''), bg: t ? 'var(--bg-ddf1e4)' : 'transparent', fg: t ? 'var(--fg-0a5c2c)' : 'var(--fg-2a1d14)', w: 700 })
    for (let k = 0; k < SHIFTS.length; k++) cells.push({ text: state.piketRows[i]?.shifts[k] || '—', bg: t ? 'var(--bg-eef8f1)' : 'transparent', fg: 'var(--fg-2a1d14)', w: t && k === shiftIdx.value ? 800 : 500 })
  })
  return cells
})
const onDuty = computed(() => ({ names: state.piketRows[todayIdx.value]?.shifts[shiftIdx.value] || '—', shift: SHIFTS[shiftIdx.value].name }))

const todayShifts = computed(() => SHIFTS.map((s, i) => ({ ...s, names: state.piketRows[todayIdx.value]?.shifts[i] || '—', now: i === shiftIdx.value })))

// announcements
async function saveHeroImages(images) {
  await setDoc(doc(db, 'siteContent', 'homepage'), {
    heroImages: images,
    // field lama dikosongkan agar foto tidak tersimpan dua kali (batas dokumen 1 MB)
    heroImageUrl: '',
    heroImagePath: '',
    updatedAt: Date.now(),
    updatedBy: auth.currentUser.uid
  }, { merge: true })
  state.heroImages = images
}

// Foto disimpan sebagai data URL di Firestore (tanpa Firebase Storage). 5 foto harus muat dalam 1 dokumen (1 MB),
// jadi tiap foto dikecilkan sampai maksimal HERO_MAX_CHARS.
const HERO_MAX_CHARS = 180000
async function shrinkImage(file) {
  const bmp = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  for (let width = Math.min(1200, bmp.width); width >= 400; width = Math.round(width * 0.85)) {
    canvas.width = width
    canvas.height = Math.round(bmp.height * width / bmp.width)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    for (const q of [0.82, 0.7, 0.6]) {
      const url = canvas.toDataURL('image/jpeg', q)
      if (url.length <= HERO_MAX_CHARS) return url
    }
  }
  throw new Error('Foto terlalu besar')
}

async function uploadHeroImage(file) {
  if (!file || !auth.currentUser || !isAdmin.value) {
    flash('Masuk sebagai pengurus untuk menambah foto')
    return
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    flash('Pilih foto JPG, PNG, atau WebP')
    return
  }
  if (file.size >= 5 * 1024 * 1024) {
    flash('Ukuran foto harus di bawah 5 MB')
    return
  }
  if (state.heroImages.length >= MAX_HERO_IMAGES) {
    flash(`Maksimal ${MAX_HERO_IMAGES} foto carousel`)
    return
  }
  if (state.heroImageUploading) return

  state.heroImageUploading = true
  try {
    const url = await shrinkImage(file)
    await saveHeroImages([...state.heroImages, { url, path: 'firestore/' + Date.now() }])
    flash('Foto carousel ditambahkan')
  } catch (error) {
    flash('Gagal mengunggah foto carousel')
  } finally {
    state.heroImageUploading = false
  }
}

async function removeHeroImage(path) {
  if (!auth.currentUser || !isAdmin.value || state.heroImageUploading) return
  const target = state.heroImages.find(img => img.path === path)
  if (!target) return
  state.heroImageUploading = true
  try {
    await saveHeroImages(state.heroImages.filter(img => img !== target))
    if (target.path?.startsWith('site-content/')) await deleteObject(storageRef(storage, target.path)).catch(() => {})
    flash('Foto carousel dihapus')
  } catch (error) {
    flash('Gagal menghapus foto carousel')
  } finally {
    state.heroImageUploading = false
  }
}

function annView(a) {
  return {
    ...a,
    wargaOnly: a.aud === 'warga',
    audLabel: a.aud === 'warga' ? 'KHUSUS WARGA' : 'PUBLIK',
    audBg: a.aud === 'warga' ? '#F7EFE5' : '#E4EAFF',
    audFg: a.aud === 'warga' ? '#A84503' : '#22357A',
    del: () => { state.announcements = state.announcements.filter(x => x.id !== a.id); flash('Pengumuman dihapus') }
  }
}
const publicAnnouncements = computed(() => state.announcements.filter(a => a.aud === 'publik').map(annView))
const wargaAnnouncements = computed(() => state.announcements.map(annView))
const admAnnouncements = computed(() => state.announcements.map(annView))

// keluhan (warga)
function cView(c) {
  const [bg, fg] = CS[c.status] || CS.Diterima
  const mine = !!c.reporterUid && c.reporterUid === auth.currentUser?.uid
  const manage = hasPerm('adm_keluhan')
  const d = new Date(c.createdAt || Date.now())
  // warga hanya bisa mengubah/menghapus laporannya sendiri selama belum diproses
  return { ...c, bg, fg, mine, no: 'K-' + c.id.slice(0, 5).toUpperCase(), date: d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3), canEdit: manage || (mine && c.status === 'Diterima') }
}
const canSubmit = computed(() => !!(state.form.desc.trim() && state.form.lokasi.trim()))
const complaintCats = computed(() => ['Keamanan', 'Kebersihan', 'Fasilitas', 'Lingkungan', 'Lainnya'].map(l => ({ label: l, ...chip(state.form.cat === l), pick: () => { state.form = { ...state.form, cat: l } } })))
const form = computed(() => state.form)
function setLokasi(e) { state.form = { ...state.form, lokasi: e.target.value } }
function setDesc(e) { state.form = { ...state.form, desc: e.target.value } }
const submitBg = computed(() => canSubmit.value ? '#A84503' : '#D9C7B2')
async function submitComplaint() {
  if (!canSubmit.value) { flash('Lengkapi lokasi dan deskripsi'); return }
  const { cat, lokasi, desc } = state.form
  state.form = { cat, lokasi: '', desc: '' }
  try {
    await addDoc(collection(db, 'complaints'), { cat, lokasi: lokasi.trim(), desc: desc.trim(), status: 'Diterima', reporter: user.value.name, reporterUid: auth.currentUser.uid, createdAt: Date.now() })
    flash('Laporan terkirim')
  } catch (e) {
    state.form = { cat, lokasi, desc }
    flash('Gagal mengirim laporan')
  }
}
async function saveComplaint(id, data) {
  if (!data.lokasi.trim() || !data.desc.trim()) { flash('Lengkapi lokasi dan deskripsi'); return false }
  const patch = { cat: data.cat, lokasi: data.lokasi.trim(), desc: data.desc.trim() }
  if (hasPerm('adm_keluhan')) patch.status = data.status
  try { await updateDoc(doc(db, 'complaints', id), patch); flash('Laporan diperbarui'); return true }
  catch (e) { flash('Gagal menyimpan laporan'); return false }
}
async function removeComplaint(id) {
  if (!window.confirm('Hapus laporan ini?')) return
  try { await deleteDoc(doc(db, 'complaints', id)); flash('Laporan dihapus') }
  catch (e) { flash('Gagal menghapus laporan') }
}
let unsubscribeComplaints = null
// pengurus ber-hak 'adm_keluhan' melihat semua laporan; selain itu hanya laporan milik sendiri
watch(() => {
  if (state.role !== 'warga' && state.role !== 'pengurus') return ''
  return hasPerm('adm_keluhan') ? 'all' : 'own:' + (auth.currentUser?.uid || '')
}, scope => {
  if (unsubscribeComplaints) { unsubscribeComplaints(); unsubscribeComplaints = null }
  state.complaints = []
  if (!scope || scope === 'own:') return
  const base = collection(db, 'complaints')
  const q = scope === 'all' ? base : query(base, where('reporterUid', '==', scope.slice(4)))
  unsubscribeComplaints = onSnapshot(q, snap => {
    state.complaints = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  }, () => flash('Gagal memuat keluhan'))
}, { immediate: true })
const myComplaints = computed(() => state.complaints.map(cView).filter(c => c.mine))

// surat
const letters = computed(() => LETTERS.map(([t, m]) => ({ title: t, meta: m, dl: () => flash('Mengunduh ' + t + '…') })))

// aset
const asetFilters = computed(() => ['Semua', 'Gedung', 'Fasilitas', 'Peralatan'].map(l => ({ label: l, ...chip(state.af === l), pick: () => { state.af = l } })))
const asetList = computed(() => content.assetsList.value.filter(a => state.af === 'Semua' || a.kategori === state.af).map(a => ({ ...a, bg: a.kondisi === 'Baik' ? 'var(--bg-ddf1e4)' : 'var(--bg-feebdd)', fg: a.kondisi === 'Baik' ? 'var(--fg-0a5c2c)' : 'var(--fg-b4460f)' })))

// sosial
const sosialFilters = computed(() => ['Semua', 'Tukang', 'Sekolah', 'Kesehatan', 'Kuliner'].map(l => ({ label: l, ...chip(state.sf === l), pick: () => { state.sf = l } })))
const sosialList = computed(() => content.socialList.value.filter(x => state.sf === 'Semua' || x.cat === state.sf).map(x => ({
  cat: x.cat, nama: x.nama, desc: x.desc, rating: x.rating, rec: x.rec, contactIcon: isPublic.value ? 'lock' : 'chat',
  contact: () => { if (isPublic.value) requireLogin('sosial'); else if (typeof window !== 'undefined') window.open('https://wa.me/6281200000000', '_blank') }
})))

// admin: dashboard
// kartu depan dashboard pengurus: data nyata dari koleksi `ipl` (bulan berjalan, semua koridor)
const admIpl = computed(() => {
  const list = state.residents.filter(r => iplRate(r.status) > 0 && !iplIsFree(r.id, IPL_NOW_YEAR, IPL_NOW_MONTH))
  const paid = list.filter(r => iplPaidOf(r.id, IPL_NOW_YEAR).includes(IPL_NOW_MONTH))
  const target = list.reduce((a, r) => a + iplRate(r.status), 0)
  const collected = paid.reduce((a, r) => a + iplCollectedOf(r, IPL_NOW_YEAR, IPL_NOW_MONTH), 0)
  const pct = target ? Math.round(collected / target * 100) : 0
  return { period: MONTHS[IPL_NOW_MONTH] + ' ' + IPL_NOW_YEAR, collectedFmt: rp(collected), targetFmt: rp(target), pct, pctCss: pct + '%', paidUnits: paid.length, totalUnits: list.length }
})
const admStats = computed(() => [
  { label: 'Menunggu verifikasi', value: pendingCount.value, icon: 'pending_actions', color: '#8A5A00', tint: '#FFF3D6', go: () => go('adm_ipl') },
  { label: 'Keluhan terbuka', value: openComplaints.value, icon: 'support_agent', color: '#C2410C', tint: '#FDE9DC', go: () => go('adm_keluhan') },
  { label: 'Unit dihuni', value: state.residents.filter(r => r.status && r.status !== 'Kosong').length + ' / ' + state.residents.length, icon: 'home', color: '#0A7C3A', tint: '#DDF1E4', go: () => go('adm_warga') }
])
function unitView(u) {
  const v = US[u.status]
  const act = u.status === 'Menunggu' ? ['Verifikasi', '#0A7C3A', '#fff', '#0A7C3A', () => { setUnit(u.unit, 'Lunas'); flash('Pembayaran ' + u.unit + ' diverifikasi') }]
    : u.status === 'Belum' ? ['Ingatkan', '#fff', '#2A1D14', '#EFE6DA', () => flash('Pengingat dikirim ke ' + u.nama)]
      : null
  return { ...u, status: v[0], bg: v[1], fg: v[2], note: v[3], bulan: 'Okt 2026', hasAct: !!act, actLabel: act ? act[0] : '', actBg: act ? act[1] : '', actFg: act ? act[2] : '', actBd: act ? act[3] : '', act: act ? act[4] : null }
}
function setUnit(unit, st) { state.units = { ...state.units, [unit]: st } }
const pendingUnits = computed(() => UNITS.value.filter(u => u.status === 'Menunggu').map(unitView))
const noPending = computed(() => pendingCount.value === 0)
const admComplaintsTop = computed(() => state.complaints.filter(c => c.status !== 'Selesai').slice(0, 3).map(cView))
function goAdmIpl() { go('adm_ipl') }
function goAdmKeluhan() { go('adm_keluhan') }
function goAdmInfo() { go('adm_info') }
function exportReport() { flash('Mengunduh laporan keuangan Oktober 2026…') }

// admin: ipl
const unitFilters = computed(() => Object.keys(UNIT_FILTER_MAP).map(l => ({ label: l, ...chip(state.uf === l), pick: () => { state.uf = l } })))
const unitList = computed(() => UNITS.value.filter(u => !UNIT_FILTER_MAP[state.uf] || u.status === UNIT_FILTER_MAP[state.uf]).map(unitView))
const unitCount = computed(() => unitList.value.length)
function remindAll() { flash('Pengingat dikirim ke ' + UNITS.value.filter(u => u.status === 'Belum').length + ' unit') }

// admin: keluhan
const cFilters = computed(() => ['Semua', 'Diterima', 'Diproses', 'Selesai'].map(l => ({ label: l, ...chip(state.cf === l), pick: () => { state.cf = l } })))
async function setCStatus(id, st) {
  try { await updateDoc(doc(db, 'complaints', id), { status: st }); flash('Status → ' + st) }
  catch (e) { flash('Gagal mengubah status') }
}
const admComplaints = computed(() => state.complaints.filter(c => state.cf === 'Semua' || c.status === state.cf).map(c => {
  const next = !hasPerm('adm_keluhan') ? null : c.status === 'Diterima' ? ['Mulai Proses', 'Diproses', '#3554D1'] : c.status === 'Diproses' ? ['Tandai Selesai', 'Selesai', '#0A7C3A'] : null
  return { ...cView(c), hasAct: !!next, actLabel: next ? next[0] : '', actBg: next ? next[2] : '', act: () => { if (next) setCStatus(c.id, next[1]) } }
}))

// admin: pengumuman
const ann = computed(() => state.ann)
function setAnnTitle(e) { state.ann = { ...state.ann, title: e.target.value } }
function setAnnBody(e) { state.ann = { ...state.ann, body: e.target.value } }
const audOpts = computed(() => [['publik', 'Publik', 'public', 'Tampil di beranda umum'], ['warga', 'Khusus Warga', 'lock', 'Hanya setelah masuk']].map(([k, l, i, sub]) => ({ label: l, icon: i, sub, bd: state.ann.aud === k ? '#a84503' : 'var(--bd-efe6da)', pick: () => { state.ann = { ...state.ann, aud: k } } })))
const canAnn = computed(() => !!(state.ann.title.trim() && state.ann.body.trim()))
const annBtnBg = computed(() => canAnn.value ? '#A84503' : '#D9C7B2')
function publishAnn() {
  if (!canAnn.value) { flash('Lengkapi judul dan isi'); return }
  state.announcements = [{ id: Date.now(), date: '5 Okt 2026', aud: state.ann.aud, title: state.ann.title, body: state.ann.body }, ...state.announcements]
  state.ann = { title: '', body: '', aud: state.ann.aud }
  flash('Pengumuman diterbitkan')
}

// profil
const profileEmail = computed(() => auth.currentUser ? auth.currentUser.email : '')
function resetProfileForm() {
  const p = state.profile || {}
  state.profileForm = { name: p.name || user.value.name, phone: p.phone || '', unit: p.unit || '', jabatan: p.jabatan || '' }
}
function setProfileField(k) { return e => { state.profileForm = { ...state.profileForm, [k]: e.target.value } } }
const canSaveProfile = computed(() => !!state.profileForm.name.trim() && !state.profileSaving)
async function saveProfile() {
  const f = state.profileForm
  if (!f.name.trim()) { flash('Nama wajib diisi'); return }
  const u = auth.currentUser
  if (!u) return
  const data = { name: f.name.trim(), phone: f.phone.trim(), unit: f.unit.trim(), email: u.email || '' }
  if (isAdmin.value) data.jabatan = f.jabatan.trim()
  state.profileSaving = true
  try {
    const ref = doc(db, 'users', u.uid)
    if (state.profile) await updateDoc(ref, data)
    else await setDoc(ref, { ...data, role: 'pending' })
    state.profile = { ...(state.profile || { role: 'warga' }), ...data }
    flash('Profil diperbarui')
  } catch (e) {
    flash('Gagal menyimpan profil')
  } finally {
    state.profileSaving = false
  }
}

// misc
// CCTV: dokumen `cctv/current` → { cameras: [{ id, name, url }] }, url = link embed (iframe) dari Bardi
let unsubscribeCctv = null
function cctvStart() {
  if (unsubscribeCctv) return
  unsubscribeCctv = onSnapshot(doc(db, 'cctv', 'current'), snap => {
    state.cctv = snap.exists() && Array.isArray(snap.data().cameras) ? snap.data().cameras : []
    state.cctvLoaded = true
  }, () => { state.cctv = []; state.cctvLoaded = true; flash('Tidak punya akses ke data CCTV') })
}
function cctvStop() { if (unsubscribeCctv) { unsubscribeCctv(); unsubscribeCctv = null } }
const cctvList = computed(() => state.cctv.map(c => ({ ...c, edit: () => { state.cctvForm = { id: c.id, name: c.name, url: c.url } }, del: () => cctvDelete(c.id) })))
const cctvForm = computed(() => state.cctvForm)
function setCctvField(k) { return e => { state.cctvForm = { ...state.cctvForm, [k]: e.target.value } } }
function cctvFormNew() { state.cctvForm = { id: null, name: '', url: '' } }
function cctvFormClose() { state.cctvForm = null }
async function cctvPersist(cameras, msg) {
  try {
    await setDoc(doc(db, 'cctv', 'current'), { cameras, updatedAt: Date.now() })
    flash(msg)
    return true
  } catch (e) {
    flash('Gagal menyimpan data CCTV')
    return false
  }
}
async function cctvSave() {
  const f = state.cctvForm
  const name = f.name.trim(), url = f.url.trim()
  if (!name) { flash('Isi nama kamera'); return }
  if (!/^https:\/\//i.test(url)) { flash('URL harus diawali https://'); return }
  const item = { id: f.id || String(Date.now()), name, url }
  const cameras = f.id ? state.cctv.map(c => c.id === f.id ? item : c) : [...state.cctv, item]
  if (await cctvPersist(cameras, f.id ? 'Kamera diperbarui' : 'Kamera ditambahkan')) state.cctvForm = null
}
function cctvDelete(id) {
  if (!window.confirm('Hapus kamera ini?')) return
  cctvPersist(state.cctv.filter(c => c.id !== id), 'Kamera dihapus')
}
const showLogin = computed(() => state.screen === 'login')
const showApp = computed(() => state.screen !== 'login')
// ───────────────────────── Kelola IPL (pengurus) ─────────────────────────
// Tarif per bulan menurut status rumah. Pembayaran disimpan di koleksi `ipl`,
// 1 dokumen per unit per tahun (id `${tahun}_${unitId}`): { unitId, year, paid: [indeks bulan lunas] }
const IPL_RATE = { Pemilik: 75000, Kontrak: 75000, Barang: 45000, Kosong: 0 }
const NOW = new Date()
const IPL_NOW_YEAR = NOW.getFullYear(), IPL_NOW_MONTH = NOW.getMonth()
// selalu mulai 2023 agar data lama tidak hilang dari laporan; minimal s.d. 2029
const iplYears = Array.from({ length: Math.max(IPL_NOW_YEAR + 2, 2029) - 2023 + 1 }, (_, i) => 2023 + i)
const iplRate = st => IPL_RATE[st] || 0
const iplKey = (year, id) => year + '_' + id
const iplPaidOf = (id, year) => state.ipl[iplKey(year, id)] || []
// nominal yang benar-benar dibayar pada bulan tsb (custom jika ada, jika tidak tarif standar)
const iplAmountOf = (id, year, m, rate) => { const a = (state.iplAmt[iplKey(year, id)] || {})[m]; return Number.isFinite(a) ? a : rate }
const iplCollectedOf = (r, year, m) => iplPaidOf(r.id, year).includes(m) ? iplAmountOf(r.id, year, m, iplRate(r.status)) : 0
// bulan bebas IPL = lunas dengan nominal 0; tidak dihitung dalam target
const iplIsFree = (id, year, m) => iplPaidOf(id, year).includes(m) && iplAmountOf(id, year, m) === 0
// periode kas: bulan saat pembayaran diinput (basis kas). Tanpa data paidAt (data lama) → jatuh ke bulan tagihannya.
const iplCashPeriodOf = (id, year, m) => { const pa = (state.iplPaidAt[iplKey(year, id)] || {})[m]; return pa && Number.isFinite(pa.y) && Number.isFinite(pa.m) ? pa : { y: year, m } }
let unsubscribeIpl = null
function iplStart() {
  if (unsubscribeIpl) return
  unsubscribeIpl = onSnapshot(collection(db, 'ipl'), snap => {
    const m = {}, a = {}, pa = {}
    snap.docs.forEach(d => { const x = d.data(); const k = iplKey(x.year, x.unitId); m[k] = x.paid || []; a[k] = Object.fromEntries(Object.entries(x.amounts || {}).map(([i, v]) => [Number(i), Number(v)])); pa[k] = Object.fromEntries(Object.entries(x.paidAt || {}).map(([i, v]) => [Number(i), { y: Number(v.y), m: Number(v.m) }])) })
    state.ipl = m; state.iplAmt = a; state.iplPaidAt = pa; state.iplLoaded = true
  }, () => flash('Tidak punya akses ke data IPL'))
}
function iplStop() { if (unsubscribeIpl) { unsubscribeIpl(); unsubscribeIpl = null } }
const iplPeriodLabel = computed(() => MONTHS[state.iplPM] + ' ' + state.iplPY)
const iplMonthOpts = MONTHS.map((label, i) => ({ i, label }))
const iplIsNow = computed(() => state.iplPM === IPL_NOW_MONTH && state.iplPY === IPL_NOW_YEAR)
// tahun berjalan dipilih → bulan ikut bulan sekarang (dibaca saat diklik, bukan saat aplikasi dibuka)
const monthFor = (y, m) => { const d = new Date(); return y === d.getFullYear() ? d.getMonth() : m }
function setIplPM(e) { state.iplPM = Number(e.target.value) }
function setIplPY(e) { state.iplPY = Number(e.target.value); state.iplPM = monthFor(state.iplPY, state.iplPM) }
function iplToNow() { state.iplPM = IPL_NOW_MONTH; state.iplPY = IPL_NOW_YEAR }
function setIplQ(e) { state.iplQ = e.target.value; state.iplPage = 1 }
const iplStatusFilters = computed(() => ['Semua', 'Belum Bayar', 'Lunas'].map(l => ({ label: l, ...chip(state.iplS === l), pick: () => { state.iplS = l; state.iplPage = 1 } })))
const iplKoridorFilters = computed(() => [0, 1, 2, 3, 4, 5].map(k => ({ label: k ? 'Koridor ' + k : 'Semua', ...chip(state.iplK === k), pick: () => { state.iplK = k; state.iplPage = 1 } })))
const iplBase = computed(() => state.residents.filter(r => !state.iplK || Number(r.koridor) === state.iplK))
const iplBillable = computed(() => iplBase.value.filter(r => iplRate(r.status) > 0))
// status pada periode (bulan & tahun) yang dipilih dipakai untuk ringkasan & filter daftar
const isPaidNow = r => iplPaidOf(r.id, state.iplPY).includes(state.iplPM)
const iplSummary = computed(() => {
  const list = iplBillable.value
  const py = state.iplPY, pm = state.iplPM
  let target = 0, collected = 0, paid = 0, cashIn = 0, exempt = 0
  for (const r of list) {
    const rate = iplRate(r.status)
    if (iplIsFree(r.id, py, pm)) exempt++
    else {
      target += rate
      if (isPaidNow(r)) { paid++; collected += iplAmountOf(r.id, py, pm, rate) }
    }
    // kas masuk: semua pembayaran (lintas tahun & bulan tagihan) yang diinput pada periode terpilih
    for (const year of iplYears) {
      const months = iplPaidOf(r.id, year)
      for (const mm of months) { const cp = iplCashPeriodOf(r.id, year, mm); if (cp.y === py && cp.m === pm) cashIn += iplAmountOf(r.id, year, mm, rate) }
    }
  }
  return {
    targetFmt: rp(target), collectedFmt: rp(collected), outstandingFmt: rp(target - collected),
    pct: target ? Math.round(collected / target * 100) : 0,
    paid, unpaid: list.length - exempt - paid, total: list.length - exempt, exempt, free: iplBase.value.length - list.length,
    cashIn, cashInFmt: rp(cashIn)
  }
})
const iplList = computed(() => {
  const q = state.iplQ.trim().toLowerCase()
  return iplBillable.value
    .filter(r => (!q || (r.blok + ' ' + r.nama).toLowerCase().includes(q)) && (state.iplS === 'Semua' || (state.iplS === 'Lunas') === isPaidNow(r)))
    .sort((a, b) => (Number(a.koridor) - Number(b.koridor)) || String(a.blok).localeCompare(String(b.blok), 'id', { numeric: true }))
    .map(r => {
      const paid = isPaidNow(r)
      return {
        id: r.id, blok: r.blok || '—', unit: 'Koridor ' + r.koridor + ' No. ' + r.blok,
        nama: r.nama === '—' ? 'Belum diketahui' : r.nama,
        statusRumah: (ST[r.status] || ST.Kosong)[0], rateFmt: rp(iplRate(r.status)),
        note: 'Terbayar ' + iplPaidOf(r.id, state.iplPY).length + ' bulan di ' + state.iplPY,
        status: paid ? 'Lunas' : 'Belum Bayar', bg: paid ? 'var(--bg-ddf1e4)' : 'var(--bg-fde9dc)', fg: paid ? 'var(--fg-0a5c2c)' : 'var(--fg-9a3412)',
        open: () => iplOpen(r)
      }
    })
})

const IPL_PAGE_SIZE = 20
const iplPager = computed(() => {
  const total = iplList.value.length
  const pages = Math.max(1, Math.ceil(total / IPL_PAGE_SIZE))
  const page = Math.min(Math.max(1, state.iplPage), pages)
  const from = (page - 1) * IPL_PAGE_SIZE
  const nums = []
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i)
  const items = []
  nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) items.push({ gap: true, key: 'g' + n }); items.push({ n, key: n, on: n === page, go: () => { state.iplPage = n } }) })
  return {
    rows: iplList.value.slice(from, from + IPL_PAGE_SIZE), show: pages > 1, items,
    info: total ? (from + 1) + '–' + Math.min(total, from + IPL_PAGE_SIZE) + ' dari ' + total + ' unit' : '',
    prevOff: page <= 1, nextOff: page >= pages,
    prev: () => { state.iplPage = page - 1 }, next: () => { state.iplPage = page + 1 }
  }
})

// ── export laporan: pilih cakupan (bulan / kuartal / rentang / tahun) lalu format (Excel / PDF / Infografis) ──
const IPL_MAX_PERIODS = 36
function iplExportShow() {
  const y = state.iplPY
  state.iplExp = { open: true, kind: 'month', busy: false, q: Math.floor(state.iplPM / 3) + 1, from: { m: 0, y }, to: { m: state.iplPM, y } }
}
function iplExportClose() { state.iplExp = { ...state.iplExp, open: false } }
const iplExportOpen = computed(() => state.iplExp.open)
const pad = n => String(n).padStart(2, '0')
// ubah pilihan pengurus menjadi daftar periode [{ y, m }] + label
function iplExportPeriods() {
  const e = state.iplExp, y = state.iplPY
  let periods
  if (e.kind === 'month') periods = [{ y, m: state.iplPM }]
  else if (e.kind === 'quarter') periods = [0, 1, 2].map(i => ({ y, m: (e.q - 1) * 3 + i }))
  else if (e.kind === 'year') periods = MONTHS.map((_, m) => ({ y, m }))
  else {
    periods = []
    for (let yy = e.from.y, mm = e.from.m; yy < e.to.y || (yy === e.to.y && mm <= e.to.m); mm++) {
      if (mm > 11) { mm = 0; yy++ }
      if (yy > e.to.y || (yy === e.to.y && mm > e.to.m)) break
      periods.push({ y: yy, m: mm })
      if (periods.length > IPL_MAX_PERIODS) break
    }
  }
  const f = periods[0], l = periods[periods.length - 1]
  const label = !f ? '' : e.kind === 'month' ? MONTHS[f.m] + ' ' + f.y
    : e.kind === 'quarter' ? 'Kuartal ' + e.q + ' ' + y + ' (' + MONTHS[f.m] + ' – ' + MONTHS[l.m] + ')'
    : e.kind === 'year' ? 'Tahun ' + y
    : MONTHS[f.m] + ' ' + f.y + ' – ' + MONTHS[l.m] + ' ' + l.y + ' (' + periods.length + ' bulan)'
  return { periods, label }
}
const iplExportView = computed(() => {
  const e = state.iplExp, { periods, label } = iplExportPeriods()
  const bad = e.kind === 'range' && (!periods.length ? 'Bulan "sampai" harus sama atau setelah "dari"' : periods.length > IPL_MAX_PERIODS ? 'Maksimal ' + IPL_MAX_PERIODS + ' bulan' : '')
  const kinds = [['month', 'Per Bulan', MONTHS[state.iplPM] + ' ' + state.iplPY], ['quarter', 'Per Kuartal', 'Q1–Q4 ' + state.iplPY], ['range', 'Rentang Bulan', 'Dari – sampai'], ['year', 'Per Tahun', 'Tahun ' + state.iplPY]]
  const setRange = (key, field) => ev => { state.iplExp = { ...state.iplExp, [key]: { ...state.iplExp[key], [field]: Number(ev.target.value) } } }
  return {
    busy: e.busy, kind: e.kind, label, error: bad, ready: !bad && periods.length > 0,
    scope: state.iplK ? 'Koridor ' + state.iplK : 'Semua koridor',
    kinds: kinds.map(([k, l, sub]) => ({ label: l, sub, on: e.kind === k, pick: () => { state.iplExp = { ...state.iplExp, kind: k } } })),
    quarters: [1, 2, 3, 4].map(q => ({ label: 'Q' + q, sub: MONTHS[(q - 1) * 3].slice(0, 3) + '–' + MONTHS[q * 3 - 1].slice(0, 3), on: e.q === q, pick: () => { state.iplExp = { ...state.iplExp, q } } })),
    from: e.from, to: e.to, setFromM: setRange('from', 'm'), setFromY: setRange('from', 'y'), setToM: setRange('to', 'm'), setToY: ev => { const y = Number(ev.target.value); state.iplExp = { ...state.iplExp, to: { y, m: monthFor(y, state.iplExp.to.m) } } },
    formats: [
      { icon: 'table_view', label: 'Excel', sub: '.xlsx, rapi dengan warna & format Rupiah', go: () => iplRunExport('excel') },
      { icon: 'picture_as_pdf', label: 'PDF', sub: 'Tabel resmi siap cetak', go: () => iplRunExport('pdf') },
      { icon: 'insert_chart', label: 'Infografis', sub: 'Visual: grafik per koridor & tren bulanan', go: () => iplRunExport('info') }
    ]
  }
})
async function iplRunExport(format) {
  const { periods, label } = iplExportPeriods()
  if (!periods.length || periods.length > IPL_MAX_PERIODS) return
  const units = [...iplBillable.value].map(r => ({ id: r.id, koridor: Number(r.koridor), blok: r.blok, nama: r.nama, statusLabel: (ST[r.status] || ST.Kosong)[0], rate: iplRate(r.status) }))
    .sort((a, b) => (a.koridor - b.koridor) || String(a.blok).localeCompare(String(b.blok), 'id', { numeric: true }))
  if (!units.length) { flash('Tidak ada data untuk diexport'); return }
  state.iplExp = { ...state.iplExp, busy: true }
  try {
    const rep = buildReport({ periods, label, units, paidOf: iplPaidOf, amountOf: (id, y, m, rate) => iplAmountOf(id, y, m, rate), scope: state.iplK ? 'Koridor ' + state.iplK : 'Semua koridor', months: MONTHS, now: new Date() })
    if (format === 'excel') await exportExcel(rep)
    else if (!(format === 'pdf' ? exportPdf(rep) : exportInfographic(rep))) { flash('Pop-up diblokir. Izinkan pop-up untuk situs ini'); return }
    iplExportClose()
    flash('Laporan siap')
  } catch (err) {
    flash('Gagal membuat laporan')
  } finally {
    state.iplExp = { ...state.iplExp, busy: false }
  }
}

// bottom sheet: pilih tahun → pilih bulan → tandai lunas / batalkan
function iplOpen(r) { state.iplCustom = false; state.iplCustomVal = ''; state.iplSheet = r; state.iplYear = state.iplPY; state.iplInM = state.iplPM; state.iplInY = state.iplPY; state.iplSel = iplPaidOf(r.id, state.iplPY).includes(state.iplPM) ? [] : [state.iplPM] }
function iplClose() { state.iplSheet = null }
const iplSheet = computed(() => {
  const r = state.iplSheet
  if (!r) return null
  const paid = iplPaidOf(r.id, state.iplYear)
  const sel = state.iplSel
  const selPaid = sel.filter(m => paid.includes(m)), selUnpaid = sel.filter(m => !paid.includes(m))
  const rate = iplRate(r.status)
  const customNum = Number(state.iplCustomVal)
  const payPer = state.iplCustom ? customNum : rate
  return {
    title: r.nama === '—' ? 'Koridor ' + r.koridor + ' No. ' + r.blok : r.nama,
    sub: 'Koridor ' + r.koridor + ' No. ' + r.blok + ' · ' + (ST[r.status] || ST.Kosong)[0] + ' · ' + rp(rate) + '/bulan',
    years: iplYears.map(y => ({ label: String(y), ...chip(state.iplYear === y), pick: () => { state.iplYear = y; state.iplSel = [] } })),
    months: MONTHS.map((m, i) => {
      const isPaid = paid.includes(i), on = sel.includes(i)
      return {
        label: m.slice(0, 3), full: m, paid: isPaid, on,
        pick: () => { state.iplSel = on ? sel.filter(x => x !== i) : [...sel, i] }
      }
    }),
    canPay: selUnpaid.length > 0 && !(state.iplCustom && state.iplCustomVal === ''), canUndo: selPaid.length > 0,
    payLabel: 'Tandai Lunas (' + selUnpaid.length + ' bulan · ' + rp(selUnpaid.length * payPer) + ')',
    custom: state.iplCustom, customVal: state.iplCustomVal, rate, rateFmt: rp(rate), showCustom: selUnpaid.length > 0,
    toggleCustom: () => { state.iplCustom = !state.iplCustom; if (state.iplCustom && !state.iplCustomVal) state.iplCustomVal = String(rate) },
    setCustomVal: ev => { state.iplCustomVal = ev.target.value.replace(/\D/g, '') },
    customErr: state.iplCustom && state.iplCustomVal === '' ? 'Isi nominal (boleh 0)' : '',
    undoLabel: 'Batalkan Lunas (' + selPaid.length + ')',
    hint: sel.length ? '' : 'Ketuk bulan untuk dipilih. Hijau = sudah lunas.',
    inM: state.iplInM, inY: state.iplInY, inLabel: MONTHS[state.iplInM] + ' ' + state.iplInY,
    setInM: ev => { state.iplInM = Number(ev.target.value) }, setInY: ev => { state.iplInY = Number(ev.target.value); state.iplInM = monthFor(state.iplInY, state.iplInM) },
    inIsOther: selUnpaid.some(m => !(state.iplInY === state.iplYear && state.iplInM === m)),
    pay: () => iplSave(r, selUnpaid, true, state.iplCustom ? customNum : null), undo: () => iplSave(r, selPaid, false)
  }
})
// bebas IPL pengurus: tandai lunas nominal 0 untuk rentang bulan; bulan yang sudah lunas tidak diubah
const iplFreeMembers = computed(() => pgIsDefault.value ? [] : [...pgInti.value, ...pgKoridor.value, ...pgBidang.value].filter(p => p.nama && p.nama !== '—'))
const iplFreeUnits = computed(() => state.residents.map(r => ({ id: r.id, koridor: r.koridor || 1, blok: r.blok, nama: r.nama })).sort((a, b) => a.koridor - b.koridor || String(a.blok).localeCompare(String(b.blok), 'id', { numeric: true })))
async function iplSetFree(unitIds, from, to) {
  if (!state.iplLoaded) { flash('Data IPL belum termuat, coba lagi'); return false }
  const batch = writeBatch(db), inAt = { y: IPL_NOW_YEAR, m: IPL_NOW_MONTH }
  let count = 0
  for (const id of new Set(unitIds)) {
    for (let year = from.y; year <= to.y; year++) {
      const months = MONTHS.map((_, m) => m).filter(m => year * 12 + m >= from.y * 12 + from.m && year * 12 + m <= to.y * 12 + to.m && !iplPaidOf(id, year).includes(m))
      if (!months.length) continue
      count += months.length
      batch.set(doc(db, 'ipl', iplKey(year, id)), {
        unitId: id, year, updatedAt: Date.now(), paid: arrayUnion(...months),
        amounts: Object.fromEntries(months.map(m => [m, 0])), paidAt: Object.fromEntries(months.map(m => [m, inAt]))
      }, { merge: true })
    }
  }
  if (!count) { flash('Semua bulan di periode itu sudah lunas'); return false }
  try { await batch.commit(); flash('Bebas IPL diterapkan: ' + count + ' bulan'); return true } catch { flash('Gagal menyimpan bebas IPL'); return false }
}
async function iplSave(r, months, pay, custom = null) {
  if (!months.length) return
  const inAt = { y: state.iplInY, m: state.iplInM }
  try {
    await setDoc(doc(db, 'ipl', iplKey(state.iplYear, r.id)), {
      unitId: r.id, year: state.iplYear, updatedAt: Date.now(),
      paid: pay ? arrayUnion(...months) : arrayRemove(...months),
      amounts: Object.fromEntries(months.map(m => [m, pay ? (custom ?? deleteField()) : deleteField()])),
      paidAt: Object.fromEntries(months.map(m => [m, pay ? inAt : deleteField()]))
    }, { merge: true })
    state.iplSel = []; state.iplCustom = false; state.iplCustomVal = ''
    flash((pay ? 'Lunas: ' : 'Dibatalkan: ') + months.length + ' bulan ' + state.iplYear + ' · ' + r.blok)
  } catch (e) {
    flash('Gagal menyimpan pembayaran IPL')
  }
}

// ───────────────────────── Akun Warga (login dengan nomor HP) ─────────────────────────
// 1 unit = 1 akun. Akun dibuat pengurus (sandi awal dibagikan) atau didaftarkan sendiri oleh warga → status 'pending' → disetujui pengurus.
let unsubscribeAkun = null
function akunStart() {
  if (unsubscribeAkun) return
  unsubscribeAkun = onSnapshot(query(collection(db, 'users'), where('role', 'in', ['pending', 'ditolak'])), snap => {
    state.akunUsers = snap.docs.map(d => ({ uid: d.id, ...d.data() }))
  }, () => flash('Tidak punya akses ke data pendaftar'))
}
function akunStop() { if (unsubscribeAkun) { unsubscribeAkun(); unsubscribeAkun = null } }
// pantau pendaftar selama pengurus ber-hak 'adm_akun' sedang login (untuk notifikasi, banner dashboard, dan lencana menu)
watch(() => isAdmin.value && hasPerm('adm_akun'), on => { if (on) akunStart(); else { akunStop(); state.akunUsers = [] } }, { immediate: true })
const goAdmAkun = () => go('adm_akun')
const akunPendingCount = computed(() => isAdmin.value && hasPerm('adm_akun') ? state.akunUsers.filter(u => u.role === 'pending').length : 0)
const resLabel = r => 'Koridor ' + r.koridor + ' No. ' + r.blok
const showPhone = p => p && String(p).startsWith('62') ? '0' + String(p).slice(2) : (p || '')
const sortRes = (a, b) => (Number(a.koridor) - Number(b.koridor)) || String(a.blok).localeCompare(String(b.blok), 'id', { numeric: true })
// sandi awal acak 10 karakter (tanpa huruf/angka yang mirip: 0/O, 1/l/I) agar mudah dibacakan lewat WhatsApp
const randomPin = () => {
  const alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  return Array.from(crypto.getRandomValues(new Uint32Array(10)), x => alpha[x % alpha.length]).join('')
}
async function akunApprove(u, rid) {
  const r = state.residents.find(x => x.id === rid)
  if (!r) { flash('Pilih unit warga dulu'); return }
  if (r.accountUid && r.accountUid !== u.uid) { flash('Unit ini sudah punya akun'); return }
  try {
    await updateDoc(doc(db, 'users', u.uid), { role: 'warga', unitId: r.id, unit: resLabel(r) })
    await updateDoc(doc(db, 'residents', r.id), { accountUid: u.uid, accountPhone: showPhone(u.phone), phone: r.phone || showPhone(u.phone) })
    flash('Akun ' + (u.name || '') + ' disetujui')
  } catch (e) { flash('Gagal menyetujui akun') }
}
async function akunReject(u) {
  if (!window.confirm('Tolak pendaftaran ' + (u.name || 'ini') + '?')) return
  try { await updateDoc(doc(db, 'users', u.uid), { role: 'ditolak' }); flash('Pendaftaran ditolak') }
  catch (e) { flash('Gagal menolak pendaftaran') }
}
async function akunRevoke(r) {
  if (!window.confirm('Cabut akun ' + resLabel(r) + '? Warga tidak bisa masuk lagi dan unit ini bisa dibuatkan akun baru.')) return
  try {
    await updateDoc(doc(db, 'users', r.accountUid), { role: 'ditolak' })
    await updateDoc(doc(db, 'residents', r.id), { accountUid: deleteField(), accountPhone: deleteField() })
    flash('Akun ' + resLabel(r) + ' dicabut')
  } catch (e) { flash('Gagal mencabut akun') }
}
async function akunRename(r) {
  const cur = r.nama && r.nama !== '—' ? r.nama : ''
  const name = window.prompt('Nama pada akun ' + resLabel(r) + ':', cur)
  if (name === null || !name.trim()) return
  try { await updateDoc(doc(db, 'users', r.accountUid), { name: name.trim() }); flash('Nama akun diperbarui') }
  catch (e) { flash('Gagal memperbarui nama akun') }
}
function akunOpenForm(r) { state.akunForm = { rid: r.id, phone: showPhone(r.phone), password: randomPin() }; state.akunErr = ''; state.akunCreds = null }
// jelaskan siapa pemilik nomor yang bentrok
const akunDupConflict = phone => state.residents.some(x => x.accountUid && normalizePhone(x.accountPhone || x.phone) === phone) || state.akunUsers.some(u => u.role === 'pending' && u.phone === phone)
function akunDupMessage(phone) {
  const other = state.residents.find(x => x.accountUid && normalizePhone(x.accountPhone || x.phone) === phone)
  if (other) return 'Nomor ' + showPhone(phone) + ' sudah dipakai akun ' + resLabel(other) + '. Satu nomor hanya untuk satu akun; pakai nomor lain atau cabut akun itu dulu.'
  if (state.akunUsers.some(u => u.role === 'pending' && u.phone === phone)) return 'Nomor ' + showPhone(phone) + ' sudah mendaftar sendiri dan menunggu persetujuan. Setujui di bagian "Menunggu Persetujuan" di atas.'
  return 'Nomor ' + showPhone(phone) + ' masih tercatat di Firebase Authentication (akun lama yang dicabut atau pendaftaran yang gagal). Coba lagi, atau pakai nomor lain.'
}
async function akunCreate() {
  const f = state.akunForm, r = state.residents.find(x => x.id === f.rid), phone = normalizePhone(f.phone)
  if (!r) return
  if (r.accountUid) { state.akunErr = 'Unit ini sudah punya akun.'; return }
  if (!phone) { state.akunErr = 'Nomor HP tidak valid. Contoh: 0812xxxxxxxx'; return }
  if (f.password.length < 8) { state.akunErr = 'Kata sandi minimal 8 karakter.'; return }
  state.akunBusy = true; state.akunErr = ''
  try {
    const profile = { name: r.nama && r.nama !== '—' ? r.nama : resLabel(r), phone, unit: resLabel(r) }
    let uid
    try { uid = await createAccountSeparately(phoneEmail(phone), f.password, profile) }
    catch (e) {
      if (e.code !== 'auth/email-already-in-use') throw e
      // bentrok dengan akun aktif/pendaftar → tolak; kalau hanya sisa akun lama (dicabut/gagal) → pakai alamat alternatif
      if (akunDupConflict(phone)) throw e
      for (let g = 2; g <= 6 && !uid; g++) {
        try { uid = await createAccountSeparately(phoneAlias(phone, g), f.password, profile); await setDoc(doc(db, 'phoneIndex', phone), { email: phoneAlias(phone, g) }) }
        catch (e2) { if (e2.code !== 'auth/email-already-in-use') throw e2 }
      }
      if (!uid) throw e
    }
    await updateDoc(doc(db, 'users', uid), { role: 'warga', unitId: r.id })
    await updateDoc(doc(db, 'residents', r.id), { accountUid: uid, accountPhone: showPhone(phone), phone: r.phone || showPhone(phone) })
    state.akunCreds = { rid: r.id, unit: resLabel(r), phone: showPhone(phone), wa: phone, password: f.password }
    state.akunForm = { rid: null, phone: '', password: '' }
  } catch (e) {
    state.akunErr = e.code === 'auth/email-already-in-use' ? akunDupMessage(phone) : 'Gagal membuat akun. Coba lagi.'
  } finally { state.akunBusy = false }
}
// info login untuk dibagikan: nomor HP (ID login) saja. Kata sandi tidak tersimpan dan tidak bisa dilihat.
function akunShare(r) {
  const raw = r.accountPhone || r.phone || '', p = normalizePhone(raw)
  if (!r.accountUid || !p) return { phone: raw, share: false }
  const text = 'Akun portal Teras Country untuk ' + resLabel(r) + '\nNomor HP (untuk masuk): ' + showPhone(p) + '\nKata sandi: sandi awal yang diberikan sekretariat\nPortal: ' + window.location.origin
  return { phone: showPhone(p), share: true, text, wa: 'https://wa.me/' + p + '?text=' + encodeURIComponent(text), phoneUnsure: !r.accountPhone }
}
const akunAdmin = computed(() => {
  const pend = state.akunUsers.filter(u => u.role === 'pending')
  const free = state.residents.filter(r => !r.accountUid).sort(sortRes)
  const pending = pend.map(u => {
    const guess = state.residents.find(r => u.unit && u.unit.toLowerCase() === resLabel(r).toLowerCase())
    const sel = state.akunSel[u.uid] ?? (guess && !guess.accountUid ? guess.id : '')
    return {
      uid: u.uid, name: u.name || 'Tanpa nama', phone: showPhone(u.phone), unit: u.unit || '—', sel,
      options: free.map(r => ({ id: r.id, label: resLabel(r) + (r.nama && r.nama !== '—' ? ' · ' + r.nama : '') })),
      pick: e => { state.akunSel = { ...state.akunSel, [u.uid]: e.target.value } },
      approve: () => akunApprove(u, sel), reject: () => akunReject(u)
    }
  })
  const q = state.akunQ.trim().toLowerCase()
  const f = state.akunForm
  const matched = state.residents.filter(r => (!state.akunK || Number(r.koridor) === state.akunK) && (state.akunS === 'semua' || (state.akunS === 'ada') === !!r.accountUid) && (!q || (resLabel(r) + ' ' + r.nama).toLowerCase().includes(q))).sort(sortRes)
  const limit = 30 * state.akunMore
  const rows = matched.slice(0, limit).map(r => ({
    id: r.id, label: resLabel(r), nama: r.nama && r.nama !== '—' ? r.nama : 'Belum diketahui', linked: !!r.accountUid, open: () => akunOpenForm(r), editing: f.rid === r.id, showCreds: !!state.akunCreds && state.akunCreds.rid === r.id,
    ...akunShare(r), revoke: () => akunRevoke(r), rename: () => akunRename(r)
  }))
  const linkedCount = state.residents.filter(r => r.accountUid).length
  const reset = () => { state.akunMore = 1 }
  const c = state.akunCreds
  return {
    pending, rows, q: state.akunQ, setQ: e => { state.akunQ = e.target.value; reset() },
    total: matched.length, hasMore: matched.length > limit, more: () => { state.akunMore++ },
    summary: linkedCount + ' dari ' + state.residents.length + ' unit sudah punya akun',
    koridors: [0, 1, 2, 3, 4, 5].map(k => ({ label: k ? 'Koridor ' + k : 'Semua', ...chip(state.akunK === k), pick: () => { state.akunK = k; reset() } })),
    statuses: [['semua', 'Semua status'], ['ada', 'Sudah terdaftar'], ['belum', 'Belum punya akun']].map(([k, label]) => ({ label, ...chip(state.akunS === k), pick: () => { state.akunS = k; reset() } })),
    form: { ...f, busy: state.akunBusy, err: state.akunErr, setPhone: e => { state.akunForm = { ...state.akunForm, phone: e.target.value }; state.akunErr = '' }, setPw: e => { state.akunForm = { ...state.akunForm, password: e.target.value }; state.akunErr = '' }, newPin: () => { state.akunForm = { ...state.akunForm, password: randomPin() } }, submit: akunCreate, cancel: () => { state.akunForm = { rid: null, phone: '', password: '' }; state.akunErr = '' } },
    creds: c && { ...c, text: 'Akun portal Teras Country untuk ' + c.unit + '\nNomor HP: ' + c.phone + '\nKata sandi: ' + c.password + '\nSilakan masuk di portal warga.', close: () => { state.akunCreds = null } },
    waLink: c ? 'https://wa.me/' + c.wa + '?text=' + encodeURIComponent('Akun portal Teras Country untuk ' + c.unit + '\nNomor HP: ' + c.phone + '\nKata sandi: ' + c.password + '\nSilakan masuk di portal warga.') : ''
  }
})

// ───────────────────────── Admin Pengurus (hak akses) ─────────────────────────
// Koleksi `users`: role 'pengurus' + perms [kunci menu]. Hanya pengurus ber-hak 'adm_pengurus' yang boleh mengubah.
let unsubscribeUsers = null
function usersStart() {
  if (unsubscribeUsers) return
  unsubscribeUsers = onSnapshot(collection(db, 'users'), snap => {
    state.pgUsers = snap.docs.map(d => ({ uid: d.id, ...d.data() }))
  }, () => flash('Tidak punya akses ke data pengguna'))
}
function usersStop() { if (unsubscribeUsers) { unsubscribeUsers(); unsubscribeUsers = null } }
const userName = u => u.name || u.email || 'Tanpa nama'
const managerCount = () => state.pgUsers.filter(u => u.role === 'pengurus' && permsOf(u).includes('adm_pengurus')).length
async function pgWrite(uid, data, okMsg) {
  try { await updateDoc(doc(db, 'users', uid), data); if (okMsg) flash(okMsg) }
  catch (e) { flash('Gagal menyimpan perubahan hak akses') }
}
const pengurusAdmin = computed(() => {
  const me = auth.currentUser ? auth.currentUser.uid : ''
  const rows = state.pgUsers.filter(u => u.role === 'pengurus').sort((a, b) => userName(a).localeCompare(userName(b), 'id'))
  const mgrs = managerCount()
  const list = rows.map(u => {
    const perms = permsOf(u), self = u.uid === me
    const groups = ADM_PERM_GROUPS.map(([title, items]) => ({
      title,
      items: items.map(([key, label]) => {
        const on = perms.includes(key)
        // jangan sampai tidak ada lagi pengurus yang bisa mengatur hak akses
        const locked = key === 'adm_pengurus' && on && (self || mgrs <= 1)
        return {
          key, label, on, locked,
          toggle: () => {
            if (locked) { flash(self ? 'Anda tidak bisa mencabut hak akses Admin Pengurus milik sendiri' : 'Minimal satu pengurus harus bisa mengatur Admin Pengurus'); return }
            pgWrite(u.uid, { perms: on ? perms.filter(k => k !== key) : [...perms, key] })
          }
        }
      })
    }))
    return {
      uid: u.uid, name: userName(u), sub: [u.jabatan, u.unit, u.email].filter(Boolean).join(' · ') || 'Pengurus', self,
      ini: initials(userName(u)), count: perms.length + ' dari ' + ADM_ALL_PERMS.length + ' menu', groups,
      legacy: !Array.isArray(u.perms),
      allOn: () => pgWrite(u.uid, { perms: ADM_ALL_PERMS }, 'Akses penuh diberikan'),
      allOff: () => {
        if (self || (perms.includes('adm_pengurus') && mgrs <= 1)) { flash('Tidak bisa mengosongkan akses: Admin Pengurus harus tetap ada'); return }
        pgWrite(u.uid, { perms: [] }, 'Semua akses dicabut')
      },
      remove: () => {
        if (self) { flash('Anda tidak bisa mencabut status pengurus sendiri'); return }
        if (perms.includes('adm_pengurus') && mgrs <= 1) { flash('Minimal satu pengurus harus bisa mengatur Admin Pengurus'); return }
        if (window.confirm('Cabut status pengurus ' + userName(u) + '? Akun kembali menjadi warga.')) pgWrite(u.uid, { role: 'warga', perms: deleteField() }, 'Status pengurus dicabut')
      }
    }
  })
  const q = state.pgUserQ.trim().toLowerCase()
  const candidates = q.length < 2 ? [] : state.pgUsers.filter(u => u.role !== 'pengurus' && (userName(u) + ' ' + (u.unit || '') + ' ' + (u.email || '')).toLowerCase().includes(q)).slice(0, 8).map(u => ({
    uid: u.uid, name: userName(u), sub: [u.unit, u.email].filter(Boolean).join(' · ') || 'Warga',
    add: async () => { await pgWrite(u.uid, { role: 'pengurus', perms: [] }, userName(u) + ' dijadikan pengurus (belum punya akses menu)'); state.pgUserQ = '' }
  }))
  return { list, candidates, q, setQ: e => { state.pgUserQ = e.target.value } }
})

// ───────────────────────── Kelola Laporan Keuangan ─────────────────────────
// Koleksi `finance`, 1 dokumen per bulan (id `${tahun}_${bulan 01-12}`):
// { year, month, items: [{ name, amount }], otherIncome: [{ name, amount }], note, published, income: { collected, paidUnits, totalUnits }, updatedAt }
// Pemasukan IPL dihitung otomatis dari koleksi `ipl` lalu disimpan sebagai snapshot saat laporan disimpan,
// sehingga warga bisa membaca laporan terbit tanpa akses ke data IPL.
const FIN_CATS = [
  ['Gaji Security', 'shield_person', '#0A7C3A', '#DDF1E4'],
  ['Kebersihan & Pengangkutan Sampah', 'cleaning_services', '#3554D1', '#E4EAFF'],
  ['Listrik & Air Fasilitas Umum', 'bolt', '#B8325F', '#FDE6EE'],
  ['Perawatan Taman & Lingkungan', 'park', '#7048D6', '#EEE8FD'],
  ['Pemeliharaan Fasilitas', 'build', '#C2410C', '#FDE9DC'],
  ['Kegiatan Warga & Sosial', 'diversity_3', '#A84503', '#F7EFE5'],
  ['Operasional Sekretariat', 'apartment', '#5B4A3E', '#EFE8E0'],
  ['Dana Cadangan', 'savings', '#0A7C3A', '#DDF1E4']
]
const FIN_STYLE = Object.fromEntries(FIN_CATS.map(c => [c[0], c]))
const finStyle = name => FIN_STYLE[name] || [name, 'receipt_long', '#5B4A3E', '#EFE8E0']
const finId = (y, m) => y + '_' + String(m + 1).padStart(2, '0')
const finYears = Array.from({ length: IPL_NOW_YEAR + 2 - 2023 + 1 }, (_, i) => 2023 + i)
let unsubscribeFin = null, finMode = null
function finStop() { if (unsubscribeFin) { unsubscribeFin(); unsubscribeFin = null; finMode = null } }
function finStart(all) {
  const mode = all ? 'all' : 'pub'
  if (unsubscribeFin && finMode === mode) return
  finStop(); finMode = mode
  // warga hanya boleh query laporan yang sudah terbit (sesuai aturan Firestore)
  const src = all ? collection(db, 'finance') : query(collection(db, 'finance'), where('published', '==', true))
  unsubscribeFin = onSnapshot(src, snap => {
    const m = {}
    snap.docs.forEach(d => { m[d.id] = d.data() })
    state.fin = m
    if (all && !state.finForm.dirty) finLoadForm()
  }, () => flash('Tidak punya akses ke laporan keuangan'))
}
// pos pengeluaran boleh punya rincian [{ name, amount }] (mis. ganti lampu, cat pagar); bila ada, jumlah pos = total rincian
const finItemIn = i => ({ name: i.name, amount: String(i.amount || ''), details: (i.details || []).map(x => ({ name: x.name, amount: String(x.amount || '') })), open: false })
function finLoadForm() {
  const d = state.fin[finId(state.finY, state.finM)]
  state.finForm = d
    ? { items: d.items.map(finItemIn), incomes: (d.otherIncome || []).map(i => ({ name: i.name, amount: String(i.amount || '') })), note: d.note || '', published: !!d.published, dirty: false }
    : { items: FIN_CATS.map(c => ({ name: c[0], amount: '', details: [], open: false })), incomes: [], note: '', published: false, dirty: false }
}
function finGuard() { return !state.finForm.dirty || window.confirm('Perubahan belum disimpan. Pindah periode dan buang perubahan?') }
function finGo(y, m) { if (!finGuard()) return; state.finY = y; state.finM = m; finLoadForm() }
// basis kas: semua uang IPL yang diterima pada bulan (y, m), apa pun bulan tagihannya
const finCollected = (y, m) => {
  let collected = 0, paidUnits = 0
  for (const r of state.residents) {
    let got = 0
    for (const year of iplYears) {
      for (const mm of iplPaidOf(r.id, year)) {
        const cp = iplCashPeriodOf(r.id, year, mm)
        if (cp.y === y && cp.m === m) got += iplAmountOf(r.id, year, mm, iplRate(r.status))
      }
    }
    if (got > 0) { collected += got; paidUnits++ }
  }
  return { collected, paidUnits, totalUnits: state.residents.filter(r => iplRate(r.status) > 0).length }
}
const finSum = items => items.reduce((a, i) => a + (Number(i.amount) || 0), 0)
function finTouch(patch) { state.finForm = { ...state.finForm, ...patch, dirty: true } }
function setFinAmount(i, e) { finTouch({ items: state.finForm.items.map((x, j) => j === i && !x.details.length ? { ...x, amount: e.target.value.replace(/\D/g, '').slice(0, 11) } : x) }) }
function setFinName(i, e) { finTouch({ items: state.finForm.items.map((x, j) => j === i ? { ...x, name: e.target.value } : x) }) }
function addFinItem() { finTouch({ items: [...state.finForm.items, { name: '', amount: '', custom: true, details: [], open: false }] }) }
function delFinItem(i) { finTouch({ items: state.finForm.items.filter((_, j) => j !== i) }) }
function finDetailTotal(details) { return details.reduce((a, x) => a + (Number(x.amount) || 0), 0) }
function finPatchItem(i, fn) {
  finTouch({ items: state.finForm.items.map((it, j) => {
    if (j !== i) return it
    const n = fn(it)
    return n.details.length ? { ...n, amount: String(finDetailTotal(n.details) || '') } : n
  }) })
}
function toggleFinDetail(i) { finPatchItem(i, it => ({ ...it, open: !it.open })) }
function addFinDetail(i) { finPatchItem(i, it => ({ ...it, open: true, details: [...it.details, { name: '', amount: '' }] })) }
function delFinDetail(i, k) { finPatchItem(i, it => ({ ...it, details: it.details.filter((_, j) => j !== k) })) }
function setFinDetailName(i, k, e) { finPatchItem(i, it => ({ ...it, details: it.details.map((x, j) => j === k ? { ...x, name: e.target.value } : x) })) }
function setFinDetailAmount(i, k, e) { finPatchItem(i, it => ({ ...it, details: it.details.map((x, j) => j === k ? { ...x, amount: e.target.value.replace(/\D/g, '').slice(0, 11) } : x) })) }
function setFinIncAmount(i, e) { finTouch({ incomes: state.finForm.incomes.map((x, j) => j === i ? { ...x, amount: e.target.value.replace(/\D/g, '').slice(0, 11) } : x) }) }
function setFinIncName(i, e) { finTouch({ incomes: state.finForm.incomes.map((x, j) => j === i ? { ...x, name: e.target.value } : x) }) }
function addFinInc() { finTouch({ incomes: [...state.finForm.incomes, { name: '', amount: '' }] }) }
function delFinInc(i) { finTouch({ incomes: state.finForm.incomes.filter((_, j) => j !== i) }) }
function setFinNote(e) { finTouch({ note: e.target.value }) }
function finCopyPrev() {
  const pm = state.finM === 0 ? 11 : state.finM - 1, py = state.finM === 0 ? state.finY - 1 : state.finY
  const d = state.fin[finId(py, pm)]
  if (!d) { flash('Belum ada laporan ' + MONTHS[pm] + ' ' + py); return }
  finTouch({ items: d.items.map(finItemIn), incomes: (d.otherIncome || []).map(i => ({ name: i.name, amount: String(i.amount || '') })) })
  flash('Disalin dari ' + MONTHS[pm] + ' ' + py + '. Periksa lalu simpan')
}
async function finSave(publish) {
  const f = state.finForm
  const items = f.items.map(i => {
    const details = i.details.map(x => ({ name: x.name.trim(), amount: Number(x.amount) || 0 })).filter(x => x.name && x.amount > 0)
    return { name: i.name.trim(), amount: details.length ? finDetailTotal(details) : Number(i.amount) || 0, ...(details.length ? { details } : {}) }
  }).filter(i => i.name)
  const otherIncome = f.incomes.map(i => ({ name: i.name.trim(), amount: Number(i.amount) || 0 })).filter(i => i.name && i.amount > 0)
  const pub = publish === undefined ? f.published : publish
  if (pub && finSum(items) <= 0) { flash('Isi minimal satu pengeluaran sebelum dipublikasikan'); return }
  try {
    await setDoc(doc(db, 'finance', finId(state.finY, state.finM)), {
      year: state.finY, month: state.finM, items, otherIncome, note: f.note.trim(), published: pub,
      income: finCollected(state.finY, state.finM), updatedAt: Date.now()
    })
    state.finForm = { ...state.finForm, published: pub, dirty: false }
    flash(pub ? 'Laporan dipublikasikan ke warga' : publish === false ? 'Laporan ditarik dari warga (draft)' : 'Draft tersimpan')
  } catch (e) {
    flash('Gagal menyimpan laporan')
  }
}
const finAdmin = computed(() => {
  const f = state.finForm, y = state.finY, m = state.finM
  const inc = finCollected(y, m), spend = finSum(f.items), other = finSum(f.incomes), totalInc = inc.collected + other, bal = totalInc - spend
  const doc_ = state.fin[finId(y, m)]
  return {
    periodLabel: MONTHS[m] + ' ' + y,
    status: !doc_ ? 'Belum dibuat' : f.published ? 'Dipublikasikan' : 'Draft',
    statusBg: !doc_ ? '#F3ECE2' : f.published ? '#DDF1E4' : '#FFF3D6', statusFg: !doc_ ? '#6B5848' : f.published ? '#0A5C2C' : '#8A5A00',
    published: f.published, dirty: f.dirty, note: f.note,
    months: MONTHS.map((l, i) => {
      const d = state.fin[finId(y, i)]
      return { label: l.slice(0, 3), on: i === m, dot: !d ? '#E6DDD0' : d.published ? '#0A7C3A' : '#D99A1E', pick: () => finGo(y, i) }
    }),
    years: finYears.map(yy => ({ label: String(yy), ...chip(yy === y), pick: () => finGo(yy, monthFor(yy, m)) })),
    cards: [
      { label: 'Pemasukan IPL (otomatis)', value: rp(inc.collected), sub: 'Diterima bulan ini dari ' + inc.paidUnits + ' unit, termasuk susulan', color: '#0A7C3A' },
      { label: 'Pemasukan Lainnya', value: rp(other), sub: f.incomes.filter(i => Number(i.amount) > 0).length + ' pos · total pemasukan ' + rp(totalInc), color: '#0E8F8F' },
      { label: 'Total Pengeluaran', value: rp(spend), sub: f.items.filter(i => Number(i.amount) > 0).length + ' pos terisi', color: '#C2410C' },
      { label: bal >= 0 ? 'Surplus' : 'Defisit', value: rp(Math.abs(bal)), sub: bal >= 0 ? 'Masuk saldo kas' : 'Ditutup dari saldo kas', color: bal >= 0 ? '#3554D1' : '#B4460F' }
    ],
    incomes: f.incomes.map((it, i) => ({ i, name: it.name, amount: it.amount, fmt: it.amount ? rp(Number(it.amount)) : '' })),
    rows: f.items.map((it, i) => {
      const st = finStyle(it.name.trim())
      const n = it.details.length
      return {
        i, name: it.name, amount: it.amount, fmt: it.amount ? rp(Number(it.amount)) : '', icon: st[1], color: st[2], tint: st[3], custom: !FIN_STYLE[it.name],
        locked: n > 0, open: it.open, detailLabel: n ? 'Rincian (' + n + ')' : 'Tambah rincian',
        details: it.details.map((x, k) => ({ k, name: x.name, amount: x.amount, fmt: x.amount ? rp(Number(x.amount)) : '' }))
      }
    })
  }
})

// tampilan warga: hanya laporan yang sudah terbit
const finPubView = computed(() => {
  // hanya laporan terbit, terbaru di atas; default = yang terbaru
  const key = r => r.year * 12 + r.month
  const list = Object.values(state.fin).filter(r => r.published).sort((a, b) => key(b) - key(a))
  const d = list.find(r => key(r) === state.finPick) || list[0]
  const label = d ? MONTHS[d.month] + ' ' + d.year : ''
  const total = d ? finSum(d.items) : 0
  const other = d ? (d.otherIncome || []) : []
  const otherTotal = finSum(other)
  const bal = d ? d.income.collected + otherTotal - total : 0
  return {
    label, has: !!d, note: d ? d.note : '',
    selected: d ? key(d) : '',
    periods: list.map((r, i) => ({ key: key(r), label: MONTHS[r.month] + ' ' + r.year + (i ? '' : ' (terbaru)') })),
    pick: e => { state.finPick = Number(e.target.value) },
    summary: d ? [
      { label: 'Pemasukan IPL', value: rp(d.income.collected), sub: 'Diterima dari ' + d.income.paidUnits + ' unit', color: '#0A7C3A' },
      ...(other.length ? [{ label: 'Pemasukan Lainnya', value: rp(otherTotal), sub: other.length + ' sumber', color: '#0E8F8F' }] : []),
      { label: 'Total Pengeluaran', value: rp(total), sub: 'Alokasi ' + label, color: '#C2410C' },
      { label: bal >= 0 ? 'Surplus' : 'Defisit', value: rp(Math.abs(bal)), sub: bal >= 0 ? 'Masuk saldo kas' : 'Ditutup dari saldo kas', color: bal >= 0 ? '#3554D1' : '#B4460F' }
    ] : [],
    incomeRows: d ? [{ nama: 'Iuran IPL', value: rp(d.income.collected) }, ...other.map(i => ({ nama: i.name, value: rp(i.amount) }))] : [],
    hasOther: other.length > 0,
    rows: d ? d.items.filter(i => i.amount > 0).map(i => {
      const st = finStyle(i.name), pct = total ? i.amount / total * 100 : 0
      return { nama: i.name, details: (i.details || []).map(x => ({ nama: x.name, value: rp(x.amount) })), icon: st[1], color: st[2], tint: st[3], value: rp(i.amount), pct: Math.round(pct), width: pct.toFixed(1) + '%' }
    }) : []
  }
})

const toast = computed(() => state.toast)

// ───────────────────────── public API ─────────────────────────
export function usePortal() {
  return {
    state,
    finStart, finStop, finLoadForm, finAdmin, finPubView, setFinAmount, setFinName, addFinItem, delFinItem, toggleFinDetail, addFinDetail, delFinDetail, setFinDetailName, setFinDetailAmount, setFinIncAmount, setFinIncName, addFinInc, delFinInc, setFinNote, finCopyPrev, finSave, iplStart, iplStop, iplExportOpen, iplExportShow, iplExportClose, iplExportView, iplPeriodLabel, iplMonthOpts, iplYears, iplIsNow, setIplPM, setIplPY, iplToNow, setIplQ, iplStatusFilters, iplKoridorFilters, iplSummary, iplList, iplPager, iplSheet, iplClose,
    // lifecycle
    initApp, teardownApp,
    // hak akses pengurus
    hasPerm, pengurusAdmin, usersStart, usersStop, akunAdmin, akunStart, akunStop, akunPendingCount, goAdmAkun,
    // layout / role
    content: { store: content.store, adminView: content.adminView, openForm: content.openForm, closeForm: content.closeForm, setField: content.setField, save: content.save, remove: content.remove, seed: content.seed, faqGroups: content.faqGroups },
    isDesktop, isCompact, wide, narrow, isPublic, isAdmin, isLogged, user, roleLabel,
    navGroups, services, bottomNav, pageTitle, crumb, greeting, is,
    showPublicHome, showWargaHome, showWargaData, isAdminWarga, showLogin, showApp,
    openLogin, backHome, logout, go, goKegiatan, goIpl,
    // login
    loginPlaceholder, loginLabel, setLoginMode, setReg, doRegister, loginSub, loginTabs, setLoginId, setLoginPw, pwType, pwIcon, togglePw, loginBtn, fillDemo,
    loginDemoPengurus, loginDemoWarga, doLogin,
    // drawer / notif / toast
    drawerOpen, openDrawer, closeDrawer, stop, toast, contacts: CONTACTS,
    // ipl
    iplReady, outstanding, outstandingFmt, outstandingNote, iplStatus, iplRows, iplFeeFmt, iplYearTabs, iplViewYear, iplPaidCount,
    openPay, closePay, payOpen, paySuccess, payForm, payMonths, payKoridorOpts, payAccount, copyAccount, payYear, payYearTabs, paySelectedNote, canPayYear, selectPayYear, payTotalFmt, payBtnBg, confirmPay,
    // beranda
    todayShifts, heroImages, heroImageUploading, uploadHeroImage, removeHeroImage, MAX_HERO_IMAGES,
    upcomingTop, pastEvents: pastEvents, onDuty, publicAnnouncements, wargaAnnouncements, admAnnouncements,
    // warga
    wargaStats, q, setQ, wargaList, wargaEmpty, wargaFilters, koridorFilters, wargaSortOpts, wargaSummary, addWarga,
    wargaForm, wargaFormOpen: computed(() => state.wargaFormOpen), wargaFormTitle, closeWargaForm,
    setWfBlok, setWfNama, setWfJumlah, setWfPhone, wfKoridorOpts, wfStatusOpts, canSaveWarga, saveWargaForm,
    // profil
    profileForm: computed(() => state.profileForm), profileEmail, profileSaving: computed(() => state.profileSaving),
    setProfileField, canSaveProfile, saveProfile, resetProfileForm,
    // paguyuban
    pengurusInti: pgInti, ketuaKoridor: pgKoridor, pengurusBidang: pgBidang,
    iplFreeMembers, iplFreeUnits, iplSetFree, pgIsDefault, addPg, seedPg, pgGroups: PG_GROUPS,
    pgFormOpen: computed(() => state.pgFormOpen), pgForm, pgFormTitle, closePgForm, pgGroupOpts, pgShowBlok,
    setPgJabatan, setPgNama, setPgBlok, canSavePg, savePgForm,
    // kegiatan
    events,
    // piket
    shifts: SHIFTS, piketCells, piketRange: computed(() => state.piketRange), piketEditor, securityGuards,
    piketSaving: computed(() => state.piketSaving), setPiketRange, savePiketSchedule,
    savePiketGuard, deletePiketGuard, piketPhoneDigits,
    // cctv
    cctvStart, cctvStop, cctvList, cctvForm, setCctvField, cctvFormNew, cctvFormClose, cctvSave,
    // keluhan
    complaintCats, form, setLokasi, setDesc, submitBg, submitComplaint, myComplaints, saveComplaint, removeComplaint,
    // surat
    letters,
    // aset
    asetFilters, asetList,
    // sosial
    sosialFilters, sosialList,
    // admin dashboard
    admIpl, admStats, pendingUnits, noPending, admComplaintsTop, goAdmIpl, goAdmKeluhan, goAdmInfo, exportReport,
    // admin ipl
    unitFilters, unitList, unitCount, remindAll,
    // admin keluhan
    cFilters, admComplaints,
    // admin pengumuman
    ann, setAnnTitle, setAnnBody, audOpts, annBtnBg, publishAnn
  }
}
