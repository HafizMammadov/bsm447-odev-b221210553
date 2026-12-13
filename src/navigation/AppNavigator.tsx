import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer, NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Image, ImageSourcePropType, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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

export type MainTabParamList = {
  Liste: undefined;
  Kaydedilenler: undefined;
};

export type RootStackParamList = {
  AnaTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Detay: { item: BreedItem };
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function HeaderTitleWithIcon({
  icon,
  title,
}: {
  icon: ImageSourcePropType;
  title: string;
}) {
  return (
    <View style={styles.headerTitleRow}>
      <Image source={APP_ICONS.dog} style={styles.headerDogIcon} resizeMode="contain" />
      <Text style={styles.headerTitleText}>{title}</Text>
      <Image source={icon} style={styles.headerActionIcon} resizeMode="contain" />
    </View>
  );
}

function MainTabs() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Tab.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#ffffff',
          },
          headerShadowVisible: true,
          tabBarActiveTintColor: '#0f172a',
          tabBarInactiveTintColor: '#94a3b8',
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
            marginBottom: 2,
          },
          tabBarStyle: {
            backgroundColor: '#ffffff',
            borderTopColor: '#e2e8f0',
            paddingTop: 6,
            paddingBottom: 6,
          },
        }}
      >
        <Tab.Screen
          name="Liste"
          component={ListeScreen}
          options={{
            headerTitle: () => (
              <HeaderTitleWithIcon icon={APP_ICONS.list} title="Irk Listesi (A–D)" />
            ),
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
          component={KaydedilenlerScreen}
          options={{
            headerTitle: () => (
              <HeaderTitleWithIcon icon={APP_ICONS.save} title="Kaydedilen Irklar" />
            ),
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
    </SafeAreaView>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#ffffff',
          },
          headerTintColor: '#0f172a',
          headerTitleStyle: {
            fontWeight: '700',
          },
        }}
      >
        <Stack.Screen
          name="AnaTabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Detay"
          component={DetayScreen}
          options={({ route }) => ({
            title: route.params.item.breed,
          })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerDogIcon: {
    width: 24,
    height: 24,
    borderRadius: 6,
  },
  headerTitleText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
  },
  headerActionIcon: {
    width: 18,
    height: 18,
    opacity: 0.85,
  },
  tabIcon: {
    width: 20,
    height: 20,
    opacity: 0.5,
  },
  tabIconFocused: {
    opacity: 1,
  },
  savedTabIcon: {
    width: 22,
    height: 22,
    position: 'relative',
    overflow: 'visible',
    alignItems: 'center',
    justifyContent: 'center',
  },
});