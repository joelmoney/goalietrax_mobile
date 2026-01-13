import { View, Text, StyleSheet, Pressable, Dimensions } from 'react-native';
import Svg, { Rect, Circle, Line } from 'react-native-svg';

interface Shot {
  x: number;
  y: number;
  result: 'save' | 'goal' | 'miss';
}

interface GoalNetProps {
  shots: Shot[];
  onPress?: (x: number, y: number) => void;
  interactive?: boolean;
  showLegend?: boolean;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CONTAINER_WIDTH = Math.min(SCREEN_WIDTH - 32, 400);
const MISS_ZONE_SIZE = 60;
const GRASS_HEIGHT = 20;
const LEGEND_HEIGHT = 40;
const GOAL_NET_WIDTH = CONTAINER_WIDTH - (MISS_ZONE_SIZE * 2);
const GOAL_NET_HEIGHT = 320 - (MISS_ZONE_SIZE * 2) - LEGEND_HEIGHT;
const TOTAL_HEIGHT = 320;

export function GoalNet({ shots, onPress, interactive = false, showLegend = false }: GoalNetProps) {
  const handlePress = (event: any) => {
    if (!interactive || !onPress) return;

    const { locationX, locationY } = event.nativeEvent;

    const goalAreaHeight = GOAL_NET_HEIGHT;
    const totalTapHeight = MISS_ZONE_SIZE + goalAreaHeight + MISS_ZONE_SIZE;

    if (locationX >= 0 && locationX <= CONTAINER_WIDTH &&
        locationY >= 0 && locationY <= totalTapHeight) {
      const xPercent = (locationX / CONTAINER_WIDTH) * 100;
      const yPercent = (locationY / totalTapHeight) * 100;
      onPress(xPercent, yPercent);
    }
  };

  const gridCols = 3;
  const gridRows = 3;

  const goalAreaHeight = GOAL_NET_HEIGHT;
  const totalContentHeight = MISS_ZONE_SIZE + goalAreaHeight + MISS_ZONE_SIZE + GRASS_HEIGHT;

  return (
    <View style={styles.container}>
      <View style={styles.netContainer}>
        <Pressable onPress={handlePress}>
          <Svg width={CONTAINER_WIDTH} height={showLegend ? totalContentHeight + LEGEND_HEIGHT : totalContentHeight}>
            <Rect x="0" y="0" width={CONTAINER_WIDTH} height={totalContentHeight} fill="#87CEEB" />

            <Rect
              x="0"
              y={totalContentHeight - GRASS_HEIGHT}
              width={CONTAINER_WIDTH}
              height={GRASS_HEIGHT}
              fill="#2E7D32"
            />

            <Rect
              x={MISS_ZONE_SIZE}
              y={MISS_ZONE_SIZE}
              width={GOAL_NET_WIDTH}
              height={GOAL_NET_HEIGHT}
              fill="#87CEEB"
            />

            <Line
              x1={MISS_ZONE_SIZE}
              y1={MISS_ZONE_SIZE}
              x2={MISS_ZONE_SIZE + GOAL_NET_WIDTH}
              y2={MISS_ZONE_SIZE}
              stroke="#FFFFFF"
              strokeWidth="6"
            />

            <Line
              x1={MISS_ZONE_SIZE}
              y1={MISS_ZONE_SIZE}
              x2={MISS_ZONE_SIZE}
              y2={totalContentHeight - GRASS_HEIGHT}
              stroke="#FFFFFF"
              strokeWidth="6"
            />

            <Line
              x1={MISS_ZONE_SIZE + GOAL_NET_WIDTH}
              y1={MISS_ZONE_SIZE}
              x2={MISS_ZONE_SIZE + GOAL_NET_WIDTH}
              y2={totalContentHeight - GRASS_HEIGHT}
              stroke="#FFFFFF"
              strokeWidth="6"
            />

            {Array.from({ length: gridCols - 1 }).map((_, i) => {
              const x = MISS_ZONE_SIZE + ((i + 1) / gridCols) * GOAL_NET_WIDTH;
              return (
                <Line
                  key={`v-${i}`}
                  x1={x}
                  y1={MISS_ZONE_SIZE}
                  x2={x}
                  y2={totalContentHeight - GRASS_HEIGHT}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              );
            })}

            {Array.from({ length: gridRows - 1 }).map((_, i) => {
              const goalAreaHeight = totalContentHeight - GRASS_HEIGHT - MISS_ZONE_SIZE;
              const y = MISS_ZONE_SIZE + ((i + 1) / gridRows) * goalAreaHeight;
              return (
                <Line
                  key={`h-${i}`}
                  x1={MISS_ZONE_SIZE}
                  y1={y}
                  x2={MISS_ZONE_SIZE + GOAL_NET_WIDTH}
                  y2={y}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              );
            })}

            {shots.map((shot, index) => {
              const totalTapHeight = MISS_ZONE_SIZE + goalAreaHeight + MISS_ZONE_SIZE;
              const cx = (shot.x / 100) * CONTAINER_WIDTH;
              const cy = (shot.y / 100) * totalTapHeight;

              let fillColor = 'transparent';
              let strokeColor = '#FFFFFF';

              if (shot.result === 'goal') {
                fillColor = '#FF3B30';
              } else if (shot.result === 'save') {
                fillColor = '#0041CD';
              }

              return (
                <Circle
                  key={index}
                  cx={cx}
                  cy={cy}
                  r="10"
                  fill={fillColor}
                  stroke={strokeColor}
                  strokeWidth="2.5"
                />
              );
            })}

            {showLegend && (
              <Rect x="0" y={totalContentHeight} width={CONTAINER_WIDTH} height={LEGEND_HEIGHT} fill="#1A1A1A" />
            )}
          </Svg>
        </Pressable>

        {showLegend && (
          <View style={styles.legendLabels}>
            <View style={[styles.legendItem, { left: CONTAINER_WIDTH * 0.15 }]}>
              <Svg width={20} height={20}>
                <Circle
                  cx={10}
                  cy={10}
                  r="7"
                  fill="#FF3B30"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </Svg>
              <Text style={styles.legendText}>Goal</Text>
            </View>
            <View style={[styles.legendItem, { left: CONTAINER_WIDTH * 0.42 }]}>
              <Svg width={20} height={20}>
                <Circle
                  cx={10}
                  cy={10}
                  r="7"
                  fill="#0041CD"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </Svg>
              <Text style={styles.legendText}>Save</Text>
            </View>
            <View style={[styles.legendItem, { left: CONTAINER_WIDTH * 0.7 }]}>
              <Svg width={20} height={20}>
                <Circle
                  cx={10}
                  cy={10}
                  r="7"
                  fill="transparent"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </Svg>
              <Text style={styles.legendText}>Miss</Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  netContainer: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  legendLabels: {
    position: 'absolute',
    bottom: 0,
    width: CONTAINER_WIDTH,
    height: LEGEND_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  legendItem: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: LEGEND_HEIGHT,
  },
  legendText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 8,
  },
});
