import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Modal,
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
  const [pendingItem, setPendingItem] = useState<BreedItem | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadSaved = useCallback(async () => {
    const list = await getSavedBreeds();
    setSavedBreeds(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadSaved().then(
        () => setActionError(null),
        () => setActionError('Kaydedilen ırklar yüklenemedi.')
      );
    }, [loadSaved])
  );

  const handleConfirmRemove = async () => {
    if (!pendingItem || removingBreed === pendingItem.breed) return;
    const target = pendingItem;
    setRemovingBreed(target.breed);
    setActionError(null);
    try {
      await toggleSavedBreed(target);
      setPendingItem(null);
      setSavedBreeds((current) => current.filter((item) => item.breed !== target.breed));
      try {
        await loadSaved();
      } catch {
        setActionError('Kayıt silindi ancak liste yenilenemedi.');
      }
    } catch {
      setActionError('Kayıt silinemedi. Lütfen tekrar dene.');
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

        {actionError && !pendingItem && (
          <Text style={styles.errorBanner}>{actionError}</Text>
        )}

        <FlatList
          data={savedBreeds}
          keyExtractor={(item) => item.breed}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            actionError ? undefined : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Henüz kayıtlı ırk yok</Text>
                <Text style={styles.emptySubtitle}>
                  Liste sekmesinden bir ırka girip Kaydet butonuna basarak buraya ekleyebilirsin.
                </Text>
                <TouchableOpacity
                  style={styles.goListBtn}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('AnaTabs', { screen: 'Liste' })}
                >
                  <Text style={styles.goListBtnText}>Irk Listesine Git</Text>
                </TouchableOpacity>
              </View>
            )
          }
          renderItem={({ item }) => {
            const isRemoving = removingBreed === item.breed;
            const [mainBreed, subBreed] = item.breed.split('.');
            return (
              <View style={styles.card}>
                <TouchableOpacity
                  style={styles.cardLeft}
                  activeOpacity={0.75}
                  onPress={() => navigation.navigate('Detay', { item })}
                >
                  <Text style={styles.breedName} numberOfLines={1} ellipsizeMode="tail">
                    {subBreed ? `${mainBreed} • ${subBreed}` : item.breed}
                  </Text>
                  <Text style={styles.metaText} numberOfLines={2}>
                    {subBreed
                      ? 'Alt ırk kaydı'
                      : item.subBreedCount > 0
                      ? `${item.subBreedCount} alt ırk (${item.subBreeds.join(' • ')})`
                      : 'Alt ırk kaydı yok'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.removeBtn, isRemoving && styles.removeBtnDisabled]}
                  activeOpacity={0.8}
                  disabled={isRemoving}
                  onPress={() => setPendingItem(item)}
                >
                  <Text style={styles.removeBtnText}>
                    {isRemoving ? '...' : 'Çıkar'}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          }}
        />
      </View>

      <Modal
        visible={pendingItem !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Silme Onayı</Text>
            <Text style={styles.modalMessage}>
              {pendingItem
                ? `"${pendingItem.breed}" ırkını kaydedilenlerden silmek istediğine emin misin?`
                : ''}
            </Text>
            {actionError && <Text style={styles.errorBanner}>{actionError}</Text>}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                activeOpacity={0.8}
                onPress={() => setPendingItem(null)}
              >
                <Text style={styles.cancelBtnText}>Hayır</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                activeOpacity={0.8}
                onPress={() => void handleConfirmRemove()}
              >
                <Text style={styles.confirmBtnText}>Evet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  errorBanner: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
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
    minHeight: 44,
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
    minHeight: 44,
    borderRadius: 9,
  },
  goListBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalMessage: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  confirmBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
    borderRadius: 8,
    backgroundColor: '#dc2626',
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
  },
});