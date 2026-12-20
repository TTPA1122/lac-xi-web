import type { Auth, User } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export type FirebaseServices = {
  auth: Auth
  db: Firestore
  authSdk: typeof import('firebase/auth')
  firestoreSdk: typeof import('firebase/firestore')
}

let servicesPromise: Promise<FirebaseServices> | undefined

export function hasFirebaseConfig(): boolean {
  return Object.values(firebaseConfig).every((value) => Boolean(value))
}

export function getFirebaseServices(): Promise<FirebaseServices> {
  if (!hasFirebaseConfig()) {
    return Promise.reject(new Error('Chưa cấu hình Firebase'))
  }

  servicesPromise ??= Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]).then(([appSdk, authSdk, firestoreSdk]) => {
    const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(firebaseConfig)
    const auth = authSdk.getAuth(app)
    const db = firestoreSdk.getFirestore(app)
    if (import.meta.env.VITE_FIREBASE_EMULATORS === 'true') {
      const host = import.meta.env.VITE_FIREBASE_EMULATOR_HOST || '127.0.0.1'
      authSdk.connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true })
      firestoreSdk.connectFirestoreEmulator(db, host, 8080)
    }
    return {
      auth,
      db,
      authSdk,
      firestoreSdk,
    }
  })

  return servicesPromise
}

export async function watchAuth(callback: (user: User | null) => void): Promise<() => void> {
  const { auth, authSdk } = await getFirebaseServices()
  return authSdk.onAuthStateChanged(auth, callback)
}

export async function signInWithGoogle(): Promise<void> {
  const { auth, authSdk } = await getFirebaseServices()
  await authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider())
}

export async function signOutUser(): Promise<void> {
  const { auth, authSdk } = await getFirebaseServices()
  await authSdk.signOut(auth)
}
