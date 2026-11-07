// Usage: IMPORT_EMAIL=... IMPORT_PASSWORD=... node --env-file=.env scripts/import-residents.mjs <residents.json> [--dry]
// Login harus akun dengan role 'pengurus'. Doc id deterministik (K{koridor}-{blok}) → aman dijalankan ulang.
import { readFileSync } from 'node:fs'
import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, writeBatch, doc } from 'firebase/firestore'

const [file, flag] = process.argv.slice(2)
const rows = JSON.parse(readFileSync(file, 'utf8'))
if (flag === '--dry') { console.log(`dry run: ${rows.length} dokumen`); process.exit(0) }

const app = initializeApp({
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  appId: process.env.VITE_FIREBASE_APP_ID
})
await signInWithEmailAndPassword(getAuth(app), process.env.IMPORT_EMAIL, process.env.IMPORT_PASSWORD)
const db = getFirestore(app)

for (let i = 0; i < rows.length; i += 400) {
  const batch = writeBatch(db)
  rows.slice(i, i + 400).forEach(({ id, ...d }) => batch.set(doc(db, 'residents', id), d, { merge: true }))
  await batch.commit()
  console.log(`ditulis ${Math.min(i + 400, rows.length)}/${rows.length}`)
}
process.exit(0)
