import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getSavedBreeds, subscribeSavedBreeds } from '../../storage/savedBreeds';

export function KaydedilenlerTabBadge() {
  const [count, setCount] = useState<number>(0);

  const loadCount = useCallback(async () => {
    const list = await getSavedBreeds();
    setCount(Array.isArray(list) ? list.length : 0);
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
      <Text style={styles.badgeText}>{count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -8,
    right: -12,
    zIndex: 1,
    minWidth: 18,
    height: 16,
    paddingHorizontal: 5,
    borderRadius: 999,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff',
    lineHeight: 12,
  },
});