import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KaydedilenlerTabBadge } from '../components/ui/KaydedilenlerTabBadge';
import { APP_ICONS } from '../constants/icons';
import DetayScreen from '../screens/DetayScreen';
import KaydedilenlerScreen from '../screens/KaydedilenlerScreen';
import ListeScreen from '../screens/ListeScreen';

export type BreedItem = {
  breed: string;
  subBreeds: string[];
  subBreedCount: number;
};

export type ListeStackParamList = {
  ListeAna: undefined;
  Detay: { item: BreedItem };
};

export type KaydedilenlerStackParamList = {
  KaydedilenlerAna: undefined;
  Detay: { item: BreedItem };
};

export type RootTabParamList = {
  Liste: NavigatorScreenParams<ListeStackParamList>;
  Kaydedilenler: NavigatorScreenParams<KaydedilenlerStackParamList>;
};

const ListeStack = createNativeStackNavigator<ListeStackParamList>();
const KaydedilenlerStack = createNativeStackNavigator<KaydedilenlerStackParamList>();
const Tab = createBottomTabNavigator<RootTabParamList>();

function ListeStackNavigator() {
  return (
    <ListeStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#ffffff' },
        headerTintColor: '#0f172a',
        headerTitleStyle: { fontWeight: '700', fontSize: 17 },
      }}
    >
      <ListeStack.Screen
        name="ListeAna"
        component={ListeScreen}
        options={{
          title: 'Irk Listesi (A–D)',
          headerLeft: () => (
            <Image
              source={APP_ICONS.dog}
              style={styles.headerLeftIcon}
              resizeMode="contain"
            />
          ),
        }}
      />
      <ListeStack.Screen
        name="Detay"
        component={DetayScreen}
        options={({ route }) => ({
          title: route.params.item.breed,
        })}
      />
    </ListeStack.Navigator>
  );
}

function KaydedilenlerStackNavigator() {
  return (
    <KaydedilenlerStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#ffffff' },
        headerTintColor: '#0f172a',
        headerTitleStyle: { fontWeight: '700', fontSize: 17 },
      }}
    >
      <KaydedilenlerStack.Screen
        name="KaydedilenlerAna"
        component={KaydedilenlerScreen}
        options={{
          title: 'Kaydedilen Irklar',
          headerLeft: () => (
            <Image
              source={APP_ICONS.dog}
              style={styles.headerLeftIcon}
              resizeMode="contain"
            />
          ),
        }}
      />
      <KaydedilenlerStack.Screen
        name="Detay"
        component={DetayScreen}
        options={({ route }) => ({
          title: route.params.item.breed,
        })}
      />
    </KaydedilenlerStack.Navigator>
  );
}

function AnaTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: '#0f172a',
        tabBarInactiveTintColor: '#64748b',
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: '#e2e8f0',
          borderTopWidth: 1,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
          height: 54 + Math.max(insets.bottom, 8),
        },
      }}
    >
      <Tab.Screen
        name="Liste"
        component={ListeStackNavigator}
        listeners={({ navigation }) => ({
          tabPress: (event) => {
            event.preventDefault();
            navigation.navigate('Liste', { screen: 'ListeAna' });
          },
        })}
        options={{
          tabBarLabel: 'Liste',
          tabBarIcon: ({ focused }) => (
            <Image
              source={APP_ICONS.list}
              style={[styles.tabIcon, focused && styles.tabIconFocused]}
              resizeMode="contain"
            />
          ),
        }}
      />
      <Tab.Screen
        name="Kaydedilenler"
        component={KaydedilenlerStackNavigator}
        options={{
          tabBarLabel: 'Kaydedilenler',
          tabBarIcon: ({ focused }) => (
            <View style={styles.savedTabIcon}>
              <Image
                source={APP_ICONS.save}
                style={[styles.tabIcon, focused && styles.tabIconFocused]}
                resizeMode="contain"
              />
              <KaydedilenlerTabBadge />
            </View>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return <AnaTabs />;
}

const styles = StyleSheet.create({
  tabIcon: {
    width: 20,
    height: 20,
  },
  tabIconFocused: {
    transform: [{ scale: 1.05 }],
  },
  savedTabIcon: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  headerLeftIcon: {
    width: 26,
    height: 26,
    marginLeft: 8,
  },
});