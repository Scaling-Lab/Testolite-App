import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen } from '../features/home/HomeScreen';
import { CheckinScreen } from '../features/checkin/CheckinScreen';
import { TimerScreen } from '../features/timer/TimerScreen';
import { ProgressScreen } from '../features/progress/ProgressScreen';
import { DevScreen } from '../features/dev/DevScreen';
import { WeeklyReviewScreen } from '../features/review/WeeklyReviewScreen';
import { HabitsScreen } from '../features/habits/HabitsScreen';
import { SystemAuditScreen } from '../features/audit/SystemAuditScreen';
import { ProfileScreen } from '../features/profile/ProfileScreen';
import { DevToolsScreen } from '../features/dev/DevToolsScreen';
import { DevSupabaseTest } from '../screens/DevSupabaseTest';
import { colors, fontFamily } from '../shared/theme/tokens';

const Stack = createNativeStackNavigator();

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer
      theme={{
        dark: true,
        colors: {
          primary: colors.accent.primary,
          background: colors.bg.primary,
          card: colors.bg.secondary,
          text: colors.text.primary,
          border: colors.border.default,
          notification: colors.accent.primary,
        },
        fonts: {
          regular: {
            fontFamily: fontFamily.regular,
            fontWeight: '400',
          },
          medium: {
            fontFamily: fontFamily.medium,
            fontWeight: '500',
          },
          bold: {
            fontFamily: fontFamily.bold,
            fontWeight: '700',
          },
          heavy: {
            fontFamily: fontFamily.bold,
            fontWeight: '900',
          },
        },
      }}
    >
      <Stack.Navigator
        screenOptions={{
          // Header style - dark theme
          headerStyle: {
            backgroundColor: colors.bg.primary,
          },
          headerTintColor: colors.text.primary,
          headerShadowVisible: false,
          // Back button configuration - Apple style: chevron + "Back"
          headerBackTitle: 'Back',
          headerBackButtonDisplayMode: 'default', // Shows chevron + "Back" on iOS
          // Title style - Montserrat
          headerTitleStyle: {
            fontFamily: fontFamily.semiBold,
            fontSize: 18,
          },
          // Animation
          animation: 'slide_from_right',
          // Enable swipe back gesture on iOS
          gestureEnabled: true,
        }}
      >
        {/* ROOT SCREEN - No back button */}
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />

        {/* PUSHED SCREENS - All show back button */}
        <Stack.Screen
          name="Checkin"
          component={CheckinScreen}
          options={{ title: 'Check-in' }}
        />
        <Stack.Screen
          name="Timer"
          component={TimerScreen}
          options={{ title: 'Session Timer' }}
        />
        <Stack.Screen
          name="Progress"
          component={ProgressScreen}
          options={{ title: 'Progress' }}
        />
        <Stack.Screen
          name="WeeklyReview"
          component={WeeklyReviewScreen}
          options={{ title: 'Weekly Review' }}
        />
        <Stack.Screen
          name="Habits"
          component={HabitsScreen}
          options={{ title: 'Habits' }}
        />
        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ title: 'Profile' }}
        />
        <Stack.Screen
          name="SystemAudit"
          component={SystemAuditScreen}
          options={{ title: 'System Audit' }}
        />

        {/* DEVELOPER SCREENS */}
        <Stack.Screen
          name="Dev"
          component={DevScreen}
          options={{ title: 'Developer Menu' }}
        />
        <Stack.Screen
          name="DevTools"
          component={DevToolsScreen}
          options={{ title: 'Dev Tools' }}
        />
        <Stack.Screen
          name="DevSupabaseTest"
          component={DevSupabaseTest}
          options={{ title: 'Supabase Test' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
