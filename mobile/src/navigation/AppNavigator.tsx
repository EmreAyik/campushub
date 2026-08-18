import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

import { useAuth } from '../lib/auth-context';
import { colors } from '../lib/tokens';

import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import DiscoverScreen from '../screens/DiscoverScreen';
import EventsScreen from '../screens/EventsScreen';
import EventDetailScreen from '../screens/EventDetailScreen';
import ClubDetailScreen from '../screens/ClubDetailScreen';
import ProfileScreen from '../screens/ProfileScreen';
import AIRecommendationsScreen from '../screens/AIRecommendationsScreen';
import BadgesScreen from '../screens/BadgesScreen';
import GalleryScreen from '../screens/GalleryScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import AnnouncementDetailScreen from '../screens/AnnouncementDetailScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import ClubAdminScreen from '../screens/ClubAdminScreen';
import ClubChatScreen from '../screens/ClubChatScreen';
import OnboardingGuideScreen from '../screens/OnboardingGuideScreen';

import { Home, Compass, Calendar, Bell, User } from '../components/Icon';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function StudentTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.yeditepeBlue,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 82,
          paddingTop: 8,
          paddingBottom: 24,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Ana sayfa', tabBarIcon: ({ color }) => <Home size={22} color={color} /> }}
      />
      <Tab.Screen
        name="Discover"
        component={DiscoverScreen}
        options={{ title: 'Keşfet', tabBarIcon: ({ color }) => <Compass size={22} color={color} /> }}
      />
      <Tab.Screen
        name="Events"
        component={EventsScreen}
        options={{ title: 'Etkinlikler', tabBarIcon: ({ color }) => <Calendar size={22} color={color} /> }}
      />
      <Tab.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ title: 'Bildirim', tabBarIcon: ({ color }) => <Bell size={22} color={color} /> }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profil', tabBarIcon: ({ color }) => <User size={22} color={color} /> }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, isLoading, refreshUser } = useAuth();
  const [splashDone, setSplashDone] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(false);

  if (!splashDone) {
    return <SplashScreen onReady={() => setSplashDone(true)} />;
  }

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.yeditepeBlue} />
      </View>
    );
  }

  const isClubAdmin = user?.role === 'CLUB_ADMIN';
  const needsOnboardingGuide = !!user && !isClubAdmin && user.onboardingCompleted === false;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerTintColor: colors.text }}>
        {!user ? (
          !onboardingDone ? (
            <Stack.Screen name="Onboarding" options={{ headerShown: false }}>
              {() => <OnboardingScreen onFinish={() => setOnboardingDone(true)} />}
            </Stack.Screen>
          ) : (
            <>
              <Stack.Screen name="Login" component={LoginScreen as unknown as React.ComponentType<unknown>} options={{ headerShown: false }} />
              <Stack.Screen name="Register" component={RegisterScreen as unknown as React.ComponentType<unknown>} options={{ headerShown: false }} />
            </>
          )
        ) : isClubAdmin ? (
          <Stack.Screen name="ClubAdminHome" component={ClubAdminScreen as React.ComponentType<unknown>} options={{ headerShown: false }} />
        ) : needsOnboardingGuide ? (
          <Stack.Screen name="OnboardingGuide" options={{ headerShown: false }}>
            {() => (
              <OnboardingGuideScreen
                onContinue={() => {
                  refreshUser?.();
                }}
              />
            )}
          </Stack.Screen>
        ) : (
          <>
            <Stack.Screen name="Main" component={StudentTabs} options={{ headerShown: false }} />
            <Stack.Screen name="ClubDetail" component={ClubDetailScreen as unknown as React.ComponentType<unknown>} options={{ headerShown: false }} />
            <Stack.Screen name="EventDetail" component={EventDetailScreen as unknown as React.ComponentType<unknown>} options={{ headerShown: false }} />
            <Stack.Screen name="AIRecommendations" component={AIRecommendationsScreen as unknown as React.ComponentType<unknown>} options={{ headerShown: false }} />
            <Stack.Screen name="Badges" component={BadgesScreen as unknown as React.ComponentType<unknown>} options={{ headerShown: false }} />
            <Stack.Screen name="Gallery" component={GalleryScreen as unknown as React.ComponentType<unknown>} options={{ headerShown: false }} />
            <Stack.Screen name="AnnouncementDetail" component={AnnouncementDetailScreen as unknown as React.ComponentType<unknown>} options={{ title: 'Duyuru' }} />
            <Stack.Screen name="ClubChat" component={ClubChatScreen as unknown as React.ComponentType<unknown>} options={{ headerShown: false }} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen as unknown as React.ComponentType<unknown>} options={{ title: 'Profili düzenle' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
});
