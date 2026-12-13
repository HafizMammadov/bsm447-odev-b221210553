import AsyncStorage from '@react-native-async-storage/async-storage';
import { BreedItem } from '../navigation/AppNavigator';

const STORAGE_KEY = '@bsm447_saved_breeds_v1';
const savedBreedsListeners = new Set<() => void>();

export function subscribeSavedBreeds(listener: () => void): () => void {
  savedBreedsListeners.add(listener);
  return () => {
    savedBreedsListeners.delete(listener);
  };
}

export async function getSavedBreeds(): Promise<BreedItem[]> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(STORAGE_KEY);
  } catch {
    throw new Error('Kaydedilen ırklar okunamadı.');
  }
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      !Array.isArray(parsed) ||
      !parsed.every(
        (item): item is BreedItem =>
          typeof item?.breed === 'string' &&
          Array.isArray(item.subBreeds) &&
          item.subBreeds.every((subBreed: unknown) => typeof subBreed === 'string') &&
          typeof item.subBreedCount === 'number'
      )
    ) {
      throw new Error('Invalid saved breeds');
    }
    return parsed;
  } catch {
    throw new Error('Kaydedilen ırklar okunamadı.');
  }
}

export async function isBreedSaved(breedKey: string): Promise<boolean> {
  const list = await getSavedBreeds();
  return list.some((item) => item.breed === breedKey);
}

export async function toggleSavedBreed(item: BreedItem): Promise<boolean> {
  const list = await getSavedBreeds();
  const exists = list.some((x) => x.breed === item.breed);

  const nextList = exists
    ? list.filter((x) => x.breed !== item.breed)
    : [...list, item];

  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    savedBreedsListeners.forEach((listener) => listener());
    return !exists;
  } catch {
    throw new Error('Kaydedilen ırk güncellenemedi.');
  }
}