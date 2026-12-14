import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BreedItem, ListeStackParamList } from '../navigation/AppNavigator';
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
} from '../storage/recentSearches';

const API_URL = 'https://dog.ceo/api/breeds/list/all';

export default function ListeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ListeStackParamList>>();

  const [breeds, setBreeds] = useState<BreedItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState<string>('');
  const [submittedQuery, setSubmittedQuery] = useState<string>('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [storageError, setStorageError] = useState<string | null>(null);

  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const fetchBreeds = useCallback(async (): Promise<BreedItem[]> => {
    const res = await fetch(API_URL);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const messageObj: Record<string, string[]> = data?.message ?? {};

    return Object.keys(messageObj)
      .filter((breedName) => /^[a-d]/i.test(breedName.trim()))
      .sort((a, b) => a.localeCompare(b))
      .map((breedName) => {
        const subBreeds = Array.isArray(messageObj[breedName]) ? messageObj[breedName] : [];
        return {
          breed: breedName,
          subBreeds,
          subBreedCount: subBreeds.length,
        };
      });
  }, []);

  const loadBreeds = useCallback(async () => {
    try {
      setBreeds(await fetchBreeds());
      setError(null);
    } catch {
      setError('Veri alınamadı. İnternet bağlantını kontrol et.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fetchBreeds]);

  useEffect(() => {
    let active = true;

    getRecentSearches()
      .then((items) => {
        if (active) {
          setRecentSearches(items);
          setStorageError(null);
        }
      })
      .catch(() => {
        if (active) setStorageError('Son aramalar yüklenemedi.');
      });

    void fetchBreeds()
      .then((items) => {
        if (active) {
          setBreeds(items);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError('Veri alınamadı. İnternet bağlantını kontrol et.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchBreeds]);

  const visibleBreeds = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return breeds;
    return breeds.filter((item) => item.breed.toLowerCase().includes(q));
  }, [breeds, query]);

  const handleChangeText = (text: string) => {
    setQuery(text);
    if (text.trim().toLowerCase() !== submittedQuery.trim().toLowerCase()) {
      setSubmittedQuery('');
    }
  };

  const handleSearchAction = async (rawTerm?: string) => {
    const term = (rawTerm ?? query).trim();
    if (!term) {
      return;
    }

    const normalizedTerm = term.toLowerCase();
    const normalizedSubmitted = submittedQuery.trim().toLowerCase();

    if (normalizedSubmitted === normalizedTerm && visibleBreeds.length > 0) {
      navigation.navigate('Detay', { item: visibleBreeds[0] });
      return;
    }

    try {
      const updated = await addRecentSearch(term);
      setRecentSearches(updated);
      setSubmittedQuery(term);
      setStorageError(null);
    } catch {
      setSubmittedQuery(term);
      setStorageError('Son arama kaydedilemedi.');
    }
  };

  const handleClearRecent = async () => {
    try {
      const empty = await clearRecentSearches();
      setRecentSearches(empty);
      setStorageError(null);
    } catch {
      setStorageError('Arama geçmişi temizlenemedi.');
    }
  };

  const handleResetSearch = () => {
    setQuery('');
    setSubmittedQuery('');
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0f172a" />
      </View>
    );
  }

  if (error && breeds.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity
          style={styles.retryBtn}
          activeOpacity={0.8}
          onPress={() => {
            setLoading(true);
            setError(null);
            void loadBreeds();
          }}
        >
          <Text style={styles.retryBtnText}>Tekrar dene</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.inner}>
        <View style={styles.searchBox}>
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={handleChangeText}
            onSubmitEditing={() => void handleSearchAction()}
            returnKeyType="search"
            blurOnSubmit={false}
            placeholder="Irk ara (A–D)..."
            placeholderTextColor="#94a3b8"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={handleResetSearch} hitSlop={8}>
              <Text style={styles.clearInputText}>Temizle</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.searchBtn}
            activeOpacity={0.75}
            onPress={() => void handleSearchAction()}
            hitSlop={6}
          >
            <Text style={styles.searchBtnText}>🔍</Text>
          </TouchableOpacity>
        </View>

        {storageError && <Text style={styles.storageError}>{storageError}</Text>}

        {recentSearches.length > 0 && (
          <View style={styles.recentBlock}>
            <View style={styles.recentHeader}>
              <Text style={styles.recentLabel}>Son aramalar</Text>
              <TouchableOpacity onPress={() => void handleClearRecent()} hitSlop={8}>
                <Text style={styles.clearRecentText}>Geçmişi temizle</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.chipsRow}>
              {recentSearches.map((term) => {
                const activeChip = query.trim().toLowerCase() === term.toLowerCase();
                return (
                  <TouchableOpacity
                    key={term.toLowerCase()}
                    style={[styles.chip, activeChip && styles.chipActive]}
                    onPress={() => {
                      setQuery(term);
                      setSubmittedQuery(term);
                      void addRecentSearch(term)
                        .then((updated) => {
                          setRecentSearches(updated);
                          setStorageError(null);
                        })
                        .catch(() => setStorageError('Son arama kaydedilemedi.'));
                    }}
                  >
                    <Text style={[styles.chipText, activeChip && styles.chipTextActive]}>
                      {term}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        <View style={styles.listToolbar}>
          <Text style={styles.countText}>
            {query.trim() && visibleBreeds.length === 0
              ? '0 eşleşme'
              : `${visibleBreeds.length} ırk listeleniyor`}
          </Text>
          {query.trim().length > 0 && (
            <TouchableOpacity onPress={handleResetSearch} hitSlop={8}>
              <Text style={styles.clearRecentText}>Aramayı sıfırla</Text>
            </TouchableOpacity>
          )}
        </View>

        {error && (
          <View style={styles.inlineError}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity
              style={styles.retryBtn}
              activeOpacity={0.8}
              onPress={() => {
                setError(null);
                void loadBreeds();
              }}
            >
              <Text style={styles.retryBtnText}>Tekrar dene</Text>
            </TouchableOpacity>
          </View>
        )}

        <FlatList
          data={visibleBreeds}
          keyExtractor={(item) => item.breed}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                setError(null);
                void loadBreeds();
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>
                {query.trim() ? '0 eşleşme bulundu.' : 'Irk bulunamadı.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.75}
              onPress={() => navigation.navigate('Detay', { item })}
            >
              <View style={styles.cardLeft}>
                <Text style={styles.breedName}>{item.breed}</Text>
                <Text style={styles.metaText}>
                  {item.subBreedCount > 0
                    ? item.subBreeds.join(' • ')
                    : 'Alt ırk kaydı yok'}
                </Text>
              </View>
              <View style={[styles.badge, item.subBreedCount > 0 && styles.badgeActive]}>
                <Text style={[styles.badgeText, item.subBreedCount > 0 && styles.badgeTextActive]}>
                  {item.subBreedCount}
                </Text>
              </View>
            </TouchableOpacity>
          )}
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
  storageError: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
    marginBottom: 8,
  },
  inlineError: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  inner: {
    flex: 1,
    width: '100%',
    maxWidth: 820,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingLeft: 14,
    paddingRight: 6,
    height: 46,
    marginBottom: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#0f172a',
  },
  clearInputText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginHorizontal: 8,
  },
  searchBtn: {
    width: 40,
    height: 40,
    borderRadius: 9,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtnText: {
    fontSize: 15,
  },
  recentBlock: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
    marginBottom: 10,
    gap: 8,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recentLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: 0.3,
  },
  clearRecentText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
    borderRadius: 999,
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
    fontWeight: '500',
    color: '#334155',
  },
  chipTextActive: {
    color: '#ffffff',
  },
  listToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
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
    minHeight: 64,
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
  badge: {
    minWidth: 32,
    height: 28,
    paddingHorizontal: 9,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeActive: {
    backgroundColor: '#dbeafe',
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
  },
  badgeTextActive: {
    color: '#1d4ed8',
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
  },
  errorText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#dc2626',
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9,
  },
  retryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
  },
});