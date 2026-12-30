import { createContext, useCallback, useContext, useState } from 'react';

const OfflineContext = createContext(null);
const QUEUE_KEY = 'civicpulse_offline_queue_v1';

function readQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function OfflineProvider({ children }) {
  const [isOffline, setIsOffline] = useState(false);
  const [queue, setQueue] = useState(() => readQueue());
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date().toISOString());

  const persistQueue = (next) => {
    setQueue(next);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  };

  const enqueueUpdate = useCallback((item) => {
    const entry = {
      id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      idempotencyKey: `sync-${item.complaintId}-v${item.baseVersion}-${Date.now()}`,
      queuedAt: new Date().toISOString(),
      ...item,
    };
    setQueue((prev) => {
      const next = [...prev, entry];
      localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
      return next;
    });
    return entry;
  }, []);

  const clearQueue = useCallback((keep = []) => {
    persistQueue(keep);
    setLastSyncedAt(new Date().toISOString());
  }, []);

  const toggleOffline = useCallback(() => {
    setIsOffline((prev) => !prev);
  }, []);

  return (
    <OfflineContext.Provider
      value={{
        isOffline,
        setIsOffline,
        toggleOffline,
        queue,
        enqueueUpdate,
        clearQueue,
        isSyncing,
        setIsSyncing,
        lastSyncedAt,
      }}
    >
      {children}
    </OfflineContext.Provider>
  );
}

export function useOffline() {
  const ctx = useContext(OfflineContext);
  if (!ctx) throw new Error('useOffline must be used within OfflineProvider');
  return ctx;
}
