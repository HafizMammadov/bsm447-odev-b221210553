import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BreedItem, RootStackParamList } from '../navigation/AppNavigator';
import { getSavedBreeds, toggleSavedBreed } from '../storage/savedBreeds';

export default function KaydedilenlerScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [savedBreeds, setSavedBreeds] = useState<BreedItem[]>([]);
  const [removingBreed, setRemovingBreed] = useState<string | null>(null);

  const loadSaved = useCallback(async () => {
    const list = await getSavedBreeds();
    setSavedBreeds(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSaved();
    }, [loadSaved])
  );

  const handleRemove = async (item: BreedItem) => {
    if (removingBreed === item.breed) return;
    setRemovingBreed(item.breed);
    try {
      await toggleSavedBreed(item);
      await loadSaved();
    } finally {
      setRemovingBreed(null);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.inner}>
        <Text style={styles.countText}>
          {savedBreeds.length} kayıtlı ırk
        </Text>

        <FlatList
          data={savedBreeds}
          keyExtractor={(item) => item.breed}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Henüz kayıtlı ırk yok</Text>
              <Text style={styles.emptySubtitle}>
                Liste sekmesinden bir ırka girip Kaydet butonuna basarak buraya ekleyebilirsin.
              </Text>
              <TouchableOpacity
                style={styles.goListBtn}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('AnaTabs', { screen: 'Liste' } as never)}
              >
                <Text style={styles.goListBtnText}>Irk Listesine Git</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => {
            const isRemoving = removingBreed === item.breed;
            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.75}
                onPress={() => navigation.navigate('Detay', { item })}
              >
                <View style={styles.cardLeft}>
                  <Text style={styles.breedName}>{item.breed}</Text>
                  <Text style={styles.metaText}>
                    {item.subBreedCount > 0
                      ? `${item.subBreedCount} alt ırk (${item.subBreeds.join(' • ')})`
                      : 'Alt ırk kaydı yok'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.removeBtn, isRemoving && styles.removeBtnDisabled]}
                  activeOpacity={0.8}
                  disabled={isRemoving}
                  onPress={() => handleRemove(item)}
                >
                  <Text style={styles.removeBtnText}>
                    {isRemoving ? '...' : 'Çıkar'}
                  </Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  inner: {
    flex: 1,
    width: '100%',
    maxWidth: 820,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
    paddingLeft: 2,
  },
  listContent: {
    paddingBottom: 24,
    gap: 9,
  },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardLeft: {
    flex: 1,
    paddingRight: 12,
  },
  breedName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    textTransform: 'capitalize',
  },
  metaText: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 3,
    textTransform: 'capitalize',
  },
  removeBtn: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    minWidth: 56,
    alignItems: 'center',
  },
  removeBtnDisabled: {
    opacity: 0.6,
  },
  removeBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 24,
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
  },
  goListBtn: {
    marginTop: 4,
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 9,
  },
  goListBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
  },
});