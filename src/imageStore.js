const DB_NAME = 'nyanpet_images_v1'
const STORE_NAME = 'images'
const DB_VERSION = 1

function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`
}

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function runTx(db, mode, runner) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode)
    const store = tx.objectStore(STORE_NAME)

    Promise.resolve()
      .then(() => runner(store))
      .then((result) => {
        tx.oncomplete = () => resolve(result)
        tx.onerror = () => reject(tx.error)
        tx.onabort = () => reject(tx.error)
      })
      .catch(reject)
  })
}

export async function putImages(files) {
  const imageFiles = (files || []).filter((f) => f && typeof f.type === 'string' && f.type.startsWith('image/'))
  if (imageFiles.length === 0) return []

  const db = await openDB()
  try {
    return await runTx(db, 'readwrite', (store) => {
      const ids = []
      for (const file of imageFiles) {
        const id = createId()
        ids.push(id)
        store.put({
          id,
          blob: file,
          type: file.type,
          name: file.name,
          createdAt: Date.now(),
        })
      }
      return ids
    })
  } finally {
    db.close()
  }
}

export async function getImageBlobs(ids) {
  const uniqueIds = Array.from(new Set((ids || []).filter(Boolean)))
  const map = new Map()
  if (uniqueIds.length === 0) return map

  const db = await openDB()
  try {
    return await runTx(db, 'readonly', (store) => {
      return Promise.all(
        uniqueIds.map(
          (id) =>
            new Promise((resolve) => {
              const req = store.get(id)
              req.onsuccess = () => {
                if (req.result?.blob) map.set(id, req.result.blob)
                resolve()
              }
              req.onerror = () => resolve()
            }),
        ),
      ).then(() => map)
    })
  } finally {
    db.close()
  }
}

export async function deleteImages(ids) {
  const uniqueIds = Array.from(new Set((ids || []).filter(Boolean)))
  if (uniqueIds.length === 0) return

  const db = await openDB()
  try {
    await runTx(db, 'readwrite', (store) => {
      for (const id of uniqueIds) store.delete(id)
    })
  } finally {
    db.close()
  }
}

export async function clearAllImages() {
  const db = await openDB()
  try {
    await runTx(db, 'readwrite', (store) => store.clear())
  } finally {
    db.close()
  }
}

