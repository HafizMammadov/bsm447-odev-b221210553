import { CommonActions, useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ToastBanner } from '../components/ui/ToastBanner';
import {
  BreedItem,
  KaydedilenlerStackParamList,
} from '../navigation/AppNavigator';
import {
  clearSavedBreeds,
  getSavedBreeds,
  toggleSavedBreed,
} from '../storage/savedBreeds';

function formatBreedLabel(breedKey: string): string {
  const parts = breedKey.split('.');
  return parts.length > 1 ? `${parts[0]} • ${parts[1]}` : breedKey;
}

export default function KaydedilenlerScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<KaydedilenlerStackParamList>>();
  const [savedBreeds, setSavedBreeds] = useState<BreedItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [removingBreed, setRemovingBreed] = useState<string | null>(null);
  const [pendingItem, setPendingItem] = useState<BreedItem | null>(null);
  const [pendingClear, setPendingClear] = useState<boolean>(false);
  const [clearingAll, setClearingAll] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((text: string) => {
    setToastMessage(null);
    requestAnimationFrame(() => {
      setToastMessage(text);
    });
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  const loadSaved = useCallback(async () => {
    try {
      setActionError(null);
      const list = await getSavedBreeds();
      setSavedBreeds(list);
    } catch {
      setActionError('Kaydedilen ırklar yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadSaved();
    }, [loadSaved])
  );

  const handleConfirmRemove = async () => {
    if (!pendingItem) return;
    const target = pendingItem;
    setPendingItem(null);

    try {
      setRemovingBreed(target.breed);
      setActionError(null);
      await toggleSavedBreed(target);
      await loadSaved();
      showToast(`${formatBreedLabel(target.breed)} çıkartıldı`);
    } catch {
      setActionError('Kayıt silinirken bir hata oluştu.');
    } finally {
      setRemovingBreed(null);
    }
  };

  const handleConfirmClear = async () => {
    setPendingClear(false);

    try {
      setClearingAll(true);
      setActionError(null);
      await clearSavedBreeds();
      setSavedBreeds([]);
      showToast('Tüm kayıtlar silindi');
    } catch {
      setActionError('Kayıtlar silinirken bir hata oluştu.');
    } finally {
      setClearingAll(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color="#0f172a" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {actionError && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{actionError}</Text>
        </View>
      )}

      {savedBreeds.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>Henüz kaydedilmiş ırk yok</Text>
          <Text style={styles.emptySubtitle}>
            Irk detay ekranından beğendiğin ırkları veya alt ırkları kaydedebilirsin.
          </Text>
         <TouchableOpacity
  style={styles.goListBtn}
  activeOpacity={0.8}
  onPress={() => {
    const parent = navigation.getParent();
    if (parent) {
      parent.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [
            {
              name: 'Liste',
              state: {
                index: 0,
                routes: [{ name: 'ListeAna' }],
              },
            },
          ],
        })
      );
    }
  }}
>
  <Text style={styles.goListBtnText}>Irk Listesine Git</Text>
</TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={savedBreeds}
          keyExtractor={(item) => item.breed}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text style={styles.countText}>{savedBreeds.length} kayıtlı ırk</Text>
              <TouchableOpacity
                style={styles.clearAllBtn}
                activeOpacity={0.8}
                disabled={clearingAll}
                accessibilityRole="button"
                accessibilityLabel="Tüm kayıtlı ırkları sil"
                onPress={() => setPendingClear(true)}
              >
                <Text style={styles.clearAllBtnText}>
                  {clearingAll ? 'Siliniyor...' : '🗑 Tümünü Sil'}
                </Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => {
            const parts = item.breed.split('.');
            const isSubBreedEntry = parts.length > 1;
            const displayTitle = formatBreedLabel(item.breed);
            const subtitleText = isSubBreedEntry
              ? 'Alt Irk Kaydı'
              : item.subBreedCount > 0
                ? `${item.subBreedCount} alt ırk`
                : 'Alt Irk Kaydı Yok';
            const isRemoving = removingBreed === item.breed;

            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.75}
                onPress={() => navigation.navigate('Detay', { item })}
              >
                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {displayTitle}
                  </Text>
                  <Text style={styles.cardSubtitle} numberOfLines={1}>
                    {subtitleText}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.removeBtn}
                  activeOpacity={0.8}
                  disabled={isRemoving}
                  onPress={(e) => {
                    e.stopPropagation();
                    setPendingItem(item);
                  }}
                >
                  <Text style={styles.removeBtnText}>
                    {isRemoving ? '...' : 'Çıkar'}
                  </Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <Modal
        visible={pendingItem !== null || pendingClear}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setPendingItem(null);
          setPendingClear(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {pendingClear ? 'Toplu Silme Onayı' : 'Silme Onayı'}
            </Text>
            <Text style={styles.modalMessage}>
              {pendingClear
                ? 'Tüm kaydedilen ırkları silmek istediğine emin misin?'
                : pendingItem
                  ? `"${formatBreedLabel(pendingItem.breed)}" kaydını silmek istediğine emin misin?`
                  : ''}
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                activeOpacity={0.8}
                onPress={() => {
                  setPendingItem(null);
                  setPendingClear(false);
                }}
              >
                <Text style={styles.cancelBtnText}>Hayır</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                activeOpacity={0.8}
                onPress={() =>
                  void (pendingClear
                    ? handleConfirmClear()
                    : handleConfirmRemove())
                }
              >
                <Text style={styles.confirmBtnText}>Evet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ToastBanner message={toastMessage} onDismiss={dismissToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f1f5f9',
  },
  errorBanner: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 19,
  },
  goListBtn: {
    marginTop: 6,
    backgroundColor: '#0f172a',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  goListBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: 16,
    gap: 10,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 12,
  },
  clearAllBtn: {
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    justifyContent: 'center',
  },
  clearAllBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 14,
    gap: 12,
  },
  cardInfo: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    textTransform: 'capitalize',
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 3,
  },
  removeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    flexShrink: 0,
  },
  removeBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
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
    paddingVertical: 9,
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
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#dc2626',
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
  },
});