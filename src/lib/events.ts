import type { User } from 'firebase/auth'
import type { EnvelopeRow } from './envelopes'
import { getFirebaseServices } from './firebase'
import { shuffle } from './random'

export type LuckyEvent = {
  id: string
  ownerId: string
  ownerName: string
  title: string
  budget: number
  rows: EnvelopeRow[]
  envelopes: number[]
  status: 'open' | 'closed'
  createdAt: unknown
}

export type EventClaim = {
  index: number
  amount: number
  name: string
  uid: string | null
  createdAt: unknown
}

export const EVENT_RETENTION_DAYS = 30

type EventInput = {
  title: string
  budget: number
  rows: EnvelopeRow[]
  envelopes: number[]
  user: User
}

export async function createEvent({ title, budget, rows, envelopes, user }: EventInput) {
  const { db, firestoreSdk } = await getFirebaseServices()
  const eventRef = firestoreSdk.doc(firestoreSdk.collection(db, 'events'))
  await firestoreSdk.setDoc(eventRef, {
    ownerId: user.uid,
    ownerName: user.displayName ?? user.email ?? 'Người tổ chức',
    title,
    budget,
    rows,
    envelopes: shuffle(envelopes),
    status: 'open',
    createdAt: firestoreSdk.serverTimestamp(),
  })
  return eventRef.id
}

export function isEventExpired(createdAt: unknown, now = Date.now()): boolean {
  const millis = timestampValue(createdAt)
  return millis !== 0 && now - millis > EVENT_RETENTION_DAYS * 86_400_000
}

export async function loadEvents(ownerId: string): Promise<LuckyEvent[]> {
  const { db, firestoreSdk } = await getFirebaseServices()
  const snapshot = await firestoreSdk.getDocs(
    firestoreSdk.query(
      firestoreSdk.collection(db, 'events'),
      firestoreSdk.where('ownerId', '==', ownerId),
    ),
  )
  const events = snapshot.docs.map((document) => ({ id: document.id, ...document.data() }) as LuckyEvent)
  const expired: LuckyEvent[] = []
  const kept: LuckyEvent[] = []
  for (const event of events) {
    (isEventExpired(event.createdAt) ? expired : kept).push(event)
  }
  await Promise.allSettled(expired.map((event) => deleteEvent(event.id)))
  return kept.sort((a, b) => timestampValue(b.createdAt) - timestampValue(a.createdAt))
}

export async function loadEvent(eventId: string): Promise<LuckyEvent | null> {
  const { db, firestoreSdk } = await getFirebaseServices()
  const snapshot = await firestoreSdk.getDoc(firestoreSdk.doc(db, 'events', eventId))
  return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as LuckyEvent) : null
}

export async function watchEvent(
  eventId: string,
  callback: (event: LuckyEvent | null) => void,
  onError?: (cause: Error) => void,
): Promise<() => void> {
  const { db, firestoreSdk } = await getFirebaseServices()
  return firestoreSdk.onSnapshot(
    firestoreSdk.doc(db, 'events', eventId),
    (snapshot) => callback(snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as LuckyEvent) : null),
    onError,
  )
}

export async function watchClaims(
  eventId: string,
  callback: (claims: EventClaim[]) => void,
): Promise<() => void> {
  const { db, firestoreSdk } = await getFirebaseServices()
  return firestoreSdk.onSnapshot(
    firestoreSdk.collection(db, 'events', eventId, 'claims'),
    (snapshot) => callback(snapshot.docs.map((document) => document.data() as EventClaim)),
  )
}

export async function claimEnvelope({
  eventId,
  event,
  preferredIndex,
  name,
  user,
}: {
  eventId: string
  event: LuckyEvent
  preferredIndex: number
  name: string
  user: User | null
}): Promise<EventClaim> {
  const { db, firestoreSdk } = await getFirebaseServices()
  const claimsCollection = firestoreSdk.collection(db, 'events', eventId, 'claims')
  const currentClaims = await firestoreSdk.getDocs(claimsCollection)
  const claimedIndexes = new Set(currentClaims.docs.map((document) => Number(document.id)))
  const freeIndexes = event.envelopes
    .map((_, index) => index)
    .filter((index) => !claimedIndexes.has(index))
  const candidates = [
    ...(freeIndexes.includes(preferredIndex) ? [preferredIndex] : []),
    ...freeIndexes.filter((index) => index !== preferredIndex),
  ]

  return firestoreSdk.runTransaction(db, async (transaction) => {
    for (const index of candidates.slice(0, 5)) {
      const claimRef = firestoreSdk.doc(claimsCollection, String(index))
      const existingClaim = await transaction.get(claimRef)
      if (existingClaim.exists()) continue

      const claim = {
        index,
        amount: event.envelopes[index],
        name: name.trim(),
        uid: user?.uid ?? null,
        createdAt: firestoreSdk.serverTimestamp(),
      }
      transaction.set(claimRef, claim)
      return { ...claim, createdAt: new Date() }
    }

    throw new Error('Bao lì xì vừa được người khác rút. Vui lòng chọn lại nhé!')
  })
}

export async function setEventStatus(eventId: string, status: 'open' | 'closed') {
  const { db, firestoreSdk } = await getFirebaseServices()
  await firestoreSdk.updateDoc(firestoreSdk.doc(db, 'events', eventId), { status })
}

export async function deleteEvent(eventId: string) {
  const { db, firestoreSdk } = await getFirebaseServices()
  const eventRef = firestoreSdk.doc(db, 'events', eventId)
  const claims = await firestoreSdk.getDocs(
    firestoreSdk.collection(db, 'events', eventId, 'claims'),
  )
  const batch = firestoreSdk.writeBatch(db)
  claims.docs.forEach((claim) => batch.delete(claim.ref))
  batch.delete(eventRef)
  await batch.commit()
}

function timestampValue(timestamp: unknown): number {
  if (timestamp && typeof timestamp === 'object' && 'toMillis' in timestamp) {
    return (timestamp as { toMillis: () => number }).toMillis()
  }
  return 0
}
