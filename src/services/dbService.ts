import { SpeakingAttempt } from '../types';

const DB_NAME = 'gept_echo_db';
const DB_VERSION = 1;
const STORE_ATTEMPTS = 'attempts';
const STORE_AUDIOS = 'audios';

interface StoredAudio {
  id: string;
  blob: Blob;
  mimeType: string;
}

// 備援記憶體儲存（避免部分無痕模式禁用 IndexedDB 時當機）
const memoryAttempts = new Map<string, SpeakingAttempt>();
const memoryAudios = new Map<string, Blob>();

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_ATTEMPTS)) {
          const store = db.createObjectStore(STORE_ATTEMPTS, { keyPath: 'id' });
          store.createIndex('by_article', 'articleId', { unique: false });
          store.createIndex('by_createdAt', 'createdAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_AUDIOS)) {
          db.createObjectStore(STORE_AUDIOS, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveAttemptWithAudio(
  attempt: SpeakingAttempt,
  audioBlob?: Blob
): Promise<void> {
  memoryAttempts.set(attempt.id, attempt);
  if (audioBlob) {
    memoryAudios.set(attempt.id, audioBlob);
  }

  const db = await openDb();
  if (!db) return;

  return new Promise((resolve, reject) => {
    const stores = audioBlob ? [STORE_ATTEMPTS, STORE_AUDIOS] : [STORE_ATTEMPTS];
    const tx = db.transaction(stores, 'readwrite');
    tx.objectStore(STORE_ATTEMPTS).put(attempt);
    if (audioBlob) {
      const record: StoredAudio = {
        id: attempt.id,
        blob: audioBlob,
        mimeType: audioBlob.type || attempt.audioMimeType || 'audio/webm',
      };
      tx.objectStore(STORE_AUDIOS).put(record);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function updateAttempt(attempt: SpeakingAttempt): Promise<void> {
  memoryAttempts.set(attempt.id, attempt);
  const db = await openDb();
  if (!db) return;

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_ATTEMPTS], 'readwrite');
    tx.objectStore(STORE_ATTEMPTS).put(attempt);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAllAttempts(): Promise<SpeakingAttempt[]> {
  const db = await openDb();
  if (!db) {
    return Array.from(memoryAttempts.values()).sort(
      (a, b) => b.createdAt - a.createdAt
    );
  }

  return new Promise((resolve) => {
    const tx = db.transaction([STORE_ATTEMPTS], 'readonly');
    const req = tx.objectStore(STORE_ATTEMPTS).getAll();
    req.onsuccess = () => {
      const list = (req.result as SpeakingAttempt[]) ?? [];
      resolve(list.sort((a, b) => b.createdAt - a.createdAt));
    };
    req.onerror = () => {
      resolve(
        Array.from(memoryAttempts.values()).sort(
          (a, b) => b.createdAt - a.createdAt
        )
      );
    };
  });
}

export async function loadAudioBlob(attemptId: string): Promise<Blob | null> {
  if (memoryAudios.has(attemptId)) {
    return memoryAudios.get(attemptId) ?? null;
  }
  const db = await openDb();
  if (!db) return null;

  return new Promise((resolve) => {
    const tx = db.transaction([STORE_AUDIOS], 'readonly');
    const req = tx.objectStore(STORE_AUDIOS).get(attemptId);
    req.onsuccess = () => {
      const record = req.result as StoredAudio | undefined;
      if (record?.blob) {
        memoryAudios.set(attemptId, record.blob);
        resolve(record.blob);
      } else {
        resolve(null);
      }
    };
    req.onerror = () => resolve(null);
  });
}

export async function deleteAttemptById(attemptId: string): Promise<void> {
  memoryAttempts.delete(attemptId);
  memoryAudios.delete(attemptId);

  const db = await openDb();
  if (!db) return;

  return new Promise((resolve) => {
    const tx = db.transaction([STORE_ATTEMPTS, STORE_AUDIOS], 'readwrite');
    tx.objectStore(STORE_ATTEMPTS).delete(attemptId);
    tx.objectStore(STORE_AUDIOS).delete(attemptId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}
