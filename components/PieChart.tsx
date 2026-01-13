import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

interface PieChartData {
  value: number;
  color: string;
  label: string;
}

interface PieChartProps {
  data: PieChartData[];
  size?: number;
}

export function PieChart({ data, size = 200 }: PieChartProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return (
      <View style={[styles.container, { width: size, height: size }]}>
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={size / 2 - 10}
            fill="#E5E7EB"
          />
        </Svg>
      </View>
    );
  }

  const radius = (size / 2) - 10;
  const circumference = 2 * Math.PI * radius;

  let currentAngle = -90;

  const segments = data.map((item, index) => {
    const percentage = (item.value / total) * 100;
    const segmentAngle = (percentage / 100) * 360;

    const startAngle = currentAngle;
    const endAngle = currentAngle + segmentAngle;
    currentAngle = endAngle;

    const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`;
    const rotation = startAngle + 90;

    return {
      ...item,
      strokeDasharray,
      rotation,
    };
  });

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          {segments.map((segment, index) => {
            const offset = segments
              .slice(0, index)
              .reduce((sum, s) => {
                const val = parseFloat(s.strokeDasharray.split(' ')[0]);
                return sum + val;
              }, 0);

            return (
              <Circle
                key={index}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={radius}
                strokeDasharray={segment.strokeDasharray}
                strokeDashoffset={-offset}
              />
            );
          })}
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
