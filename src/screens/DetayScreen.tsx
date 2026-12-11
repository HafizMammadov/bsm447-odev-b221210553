import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { isBreedSaved, toggleSavedBreed } from '../storage/savedBreeds';

type Props = NativeStackScreenProps<RootStackParamList, 'Detay'>;

export default function DetayScreen({ route }: Props) {
  const { item } = route.params;
  const [images, setImages] = useState<string[]>([]);
  const [selectedSubBreed, setSelectedSubBreed] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<boolean>(false);

  const fetchBreedImages = useCallback(
    async (isRefresh = false, isMounted?: () => boolean, subBreed: string | null = null) => {
      const canUpdate = () => (isMounted ? isMounted() : true);
      try {
        if (isRefresh) {
          if (canUpdate()) setRefreshing(true);
        } else {
          if (canUpdate()) setLoading(true);
        }
        if (canUpdate()) setError(null);

        const breedPath = subBreed
          ? `${encodeURIComponent(item.breed)}/${encodeURIComponent(subBreed)}`
          : encodeURIComponent(item.breed);
        const url = `https://dog.ceo/api/breed/${breedPath}/images/random/3`;
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        const list: string[] = Array.isArray(data?.message) ? data.message : [];
        if (canUpdate()) {
          setImages(list);
        }
      } catch {
        if (canUpdate()) {
          setError('Görseller alınamadı.');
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

  useEffect(() => {
    let active = true;
    const isMounted = () => active;

    setSelectedSubBreed(null);
    isBreedSaved(item.breed).then((val) => {
      if (active) setSaved(val);
    });

    fetchBreedImages(false, isMounted, null);

    return () => {
      active = false;
    };
  }, [item.breed, fetchBreedImages]);

  const handleToggleSave = async () => {
    const nextState = await toggleSavedBreed(item);
    setSaved(nextState);
  };

  const handleSelectSubBreed = (sub: string) => {
    const nextSub = selectedSubBreed === sub ? null : sub;
    setSelectedSubBreed(nextSub);
    fetchBreedImages(true, undefined, nextSub);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scrollContent}>
      <View style={styles.inner}>
        <View style={styles.headerCard}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.title}>{item.breed}</Text>
              <Text style={styles.subtitle}>
                Varyant a (A–D) • {item.subBreedCount} alt ırk
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.saveButton, saved ? styles.savedBtn : styles.unsavedBtn]}
              activeOpacity={0.8}
              onPress={handleToggleSave}
            >
              <Text style={styles.saveButtonText}>
                {saved ? 'Kaydedildi • Çıkar' : 'Kaydet'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alt Irklar</Text>
          {item.subBreeds.length > 0 ? (
            <View style={styles.subBreedsWrap}>
              {item.subBreeds.map((sub) => {
                const active = selectedSubBreed === sub;
                return (
                  <TouchableOpacity
                    key={sub}
                    activeOpacity={0.75}
                    onPress={() => handleSelectSubBreed(sub)}
                    style={[styles.subBadge, active && styles.subBadgeActive]}
                  >
                    <Text style={[styles.subText, active && styles.subTextActive]}>{sub}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <Text style={styles.emptyText}>Bu ırka ait alt ırk bulunmuyor.</Text>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {selectedSubBreed ? `${selectedSubBreed} Fotoğrafları` : 'Rastgele Fotoğraflar'}
            </Text>
            <TouchableOpacity
              style={[styles.refreshBtn, (loading || refreshing) && styles.refreshBtnDisabled]}
              activeOpacity={0.8}
              disabled={loading || refreshing}
              onPress={() => fetchBreedImages(true, undefined, selectedSubBreed)}
            >
              <Text style={styles.refreshBtnText}>
                {refreshing ? 'Yenileniyor...' : 'Yenile'}
              </Text>
            </TouchableOpacity>
          </View>

          {loading && <ActivityIndicator size="small" color="#0f172a" />}
          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity
                style={styles.refreshBtn}
                activeOpacity={0.8}
                onPress={() => fetchBreedImages(false, undefined, selectedSubBreed)}
              >
                <Text style={styles.refreshBtnText}>Tekrar Dene</Text>
              </TouchableOpacity>
            </View>
          )}
          {!loading && !error && (
            <View style={styles.galleryRow}>
              {images.map((uri, idx) => (
                <View key={`${uri}-${idx}`} style={styles.photoCard}>
                  <Image
                    source={{ uri }}
                    style={styles.photo}
                    resizeMode="cover"
                  />
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  scrollContent: {
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  inner: {
    width: '100%',
    maxWidth: 820,
    alignSelf: 'center',
    gap: 14,
  },
  headerCard: {
    backgroundColor: '#ffffff',
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
    textTransform: 'capitalize',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
  },
  saveButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  unsavedBtn: {
    backgroundColor: '#0f172a',
  },
  savedBtn: {
    backgroundColor: '#dc2626',
  },
  saveButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 13,
  },
  section: {
    backgroundColor: '#ffffff',
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  refreshBtn: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  refreshBtnDisabled: {
    opacity: 0.6,
  },
  refreshBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
  },
  subBreedsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  subBadge: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  subBadgeActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  subText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1e293b',
    textTransform: 'capitalize',
  },
  subTextActive: {
    color: '#ffffff',
  },
  galleryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoCard: {
    width: 220,
    height: 170,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  emptyText: {
    fontSize: 13,
    color: '#64748b',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#dc2626',
  },
});