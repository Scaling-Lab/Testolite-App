import React, { memo, useMemo } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { colors, typography, spacing } from '../theme/tokens';

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  showDots?: boolean;
  showLastValue?: boolean;
  label?: string;
  fillOpacity?: number;
}

export const Sparkline: React.FC<SparklineProps> = memo(({
  data,
  width = 100,
  height = 40,
  color = colors.accent.primary,
  showDots = false,
  showLastValue = true,
  label,
  fillOpacity = 0.2,
}) => {
  const { linePath, fillPath, points, lastValue, trend } = useMemo(() => {
    if (!data || data.length < 2) {
      return { linePath: '', fillPath: '', points: [], lastValue: 0, trend: 'neutral' };
    }

    const padding = 4;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const minVal = Math.min(...data);
    const maxVal = Math.max(...data);
    const range = maxVal - minVal || 1;

    const pts = data.map((value, index) => ({
      x: padding + (index / (data.length - 1)) * chartWidth,
      y: padding + chartHeight - ((value - minVal) / range) * chartHeight,
      value,
    }));

    // Create smooth curve using quadratic bezier
    let lineD = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const midX = (prev.x + curr.x) / 2;
      lineD += ` Q ${prev.x} ${prev.y} ${midX} ${(prev.y + curr.y) / 2}`;
    }
    lineD += ` L ${pts[pts.length - 1].x} ${pts[pts.length - 1].y}`;

    // Fill path
    const fillD = lineD + ` L ${pts[pts.length - 1].x} ${height - padding} L ${pts[0].x} ${height - padding} Z`;

    // Determine trend
    const first = data[0];
    const last = data[data.length - 1];
    const trendDir = last > first ? 'up' : last < first ? 'down' : 'neutral';

    return {
      linePath: lineD,
      fillPath: fillD,
      points: pts,
      lastValue: last,
      trend: trendDir,
    };
  }, [data, width, height]);

  if (!data || data.length < 2) {
    return (
      <View style={[styles.container, { width, height }]}>
        <Text style={styles.noData}>--</Text>
      </View>
    );
  }

  const trendColor = trend === 'up' ? colors.success : trend === 'down' ? colors.accent.primary : colors.text.tertiary;

  return (
    <View style={styles.wrapper}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.container, { width, height }]}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={`sparkGradient-${label}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={color} stopOpacity={fillOpacity} />
              <Stop offset="100%" stopColor={color} stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {/* Fill area */}
          <Path
            d={fillPath}
            fill={`url(#sparkGradient-${label})`}
          />

          {/* Line */}
          <Path
            d={linePath}
            stroke={color}
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Dots */}
          {showDots && points.map((point, index) => (
            <Circle
              key={index}
              cx={point.x}
              cy={point.y}
              r={2}
              fill={color}
            />
          ))}

          {/* Last point highlight */}
          {points.length > 0 && (
            <Circle
              cx={points[points.length - 1].x}
              cy={points[points.length - 1].y}
              r={4}
              fill={color}
            />
          )}
        </Svg>
      </View>
      {showLastValue && (
        <Text style={[styles.value, { color: trendColor }]}>
          {lastValue.toFixed(1)}
        </Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  container: {
    overflow: 'hidden',
  },
  label: {
    ...typography.label,
    color: colors.text.tertiary,
    marginBottom: spacing.xs,
  },
  value: {
    ...typography.bodyBold,
    marginTop: spacing.xs,
  },
  noData: {
    ...typography.small,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
});

Sparkline.displayName = 'Sparkline';
