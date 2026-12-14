import AsyncStorage from '@react-native-async-storage/async-storage';
import { BreedItem } from '../navigation/AppNavigator';

const STORAGE_KEY = '@bsm447_saved_breeds_v1';
const savedBreedsListeners = new Set<(savedBreeds: readonly BreedItem[]) => void>();
let savedBreedsOperationQueue: Promise<void> = Promise.resolve();

function notifySavedBreedsListeners(savedBreeds: readonly BreedItem[]) {
  savedBreedsListeners.forEach((listener) => listener(savedBreeds));
}

function enqueueSavedBreedsOperation<T>(operation: () => Promise<T>): Promise<T> {
  const result = savedBreedsOperationQueue.then(operation);
  savedBreedsOperationQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

export function subscribeSavedBreeds(
  listener: (savedBreeds: readonly BreedItem[]) => void
): () => void {
  savedBreedsListeners.add(listener);
  return () => {
    savedBreedsListeners.delete(listener);
  };
}

async function readSavedBreeds(): Promise<BreedItem[]> {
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

export async function getSavedBreeds(): Promise<BreedItem[]> {
  return enqueueSavedBreedsOperation(async () => {
    const savedBreeds = await readSavedBreeds();
    notifySavedBreedsListeners(savedBreeds);
    return savedBreeds;
  });
}

export async function isBreedSaved(breedKey: string): Promise<boolean> {
  const list = await getSavedBreeds();
  return list.some((item) => item.breed === breedKey);
}

export function toggleSavedBreed(item: BreedItem): Promise<boolean> {
  return enqueueSavedBreedsOperation(async () => {
    const list = await readSavedBreeds();
    const exists = list.some((savedItem) => savedItem.breed === item.breed);
    const nextList = exists
      ? list.filter((savedItem) => savedItem.breed !== item.breed)
      : [...list, item];

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      throw new Error('Kaydedilen ırk güncellenemedi.');
    }

    notifySavedBreedsListeners(nextList);
    return !exists;
  });
}

export function clearSavedBreeds(): Promise<void> {
  return enqueueSavedBreedsOperation(async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      throw new Error('Kaydedilen ırklar temizlenemedi.');
    }

    notifySavedBreedsListeners([]);
  });
}