import AsyncStorage from '@react-native-async-storage/async-storage';
import { BreedItem } from '../navigation/AppNavigator';

const STORAGE_KEY = '@bsm447_saved_breeds_v1';
const savedBreedsListeners = new Set<() => void>();

export function subscribeSavedBreeds(listener: () => void): () => void {
  savedBreedsListeners.add(listener);
  return () => savedBreedsListeners.delete(listener);
}

export async function getSavedBreeds(): Promise<BreedItem[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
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

  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
  savedBreedsListeners.forEach((listener) => listener());
  return !exists;
}