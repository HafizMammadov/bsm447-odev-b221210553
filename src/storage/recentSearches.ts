import AsyncStorage from '@react-native-async-storage/async-storage';

const RECENT_SEARCHES_KEY = '@bsm447_recent_searches';
const MAX_SEARCHES = 5;

export async function getRecentSearches(): Promise<string[]> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
  } catch {
    throw new Error('Son aramalar okunamadı.');
  }
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
      throw new Error('Invalid recent searches');
    }
    return parsed.slice(0, MAX_SEARCHES);
  } catch {
    throw new Error('Son aramalar okunamadı.');
  }
}

export async function addRecentSearch(term: string): Promise<string[]> {
  const trimmed = term.trim();
  const current = await getRecentSearches();
  if (!trimmed) return current;

  const filtered = current.filter(
    (item) => item.toLowerCase() !== trimmed.toLowerCase()
  );
  const updated = [trimmed, ...filtered].slice(0, MAX_SEARCHES);

  try {
    await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch {
    throw new Error('Son arama kaydedilemedi.');
  }

  return updated;
}

export async function clearRecentSearches(): Promise<string[]> {
  try {
    await AsyncStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    throw new Error('Arama geçmişi temizlenemedi.');
  }
  return [];
}