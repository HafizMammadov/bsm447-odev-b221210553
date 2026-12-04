import AsyncStorage from '@react-native-async-storage/async-storage';
import { BreedItem } from '../navigation/AppNavigator';

const STORAGE_KEY = '@bsm447_saved_breeds';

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

export async function isBreedSaved(breed: string): Promise<boolean> {
  const list = await getSavedBreeds();
  return list.some((item) => item.breed === breed);
}

export async function toggleSavedBreed(item: BreedItem): Promise<boolean> {
  const list = await getSavedBreeds();
  const exists = list.some((x) => x.breed === item.breed);
  const updated = exists
    ? list.filter((x) => x.breed !== item.breed)
    : [item, ...list];
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return !exists;
}