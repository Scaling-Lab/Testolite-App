import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { colors, spacing, radius, fontFamily } from '../shared/theme/tokens';

interface TestResult {
  name: string;
  status: 'pending' | 'success' | 'error';
  message: string;
  details?: string;
}

export const DevSupabaseTest: React.FC = () => {
  const navigation = useNavigation();
  const { session, user, signOut } = useAuth();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);

  const runTests = async () => {
    setLoading(true);
    setResults([]);
    const testResults: TestResult[] = [];

    // Test 1: Configuration check
    const configTest: TestResult = {
      name: 'Configuration',
      status: isSupabaseConfigured() ? 'success' : 'error',
      message: isSupabaseConfigured()
        ? 'Supabase is properly configured'
        : 'Supabase credentials missing or invalid',
      details: `URL: ${process.env.EXPO_PUBLIC_SUPABASE_URL?.slice(0, 30)}...`,
    };
    testResults.push(configTest);
    setResults([...testResults]);

    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }

    // Test 2: Auth session check
    try {
      const { data, error } = await supabase.auth.getSession();
      const sessionTest: TestResult = {
        name: 'Auth Session',
        status: error ? 'error' : 'success',
        message: error
          ? `Error: ${error.message}`
          : data.session
            ? `Authenticated as: ${data.session.user.email}`
            : 'No active session (not logged in)',
        details: data.session ? `User ID: ${data.session.user.id}` : undefined,
      };
      testResults.push(sessionTest);
      setResults([...testResults]);
    } catch (err) {
      testResults.push({
        name: 'Auth Session',
        status: 'error',
        message: `Exception: ${err}`,
      });
      setResults([...testResults]);
    }

    // Test 3: Database connection (query profiles table)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .limit(1);

      const dbTest: TestResult = {
        name: 'Database Query',
        status: error ? 'error' : 'success',
        message: error
          ? `Error: ${error.message}`
          : `Query successful. Rows returned: ${data?.length ?? 0}`,
        details: error?.code ? `Code: ${error.code}` : undefined,
      };
      testResults.push(dbTest);
      setResults([...testResults]);
    } catch (err) {
      testResults.push({
        name: 'Database Query',
        status: 'error',
        message: `Exception: ${err}`,
      });
      setResults([...testResults]);
    }

    // Test 4: Realtime connection check
    try {
      const channel = supabase.channel('test-channel');
      const subscribePromise = new Promise<boolean>((resolve) => {
        const timeout = setTimeout(() => resolve(false), 5000);
        channel
          .on('presence', { event: 'sync' }, () => {
            clearTimeout(timeout);
            resolve(true);
          })
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              clearTimeout(timeout);
              resolve(true);
            }
          });
      });

      const connected = await subscribePromise;
      await supabase.removeChannel(channel);

      testResults.push({
        name: 'Realtime Connection',
        status: connected ? 'success' : 'error',
        message: connected
          ? 'Realtime channel connected successfully'
          : 'Realtime connection timed out',
      });
      setResults([...testResults]);
    } catch (err) {
      testResults.push({
        name: 'Realtime Connection',
        status: 'error',
        message: `Exception: ${err}`,
      });
      setResults([...testResults]);
    }

    setLoading(false);
  };

  const handleSignOut = async () => {
    await signOut();
  };

  const getStatusColor = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return colors.success;
      case 'error':
        return colors.error;
      default:
        return colors.text.tertiary;
    }
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return 'PASS';
      case 'error':
        return 'FAIL';
      default:
        return '...';
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Connection Status */}
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Configuration</Text>
            <View style={[
              styles.statusBadge,
              { backgroundColor: isSupabaseConfigured() ? colors.success : colors.error }
            ]}>
              <Text style={styles.statusBadgeText}>
                {isSupabaseConfigured() ? 'OK' : 'Missing'}
              </Text>
            </View>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Auth Status</Text>
            <View style={[
              styles.statusBadge,
              { backgroundColor: session ? colors.success : colors.text.tertiary }
            ]}>
              <Text style={styles.statusBadgeText}>
                {session ? 'Logged In' : 'Not Logged In'}
              </Text>
            </View>
          </View>
          {user && (
            <View style={styles.userInfo}>
              <Text style={styles.userEmail}>{user.email}</Text>
              <Pressable style={styles.signOutButton} onPress={handleSignOut}>
                <Text style={styles.signOutButtonText}>Sign Out</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Test Button */}
        <Pressable
          style={[styles.testButton, loading && styles.testButtonDisabled]}
          onPress={runTests}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.text.primary} />
          ) : (
            <Text style={styles.testButtonText}>Test Supabase Connection</Text>
          )}
        </Pressable>

        {/* Results */}
        {results.length > 0 && (
          <View style={styles.resultsContainer}>
            <Text style={styles.sectionTitle}>Test Results</Text>
            {results.map((result, index) => (
              <View key={index} style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <Text style={styles.resultName}>{result.name}</Text>
                  <Text style={[
                    styles.resultStatus,
                    { color: getStatusColor(result.status) }
                  ]}>
                    {getStatusIcon(result.status)}
                  </Text>
                </View>
                <Text style={styles.resultMessage}>{result.message}</Text>
                {result.details && (
                  <Text style={styles.resultDetails}>{result.details}</Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Info */}
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>What This Tests</Text>
          <Text style={styles.infoText}>
            1. Configuration - Validates .env variables{'\n'}
            2. Auth Session - Checks current auth state{'\n'}
            3. Database Query - Attempts to query 'profiles' table{'\n'}
            4. Realtime - Tests WebSocket connection{'\n\n'}
            Note: Database errors about missing tables still prove the connection works.
          </Text>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  backButton: {
    padding: spacing.xs,
  },
  backButtonText: {
    fontFamily: fontFamily.medium,
    fontSize: 16,
    color: colors.text.secondary,
  },
  headerTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text.primary,
  },
  placeholder: {
    width: 60,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  statusCard: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  statusLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text.secondary,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  statusBadgeText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11,
    color: colors.text.primary,
  },
  userInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  userEmail: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.text.secondary,
    flex: 1,
  },
  signOutButton: {
    backgroundColor: colors.bg.elevated,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  signOutButtonText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.text.primary,
  },
  testButton: {
    backgroundColor: colors.accent.primary,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  testButtonDisabled: {
    opacity: 0.7,
  },
  testButtonText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  resultsContainer: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.text.tertiary,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  resultCard: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  resultName: {
    fontFamily: fontFamily.semiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  resultStatus: {
    fontFamily: fontFamily.bold,
    fontSize: 12,
    letterSpacing: 1,
  },
  resultMessage: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  resultDetails: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.text.tertiary,
    marginTop: spacing.xs,
  },
  infoBox: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  infoTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  infoText: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    lineHeight: 18,
  },
  bottomPadding: {
    height: spacing.xxl,
  },
});

export default DevSupabaseTest;
