// Konten yang dikelola pengurus: kegiatan, aset, info sosial, FAQ.
// Masing-masing 1 koleksi Firestore (baca publik, tulis pengurus). Bila koleksi kosong, halaman warga
// memakai data awal (DEFAULTS) dan pengurus bisa memuatnya ke database dengan tombol "Isi data awal".
import { reactive, computed } from 'vue'
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore'
import { db } from '../firebase'

export const EVENT_CATS = {
  Lingkungan: ['#0A7C3A', '#DDF1E4'], Olahraga: ['#D45A1A', '#FEEBDD'], Kesehatan: ['#B8325F', '#FDE6EE'],
  Rapat: ['#7048D6', '#EEE8FD'], Sosial: ['#3554D1', '#E4EAFF'], Lainnya: ['#5B4A3E', '#EFE8E0']
}
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES']
const MONTH_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
export const FAQ_GROUPS = {
  paguyuban: { title: 'Tentang Paguyuban', icon: 'account_tree', color: '#7048D6', tint: '#EEE8FD' },
  ipl: { title: 'Iuran Pengelolaan Lingkungan (IPL)', icon: 'payments', color: '#D45A1A', tint: '#FEEBDD' },
  tata: { title: 'Tata Tertib Lingkungan', icon: 'gavel', color: '#0A7C3A', tint: '#DDF1E4' }
}
const ASSET_ICONS = { home_work: 'Gedung', shield: 'Pos / keamanan', sports_tennis: 'Lapangan olahraga', park: 'Taman', bolt: 'Listrik / genset', chair: 'Kursi / perabot', festival: 'Tenda / acara', speaker: 'Sound system', inventory_2: 'Lainnya' }

const DEFAULTS = {
  events: [
    { title: 'Kerja Bakti Bulanan', date: '2026-10-12', time: '07.00', place: 'Seluruh blok', cat: 'Lingkungan' },
    { title: 'Senam Pagi Bersama', date: '2026-10-19', time: '06.30', place: 'Lapangan Utama', cat: 'Olahraga' },
    { title: 'Posyandu Balita & Lansia', date: '2026-10-26', time: '09.00', place: 'Balai Warga', cat: 'Kesehatan' },
    { title: 'Rapat Pleno Paguyuban', date: '2026-11-02', time: '19.30', place: 'Balai Warga', cat: 'Rapat' },
    { title: 'Lomba 17 Agustus', date: '2026-08-17', time: '', place: '', cat: 'Sosial' },
    { title: 'Pengajian Bulanan', date: '2026-09-06', time: '', place: '', cat: 'Sosial' },
    { title: 'Fogging Nyamuk DBD', date: '2026-09-20', time: '', place: '', cat: 'Kesehatan' }
  ],
  assets: [
    ['Balai Warga', '1 unit', 'Blok A', 'Gedung', 'home_work', 'Baik'], ['Lapangan Badminton', '2 lapangan', 'Area Utama', 'Fasilitas', 'sports_tennis', 'Baik'],
    ['Taman Bermain Anak', '1 area', 'Blok C', 'Fasilitas', 'park', 'Perlu Perbaikan'], ['Pos Security', '2 unit', 'Gerbang Utama & Belakang', 'Gedung', 'shield', 'Baik'],
    ['Genset 10 kVA', '1 unit', 'Balai Warga', 'Peralatan', 'bolt', 'Baik'], ['Kursi Lipat', '120 buah', 'Gudang Balai', 'Peralatan', 'chair', 'Baik'],
    ['Tenda Acara 4×6 m', '3 set', 'Gudang Balai', 'Peralatan', 'festival', 'Baik'], ['Sound System', '1 set', 'Balai Warga', 'Peralatan', 'speaker', 'Perlu Perbaikan']
  ].map(([nama, jml, lokasi, kategori, icon, kondisi]) => ({ nama, jml, lokasi, kategori, icon, kondisi })),
  social: [
    ['Tukang', 'Pak Darto — Renovasi & Bangunan', 'Renovasi rumah, plafon, cat, dan keramik. Rapi dan tepat waktu.', '4.8', 23],
    ['Tukang', 'Mas Ipin Service AC', 'Cuci, isi freon, dan bongkar pasang AC. Bisa datang hari yang sama.', '4.9', 31],
    ['Sekolah', 'TK Tunas Cendekia', 'TK dan playgroup 5 menit dari gerbang utama. Kelas kecil maksimal 15 anak.', '4.7', 12],
    ['Sekolah', 'SD Harapan Bangsa', 'SD swasta dengan program bilingual dan antar-jemput ke komplek.', '4.6', 18],
    ['Kesehatan', 'Klinik Pratama Sehat Keluarga', 'Dokter umum & gigi, buka sampai 21.00. Menerima BPJS.', '4.7', 27],
    ['Kuliner', 'Katering Bu Ani (Blok B2)', 'Katering harian dan nasi kotak acara warga. Pesan H-1.', '4.9', 40]
  ].map(([cat, nama, desc, rating, rec]) => ({ cat, nama, desc, rating, rec })),
  faq: [
    ['paguyuban', 'Apa itu paguyuban?', 'Paguyuban adalah wadah warga Teras Country untuk mengelola kepentingan bersama: keamanan, kebersihan, fasilitas umum, kegiatan sosial, dan komunikasi antarwarga. Pengurus dipilih dari dan oleh warga, lalu mengelola iuran secara transparan.'],
    ['paguyuban', 'Siapa saja pengurusnya?', 'Struktur terdiri dari Ketua, Wakil Ketua, Sekretaris, Bendahara, Ketua Koridor, dan Koordinator Bidang. Daftar lengkapnya ada di menu Struktur Paguyuban.'],
    ['paguyuban', 'Bagaimana menghubungi pengurus?', 'Datang ke sekretariat di Balai Warga (09.00–16.00), hubungi nomor sekretariat, atau sampaikan lewat menu Lapor Keluhan.'],
    ['ipl', 'Apa itu IPL?', 'IPL adalah iuran bulanan warga untuk membiayai keamanan, kebersihan, listrik dan air fasilitas umum, perawatan taman, serta pemeliharaan fasilitas komplek. Rincian pemakaiannya bisa dilihat di menu Laporan Keuangan.'],
    ['ipl', 'Berapa besar IPL?', 'Rp 75.000 per unit setiap bulan.'],
    ['ipl', 'Kapan tagihan terbit dan jatuh tempo?', 'Tagihan terbit setiap tanggal 1 dan jatuh tempo setiap tanggal 10 pada bulan yang sama.'],
    ['ipl', 'Bagaimana cara membayar?', 'Transfer bank ke rekening Koordinator Koridor masing-masing. Detail rekening ada di menu Pembayaran IPL. Pembayaran akan diverifikasi koordinator.'],
    ['ipl', 'Bagaimana jika terlambat membayar?', 'Tagihan tetap tercatat sebagai tunggakan dan terakumulasi tiap bulan. Hubungi bendahara bila ada kendala agar dicarikan solusi.'],
    ['tata', 'Apa jam operasional gerbang?', 'Gerbang utama dibuka 24 jam. Gerbang belakang dibuka pukul 05.00–22.00; di luar jam tersebut gunakan gerbang utama.'],
    ['tata', 'Bagaimana aturan untuk tamu?', 'Tamu wajib lapor dan menitipkan identitas di pos security. Warga bertanggung jawab atas tamu yang diundang, termasuk kendaraannya.'],
    ['tata', 'Apa aturan kebisingan?', 'Hindari kebisingan setelah pukul 22.00. Acara besar di rumah wajib diberitahukan ke pengurus minimal 3 hari sebelumnya.'],
    ['tata', 'Bagaimana aturan sampah?', 'Buang sampah pada tempatnya dan sesuai jadwal pengangkutan. Dilarang membuang sampah di selokan, taman, atau lahan kosong.'],
    ['tata', 'Bagaimana aturan parkir?', 'Parkir di dalam pagar rumah atau area yang ditentukan. Jangan menutup akses jalan, hidran, dan garasi warga lain.'],
    ['tata', 'Apakah renovasi perlu izin?', 'Ya. Ajukan ke pengurus sebelum memulai, termasuk jam kerja, jalur material, dan kebersihan jalan selama pengerjaan.'],
    ['tata', 'Bagaimana aturan hewan peliharaan?', 'Hewan peliharaan harus dijaga agar tidak mengganggu warga. Pemilik wajib membersihkan kotoran dan menjaga hewan tetap terkendali di area umum.'],
    ['tata', 'Apakah ada kerja bakti?', 'Ya, kerja bakti bulanan dilaksanakan hari Minggu. Jadwalnya diumumkan di menu Kegiatan dan Pengumuman.']
  ].map(([group, q, a]) => ({ group, q, a }))
}

const opts = o => Object.entries(o).map(([value, label]) => ({ value, label }))
const same = arr => arr.map(v => ({ value: v, label: v }))

// konfigurasi form admin per jenis konten
export const KINDS = {
  events: {
    coll: 'events', label: 'Kegiatan', icon: 'event', addLabel: 'Tambah Kegiatan',
    fields: [
      { key: 'title', label: 'Nama kegiatan', type: 'text', required: true },
      { key: 'date', label: 'Tanggal', type: 'date', required: true },
      { key: 'time', label: 'Jam', type: 'text', placeholder: 'Contoh: 07.00' },
      { key: 'place', label: 'Tempat', type: 'text', placeholder: 'Contoh: Balai Warga' },
      { key: 'cat', label: 'Kategori', type: 'select', options: same(Object.keys(EVENT_CATS)) }
    ],
    empty: { title: '', date: '', time: '', place: '', cat: 'Lingkungan' }
  },
  assets: {
    coll: 'assets', label: 'Aset Komplek', icon: 'inventory_2', addLabel: 'Tambah Aset',
    fields: [
      { key: 'nama', label: 'Nama aset', type: 'text', required: true },
      { key: 'jml', label: 'Jumlah', type: 'text', placeholder: 'Contoh: 2 unit' },
      { key: 'lokasi', label: 'Lokasi', type: 'text' },
      { key: 'kategori', label: 'Kategori', type: 'select', options: same(['Gedung', 'Fasilitas', 'Peralatan']) },
      { key: 'icon', label: 'Ikon', type: 'select', options: opts(ASSET_ICONS) },
      { key: 'kondisi', label: 'Kondisi', type: 'select', options: same(['Baik', 'Perlu Perbaikan']) }
    ],
    empty: { nama: '', jml: '', lokasi: '', kategori: 'Fasilitas', icon: 'inventory_2', kondisi: 'Baik' }
  },
  social: {
    coll: 'social', label: 'Info Sosial', icon: 'diversity_3', addLabel: 'Tambah Rekomendasi',
    fields: [
      { key: 'cat', label: 'Kategori', type: 'select', options: same(['Tukang', 'Sekolah', 'Kesehatan', 'Kuliner']) },
      { key: 'nama', label: 'Nama', type: 'text', required: true },
      { key: 'desc', label: 'Deskripsi', type: 'textarea' },
      { key: 'rating', label: 'Rating', type: 'text', placeholder: 'Contoh: 4.8' },
      { key: 'rec', label: 'Jumlah warga yang merekomendasikan', type: 'number' }
    ],
    empty: { cat: 'Tukang', nama: '', desc: '', rating: '', rec: 0 }
  },
  faq: {
    coll: 'faq', label: 'FAQ', icon: 'help', addLabel: 'Tambah FAQ',
    fields: [
      { key: 'group', label: 'Kelompok', type: 'select', options: Object.entries(FAQ_GROUPS).map(([value, g]) => ({ value, label: g.title })) },
      { key: 'q', label: 'Pertanyaan', type: 'text', required: true },
      { key: 'a', label: 'Jawaban', type: 'textarea', required: true }
    ],
    empty: { group: 'paguyuban', q: '', a: '' }
  }
}
const KEYS = Object.keys(KINDS)

export function createContent({ flash }) {
  const store = reactive({ ...Object.fromEntries(KEYS.map(k => [k, { docs: [], loaded: false }])), form: null, busy: false })
  const unsubs = {}

  function start() {
    KEYS.forEach(k => {
      if (unsubs[k]) return
      unsubs[k] = onSnapshot(collection(db, KINDS[k].coll), snap => {
        store[k].docs = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        store[k].loaded = true
      }, () => { store[k].loaded = true })
    })
  }
  function stop() { KEYS.forEach(k => { if (unsubs[k]) { unsubs[k](); delete unsubs[k] } }) }

  // sumber data: dokumen database, atau data awal bila koleksi masih kosong
  const isDefault = k => store[k].docs.length === 0
  const source = k => (isDefault(k) ? DEFAULTS[k].map((d, i) => ({ ...d, id: 'default-' + i })) : store[k].docs)

  // ── tampilan warga ──
  const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
  const evView = d => {
    const [y, m, day] = (d.date || '').split('-').map(Number)
    const [color, tint] = EVENT_CATS[d.cat] || EVENT_CATS.Lainnya
    return { id: d.id, day: day ? String(day).padStart(2, '0') : '—', mon: MON[m - 1] || '', dateLabel: day ? day + ' ' + MONTH_FULL[m - 1] + ' ' + y : '', title: d.title, time: d.time || '', place: d.place || '', cat: d.cat || 'Lainnya', color, tint }
  }
  const eventsAll = computed(() => source('events').filter(d => d.date).slice().sort((a, b) => a.date.localeCompare(b.date)))
  // data awal dipertahankan seperti semula: 4 kegiatan pertama = akan datang, sisanya = telah berlangsung
  const defUpcoming = d => Number(String(d.id).slice(8)) < 4
  const eventsUpcoming = computed(() => {
    const t = todayStr()
    return eventsAll.value.filter(d => (isDefault('events') ? defUpcoming(d) : d.date >= t)).map(evView)
  })
  const eventsPast = computed(() => {
    const t = todayStr()
    return eventsAll.value.filter(d => (isDefault('events') ? !defUpcoming(d) : d.date < t)).reverse().map(evView)
  })

  const assetsList = computed(() => source('assets').map(d => ({ id: d.id, nama: d.nama, jml: d.jml || '', lokasi: d.lokasi || '', kategori: d.kategori, icon: d.icon || 'inventory_2', kondisi: d.kondisi || 'Baik' })))
  const socialList = computed(() => source('social').map(d => ({ id: d.id, cat: d.cat, nama: d.nama, desc: d.desc || '', rating: d.rating || '', rec: d.rec || 0 })))
  const faqGroups = computed(() => Object.entries(FAQ_GROUPS).map(([key, g]) => ({
    ...g, key, items: source('faq').filter(d => d.group === key).slice().sort((a, b) => (a.order || 0) - (b.order || 0)).map(d => [d.q, d.a])
  })).filter(g => g.items.length))

  // ── admin ──
  function adminView(k) {
    const cfg = KINDS[k]
    const rows = (k === 'events' ? eventsAll.value.slice().reverse() : source(k)).map(d => {
      const base = { id: d.id, raw: d }
      if (k === 'events') { const v = evView(d); return { ...base, title: v.title, sub: [v.dateLabel, v.time, v.place].filter(Boolean).join(' · '), badge: v.cat, color: v.color, tint: v.tint } }
      if (k === 'assets') return { ...base, title: d.nama, sub: [d.jml, d.lokasi].filter(Boolean).join(' · '), badge: d.kondisi, color: d.kondisi === 'Baik' ? '#0A5C2C' : '#B4460F', tint: d.kondisi === 'Baik' ? '#DDF1E4' : '#FEEBDD' }
      if (k === 'social') return { ...base, title: d.nama, sub: d.desc, badge: d.cat, color: '#7048D6', tint: '#EEE8FD' }
      const g = FAQ_GROUPS[d.group] || FAQ_GROUPS.paguyuban
      return { ...base, title: d.q, sub: d.a, badge: g.title, color: g.color, tint: g.tint }
    })
    return { cfg, rows, isDefault: isDefault(k), loaded: store[k].loaded }
  }

  function openForm(k, raw) {
    const cfg = KINDS[k]
    store.form = raw && !String(raw.id).startsWith('default-')
      ? { kind: k, id: raw.id, values: Object.fromEntries(Object.keys(cfg.empty).map(f => [f, raw[f] ?? cfg.empty[f]])), order: raw.order }
      : { kind: k, id: null, values: { ...cfg.empty } }
  }
  function closeForm() { store.form = null }
  function setField(key, value) { store.form = { ...store.form, values: { ...store.form.values, [key]: value } } }

  async function save() {
    const f = store.form
    const cfg = KINDS[f.kind]
    const miss = cfg.fields.find(x => x.required && !String(f.values[x.key] ?? '').trim())
    if (miss) { flash('Lengkapi ' + miss.label.toLowerCase()); return }
    const data = {}
    cfg.fields.forEach(x => { const v = f.values[x.key]; data[x.key] = x.type === 'number' ? Number(v) || 0 : String(v ?? '').trim() })
    if (f.kind === 'faq') data.order = f.id ? (f.order || 0) : Math.max(-1, ...store.faq.docs.map(d => d.order || 0)) + 1
    store.busy = true
    try {
      if (f.id) await updateDoc(doc(db, cfg.coll, f.id), data)
      else await addDoc(collection(db, cfg.coll), data)
      store.form = null
      flash(f.id ? 'Perubahan disimpan' : 'Data ditambahkan')
    } catch (e) {
      flash('Gagal menyimpan data')
    } finally {
      store.busy = false
    }
  }
  async function remove(k, id) {
    if (String(id).startsWith('default-')) return
    if (!window.confirm('Hapus data ini?')) return
    try { await deleteDoc(doc(db, KINDS[k].coll, id)); flash('Data dihapus') } catch (e) { flash('Gagal menghapus data') }
  }
  async function seed(k) {
    // cegah data ganda bila tombol diketuk berulang atau data sudah ada
    if (store.busy || store[k].docs.length) return
    store.busy = true
    try {
      await Promise.all(DEFAULTS[k].map((d, i) => addDoc(collection(db, KINDS[k].coll), k === 'faq' ? { ...d, order: i } : d)))
      flash('Data awal dimuat')
    } catch (e) {
      flash('Gagal memuat data awal')
    } finally {
      store.busy = false
    }
  }

  return { start, stop, store, adminView, openForm, closeForm, setField, save, remove, seed, eventsUpcoming, eventsPast, assetsList, socialList, faqGroups }
}
