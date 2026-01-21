import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { Screen } from '../../shared/components/Screen';
import { Card } from '../../shared/components/Card';
import { Button } from '../../shared/components/Button';
import { colors, spacing, typography } from '../../shared/theme/tokens';
import { SessionService } from '../../services/SessionService';

interface TimerScreenProps {
  navigation: any;
}

const TOTAL_SECONDS = 12 * 60; // 12 minutes

export const TimerScreen: React.FC<TimerScreenProps> = ({ navigation }) => {
  const [secondsRemaining, setSecondsRemaining] = useState(TOTAL_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const sessionService = new SessionService();

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const handleStart = () => {
    setIsRunning(true);
    setStartTime(new Date());

    intervalRef.current = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          handleComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handlePause = () => {
    setIsRunning(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const handleResume = () => {
    setIsRunning(true);
    intervalRef.current = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          handleComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleComplete = async () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);

    const duration = TOTAL_SECONDS - secondsRemaining;
    const start = startTime || new Date();

    try {
      await sessionService.completeSession(start, duration);

      Alert.alert(
        'Session Complete',
        'Protocol execution logged successfully.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      console.error('Error saving session:', error);
      Alert.alert('Error', 'Failed to save session');
    }
  };

  const handleReset = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
    setSecondsRemaining(TOTAL_SECONDS);
    setStartTime(null);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const progress = ((TOTAL_SECONDS - secondsRemaining) / TOTAL_SECONDS) * 100;

  return (
    <Screen scrollable={false} edges={['bottom']}>
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>12-Minute Protocol</Text>

          <Card style={styles.timerCard}>
            <View style={styles.progressRing}>
              <Text style={styles.timerText}>{formatTime(secondsRemaining)}</Text>
            </View>

            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
          </Card>

          <View style={styles.controls}>
            {!isRunning && secondsRemaining === TOTAL_SECONDS && (
              <Button title="Start" onPress={handleStart} />
            )}

            {isRunning && (
              <View style={styles.buttonRow}>
                <Button
                  title="Pause"
                  variant="secondary"
                  onPress={handlePause}
                  style={styles.button}
                />
                <Button
                  title="Complete"
                  onPress={handleComplete}
                  style={styles.button}
                />
              </View>
            )}

            {!isRunning && secondsRemaining < TOTAL_SECONDS && secondsRemaining > 0 && (
              <View style={styles.buttonRow}>
                <Button
                  title="Resume"
                  onPress={handleResume}
                  style={styles.button}
                />
                <Button
                  title="Reset"
                  variant="secondary"
                  onPress={handleReset}
                  style={styles.button}
                />
              </View>
            )}
          </View>
        </View>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
  },
  title: {
    ...typography.h1,
    color: colors.text.primary,
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  timerCard: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  progressRing: {
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 8,
    borderColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  timerText: {
    fontSize: 64,
    fontWeight: '700',
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: colors.bg.elevated,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent.primary,
  },
  controls: {
    width: '100%',
    marginTop: spacing.xl,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
  },
});
