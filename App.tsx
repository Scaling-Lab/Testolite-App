import React, { useState, useEffect, useCallback } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
} from '@expo-google-fonts/montserrat';
import { AppNavigator } from './src/navigation/AppNavigator';
import { OnboardingScreen } from './src/features/onboarding/OnboardingScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { AuthProvider, useAuth } from './src/auth/AuthProvider';
import { UserService } from './src/services/UserService';
import { initDatabase } from './src/data/sqlite-database';
import { colors, spacing, fontFamily } from './src/shared/theme/tokens';

// Keep splash screen visible while loading
SplashScreen.preventAutoHideAsync();

// Inner component that uses auth context
function AppContent() {
  const { session, loading: authLoading, isConfigured } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isOnboarded, setIsOnboarded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appIsReady, setAppIsReady] = useState(false);

  // Load Montserrat fonts
  const [fontsLoaded, fontError] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
  });

  const userService = new UserService();

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize database first
      await initDatabase();
      console.log('Database initialized');

      // Then check onboarding status
      const onboarded = await userService.isOnboardingComplete();
      setIsOnboarded(onboarded);
    } catch (err) {
      console.error('Error initializing app:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
      setAppIsReady(true);
    }
  };

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady && fontsLoaded && !authLoading) {
      // Hide splash screen once everything is ready
      await SplashScreen.hideAsync();
    }
  }, [appIsReady, fontsLoaded, authLoading]);

  const handleOnboardingComplete = () => {
    setIsOnboarded(true);
  };

  // Show branded loading while fonts load
  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.brandContainer}>
          <Text style={styles.brandTextFallback}>TESTOLITE</Text>
          <ActivityIndicator
            size="small"
            color={colors.accent.primary}
            style={styles.loader}
          />
        </View>
      </View>
    );
  }

  if (isLoading || authLoading) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.brandContainer}>
          <Text style={[styles.brandText, { fontFamily: fontFamily.bold }]}>
            TESTOLITE
          </Text>
          <ActivityIndicator
            size="small"
            color={colors.accent.primary}
            style={styles.loader}
          />
          <Text style={[styles.loadingText, { fontFamily: fontFamily.regular }]}>
            Initializing...
          </Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={[styles.errorText, { fontFamily: fontFamily.regular }]}>
          Error: {error}
        </Text>
      </View>
    );
  }

  // If Supabase is configured but no session, show login
  if (isConfigured && !session) {
    return (
      <SafeAreaProvider onLayout={onLayoutRootView}>
        <StatusBar style="light" />
        <LoginScreen />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider onLayout={onLayoutRootView}>
      <StatusBar style="light" />
      {isOnboarded ? (
        <AppNavigator />
      ) : (
        <OnboardingScreen onComplete={handleOnboardingComplete} />
      )}
    </SafeAreaProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandContainer: {
    alignItems: 'center',
  },
  brandTextFallback: {
    fontSize: 36,
    letterSpacing: 2,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.lg,
  },
  brandText: {
    fontSize: 36,
    letterSpacing: 1,
    color: colors.text.primary,
    marginBottom: spacing.lg,
  },
  loader: {
    marginTop: spacing.md,
  },
  loadingText: {
    color: colors.text.secondary,
    fontSize: 14,
    marginTop: spacing.md,
  },
  errorText: {
    color: colors.error,
    textAlign: 'center',
    padding: 20,
    fontSize: 14,
  },
});
