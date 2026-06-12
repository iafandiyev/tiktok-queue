import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  deleteDoc, 
  updateDoc, 
  query, 
  orderBy, 
  onSnapshot,
  addDoc
} from "firebase/firestore";
import { QueueItem, Batch, AdminLog, Stats } from "./types";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

// Check if Firebase configs are provided
const isFirebaseConfigured = !!(
  typeof window !== 'undefined' &&
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);

let app;
let db: any = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app);
  } catch (error) {
    console.error("Firebase initialization failed, falling back to File/LocalStorage:", error);
    db = null;
  }
}

// ----------------------------------------------------
// API Helpers (for File Storage)
// ----------------------------------------------------

const callApi = async (action: "get" | "save", payload?: any) => {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch("/api/db", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
      cache: 'no-store'
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
};

// LocalStorage Helper Keys
const STORAGE_KEYS = {
  QUEUE: "tiktok_music_queue",
  HISTORY: "tiktok_music_history",
  LOGS: "tiktok_music_logs",
  COUNTER: "tiktok_music_counter"
};

// Helper to check if window is available
const isClient = typeof window !== 'undefined';

// Local Storage Helper functions
const getLocalData = <T>(key: string, defaultValue: T): T => {
  if (!isClient) return defaultValue;
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : defaultValue;
};

const setLocalData = <T>(key: string, data: T): void => {
  if (!isClient) return;
  localStorage.setItem(key, JSON.stringify(data));
  // Dispatch custom storage update event for cross-tab sync
  window.dispatchEvent(new Event("local-db-updated"));
};

// ----------------------------------------------------
// Public DB Interface
// ----------------------------------------------------

export const isFirebaseEnabled = (): boolean => {
  return db !== null;
};

export type StorageMode = "firebase" | "file" | "local";

export const getStorageMode = async (): Promise<StorageMode> => {
  if (db) return "firebase";
  const apiData = await callApi("get");
  if (apiData) return "file";
  return "local";
};

// 1. Get Queue
export const getQueue = async (): Promise<QueueItem[]> => {
  if (db) {
    try {
      const q = query(collection(db, "queue"), orderBy("timestamp", "asc"));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as QueueItem));
    } catch (e) {
      console.warn("Firestore error, trying file storage:", e);
    }
  }

  // Try File API
  const apiData = await callApi("get");
  if (apiData && apiData.queue) {
    return apiData.queue;
  }

  return getLocalData<QueueItem[]>(STORAGE_KEYS.QUEUE, []);
};

// 2. Add Queue Item
export const addQueueItem = async (link: string): Promise<QueueItem> => {
  const now = new Date();
  const dateStr = now.toLocaleDateString("az-AZ", { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = now.toLocaleTimeString("az-AZ", { hour: '2-digit', minute: '2-digit' });
  const timestamp = now.getTime();
  
  let nextNumber = 1;
  const currentQueue = await getQueue();
  
  // Try to get counter from File first, then LocalStorage
  let currentCounter = getLocalData<number>(STORAGE_KEYS.COUNTER, 0);
  const apiDataForCounter = await callApi("get");
  if (apiDataForCounter && typeof apiDataForCounter.counter === 'number') {
    currentCounter = apiDataForCounter.counter;
  }

  if (currentQueue.length > 0) {
    nextNumber = Math.max(...currentQueue.map(item => item.number)) + 1;
  } else {
    nextNumber = currentCounter + 1;
  }
  
  // Update local counter
  setLocalData<number>(STORAGE_KEYS.COUNTER, nextNumber);

  const newItem: Omit<QueueItem, "id"> = {
    number: nextNumber,
    link,
    date: dateStr,
    time: timeStr,
    status: "Gözləyir",
    timestamp
  };

  let id = Math.random().toString(36).substring(2, 11);

  // 1. Try Firebase
  if (db) {
    try {
      const docRef = doc(collection(db, "queue"));
      id = docRef.id;
      await setDoc(docRef, newItem);
      await addLog("Növbəyə Əlavə Edildi", `Yeni link əlavə olundu: ${link} (#${nextNumber})`);
      return { id, ...newItem };
    } catch (e) {
      console.warn("Firestore write error, trying file storage:", e);
    }
  }

  // 2. Try File API
  const apiData = await callApi("get");
  if (apiData) {
    const createdItem: QueueItem = { id, ...newItem };
    apiData.queue.push(createdItem);
    apiData.counter = nextNumber;
    await callApi("save", apiData);
    await addLog("Növbəyə Əlavə Edildi", `Yeni link əlavə olundu: ${link} (#${nextNumber})`);
    return createdItem;
  }

  // 3. Local Storage fallback
  const queue = getLocalData<QueueItem[]>(STORAGE_KEYS.QUEUE, []);
  const createdItem: QueueItem = { id, ...newItem };
  queue.push(createdItem);
  setLocalData<QueueItem[]>(STORAGE_KEYS.QUEUE, queue);
  await addLog("Növbəyə Əlavə Edildi", `Yeni link əlavə olundu: ${link} (#${nextNumber})`);
  return createdItem;
};

// 3. Update Queue Item Status
export const updateQueueItemStatus = async (
  id: string, 
  status: QueueItem['status']
): Promise<void> => {
  let linkName = "";
  let itemNum = 0;
  
  const currentQueue = await getQueue();
  const item = currentQueue.find(i => i.id === id);
  if (item) {
    linkName = item.link;
    itemNum = item.number;
  }

  if (db) {
    try {
      const docRef = doc(db, "queue", id);
      await updateDoc(docRef, { status });
      await addLog("Status Dəyişdirildi", `#${itemNum} növbəli elementin statusu '${status}' olaraq yeniləndi`);
      return;
    } catch (e) {
      console.warn("Firestore update error, trying file storage:", e);
    }
  }

  // Try File API
  const apiData = await callApi("get");
  if (apiData) {
    apiData.queue = apiData.queue.map((item: any) => 
      item.id === id ? { ...item, status } : item
    );
    await callApi("save", apiData);
    await addLog("Status Dəyişdirildi", `#${itemNum} növbəli elementin statusu '${status}' olaraq yeniləndi`);
    return;
  }

  const queue = getLocalData<QueueItem[]>(STORAGE_KEYS.QUEUE, []);
  const updatedQueue = queue.map(item => 
    item.id === id ? { ...item, status } : item
  );
  setLocalData<QueueItem[]>(STORAGE_KEYS.QUEUE, updatedQueue);
  await addLog("Status Dəyişdirildi", `#${itemNum} növbəli elementin statusu '${status}' olaraq yeniləndi`);
};

// 4. Delete Queue Item
export const deleteQueueItem = async (id: string): Promise<void> => {
  let itemNum = 0;
  const currentQueue = await getQueue();
  const item = currentQueue.find(i => i.id === id);
  if (item) itemNum = item.number;

  if (db) {
    try {
      const docRef = doc(db, "queue", id);
      await deleteDoc(docRef);
      await addLog("Silindi", `#${itemNum} növbəli element silindi`);
      return;
    } catch (e) {
      console.warn("Firestore delete error, trying file storage:", e);
    }
  }

  // Try File API
  const apiData = await callApi("get");
  if (apiData) {
    apiData.queue = apiData.queue.filter((item: any) => item.id !== id);
    await callApi("save", apiData);
    await addLog("Silindi", `#${itemNum} növbəli element silindi`);
    return;
  }

  const queue = getLocalData<QueueItem[]>(STORAGE_KEYS.QUEUE, []);
  const updatedQueue = queue.filter(item => item.id !== id);
  setLocalData<QueueItem[]>(STORAGE_KEYS.QUEUE, updatedQueue);
  await addLog("Silindi", `#${itemNum} növbəli element silindi`);
};

// 5. Edit Queue Item (TikTok Link)
export const editQueueItem = async (id: string, link: string): Promise<void> => {
  let itemNum = 0;
  const currentQueue = await getQueue();
  const item = currentQueue.find(i => i.id === id);
  if (item) itemNum = item.number;

  if (db) {
    try {
      const docRef = doc(db, "queue", id);
      await updateDoc(docRef, { link });
      await addLog("Redaktə Edildi", `#${itemNum} növbəli elementin linki redaktə olundu: ${link}`);
      return;
    } catch (e) {
      console.warn("Firestore edit error, trying file storage:", e);
    }
  }

  // Try File API
  const apiData = await callApi("get");
  if (apiData) {
    apiData.queue = apiData.queue.map((item: any) => 
      item.id === id ? { ...item, link } : item
    );
    await callApi("save", apiData);
    await addLog("Redaktə Edildi", `#${itemNum} növbəli elementin linki redaktə olundu: ${link}`);
    return;
  }

  const queue = getLocalData<QueueItem[]>(STORAGE_KEYS.QUEUE, []);
  const updatedQueue = queue.map(item => 
    item.id === id ? { ...item, link } : item
  );
  setLocalData<QueueItem[]>(STORAGE_KEYS.QUEUE, updatedQueue);
  await addLog("Redaktə Edildi", `#${itemNum} növbəli elementin linki redaktə olundu: ${link}`);
};

// 6. Archive Queue ("Mahnılar Yükləndi")
export const archiveQueue = async (): Promise<Batch> => {
  const currentQueue = await getQueue();
  if (currentQueue.length === 0) {
    throw new Error("Növbədə heç bir mahnı yoxdur!");
  }

  const now = new Date();
  const dateStr = now.toLocaleDateString("az-AZ", { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = now.toLocaleTimeString("az-AZ", { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const timestamp = now.getTime();
  const batchId = `BATCH-${timestamp.toString().substring(5)}`;

  const newBatch: Batch = {
    id: batchId,
    date: dateStr,
    time: timeStr,
    links: currentQueue.map(item => item.link),
    itemCount: currentQueue.length,
    timestamp
  };

  // Archive in Firebase
  if (db) {
    try {
      // 1. Save to history
      const batchDocRef = doc(collection(db, "history"), batchId);
      await setDoc(batchDocRef, newBatch);

      // 2. Clear current queue
      for (const item of currentQueue) {
        const itemRef = doc(db, "queue", item.id);
        await deleteDoc(itemRef);
      }

      // 3. Reset local and remote counters
      setLocalData<number>(STORAGE_KEYS.COUNTER, 0);

      await addLog("Mahnılar Yükləndi Sıfırlaması", `Aktiv növbə tarixçəyə köçürüldü (${currentQueue.length} mahnı) və növbə sıfırlandı`);
      return newBatch;
    } catch (e) {
      console.warn("Firestore archive error, trying file storage:", e);
    }
  }

  // Try File API
  const apiData = await callApi("get");
  if (apiData) {
    apiData.history.push(newBatch);
    apiData.queue = [];
    apiData.counter = 0;
    await callApi("save", apiData);
    setLocalData<number>(STORAGE_KEYS.COUNTER, 0);
    await addLog("Mahnılar Yükləndi Sıfırlaması", `Aktiv növbə tarixçəyə köçürüldü (${currentQueue.length} mahnı) və növbə sıfırlandı`);
    return newBatch;
  }

  // Local storage archive fallback
  const history = getLocalData<Batch[]>(STORAGE_KEYS.HISTORY, []);
  history.push(newBatch);
  setLocalData<Batch[]>(STORAGE_KEYS.HISTORY, history);

  // Clear queue
  setLocalData<QueueItem[]>(STORAGE_KEYS.QUEUE, []);
  
  // Reset sequence counter to 0
  setLocalData<number>(STORAGE_KEYS.COUNTER, 0);

  await addLog("Mahnılar Yükləndi Sıfırlaması", `Aktiv növbə tarixçəyə köçürüldü (${currentQueue.length} mahnı) və növbə sıfırlandı`);
  return newBatch;
};

// 7. Get History Batches
export const getHistory = async (): Promise<Batch[]> => {
  if (db) {
    try {
      const q = query(collection(db, "history"), orderBy("timestamp", "desc"));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data() as Batch);
    } catch (e) {
      console.warn("Firestore history error, trying file storage:", e);
    }
  }

  // Try File API
  const apiData = await callApi("get");
  if (apiData && apiData.history) {
    return apiData.history.sort((a: any, b: any) => b.timestamp - a.timestamp);
  }

  const history = getLocalData<Batch[]>(STORAGE_KEYS.HISTORY, []);
  return history.sort((a, b) => b.timestamp - a.timestamp);
};

// 8. Delete History Batch
export const deleteHistoryBatch = async (batchId: string): Promise<void> => {
  if (db) {
    try {
      const docRef = doc(db, "history", batchId);
      await deleteDoc(docRef);
      await addLog("Tarixçə Silindi", `${batchId} ID-li tarixçə paketi silindi`);
      return;
    } catch (e) {
      console.warn("Firestore history delete error, trying file storage:", e);
    }
  }

  // Try File API
  const apiData = await callApi("get");
  if (apiData) {
    apiData.history = apiData.history.filter((b: any) => b.id !== batchId);
    await callApi("save", apiData);
    await addLog("Tarixçə Silindi", `${batchId} ID-li tarixçə paketi silindi`);
    return;
  }

  const history = getLocalData<Batch[]>(STORAGE_KEYS.HISTORY, []);
  const updatedHistory = history.filter(b => b.id !== batchId);
  setLocalData<Batch[]>(STORAGE_KEYS.HISTORY, updatedHistory);
  await addLog("Tarixçə Silindi", `${batchId} ID-li tarixçə paketi silindi`);
};

// 9. Get Admin Logs
export const getLogs = async (): Promise<AdminLog[]> => {
  if (db) {
    try {
      const q = query(collection(db, "logs"), orderBy("epoch", "desc"));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AdminLog));
    } catch (e) {
      console.warn("Firestore logs error, trying file storage:", e);
    }
  }

  // Try File API
  const apiData = await callApi("get");
  if (apiData && apiData.logs) {
    return apiData.logs.sort((a: any, b: any) => b.epoch - a.epoch);
  }

  const logs = getLocalData<AdminLog[]>(STORAGE_KEYS.LOGS, []);
  return logs.sort((a, b) => b.epoch - a.epoch);
};

// 10. Clear Logs
export const clearLogs = async (): Promise<void> => {
  if (db) {
    try {
      const snapshot = await getDocs(collection(db, "logs"));
      for (const d of snapshot.docs) {
        await deleteDoc(doc(db, "logs", d.id));
      }
      return;
    } catch (e) {
      console.warn("Firestore clear logs error, trying file storage:", e);
    }
  }

  // Try File API
  const apiData = await callApi("get");
  if (apiData) {
    apiData.logs = [];
    await callApi("save", apiData);
    return;
  }

  setLocalData<AdminLog[]>(STORAGE_KEYS.LOGS, []);
};

// 11. Add Admin Log
export const addLog = async (action: string, details: string): Promise<void> => {
  const now = new Date();
  const dateStr = now.toLocaleDateString("az-AZ", { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = now.toLocaleTimeString("az-AZ", { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const logTime = `${dateStr} - ${timeStr}`;
  const epoch = now.getTime();

  const newLog: Omit<AdminLog, "id"> = {
    action,
    details,
    timestamp: logTime,
    epoch
  };

  if (db) {
    try {
      await addDoc(collection(db, "logs"), newLog);
      return;
    } catch (e) {
      console.warn("Firestore log write error, trying file storage:", e);
    }
  }

  // Try File API
  const apiData = await callApi("get");
  if (apiData) {
    const logId = Math.random().toString(36).substring(2, 11);
    apiData.logs.push({ id: logId, ...newLog });
    // Limit to 200 logs
    if (apiData.logs.length > 200) {
      apiData.logs.sort((a: any, b: any) => b.epoch - a.epoch);
      apiData.logs.splice(200);
    }
    await callApi("save", apiData);
    return;
  }

  const logs = getLocalData<AdminLog[]>(STORAGE_KEYS.LOGS, []);
  logs.push({ id: Math.random().toString(36).substring(2, 11), ...newLog });
  // Limit to 200 logs to prevent LocalStorage bloat
  if (logs.length > 200) {
    logs.sort((a, b) => b.epoch - a.epoch);
    logs.splice(200);
  }
  setLocalData<AdminLog[]>(STORAGE_KEYS.LOGS, logs);
};

// 12. Real-time Subscription to Queue
export const subscribeQueue = (callback: (items: QueueItem[]) => void): (() => void) => {
  let unsubscribeFirestore: (() => void) | null = null;
  let isUsingFileOrLocal = false;
  let unsubscribeLocal: (() => void) | null = null;
  let pollInterval: any = null;

  const setupFileOrLocalFallback = () => {
    isUsingFileOrLocal = true;
    
    // Polling function for File Storage
    const pollFile = async () => {
      const apiData = await callApi("get");
      if (apiData && apiData.queue) {
        callback(apiData.queue);
      } else {
        // Fallback to LocalStorage if API fails
        callback(getLocalData<QueueItem[]>(STORAGE_KEYS.QUEUE, []));
      }
    };

    const handleUpdate = () => {
      pollFile();
    };

    if (isClient) {
      window.addEventListener("local-db-updated", handleUpdate);
      window.addEventListener("storage", handleUpdate);
      
      // Initial call
      pollFile();
      
      // Start polling every 3 seconds for cross-device sync
      pollInterval = setInterval(pollFile, 3000);
    }

    return () => {
      if (isClient) {
        window.removeEventListener("local-db-updated", handleUpdate);
        window.removeEventListener("storage", handleUpdate);
        if (pollInterval) clearInterval(pollInterval);
      }
    };
  };

  if (db) {
    try {
      const q = query(collection(db, "queue"), orderBy("timestamp", "asc"));
      unsubscribeFirestore = onSnapshot(q, (snapshot) => {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as QueueItem));
        callback(items);
      }, (error) => {
        console.warn("Firestore subscription failed, switching to file/local fallback", error);
        if (!isUsingFileOrLocal) {
          unsubscribeLocal = setupFileOrLocalFallback();
        }
      });
    } catch (e) {
      console.warn("Failed to subscribe to Firestore, using file/local fallback", e);
      unsubscribeLocal = setupFileOrLocalFallback();
    }
  } else {
    unsubscribeLocal = setupFileOrLocalFallback();
  }

  return () => {
    if (unsubscribeFirestore) unsubscribeFirestore();
    if (unsubscribeLocal) unsubscribeLocal();
    if (pollInterval) clearInterval(pollInterval);
  };
};

// 13. Get Dashboard Statistics
export const getStats = async (): Promise<Stats> => {
  const currentQueue = await getQueue();
  const history = await getHistory();
  const logs = await getLogs();

  // Total links submitted is current queue + all links in history
  const totalHistoryCount = history.reduce((acc, batch) => acc + batch.links.length, 0);
  const totalLinks = currentQueue.length + totalHistoryCount;

  // Today's links calculation
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayTimestamp = todayStart.getTime();

  // Filter current queue items added today
  const queueToday = currentQueue.filter(item => item.timestamp >= todayTimestamp).length;

  // Filter history batches added today
  const historyToday = history
    .filter(batch => batch.timestamp >= todayTimestamp)
    .reduce((acc, batch) => acc + batch.links.length, 0);

  const todayLinks = queueToday + historyToday;

  // Last activity from logs
  const lastActivity = logs.length > 0 ? logs[0].timestamp : "Fəaliyyət yoxdur";

  return {
    totalLinks,
    todayLinks,
    lastActivity
  };
};
