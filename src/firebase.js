import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { getStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const app = initializeApp(firebaseConfig)

export const db = getFirestore(app)
export const auth = getAuth(app)
export const storage = getStorage(app)

// Buat akun login baru tanpa mengeluarkan pengurus yang sedang masuk: pakai instance app terpisah.
// Dokumen profil dibuat oleh akun baru itu sendiri (sesuai aturan Firestore: role 'warga'), lalu dinaikkan role-nya oleh pemanggil.
// Pendaftaran mandiri warga: akun dibuat dengan role 'pending', lalu langsung keluar sampai disetujui pengurus.
// Mengembalikan status: 'new' | 'repaired' (akun lama tanpa profil dilengkapi) | 'pending' | 'warga' | 'pengurus' | 'ditolak'.
// Kalau nomor sudah terdaftar, sandi yang sama dipakai untuk memeriksa/melengkapi profil (pendaftaran sebelumnya bisa gagal di tengah jalan).
export async function registerPending(email, password, profile) {
  let cred, existed = false
  try { cred = await createUserWithEmailAndPassword(auth, email, password) }
  catch (e) {
    if (e.code !== 'auth/email-already-in-use') throw e
    existed = true
    cred = await signInWithEmailAndPassword(auth, email, password) // salah sandi → auth/invalid-credential
  }
  try {
    const ref = doc(db, 'users', cred.user.uid)
    const snap = await getDoc(ref)
    if (snap.exists()) return snap.data().role
    await setDoc(ref, { ...profile, email, role: 'pending' })
    return existed ? 'repaired' : 'new'
  } finally { await signOut(auth) }
}

export async function createAccountSeparately(email, password, profile) {
  const second = initializeApp(firebaseConfig, 'account-creator-' + Date.now())
  const a = getAuth(second)
  try {
    const cred = await createUserWithEmailAndPassword(a, email, password)
    await setDocAs(getFirestore(second), cred.user.uid, { ...profile, email, role: 'pending' })
    return cred.user.uid
  } finally {
    try { await signOut(a) } catch (e) { /* abaikan */ }
  }
}
import { doc, setDoc, getDoc } from 'firebase/firestore'
const setDocAs = (dbx, uid, data) => setDoc(doc(dbx, 'users', uid), data)
