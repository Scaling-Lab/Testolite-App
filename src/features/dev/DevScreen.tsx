import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { Screen } from '../../shared/components/Screen';
import { Card } from '../../shared/components/Card';
import { Button } from '../../shared/components/Button';
import { colors, spacing, typography, radius } from '../../shared/theme/tokens';
import { DevService } from '../../services/DevService';
import { getSupabaseSyncProvider } from '../../sync/SupabaseSyncProvider';
import {
  isSupabaseConfigured,
  isSupabaseAvailable,
  ENABLE_SUPABASE,
  setEnableSupabase
} from '../../config/supabase';

interface DevScreenProps {
  navigation: any;
}

export const DevScreen: React.FC<DevScreenProps> = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [supabaseEnabled, setSupabaseEnabled] = useState(ENABLE_SUPABASE);
  const [syncEnabled, setSyncEnabled] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const devService = new DevService();
  const syncProvider = getSupabaseSyncProvider();

  useEffect(() => {
    loadSyncStatus();
  }, [supabaseEnabled]);

  const loadSyncStatus = async () => {
    setSyncEnabled(syncProvider.isEnabled());
    const lastSync = await syncProvider.getLastSyncTime();
    setLastSyncTime(lastSync);
  };

  const handleToggleSupabaseFlag = () => {
    const newValue = !supabaseEnabled;
    setEnableSupabase(newValue);
    setSupabaseEnabled(newValue);

    if (!newValue) {
      // If disabling Supabase, also disable sync
      syncProvider.disable();
      setSyncEnabled(false);
    }

    Alert.alert(
      newValue ? 'Supabase Enabled' : 'Supabase Disabled',
      newValue
        ? 'Supabase feature flag is now enabled. You can enable sync if credentials are configured.'
        : 'Supabase feature flag is now disabled. App is running in local-only mode.'
    );
  };

  const handleSeedData = async () => {
    setLoading(true);
    try {
      await devService.seedData();
      Alert.alert(
        'Success',
        '14 days of sample data have been seeded.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to seed data');
    } finally {
      setLoading(false);
    }
  };

  const handleResetDB = () => {
    Alert.alert(
      'Reset Database',
      'This will delete all check-ins, sessions, and recommendations. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await devService.resetDatabase();
              Alert.alert('Success', 'Database has been reset.');
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to reset database');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const supabaseConfigured = isSupabaseConfigured();
  const supabaseAvailable = isSupabaseAvailable();

  return (
    <Screen edges={['bottom']}>
      <Text style={styles.title}>Developer Menu</Text>
      <Text style={styles.subtitle}>Testing and debug utilities</Text>

      <Card>
        <Text style={styles.cardTitle}>Database</Text>
        <Text style={styles.cardDescription}>
          Seed 14 days of realistic sample data for testing
        </Text>
        <Button
          title="Seed Sample Data"
          onPress={handleSeedData}
          loading={loading}
          variant="secondary"
          style={{ marginTop: spacing.md }}
        />

        <View style={styles.divider} />

        <Text style={styles.cardDescription}>
          Reset database and remove all data
        </Text>
        <Button
          title="Reset Database"
          onPress={handleResetDB}
          loading={loading}
          variant="secondary"
          style={{ marginTop: spacing.md }}
        />
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Supabase Feature Flag</Text>

        <TouchableOpacity
          style={styles.flagRow}
          onPress={handleToggleSupabaseFlag}
        >
          <View>
            <Text style={styles.flagLabel}>Enable Supabase</Text>
            <Text style={styles.flagNote}>
              {supabaseEnabled ? 'Cloud features available' : 'Local-only mode'}
            </Text>
          </View>
          <View style={[styles.toggle, supabaseEnabled && styles.toggleActive]}>
            <View style={[styles.toggleThumb, supabaseEnabled && styles.toggleThumbActive]} />
          </View>
        </TouchableOpacity>

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Credentials:</Text>
          <View style={[
            styles.statusBadge,
            supabaseConfigured ? styles.statusBadgeSuccess : styles.statusBadgeWarning
          ]}>
            <Text style={styles.statusBadgeText}>
              {supabaseConfigured ? 'Configured' : 'Not Set'}
            </Text>
          </View>
        </View>

        {!supabaseConfigured && (
          <Text style={styles.helpText}>
            To configure Supabase, create a .env file with EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY. See .env.example for details.
          </Text>
        )}
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Cloud Sync</Text>

        {!supabaseEnabled ? (
          <Text style={styles.cardDescription}>
            Enable Supabase feature flag above to use cloud sync.
          </Text>
        ) : !supabaseConfigured ? (
          <Text style={styles.cardDescription}>
            Supabase credentials are not configured. Cloud sync is unavailable.
          </Text>
        ) : (
          <>
            <TouchableOpacity
              style={styles.flagRow}
              onPress={async () => {
                try {
                  if (syncEnabled) {
                    await syncProvider.disable();
                    setSyncEnabled(false);
                    Alert.alert('Sync Disabled', 'Supabase sync has been disabled.');
                  } else {
                    await syncProvider.enable();
                    setSyncEnabled(true);
                    Alert.alert('Sync Enabled', 'Supabase sync has been enabled.');
                  }
                  await loadSyncStatus();
                } catch (error: any) {
                  Alert.alert('Error', error.message || 'Failed to toggle sync');
                }
              }}
            >
              <Text style={styles.flagLabel}>Enable Sync</Text>
              <View style={[styles.toggle, syncEnabled && styles.toggleActive]}>
                <View style={[styles.toggleThumb, syncEnabled && styles.toggleThumbActive]} />
              </View>
            </TouchableOpacity>

            {lastSyncTime && (
              <Text style={styles.flagNote}>
                Last synced: {lastSyncTime.toLocaleString()}
              </Text>
            )}

            <Button
              title="Sync Now"
              onPress={async () => {
                if (!supabaseAvailable) {
                  Alert.alert('Unavailable', 'Supabase is not available. Enable the feature flag and configure credentials first.');
                  return;
                }
                setLoading(true);
                try {
                  await syncProvider.sync();
                  await loadSyncStatus();
                  Alert.alert('Success', 'Data synced successfully');
                } catch (error: any) {
                  Alert.alert('Sync Error', error.message || 'Failed to sync');
                } finally {
                  setLoading(false);
                }
              }}
              loading={loading}
              variant="secondary"
              disabled={!syncEnabled || !supabaseAvailable}
              style={{ marginTop: spacing.md }}
            />
          </>
        )}
      </Card>

      <Card>
        <Text style={styles.cardTitle}>App Info</Text>
        <InfoRow label="Version" value="1.0.0" />
        <InfoRow label="Build" value="Local Dev" />
        <InfoRow label="Database" value="WatermelonDB (SQLite)" />
        <InfoRow label="Mode" value={supabaseEnabled ? 'Cloud Ready' : 'Local Only'} />
        <InfoRow label="Auth" value="Local Anonymous" />
      </Card>
    </Screen>
  );
};

const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  title: {
    ...typography.h1,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  cardDescription: {
    ...typography.small,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border.default,
    marginVertical: spacing.lg,
  },
  flagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  flagLabel: {
    ...typography.body,
    color: colors.text.primary,
  },
  flagValue: {
    ...typography.small,
    color: colors.text.tertiary,
  },
  flagNote: {
    ...typography.caption,
    color: colors.text.tertiary,
    marginTop: spacing.xs,
    lineHeight: 16,
  },
  helpText: {
    ...typography.caption,
    color: colors.text.tertiary,
    marginTop: spacing.md,
    lineHeight: 18,
    padding: spacing.sm,
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  statusLabel: {
    ...typography.small,
    color: colors.text.secondary,
    marginRight: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  statusBadgeSuccess: {
    backgroundColor: colors.success + '20',
  },
  statusBadgeWarning: {
    backgroundColor: colors.warning + '20',
  },
  statusBadgeText: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '600',
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.bg.elevated,
    padding: 2,
  },
  toggleActive: {
    backgroundColor: colors.accent.primary,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.text.primary,
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  infoLabel: {
    ...typography.body,
    color: colors.text.secondary,
  },
  infoValue: {
    ...typography.bodyBold,
    color: colors.text.primary,
  },
});
