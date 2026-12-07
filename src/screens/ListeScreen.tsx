import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BreedItem, RootStackParamList } from '../navigation/AppNavigator';
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
} from '../storage/recentSearches';

const API_URL = 'https://dog.ceo/api/breeds/list/all';

export default function ListeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [breeds, setBreeds] = useState<BreedItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState<string>('');
  const [submittedQuery, setSubmittedQuery] = useState<string>('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isGrid, setIsGrid] = useState<boolean>(false);

  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  useEffect(() => {
    let active = true;

    getRecentSearches().then((items) => {
      if (active) setRecentSearches(items);
    });

    const loadBreeds = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(API_URL);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        const messageObj: Record<string, string[]> = data?.message ?? {};

        const filtered: BreedItem[] = Object.keys(messageObj)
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

        if (active) {
          setBreeds(filtered);
        }
      } catch {
        if (active) {
          setError('Veri alınamadı.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadBreeds();
    return () => {
      active = false;
    };
  }, []);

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

    const updated = await addRecentSearch(term);
    setRecentSearches(updated);
    setSubmittedQuery(term);
  };

  const handleClearRecent = async () => {
    const empty = await clearRecentSearches();
    setRecentSearches(empty);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0f172a" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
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
            onSubmitEditing={() => handleSearchAction()}
            returnKeyType="search"
            blurOnSubmit={false}
            placeholder="Irk ara (A–D)..."
            placeholderTextColor="#94a3b8"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setQuery('');
                setSubmittedQuery('');
              }}
              hitSlop={8}
            >
              <Text style={styles.clearInputText}>Temizle</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.searchBtn}
            activeOpacity={0.75}
            onPress={() => handleSearchAction()}
            hitSlop={6}
          >
            <Text style={styles.searchBtnText}>🔍</Text>
          </TouchableOpacity>
        </View>

        {recentSearches.length > 0 && (
          <View style={styles.recentBlock}>
            <View style={styles.recentHeader}>
              <Text style={styles.recentLabel}>Son aramalar</Text>
              <TouchableOpacity onPress={handleClearRecent} hitSlop={8}>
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
                      addRecentSearch(term).then(setRecentSearches);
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
          <Text style={styles.countText}>{visibleBreeds.length} ırk listeleniyor</Text>
          <TouchableOpacity
            style={styles.viewBtn}
            activeOpacity={0.75}
            onPress={() => setIsGrid((prev) => !prev)}
          >
            <Text style={styles.viewBtnText}>
              {isGrid ? 'Liste Görünümü' : 'Izgara Görünümü'}
            </Text>
          </TouchableOpacity>
        </View>

        <FlatList
          key={isGrid ? 'grid-2' : 'list-1'}
          numColumns={isGrid ? 2 : 1}
          columnWrapperStyle={isGrid ? styles.gridRow : undefined}
          data={visibleBreeds}
          keyExtractor={(item) => item.breed}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>Sonuç bulunamadı</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, isGrid && styles.gridCard]}
              activeOpacity={0.75}
              onPress={() => navigation.navigate('Detay', { item })}
            >
              <View style={styles.cardLeft}>
                <Text style={styles.breedName} numberOfLines={1}>
                  {item.breed}
                </Text>
                <Text style={styles.metaText} numberOfLines={1}>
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
    width: 34,
    height: 34,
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
    paddingVertical: 6,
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
  viewBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  viewBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
  },
  listContent: {
    paddingBottom: 24,
    gap: 9,
  },
  gridRow: {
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
  gridCard: {
    flex: 1,
    paddingHorizontal: 12,
  },
  cardLeft: {
    flex: 1,
    paddingRight: 10,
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
  },
});