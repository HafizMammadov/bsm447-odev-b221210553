import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { getSavedBreeds, subscribeSavedBreeds } from '../../storage/savedBreeds';

export function KaydedilenlerTabBadge() {
  const [count, setCount] = useState<number | null>(null);
  const requestId = useRef(0);

  const loadCount = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    try {
      const list = await getSavedBreeds();
      if (currentRequestId === requestId.current) {
        setCount(list.length);
      }
    } catch (error) {
      if (currentRequestId === requestId.current) {
        console.error('Kaydedilenler rozeti güncellenemedi.', error);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadCount();
    }, [loadCount])
  );

  useEffect(() => {
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void loadCount();
      }
    });
    const unsubscribe = subscribeSavedBreeds((savedBreeds) => {
      requestId.current += 1;
      setCount(savedBreeds.length);
    });
    void Promise.resolve().then(loadCount);

    return () => {
      appStateSubscription.remove();
      unsubscribe();
    };
  }, [loadCount]);

  if (!(typeof count === 'number' && count > 0)) {
    return null;
  }

  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    zIndex: 2,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 999,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff',
    lineHeight: 12,
  },
});