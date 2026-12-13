import { RouteProp, useFocusEffect, useRoute } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BreedItem, RootStackParamList } from '../navigation/AppNavigator';
import { getSavedBreeds, toggleSavedBreed } from '../storage/savedBreeds';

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
  const insets = useSafeAreaInsets();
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
  const [storageError, setStorageError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<BreedItem | null>(null);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [brokenUris, setBrokenUris] = useState<Record<string, boolean>>({});

  const loadSavedStates = useCallback(async () => {
    const allList = await getSavedBreeds();
    const map: Record<string, boolean> = {};
    for (const entry of allList) {
      map[entry.breed] = true;
    }
    return { mainSaved: Boolean(map[item.breed]), map };
  }, [item.breed]);

  const fetchBreedImages = useCallback(
    async (isMounted?: () => boolean, subBreed?: string | null) => {
      const canUpdate = () => (isMounted ? isMounted() : true);
      try {
        const url = buildImagesUrl(item.breed, subBreed);
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        const list = Array.isArray(data?.message) ? data.message.slice(0, 3) : [];
        if (canUpdate()) {
          setImages(list);
          setError(null);
          setBrokenUris({});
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
          setStorageError(null);
        }
      }).catch(() => {
        if (active) setStorageError('Kaydedilen ırklar yüklenemedi.');
      });
      void fetchBreedImages(() => active, selectedSubBreed);
      return () => {
        active = false;
      };
    }, [fetchBreedImages, loadSavedStates, selectedSubBreed])
  );

const handleImageError = useCallback((brokenUri: string) => {
  setBrokenUris((prev) => ({ ...prev, [brokenUri]: true }));
  setImages((prev) => prev.filter((uri) => uri !== brokenUri));
  setPreviewUri((current) => (current === brokenUri ? null : current));
}, []);

  const handleSelectSubBreed = (subBreed: string) => {
    const nextSubBreed = selectedSubBreed === subBreed ? null : subBreed;
    setSubBreedSelection({ breedKey: item.breed, subBreed: nextSubBreed });
    setImages([]);
    setLoading(true);
    setError(null);
  };

  const handleMainSavePress = async () => {
    try {
      if (!saved) {
        const nextState = await toggleSavedBreed(item);
        setSaved(nextState);
        setStorageError(null);
        return;
      }
      setConfirmTarget(item);
    } catch {
      setStorageError('Kayıt güncellenemedi. Lütfen tekrar dene.');
    }
  };

  const handleToggleSubBreed = async (subBreed: string) => {
    const subKey = `${item.breed}.${subBreed}`;
    const subItem: BreedItem = {
      breed: subKey,
      subBreeds: [],
      subBreedCount: 0,
    };

    try {
      if (savedKeys[subKey]) {
        setConfirmTarget(subItem);
        return;
      }

      const nextState = await toggleSavedBreed(subItem);
      setSavedKeys((prev) => ({ ...prev, [subKey]: nextState }));
      setStorageError(null);
    } catch {
      setStorageError('Kayıt güncellenemedi. Lütfen tekrar dene.');
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmTarget || isRemoving) return;
    const target = confirmTarget;
    setIsRemoving(true);
    try {
      const nextState = await toggleSavedBreed(target);

      if (target.breed === item.breed) {
        setSaved(nextState);
      } else {
        setSavedKeys((prev) => ({ ...prev, [target.breed]: nextState }));
      }
      setStorageError(null);
      setConfirmTarget(null);
    } catch {
      setStorageError('Kayıt silinemedi. Lütfen tekrar dene.');
    } finally {
      setIsRemoving(false);
    }
  };

  const activePhotoTitle = selectedSubBreed
    ? `${selectedSubBreed} Fotoğrafları`
    : 'Rastgele Fotoğraflar';
  const previewImages = images.filter((uri) => !brokenUris[uri]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: 28 + insets.bottom }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            setError(null);
            void fetchBreedImages(undefined, selectedSubBreed);
          }}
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

        {storageError && <Text style={styles.storageError}>{storageError}</Text>}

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
              onPress={() => {
                setRefreshing(true);
                setError(null);
                void fetchBreedImages(undefined, selectedSubBreed);
              }}
            >
              <Text style={styles.refreshBtnText}>Yenile</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color="#0f172a" />
            </View>
          ) : error && images.length === 0 ? (
            <View style={styles.centerBox}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity
                style={styles.retryBtn}
                activeOpacity={0.8}
                onPress={() => {
                  setLoading(true);
                  setError(null);
                  void fetchBreedImages(undefined, selectedSubBreed);
                }}
              >
                <Text style={styles.retryBtnText}>Tekrar dene</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {error && (
                <View style={styles.inlineError}>
                  <Text style={styles.errorText}>{error}</Text>
                  <TouchableOpacity
                    style={styles.retryBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setError(null);
                      void fetchBreedImages(undefined, selectedSubBreed);
                    }}
                  >
                    <Text style={styles.retryBtnText}>Tekrar dene</Text>
                  </TouchableOpacity>
                </View>
              )}
              {images.length === 0 ? (
                <View style={styles.centerBox}>
                  <Text style={styles.emptyText}>Fotoğraf bulunamadı.</Text>
                </View>
              ) : (
                <View style={styles.grid}>
  {images.map((uri) => (
    <TouchableOpacity
      key={uri}
      style={styles.photoTouchable}
      activeOpacity={0.85}
      onPress={() => setPreviewUri(uri)}
    >
      <Image
        source={{ uri }}
        style={styles.photo}
        resizeMode="cover"
        onError={() => handleImageError(uri)}
      />
    </TouchableOpacity>
  ))}
</View>
              )}
            </>
          )}
        </View>
      </View>

      <Modal
        visible={confirmTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isRemoving) setConfirmTarget(null);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Silme Onayı</Text>
            <Text style={styles.modalMessage}>
              {confirmTarget
                ? `"${confirmTarget.breed}" ırkını kaydedilenlerden silmek istediğine emin misin?`
                : ''}
            </Text>
            {storageError && <Text style={styles.storageError}>{storageError}</Text>}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                activeOpacity={0.8}
                disabled={isRemoving}
                onPress={() => setConfirmTarget(null)}
              >
                <Text style={styles.cancelBtnText}>Hayır</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                activeOpacity={0.8}
                disabled={isRemoving}
                onPress={() => void handleConfirmRemove()}
              >
                <Text style={styles.confirmBtnText}>Evet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(previewUri && !brokenUris[previewUri])}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUri(null)}
      >
        <Pressable
          style={styles.previewBackdrop}
          onPress={() => setPreviewUri(null)}
          accessibilityLabel="Fotoğraf önizlemesini kapat"
        >
          <Pressable
            style={styles.previewCard}
            onPress={(event) => event.stopPropagation()}
          >
            {previewUri && (
              <>
                <Image
                  source={{ uri: previewUri }}
                  style={styles.previewImage}
                  resizeMode="cover"
                  onError={() => {
                    setBrokenUris((prev) => ({ ...prev, [previewUri]: true }));
                    setPreviewUri(null);
                  }}
                />

                {previewImages.length > 1 && (
                  <View style={styles.previewNavRow}>
                    <TouchableOpacity
                      style={styles.arrowBtn}
                      activeOpacity={0.8}
                      onPress={() => {
                        const idx = previewImages.indexOf(previewUri);
                        const prevIdx = (idx - 1 + previewImages.length) % previewImages.length;
                        setPreviewUri(previewImages[prevIdx]);
                      }}
                    >
                      <Text style={styles.arrowBtnText}>‹</Text>
                    </TouchableOpacity>

                    <Text style={styles.previewCounter}>
                      {previewImages.indexOf(previewUri) + 1} / {previewImages.length}
                    </Text>

                    <TouchableOpacity
                      style={styles.arrowBtn}
                      activeOpacity={0.8}
                      onPress={() => {
                        const idx = previewImages.indexOf(previewUri);
                        const nextIdx = (idx + 1) % previewImages.length;
                        setPreviewUri(previewImages[nextIdx]);
                      }}
                    >
                      <Text style={styles.arrowBtnText}>›</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'flex-start',
  gap: 8,
},
photoTouchable: {
  width: '31.5%',
  aspectRatio: 1,
  borderRadius: 10,
  overflow: 'hidden',
  backgroundColor: '#e2e8f0',
},
photo: {
  width: '100%',
  height: '100%',
},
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
  
  storageError: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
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
    minHeight: 44,
    justifyContent: 'center',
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
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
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
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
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
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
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
    gap: 10,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#dc2626',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  inlineError: {
    alignItems: 'center',
    gap: 8,
  },
  retryBtn: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  retryBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
 
  brokenOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  brokenText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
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
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  previewCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    gap: 10,
    elevation: 8,
  },
  previewImage: {
    width: '100%',
    height: 310,
    borderRadius: 12,
    backgroundColor: '#e2e8f0',
  },
  previewNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },
  arrowBtn: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowBtnText: {
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  previewCounter: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
});