import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Modal,
  Dimensions,
  Animated,
  Pressable,
  Alert,
  Share,
  ActionSheetIOS,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, RotateCcw, Flag, Download } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { GoalNet } from '@/components/GoalNet';
import { PieChart, BarChart } from 'react-native-chart-kit';

interface Shot {
  x: number;
  y: number;
  result: 'save' | 'goal' | 'miss';
  period: 'half_1' | 'half_2' | 'q1' | 'q2' | 'q3' | 'q4';
}

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [game, setGame] = useState<any>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [viewMode, setViewMode] = useState<'track' | 'stats'>('track');
  const [currentPeriod, setCurrentPeriod] = useState<'half_1' | 'half_2' | 'q1' | 'q2' | 'q3' | 'q4'>('half_1');
  const [showEndGameModal, setShowEndGameModal] = useState(false);
  const [showShotModal, setShowShotModal] = useState(false);
  const [pendingShotCoords, setPendingShotCoords] = useState<{ x: number; y: number } | null>(null);
  const [teamScore, setTeamScore] = useState('');
  const [opponentScore, setOpponentScore] = useState('');
  const slideAnim = useRef(new Animated.Value(1000)).current;
  const periodIndicatorAnim = useRef(new Animated.Value(0)).current;
  const [showExportModal, setShowExportModal] = useState(false);
  const exportModalSlideAnim = useRef(new Animated.Value(1000)).current;

  useEffect(() => {
    fetchGameData();
  }, [id]);

  useEffect(() => {
    const periodMap: Record<string, number> = {
      half_1: 0,
      half_2: 1,
      q1: 0,
      q2: 1,
      q3: 2,
      q4: 3,
    };
    Animated.spring(periodIndicatorAnim, {
      toValue: periodMap[currentPeriod],
      useNativeDriver: true,
      tension: 80,
      friction: 10,
    }).start();
  }, [currentPeriod, game?.game_format]);

  useEffect(() => {
    if (showEndGameModal) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 1000,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [showEndGameModal]);

  useEffect(() => {
    if (showExportModal) {
      Animated.spring(exportModalSlideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else {
      Animated.timing(exportModalSlideAnim, {
        toValue: 1000,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [showExportModal]);

  const fetchGameData = async () => {
    try {
      const [gameResponse, shotsResponse] = await Promise.all([
        supabase.from('games').select('*').eq('id', id).maybeSingle(),
        supabase.from('shots').select('*').eq('game_id', id).order('created_at', { ascending: true }),
      ]);

      if (gameResponse.error) throw gameResponse.error;
      if (shotsResponse.error) throw shotsResponse.error;

      setGame(gameResponse.data);

      if (shotsResponse.data) {
        const loadedShots = shotsResponse.data.map((shot: any) => ({
          x: shot.x_position,
          y: shot.y_position,
          result: shot.result as 'save' | 'goal' | 'miss',
          period: shot.period as 'half_1' | 'half_2' | 'q1' | 'q2' | 'q3' | 'q4',
        }));
        setShots(loadedShots);
      }

      if (gameResponse.data?.result) {
        setViewMode('stats');
      }
    } catch (error) {
      console.error('Error fetching game data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateQuadrant = (x: number, y: number): string => {
    const MISS_ZONE_SIZE = 60;
    const GRASS_HEIGHT = 20;
    const LEGEND_HEIGHT = 40;
    const CONTAINER_WIDTH_CALC = Math.min(400, Dimensions.get('window').width - 32);
    const GOAL_NET_WIDTH = CONTAINER_WIDTH_CALC - (MISS_ZONE_SIZE * 2);
    const GOAL_NET_HEIGHT = 320 - (MISS_ZONE_SIZE * 2) - LEGEND_HEIGHT;
    const totalTapHeight = MISS_ZONE_SIZE + GOAL_NET_HEIGHT + MISS_ZONE_SIZE;
    const totalContentHeight = totalTapHeight + GRASS_HEIGHT;

    const xPixel = (x / 100) * CONTAINER_WIDTH_CALC;
    const yPixel = (y / 100) * totalTapHeight;

    const isInGoalX = xPixel >= MISS_ZONE_SIZE && xPixel <= MISS_ZONE_SIZE + GOAL_NET_WIDTH;
    const isInGoalY = yPixel >= MISS_ZONE_SIZE && yPixel <= (totalContentHeight - GRASS_HEIGHT);

    if (!isInGoalX || !isInGoalY) return 'Miss';

    const goalHeight = totalContentHeight - GRASS_HEIGHT - MISS_ZONE_SIZE;
    const xInGoal = ((xPixel - MISS_ZONE_SIZE) / GOAL_NET_WIDTH) * 100;
    const yInGoal = ((yPixel - MISS_ZONE_SIZE) / goalHeight) * 100;

    const col = Math.floor(xInGoal / 33.34);
    const row = Math.floor(yInGoal / 33.34);

    const quadrants = [
      ['Top Left', 'Top Center', 'Top Right'],
      ['Middle Left', 'Center', 'Middle Right'],
      ['Bottom Left', 'Bottom Center', 'Bottom Right'],
    ];

    const safeRow = Math.min(row, 2);
    const safeCol = Math.min(col, 2);

    return quadrants[safeRow][safeCol];
  };

  const saveShotToDatabase = async (shot: Shot) => {
    try {
      const position = calculateQuadrant(shot.x, shot.y);

      const { error } = await supabase.from('shots').insert({
        game_id: id,
        x_position: shot.x,
        y_position: shot.y,
        result: shot.result,
        period: shot.period,
        position: position,
        situation: 'Normal',
      });

      if (error) throw error;
    } catch (error: any) {
      console.error('Error saving shot:', error);
      alert('Failed to save shot: ' + error.message);
    }
  };

  const handleShotPress = (x: number, y: number) => {
    const MISS_ZONE_SIZE = 60;
    const GRASS_HEIGHT = 20;
    const LEGEND_HEIGHT = 40;
    const CONTAINER_WIDTH_CALC = Math.min(400, Dimensions.get('window').width - 32);
    const GOAL_NET_WIDTH = CONTAINER_WIDTH_CALC - (MISS_ZONE_SIZE * 2);
    const GOAL_NET_HEIGHT = 320 - (MISS_ZONE_SIZE * 2) - LEGEND_HEIGHT;
    const totalTapHeight = MISS_ZONE_SIZE + GOAL_NET_HEIGHT + MISS_ZONE_SIZE;
    const totalContentHeight = totalTapHeight + GRASS_HEIGHT;

    const xPixel = (x / 100) * CONTAINER_WIDTH_CALC;
    const yPixel = (y / 100) * totalTapHeight;

    const isInGoalX = xPixel >= MISS_ZONE_SIZE && xPixel <= MISS_ZONE_SIZE + GOAL_NET_WIDTH;
    const isInGoalY = yPixel >= MISS_ZONE_SIZE && yPixel <= (totalContentHeight - GRASS_HEIGHT);

    if (!isInGoalX || !isInGoalY) {
      const newShot = { x, y, result: 'miss' as const, period: currentPeriod };
      setShots([...shots, newShot]);
      saveShotToDatabase(newShot);
      return;
    }

    setPendingShotCoords({ x, y });
    setShowShotModal(true);
  };

  const recordShot = async (result: 'save' | 'goal') => {
    if (!pendingShotCoords) return;

    const newShot = {
      x: pendingShotCoords.x,
      y: pendingShotCoords.y,
      result,
      period: currentPeriod,
    };

    setShots([...shots, newShot]);
    await saveShotToDatabase(newShot);
    setShowShotModal(false);
    setPendingShotCoords(null);
  };

  const handleUndo = async () => {
    if (shots.length === 0) return;

    try {
      const { data: allShots } = await supabase
        .from('shots')
        .select('id')
        .eq('game_id', id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (allShots && allShots.length > 0) {
        await supabase.from('shots').delete().eq('id', allShots[0].id);
      }

      setShots(shots.slice(0, -1));
    } catch (error: any) {
      console.error('Error undoing shot:', error);
    }
  };

  const handleEndGame = async () => {
    if (!teamScore || !opponentScore) {
      return;
    }

    const team = parseInt(teamScore);
    const opp = parseInt(opponentScore);

    if (isNaN(team) || isNaN(opp)) {
      return;
    }

    let result = 'tie';
    if (team > opp) result = 'win';
    if (team < opp) result = 'loss';

    try {
      const { error } = await supabase.from('games').update({
        team_score: team,
        opponent_score: opp,
        result: result,
      }).eq('id', id);

      if (error) throw error;

      setShowEndGameModal(false);
      setGame({ ...game, team_score: team, opponent_score: opp, result });
      setViewMode('stats');
    } catch (error: any) {
      console.error('Error ending game:', error);
    }
  };

  const handleExportPress = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Export as Data', 'Export as Image'],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) {
            exportData();
          } else if (buttonIndex === 2) {
            Alert.alert('Coming Soon', 'Image export will be available in a future update.');
          }
        }
      );
    } else {
      setShowExportModal(true);
    }
  };

  const exportData = async () => {
    if (!game || !shots) return;

    const stats = calculateStats();

    let csvContent = `Game Stats Report
Generated: ${new Date().toLocaleString()}

GAME INFORMATION
Opponent,${game.opponent_name || 'N/A'}
Location,${game.location || 'N/A'}
Date,${new Date(game.date || game.created_at).toLocaleDateString()}
Format,${game.game_format === 'halves' ? '2 Halves' : '4 Quarters'}
Final Score,${game.team_score || 0} - ${game.opponent_score || 0}
Result,${game.result ? game.result.toUpperCase() : 'N/A'}

OVERALL STATISTICS
Total Shots,${stats.totalShots}
Saves,${stats.saves}
Goals,${stats.goals}
Misses,${stats.misses}
Save Percentage,${stats.savePercentage}%

PERIOD BREAKDOWN`;

    const periodStats = calculatePeriodStats();
    periodStats.forEach((period: any) => {
      csvContent += `\n${period.name}: ${period.saves} Saves, ${period.goals} Goals, ${period.savePercentage}% Save`;
    });

    const quadrantCounts: { [key: string]: { saves: number; goals: number; total: number } } = {};
    shots.forEach(shot => {
      const quadrant = calculateQuadrant(shot.x, shot.y);
      if (!quadrantCounts[quadrant]) {
        quadrantCounts[quadrant] = { saves: 0, goals: 0, total: 0 };
      }
      quadrantCounts[quadrant].total++;
      if (shot.result === 'save') quadrantCounts[quadrant].saves++;
      if (shot.result === 'goal') quadrantCounts[quadrant].goals++;
    });

    const quadrantOrder = [
      'Top Left', 'Top Center', 'Top Right',
      'Middle Left', 'Center', 'Middle Right',
      'Bottom Left', 'Bottom Center', 'Bottom Right'
    ];

    csvContent += '\n\nSHOTS BY ZONE';
    quadrantOrder.forEach(quadrant => {
      const data = quadrantCounts[quadrant] || { saves: 0, goals: 0, total: 0 };
      const savePercent = data.total > 0 ? ((data.saves / (data.saves + data.goals)) * 100).toFixed(1) : 'N/A';
      csvContent += `\n${quadrant},${data.total} Shots,${data.goals} Goals,${savePercent}% Save`;
    });

    try {
      await Share.share({
        message: csvContent,
        title: 'Game Stats Report',
      });
      setShowExportModal(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to export data');
    }
  };

  const calculateStats = () => {
    if (!shots || shots.length === 0) {
      return {
        saves: 0,
        goals: 0,
        misses: 0,
        totalShots: 0,
        savePercentage: '0.0',
      };
    }

    const saves = shots.filter((s) => s.result === 'save').length;
    const goals = shots.filter((s) => s.result === 'goal').length;
    const misses = shots.filter((s) => s.result === 'miss').length;
    const totalShots = saves + goals + misses;
    const shotsOnGoal = saves + goals;
    const savePercentage = shotsOnGoal > 0 ? ((saves / shotsOnGoal) * 100).toFixed(1) : '0.0';

    return { saves, goals, misses, totalShots, savePercentage };
  };

  const calculatePeriodStats = () => {
    if (!shots || shots.length === 0) return [];

    const periods = [...new Set(shots.map((s) => s.period))].sort();

    return periods.map((period) => {
      const periodShots = shots.filter((s) => s.period === period);
      const saves = periodShots.filter((s) => s.result === 'save').length;
      const goals = periodShots.filter((s) => s.result === 'goal').length;
      const misses = periodShots.filter((s) => s.result === 'miss').length;
      const totalShots = saves + goals + misses;
      const shotsOnGoal = saves + goals;
      const savePercentage = shotsOnGoal > 0 ? ((saves / shotsOnGoal) * 100).toFixed(1) : 0;

      return {
        period,
        saves,
        goals,
        misses,
        totalShots,
        savePercentage,
      };
    });
  };

  const getPeriodLabel = (period: string) => {
    const labels: Record<string, string> = {
      half_1: 'Half 1',
      half_2: 'Half 2',
      q1: 'Q1',
      q2: 'Q2',
      q3: 'Q3',
      q4: 'Q4',
    };
    return labels[period] || period;
  };

  const stats = calculateStats();
  const periodStats = calculatePeriodStats();
  const currentPeriodShots = shots.filter((s) => s.period === currentPeriod);
  const allShots = shots;
  const gameFormat = game?.game_format || 'halves';
  const isGameEnded = !!game?.result;

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#0041CD" />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!game) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <ArrowLeft size={24} color="#000000" strokeWidth={2} />
            </TouchableOpacity>
          </View>
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Game not found</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={24} color="#007AFF" strokeWidth={2} />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>{game.name || 'N/A'}</Text>
            <Text style={styles.headerSubtitle}>
              vs {game.opponent || 'N/A'} at {game.location || 'N/A'}
            </Text>
            <Text style={styles.headerSubtitle}>
              {new Date(game.date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
              {game.time && ` - ${game.time}`}
            </Text>
          </View>
          {game.team_score !== null && game.opponent_score !== null ? (
            <TouchableOpacity onPress={handleExportPress} style={styles.exportButton}>
              <Download size={20} color="#0041CD" strokeWidth={2} />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 44 }} />
          )}
        </View>

        {!isGameEnded && (
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={styles.tab}
              onPress={() => setViewMode('track')}>
              <Text style={[styles.tabText, viewMode === 'track' && styles.tabTextActive]}>
                Shot Tracker
              </Text>
              {viewMode === 'track' && <View style={styles.tabIndicator} />}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.tab}
              onPress={() => setViewMode('stats')}>
              <Text style={[styles.tabText, viewMode === 'stats' && styles.tabTextActive]}>
                Game Stats
              </Text>
              {viewMode === 'stats' && <View style={styles.tabIndicator} />}
            </TouchableOpacity>
          </View>
        )}

        <ScrollView
          style={styles.scrollView}
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}>

          {viewMode === 'track' && !isGameEnded && (
            <>
              <View style={styles.periodSelector}>
                <Animated.View
                  style={[
                    styles.periodIndicator,
                    gameFormat === 'quarters' && styles.periodIndicatorQuarters,
                    {
                      transform: [
                        {
                          translateX: periodIndicatorAnim.interpolate({
                            inputRange: [0, 1, 2, 3],
                            outputRange: gameFormat === 'halves'
                              ? [0, Dimensions.get('window').width / 2 - 28, 0, 0]
                              : [0, (Dimensions.get('window').width - 48) / 4 + 4, ((Dimensions.get('window').width - 48) / 4 + 4) * 2, ((Dimensions.get('window').width - 48) / 4 + 4) * 3],
                          }),
                        },
                      ],
                    },
                  ]}
                />
                {gameFormat === 'halves' ? (
                  <>
                    <TouchableOpacity
                      style={styles.periodButton}
                      onPress={() => setCurrentPeriod('half_1')}
                      activeOpacity={0.8}>
                      <Text style={[styles.periodButtonText, currentPeriod === 'half_1' && styles.periodButtonTextActive]}>
                        Half 1
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.periodButton}
                      onPress={() => setCurrentPeriod('half_2')}
                      activeOpacity={0.8}>
                      <Text style={[styles.periodButtonText, currentPeriod === 'half_2' && styles.periodButtonTextActive]}>
                        Half 2
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <TouchableOpacity
                      style={styles.periodButton}
                      onPress={() => setCurrentPeriod('q1')}
                      activeOpacity={0.8}>
                      <Text style={[styles.periodButtonText, currentPeriod === 'q1' && styles.periodButtonTextActive]}>
                        Q1
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.periodButton}
                      onPress={() => setCurrentPeriod('q2')}
                      activeOpacity={0.8}>
                      <Text style={[styles.periodButtonText, currentPeriod === 'q2' && styles.periodButtonTextActive]}>
                        Q2
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.periodButton}
                      onPress={() => setCurrentPeriod('q3')}
                      activeOpacity={0.8}>
                      <Text style={[styles.periodButtonText, currentPeriod === 'q3' && styles.periodButtonTextActive]}>
                        Q3
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.periodButton}
                      onPress={() => setCurrentPeriod('q4')}
                      activeOpacity={0.8}>
                      <Text style={[styles.periodButtonText, currentPeriod === 'q4' && styles.periodButtonTextActive]}>
                        Q4
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>

              <View style={styles.statsCard}>
                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statNumber}>{currentPeriodShots.length}</Text>
                    <Text style={styles.statLabel}>Shots</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: '#0041CD' }]}>
                      {currentPeriodShots.filter(s => s.result === 'save').length}
                    </Text>
                    <Text style={styles.statLabel}>Saves</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: '#FF3B30' }]}>
                      {currentPeriodShots.filter(s => s.result === 'goal').length}
                    </Text>
                    <Text style={styles.statLabel}>Goals</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statNumber}>
                      {currentPeriodShots.length > 0
                        ? Math.round((currentPeriodShots.filter(s => s.result === 'save').length / currentPeriodShots.length) * 100)
                        : 0}%
                    </Text>
                    <Text style={styles.statLabel}>Save %</Text>
                  </View>
                </View>
              </View>

              <View style={styles.goalSection}>
                <View style={styles.goalCard}>
                  <GoalNet
                    shots={currentPeriodShots}
                    onPress={handleShotPress}
                    interactive
                    showLegend
                  />
                </View>
                <Text style={styles.instruction}>
                  Tap inside goal to record save/goal, outside for miss
                </Text>
              </View>

              <View style={styles.actionsSection}>
                {shots.length > 0 && (
                  <TouchableOpacity
                    style={styles.undoButton}
                    onPress={handleUndo}
                    activeOpacity={0.8}>
                    <RotateCcw size={20} color="#0041CD" strokeWidth={2.5} />
                    <Text style={styles.undoButtonText}>Undo</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.endGameButton, !shots.length && styles.endGameButtonFull]}
                  onPress={() => setShowEndGameModal(true)}
                  activeOpacity={0.8}>
                  <Flag size={20} color="#FF3B30" strokeWidth={2.5} />
                  <Text style={styles.endGameButtonText}>End Game</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {viewMode === 'stats' && (
            <>
              <View style={styles.savePercentageCard}>
                <Text style={styles.savePercentageLabel}>Save Percentage</Text>
                <Text style={styles.savePercentageValue}>{stats.savePercentage}%</Text>
              </View>

              <View style={styles.statsCard}>
                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statNumber}>{allShots.length}</Text>
                    <Text style={styles.statLabel}>Shots</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: '#0041CD' }]}>{stats.saves}</Text>
                    <Text style={styles.statLabel}>Saves</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: '#FF3B30' }]}>{stats.goals}</Text>
                    <Text style={styles.statLabel}>Goals</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: '#8E8E93' }]}>{stats.misses}</Text>
                    <Text style={styles.statLabel}>Misses</Text>
                  </View>
                </View>
              </View>

              {periodStats.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionHeader}>PERIOD BREAKDOWN</Text>
                  {periodStats.map((periodStat, index) => (
                    <View key={periodStat.period} style={styles.periodStatsCard}>
                      <Text style={styles.periodCardTitle}>{getPeriodLabel(periodStat.period)}</Text>
                      <View style={styles.periodCardStatsRow}>
                        <View style={styles.periodCardStatBox}>
                          <Text style={styles.periodCardStatNumber}>{periodStat.totalShots}</Text>
                          <Text style={styles.periodCardStatLabel}>Shots</Text>
                        </View>
                        <View style={styles.periodCardStatBox}>
                          <Text style={[styles.periodCardStatNumber, { color: '#0041CD' }]}>
                            {periodStat.saves}
                          </Text>
                          <Text style={styles.periodCardStatLabel}>Saves</Text>
                        </View>
                        <View style={styles.periodCardStatBox}>
                          <Text style={[styles.periodCardStatNumber, { color: '#FF3B30' }]}>
                            {periodStat.goals}
                          </Text>
                          <Text style={styles.periodCardStatLabel}>Goals</Text>
                        </View>
                        <View style={styles.periodCardStatBox}>
                          <Text style={styles.periodCardStatNumber}>{periodStat.savePercentage}%</Text>
                          <Text style={styles.periodCardStatLabel}>Save %</Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {shots.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionHeader}>SHOT MAP</Text>
                  <View style={styles.mapContainer}>
                    <GoalNet shots={allShots} />
                  </View>
                </View>
              )}

              {shots.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionHeader}>SHOT BREAKDOWN</Text>
                  <View style={styles.chartContainer}>
                    <View style={styles.pieChartWrapper}>
                      <PieChart
                        data={[
                          {
                            name: 'Saves',
                            population: stats.saves,
                            color: '#0041CD',
                            legendFontColor: '#000000',
                            legendFontSize: 15,
                            legendFontFamily: 'Roboto-Regular',
                          },
                          {
                            name: 'Goals',
                            population: stats.goals,
                            color: '#FF3B30',
                            legendFontColor: '#000000',
                            legendFontSize: 15,
                            legendFontFamily: 'Roboto-Regular',
                          },
                          {
                            name: 'Misses',
                            population: stats.misses,
                            color: '#F5F7F8',
                            legendFontColor: '#000000',
                            legendFontSize: 15,
                            legendFontFamily: 'Roboto-Regular',
                          },
                        ]}
                        width={Dimensions.get('window').width - 32}
                        height={220}
                        chartConfig={{
                          color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                          labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                          strokeWidth: 1,
                          propsForBackgroundLines: {
                            strokeWidth: 1,
                            stroke: '#E5E5EA',
                          },
                        }}
                        accessor="population"
                        backgroundColor="transparent"
                        paddingLeft="15"
                        absolute
                        hasLegend={true}
                        style={{
                          marginLeft: -8,
                        }}
                      />
                    </View>
                  </View>
                </View>
              )}

              {periodStats.length > 1 && (
                <View style={styles.section}>
                  <Text style={styles.sectionHeader}>SAVE % BY PERIOD</Text>
                  <View style={styles.chartContainer}>
                    <BarChart
                      data={{
                        labels: periodStats.map(p => getPeriodLabel(p.period)),
                        datasets: [
                          {
                            data: periodStats.map(p => parseFloat(String(p.savePercentage))),
                            color: (opacity = 1) => `rgba(0, 65, 205, ${opacity})`,
                          },
                        ],
                      }}
                      width={Dimensions.get('window').width - 32}
                      height={220}
                      yAxisLabel=""
                      yAxisSuffix="%"
                      chartConfig={{
                        backgroundColor: 'rgba(0, 0, 0, 0)',
                        backgroundGradientFrom: 'rgba(0, 0, 0, 0)',
                        backgroundGradientTo: 'rgba(0, 0, 0, 0)',
                        backgroundGradientFromOpacity: 0,
                        backgroundGradientToOpacity: 0,
                        decimalPlaces: 1,
                        color: (opacity = 1) => `rgba(0, 65, 205, ${opacity})`,
                        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                        style: {
                          borderRadius: 16,
                        },
                        propsForLabels: {
                          fontSize: 12,
                          fontFamily: 'Roboto-Regular',
                        },
                        fillShadowGradient: '#0041CD',
                        fillShadowGradientOpacity: 1,
                      }}
                      style={{
                        borderRadius: 16,
                      }}
                      fromZero
                      withInnerLines={false}
                    />
                  </View>
                </View>
              )}

              {shots.length > 0 && (() => {
                const quadrantCounts: { [key: string]: { saves: number; goals: number; total: number } } = {};

                shots.forEach(shot => {
                  const quadrant = calculateQuadrant(shot.x, shot.y);
                  if (!quadrantCounts[quadrant]) {
                    quadrantCounts[quadrant] = { saves: 0, goals: 0, total: 0 };
                  }
                  quadrantCounts[quadrant].total++;
                  if (shot.result === 'save') quadrantCounts[quadrant].saves++;
                  if (shot.result === 'goal') quadrantCounts[quadrant].goals++;
                });

                const quadrantOrder = [
                  'Top Left', 'Top Center', 'Top Right',
                  'Middle Left', 'Center', 'Middle Right',
                  'Bottom Left', 'Bottom Center', 'Bottom Right'
                ];

                return (
                  <View style={styles.section}>
                    <Text style={styles.sectionHeader}>SHOTS BY ZONE</Text>
                    <View style={styles.listGroup}>
                      {quadrantOrder.map((quadrant, index) => {
                        const data = quadrantCounts[quadrant] || { saves: 0, goals: 0, total: 0 };
                        const savePercent = data.total > 0 ? ((data.saves / (data.saves + data.goals)) * 100).toFixed(1) : 'N/A';

                        return (
                          <View key={quadrant}>
                            <View style={styles.quadrantRow}>
                              <View style={styles.quadrantInfo}>
                                <Text style={styles.quadrantName}>{quadrant}</Text>
                                <Text style={styles.quadrantStats}>
                                  {data.total > 0 ? `${data.total} Shots - ${data.goals} Goals` : 'No shots'}
                                </Text>
                              </View>
                              <View style={styles.quadrantPercentage}>
                                <Text style={styles.quadrantPercentageText}>
                                  {data.total > 0 ? `${savePercent}%` : savePercent}
                                </Text>
                              </View>
                            </View>
                            {index < quadrantOrder.length - 1 && (
                              <View style={styles.separator} />
                            )}
                          </View>
                        );
                      })}
                    </View>
                  </View>
                );
              })()}
            </>
          )}
        </ScrollView>

        <Modal
          visible={showEndGameModal}
          animationType="none"
          transparent={true}
          onRequestClose={() => setShowEndGameModal(false)}>
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowEndGameModal(false)}>
            <Animated.View
              style={[
                styles.modalContent,
                {
                  transform: [{
                    translateY: slideAnim
                  }]
                }
              ]}>
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={0}
              >
              <Pressable onPress={(e) => e.stopPropagation()}>
                <View style={styles.sheetHandle} />
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>End Game</Text>
                </View>

                <View style={styles.modalBody}>
                  <Text style={styles.modalLabel}>Enter Final Score</Text>

                  <View style={styles.scoreInputs}>
                    <View style={styles.scoreInputGroup}>
                      <Text style={styles.scoreLabel}>Your Team</Text>
                      <TextInput
                        style={styles.scoreInput}
                        placeholder="0"
                        placeholderTextColor="#C6C6C8"
                        keyboardType="number-pad"
                        value={teamScore}
                        onChangeText={setTeamScore}
                        maxLength={2}
                      />
                    </View>

                    <Text style={styles.scoreSeparator}>-</Text>

                    <View style={styles.scoreInputGroup}>
                      <Text style={styles.scoreLabel}>{game?.opponent || 'Opponent'}</Text>
                      <TextInput
                        style={styles.scoreInput}
                        placeholder="0"
                        placeholderTextColor="#C6C6C8"
                        keyboardType="number-pad"
                        value={opponentScore}
                        onChangeText={setOpponentScore}
                        maxLength={2}
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.saveGameButton,
                      (!teamScore || !opponentScore) && styles.saveGameButtonDisabled,
                    ]}
                    onPress={handleEndGame}
                    disabled={!teamScore || !opponentScore}
                    activeOpacity={0.8}>
                    <Text style={styles.saveGameButtonText}>Save Game</Text>
                  </TouchableOpacity>
                </View>
              </Pressable>
              </KeyboardAvoidingView>
            </Animated.View>
          </Pressable>
        </Modal>

        <Modal
          visible={showShotModal}
          animationType="fade"
          transparent={true}
          onRequestClose={() => {
            setShowShotModal(false);
            setPendingShotCoords(null);
          }}>
          <View style={styles.shotModalOverlay}>
            <View style={styles.shotModalContent}>
              <Text style={styles.shotModalTitle}>Record Shot</Text>
              <Text style={styles.shotModalSubtitle}>What was the result?</Text>

              <View style={styles.shotModalButtons}>
                <TouchableOpacity
                  style={[styles.shotModalButton, styles.saveButton]}
                  onPress={() => recordShot('save')}
                  activeOpacity={0.8}>
                  <Text style={styles.shotModalButtonText}>Save</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.shotModalButton, styles.goalButton]}
                  onPress={() => recordShot('goal')}
                  activeOpacity={0.8}>
                  <Text style={styles.shotModalButtonText}>Goal</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setShowShotModal(false);
                  setPendingShotCoords(null);
                }}
                activeOpacity={0.8}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal
          visible={showExportModal}
          animationType="none"
          transparent={true}
          onRequestClose={() => setShowExportModal(false)}>
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowExportModal(false)}>
            <Animated.View
              style={[
                styles.modalContent,
                {
                  transform: [{
                    translateY: exportModalSlideAnim
                  }]
                }
              ]}>
              <Pressable onPress={(e) => e.stopPropagation()}>
                <View style={styles.sheetHandle} />
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Export Game Stats</Text>
                </View>

                <View style={styles.modalBody}>
                  <TouchableOpacity
                    style={styles.exportOptionButton}
                    onPress={exportData}
                    activeOpacity={0.8}>
                    <Text style={styles.exportOptionText}>Export as Data</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.exportOptionButton}
                    onPress={() => {
                      setShowExportModal(false);
                      Alert.alert('Coming Soon', 'Image export will be available in a future update.');
                    }}
                    activeOpacity={0.8}>
                    <Text style={styles.exportOptionText}>Export as Image</Text>
                  </TouchableOpacity>
                </View>
              </Pressable>
            </Animated.View>
          </Pressable>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 0.5,
    borderBottomColor: '#C6C6C8',
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  exportButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 13,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    textAlign: 'center',
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  tabText: {
    fontSize: 16,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
  },
  tabTextActive: {
    fontFamily: 'Roboto-Bold',
    color: '#000000',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    height: 2,
    width: '100%',
    backgroundColor: '#0041CD',
  },
  section: {
    marginTop: 24,
    marginBottom: 16,
  },
  sectionHeader: {
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
    letterSpacing: -0.08,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  listGroup: {
    marginHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgb(229, 229, 234)',
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 16,
    minHeight: 44,
  },
  statRowLabel: {
    fontSize: 17,
    fontFamily: 'Roboto-Regular',
    color: '#000000',
  },
  statValue: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
  },
  separator: {
    height: 0.5,
    backgroundColor: 'rgb(229, 229, 234)',
  },
  mapContainer: {
    marginHorizontal: 20,
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
  },
  periodStatsCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 10,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  periodCardTitle: {
    fontSize: 15,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    marginBottom: 16,
    textAlign: 'center',
  },
  periodCardStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  periodCardStatBox: {
    alignItems: 'center',
  },
  periodCardStatNumber: {
    fontSize: 28,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    marginBottom: 4,
  },
  periodCardStatLabel: {
    fontSize: 11,
    fontFamily: 'Roboto-Regular',
    color: '#6B7280',
    textAlign: 'center',
  },
  periodMapSection: {
    marginBottom: 24,
  },
  periodMapTitle: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#000000',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  emptyStateCard: {
    marginHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 48,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
  },
  statsCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 10,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E6EBEE',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statBox: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  savePercentageCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 10,
    padding: 32,
    borderWidth: 1,
    borderColor: '#E6EBEE',
    alignItems: 'center',
  },
  savePercentageLabel: {
    fontSize: 15,
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
    marginBottom: 8,
    textAlign: 'center',
  },
  savePercentageValue: {
    fontSize: 56,
    fontFamily: 'Roboto-Bold',
    color: '#0041CD',
    textAlign: 'center',
  },
  periodSelector: {
    position: 'relative',
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
  },
  periodIndicator: {
    position: 'absolute',
    left: 4,
    top: 4,
    bottom: 4,
    width: (Dimensions.get('window').width - 48) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E6EBEE',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  periodIndicatorQuarters: {
    width: (Dimensions.get('window').width - 48) / 4,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: 'transparent',
    borderRadius: 8,
    alignItems: 'center',
    zIndex: 1,
  },
  periodButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  periodButtonTextActive: {
    color: '#000000',
  },
  goalSection: {
    marginTop: 16,
    marginBottom: 16,
  },
  goalCard: {
    marginHorizontal: 20,
    borderRadius: 10,
    padding: 16,
  },
  instruction: {
    textAlign: 'center',
    fontSize: 14,
    color: '#6B7280',
    marginTop: 16,
    paddingHorizontal: 24,
  },
  actionsSection: {
    marginHorizontal: 20,
    marginBottom: 16,
    flexDirection: 'row',
    gap: 12,
  },
  undoButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  undoButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0041CD',
  },
  endGameButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  endGameButtonFull: {
    flex: 1,
  },
  endGameButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  sheetHandle: {
    width: 36,
    height: 5,
    backgroundColor: '#C6C6C8',
    borderRadius: 3,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  modalHeader: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    textAlign: 'center',
  },
  modalBody: {
    padding: 24,
  },
  modalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  scoreInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  scoreInputGroup: {
    flex: 1,
    alignItems: 'center',
  },
  scoreLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  scoreInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    width: '100%',
  },
  scoreSeparator: {
    fontSize: 32,
    fontWeight: '700',
    color: '#6B7280',
    marginTop: 24,
  },
  saveGameButton: {
    backgroundColor: '#0041CD',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 24,
  },
  saveGameButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  saveGameButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  exportOptionButton: {
    backgroundColor: '#F5F7F8',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  exportOptionText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#0041CD',
  },
  shotModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shotModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    alignItems: 'center',
  },
  shotModalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  shotModalSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 24,
  },
  shotModalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginBottom: 12,
  },
  shotModalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: '#0041CD',
  },
  goalButton: {
    backgroundColor: '#FF3B30',
  },
  shotModalButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
  },
  chartContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    overflow: 'hidden',
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    padding: 20,
  },
  pieChartWrapper: {
    position: 'relative',
  },
  quadrantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  quadrantInfo: {
    flex: 1,
  },
  quadrantName: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#000000',
    marginBottom: 2,
  },
  quadrantStats: {
    fontSize: 14,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
  },
  quadrantPercentage: {
    marginLeft: 12,
  },
  quadrantPercentageText: {
    fontSize: 20,
    fontFamily: 'Roboto-Bold',
    color: '#0041CD',
  },
});
