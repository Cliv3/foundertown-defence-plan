import AsyncStorage from "@react-native-async-storage/async-storage";

// Shared scoreboard, backed by the /api/scans serverless function (Neon Postgres).
// AsyncStorage is kept only as an offline cache so the board still renders without
// a connection — writes always go to the backend.

const CACHE_KEY = "ftdp.scoreboard.cache.v2";
const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE ?? "https://foundertown-defence-plan.vercel.app";
const ENDPOINT = `${API_BASE}/api/scans`;

async function readCache() {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function writeCache(entries) {
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(entries));
  } catch {
    // cache is best-effort
  }
}

// Returns { entries, offline } so the UI can show a sync indicator.
export async function getEntries() {
  try {
    const res = await fetch(ENDPOINT, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const entries = Array.isArray(data.scans) ? data.scans : [];
    await writeCache(entries);
    return { entries, offline: false };
  } catch {
    return { entries: await readCache(), offline: true };
  }
}

export async function addEntry(entry) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: entry.name,
      isTraitor: entry.isTraitor,
      confidence: entry.confidence,
      evidence: entry.evidence ?? "",
    }),
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(`save failed (${res.status}) ${msg}`);
  }
  const data = await res.json();
  const next = [data.scan, ...(await readCache())];
  await writeCache(next);
  return data.scan;
}

export async function clearEntries() {
  const res = await fetch(ENDPOINT, { method: "DELETE" });
  if (!res.ok) throw new Error(`clear failed (${res.status})`);
  await writeCache([]);
}
