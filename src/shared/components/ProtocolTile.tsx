import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, spacing, radius, fontFamily } from '../theme/tokens';

interface ProtocolTileProps {
  isDone: boolean;
  streak: number;
  onMarkDone: () => void;
  onStartSession?: () => void;
}

const PlayIcon: React.FC = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24">
    <Path
      d="M8 5.14v14l11-7-11-7z"
      fill={colors.text.primary}
    />
  </Svg>
);

const CheckIcon: React.FC = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24">
    <Path
      d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"
      fill={colors.success}
    />
  </Svg>
);

export const ProtocolTile: React.FC<ProtocolTileProps> = ({
  isDone,
  streak,
  onMarkDone,
  onStartSession,
}) => {
  const handlePress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    if (isDone) {
      // Already done, maybe show details
    } else if (onStartSession) {
      onStartSession();
    }
  };

  const handleMarkDone = () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    onMarkDone();
  };

  return (
    <MotiView
      from={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'timing', duration: 300 }}
    >
      <View style={[styles.container, isDone && styles.containerDone]}>
        <View style={styles.content}>
          {/* Left side - Icon and title */}
          <View style={styles.left}>
            <View style={[styles.iconContainer, isDone && styles.iconContainerDone]}>
              {isDone ? <CheckIcon /> : <PlayIcon />}
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.title}>12-Minute Protocol</Text>
              <Text style={styles.subtitle}>
                {isDone ? 'Completed today' : 'Daily performance session'}
              </Text>
            </View>
          </View>

          {/* Right side - Streak or action */}
          <View style={styles.right}>
            {streak > 0 && (
              <View style={styles.streakBadge}>
                <Text style={styles.streakIcon}>🔥</Text>
                <Text style={styles.streakText}>{streak}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Action buttons */}
        <View style={styles.actions}>
          {!isDone && (
            <>
              <Pressable style={styles.startButton} onPress={handlePress}>
                <Text style={styles.startButtonText}>Start Session</Text>
              </Pressable>
              <Pressable style={styles.logButton} onPress={handleMarkDone}>
                <Text style={styles.logButtonText}>Log as Done</Text>
              </Pressable>
            </>
          )}
          {isDone && (
            <View style={styles.doneContainer}>
              <View style={styles.doneBadge}>
                <CheckIcon />
                <Text style={styles.doneText}>Done for today</Text>
              </View>
              {streak > 1 && (
                <Text style={styles.streakMessage}>
                  {streak} day streak! Keep it going.
                </Text>
              )}
            </View>
          )}
        </View>
      </View>
    </MotiView>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  containerDone: {
    borderColor: colors.success,
    borderWidth: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  iconContainerDone: {
    backgroundColor: `${colors.success}20`,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.elevated,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    gap: 4,
  },
  streakIcon: {
    fontSize: 14,
  },
  streakText: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    color: colors.accent.primary,
  },
  actions: {
    marginTop: spacing.md,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  startButton: {
    flex: 1,
    backgroundColor: colors.accent.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  startButtonText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  logButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  logButtonText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text.secondary,
  },
  doneContainer: {
    flex: 1,
    alignItems: 'center',
  },
  doneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  doneText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.success,
  },
  streakMessage: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: spacing.xs,
  },
});
