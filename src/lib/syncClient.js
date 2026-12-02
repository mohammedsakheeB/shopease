// Shared real-time store sync across tabs & devices (Vite local store + BroadcastChannel + storage fallback)

const CHANNEL_NAME = 'sarkar_supermarket_sync_v1';
let channel = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
  } catch {
    channel = null;
  }
}

const listeners = new Set();
let sseStarted = false;

function notifyListeners(slice, value) {
  for (const fn of listeners) {
    try {
      fn(slice, value);
    } catch {
      // Ignore subscriber error
    }
  }
}

function ensureRealtimeListeners() {
  if (typeof window === 'undefined' || sseStarted) return;
  sseStarted = true;

  if (channel) {
    channel.onmessage = (event) => {
      const { slice, value } = event.data || {};
      if (slice) notifyListeners(slice, value);
    };
  }

  window.addEventListener('storage', (e) => {
    if (e.key && e.key.startsWith('sarkar_sync_ping_')) {
      const slice = e.key.replace('sarkar_sync_ping_', '');
      notifyListeners(slice, null);
    }
  });

  if ('EventSource' in window) {
    try {
      const es = new EventSource('/api/events');
      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data || '{}');
          if (data.slice) {
            notifyListeners(data.slice, null);
          }
        } catch {
          // Ignore parse error
        }
      };
    } catch {
      // Ignore if SSE unsupported
    }
  }
}

export async function fetchRemoteSlice(slice) {
  try {
    const res = await fetch(`/api/store/${encodeURIComponent(slice)}`, {
      cache: 'no-store',
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return { ok: false, value: null };
    const json = await res.json();
    return { ok: true, value: json.value ?? null };
  } catch {
    return { ok: false, value: null };
  }
}

export async function pushRemoteSlice(slice, value, localKey) {
  if (localKey) {
    try {
      localStorage.setItem(localKey, JSON.stringify(value));
    } catch {
      // Ignore localStorage quota exceeded when large images are stored on server disk
    }
    try {
      localStorage.setItem(`sarkar_sync_ping_${slice}`, String(Date.now()));
    } catch {
      // Ignore
    }
  }

  if (channel) {
    try {
      channel.postMessage({ slice, value });
    } catch {
      // Ignore non-cloneable payload
    }
  }

  try {
    const res = await fetch(`/api/store/${encodeURIComponent(slice)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function subscribeToSlice(targetSlice, onUpdate) {
  ensureRealtimeListeners();
  const handler = async (slice, directValue) => {
    if (slice !== targetSlice) return;
    if (directValue !== null && directValue !== undefined) {
      onUpdate(directValue);
      return;
    }
    const remote = await fetchRemoteSlice(targetSlice);
    if (remote.ok && remote.value !== null && remote.value !== undefined) {
      onUpdate(remote.value);
    }
  };
  listeners.add(handler);
  return () => listeners.delete(handler);
}
