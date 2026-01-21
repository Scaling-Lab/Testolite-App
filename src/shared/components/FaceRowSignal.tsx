import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Svg, { Circle, Path, G } from 'react-native-svg';
import { colors, spacing, radius } from '../theme/tokens';

interface FaceRowSignalProps {
  value: number; // 1-5 representing overall mood/state
  onSelect?: (value: number) => void;
  readonly?: boolean;
}

// Face icons as SVG paths
const FaceIcon: React.FC<{
  type: 'terrible' | 'bad' | 'okay' | 'good' | 'great';
  isSelected: boolean;
  size?: number;
}> = ({ type, isSelected, size = 32 }) => {
  const faceColors = {
    terrible: '#E63946',
    bad: '#F97316',
    okay: '#F59E0B',
    good: '#84CC16',
    great: '#10B981',
  };

  const color = isSelected ? faceColors[type] : colors.text.tertiary;
  const bgColor = isSelected ? `${faceColors[type]}20` : 'transparent';

  // Face expressions based on type
  const getMouthPath = () => {
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.15;

    switch (type) {
      case 'terrible':
        // Very sad frown
        return `M ${cx - r * 2} ${cy + r * 1.5} Q ${cx} ${cy + r * 0.5} ${cx + r * 2} ${cy + r * 1.5}`;
      case 'bad':
        // Slight frown
        return `M ${cx - r * 1.5} ${cy + r * 1.2} Q ${cx} ${cy + r * 0.8} ${cx + r * 1.5} ${cy + r * 1.2}`;
      case 'okay':
        // Neutral line
        return `M ${cx - r * 1.5} ${cy + r} L ${cx + r * 1.5} ${cy + r}`;
      case 'good':
        // Slight smile
        return `M ${cx - r * 1.5} ${cy + r * 0.8} Q ${cx} ${cy + r * 1.2} ${cx + r * 1.5} ${cy + r * 0.8}`;
      case 'great':
        // Big smile
        return `M ${cx - r * 2} ${cy + r * 0.5} Q ${cx} ${cy + r * 1.8} ${cx + r * 2} ${cy + r * 0.5}`;
    }
  };

  return (
    <View style={[styles.faceContainer, { backgroundColor: bgColor }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Face circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - 2}
          fill="none"
          stroke={color}
          strokeWidth={isSelected ? 2.5 : 1.5}
        />
        {/* Eyes */}
        <Circle cx={size * 0.35} cy={size * 0.4} r={size * 0.06} fill={color} />
        <Circle cx={size * 0.65} cy={size * 0.4} r={size * 0.06} fill={color} />
        {/* Mouth */}
        <Path
          d={getMouthPath()}
          stroke={color}
          strokeWidth={isSelected ? 2.5 : 1.5}
          fill="none"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
};

export const FaceRowSignal: React.FC<FaceRowSignalProps> = ({
  value,
  onSelect,
  readonly = false,
}) => {
  const faces: Array<{ type: 'terrible' | 'bad' | 'okay' | 'good' | 'great'; value: number }> = [
    { type: 'terrible', value: 1 },
    { type: 'bad', value: 2 },
    { type: 'okay', value: 3 },
    { type: 'good', value: 4 },
    { type: 'great', value: 5 },
  ];

  return (
    <View style={styles.container}>
      {faces.map((face) => (
        <Pressable
          key={face.value}
          onPress={() => !readonly && onSelect?.(face.value)}
          disabled={readonly}
          style={styles.faceButton}
        >
          <FaceIcon
            type={face.type}
            isSelected={value === face.value}
            size={36}
          />
        </Pressable>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  faceButton: {
    padding: spacing.xs,
  },
  faceContainer: {
    borderRadius: radius.full,
    padding: 4,
  },
});
