import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getSavedBreeds, subscribeSavedBreeds } from '../../storage/savedBreeds';

export function KaydedilenlerTabBadge() {
  const [count, setCount] = useState<number | null>(null);

  const loadCount = useCallback(async () => {
    try {
      const list = await getSavedBreeds();
      setCount(list.length);
    } catch {
      setCount(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadCount();
    }, [loadCount])
  );

  useEffect(
    () => subscribeSavedBreeds(() => void loadCount()),
    [loadCount]
  );

  return (
    <View style={styles.badge}>
      {count !== null && <Text style={styles.badgeText}>{count}</Text>}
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