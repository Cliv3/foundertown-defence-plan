import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "ftdp.scoreboard.v1";

export async function getEntries() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function addEntry(entry) {
  const entries = await getEntries();
  const next = [entry, ...entries];
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export async function clearEntries() {
  await AsyncStorage.removeItem(KEY);
}
