import { RouteProp, useFocusEffect, useRoute } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BreedItem, RootStackParamList } from '../navigation/AppNavigator';
import { getSavedBreeds, isBreedSaved, toggleSavedBreed } from '../storage/savedBreeds';

type DetayRouteProp = RouteProp<RootStackParamList, 'Detay'>;

function buildImagesUrl(breedKey: string, subBreed?: string | null): string {
  const parts = breedKey.split('.');
  const mainBreed = encodeURIComponent(parts[0]);
  const effectiveSub = subBreed ?? (parts[1] ? parts[1] : null);
  if (effectiveSub) {
    return `https://dog.ceo/api/breed/${mainBreed}/${encodeURIComponent(effectiveSub)}/images/random/3`;
  }
  return `https://dog.ceo/api/breed/${mainBreed}/images/random/3`;
}

export default function DetayScreen() {
  const route = useRoute<DetayRouteProp>();
  const { item } = route.params;
  const defaultSubBreed = item.breed.split('.')[1] ?? null;

  const [images, setImages] = useState<string[]>([]);
  const [subBreedSelection, setSubBreedSelection] = useState<{
    breedKey: string;
    subBreed: string | null;
  } | null>(null);
  const selectedSubBreed =
    subBreedSelection?.breedKey === item.breed
      ? subBreedSelection.subBreed
      : defaultSubBreed;
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<boolean>(false);
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});
  const [confirmTarget, setConfirmTarget] = useState<BreedItem | null>(null);

  const loadSavedStates = useCallback(async () => {
    const [mainSaved, allList] = await Promise.all([
      isBreedSaved(item.breed),
      getSavedBreeds(),
    ]);
    const map: Record<string, boolean> = {};
    for (const entry of allList) {
      map[entry.breed] = true;
    }
    return { mainSaved, map };
  }, [item.breed]);

  const fetchBreedImages = useCallback(
    async (isRefresh = false, isMounted?: () => boolean, subBreed?: string | null) => {
      const canUpdate = () => (isMounted ? isMounted() : true);
      try {
        if (isRefresh) {
          if (canUpdate()) setRefreshing(true);
        } else {
          if (canUpdate()) setLoading(true);
        }
        if (canUpdate()) setError(null);

        const url = buildImagesUrl(item.breed, subBreed);
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        const list = Array.isArray(data?.message) ? data.message.slice(0, 3) : [];
        if (canUpdate()) {
          setImages(list);
        }
      } catch {
        if (canUpdate()) {
          setError('Fotoğraflar yüklenemedi.');
        }
      } finally {
        if (canUpdate()) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [item.breed]
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void loadSavedStates().then(({ mainSaved, map }) => {
        if (active) {
          setSaved(mainSaved);
          setSavedKeys(map);
        }
      });
      void fetchBreedImages(false, () => active, defaultSubBreed);
      return () => {
        active = false;
      };
    }, [defaultSubBreed, fetchBreedImages, loadSavedStates])
  );

  const handleSelectSubBreed = async (subBreed: string) => {
    const nextSubBreed = selectedSubBreed === subBreed ? null : subBreed;
    setSubBreedSelection({ breedKey: item.breed, subBreed: nextSubBreed });
    await fetchBreedImages(false, undefined, nextSubBreed);
  };

  const handleMainSavePress = async () => {
    if (!saved) {
      const nextState = await toggleSavedBreed(item);
      setSaved(nextState);
      return;
    }
    setConfirmTarget(item);
  };

  const handleToggleSubBreed = async (subBreed: string) => {
    const subKey = `${item.breed}.${subBreed}`;
    const subItem: BreedItem = {
      breed: subKey,
      subBreeds: [],
      subBreedCount: 0,
    };

    if (savedKeys[subKey]) {
      setConfirmTarget(subItem);
      return;
    }

    const nextState = await toggleSavedBreed(subItem);
    setSavedKeys((prev) => ({ ...prev, [subKey]: nextState }));
  };

  const handleConfirmRemove = async () => {
    if (!confirmTarget) return;
    const target = confirmTarget;
    setConfirmTarget(null);
    const nextState = await toggleSavedBreed(target);

    if (target.breed === item.breed) {
      setSaved(nextState);
    } else {
      setSavedKeys((prev) => ({ ...prev, [target.breed]: nextState }));
    }
  };

  const activePhotoTitle = selectedSubBreed
    ? `${selectedSubBreed} Fotoğrafları`
    : 'Rastgele Fotoğraflar';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void fetchBreedImages(true, undefined, selectedSubBreed)}
        />
      }
    >
      <View style={styles.inner}>
        <View style={styles.headerCard}>
          <View style={styles.headerTextGroup}>
            <Text style={styles.title}>{item.breed}</Text>
            <Text style={styles.subtitle}>
              Varyant a (A–D) • {item.subBreedCount > 0 ? `${item.subBreedCount} alt ırk` : 'Alt ırk yok'}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, saved && styles.saveBtnSaved]}
            activeOpacity={0.8}
            onPress={() => void handleMainSavePress()}
          >
            <Text style={[styles.saveBtnText, saved && styles.saveBtnTextSaved]}>
              {saved ? 'Kaydedildi • Çıkar' : 'Kaydet'}
            </Text>
          </TouchableOpacity>
        </View>

        {item.subBreeds.length > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Alt Irklar</Text>

            <View style={styles.subBreedList}>
              {item.subBreeds.map((subBreed) => {
                const subKey = `${item.breed}.${subBreed}`;
                const isSelected = selectedSubBreed === subBreed;
                const isSubSaved = Boolean(savedKeys[subKey]);

                return (
                  <View key={subBreed} style={styles.subBreedRow}>
                    <TouchableOpacity
                      style={[styles.chip, isSelected && styles.chipActive]}
                      activeOpacity={0.75}
                      onPress={() => void handleSelectSubBreed(subBreed)}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                        {subBreed}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.subSaveBtn, isSubSaved && styles.subSaveBtnSaved]}
                      activeOpacity={0.8}
                      onPress={() => void handleToggleSubBreed(subBreed)}
                    >
                      <Text style={[styles.subSaveBtnText, isSubSaved && styles.subSaveBtnTextSaved]}>
                        {isSubSaved ? 'Çıkar' : 'Kaydet'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        <View style={styles.sectionCard}>
          <View style={styles.photosHeader}>
            <Text style={styles.sectionTitle}>{activePhotoTitle}</Text>
            <TouchableOpacity
              style={styles.refreshBtn}
              activeOpacity={0.8}
              onPress={() => void fetchBreedImages(true, undefined, selectedSubBreed)}
            >
              <Text style={styles.refreshBtnText}>Yenile</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color="#0f172a" />
            </View>
          ) : error ? (
            <View style={styles.centerBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {images.map((uri) => (
                <Image
                  key={uri}
                  source={{ uri }}
                  style={styles.photo}
                  resizeMode="cover"
                />
              ))}
            </View>
          )}
        </View>
      </View>

      <Modal
        visible={confirmTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Silme Onayı</Text>
            <Text style={styles.modalMessage}>
              {confirmTarget
                ? `"${confirmTarget.breed}" ırkını kaydedilenlerden silmek istediğine emin misin?`
                : ''}
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                activeOpacity={0.8}
                onPress={() => setConfirmTarget(null)}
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  content: {
    paddingBottom: 28,
  },
  inner: {
    width: '100%',
    maxWidth: 820,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 12,
  },
  headerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    gap: 12,
  },
  headerTextGroup: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    textTransform: 'capitalize',
  },
  subtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  saveBtn: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  saveBtnSaved: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
  },
  saveBtnTextSaved: {
    color: '#dc2626',
  },
  sectionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  subBreedList: {
    gap: 8,
  },
  subBreedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  chip: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  chipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    textTransform: 'capitalize',
  },
  chipTextActive: {
    color: '#ffffff',
  },
  subSaveBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  subSaveBtnSaved: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
  },
  subSaveBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1d4ed8',
  },
  subSaveBtnTextSaved: {
    color: '#dc2626',
  },
  photosHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refreshBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  refreshBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
  },
  centerBox: {
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#dc2626',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photo: {
    width: '31.8%',
    minWidth: 100,
    height: 150,
    borderRadius: 10,
    backgroundColor: '#e2e8f0',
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