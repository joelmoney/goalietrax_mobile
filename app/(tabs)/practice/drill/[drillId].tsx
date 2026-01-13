import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
  TouchableOpacity,
  Modal,
  Dimensions,
  Animated,
  Alert,
  Share,
  ActionSheetIOS,
  Platform,
  Pressable,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, RotateCcw, Flag, Download } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { GoalNet } from '@/components/GoalNet';
import { useAuth } from '@/contexts/AuthContext';
import { PieChart } from 'react-native-chart-kit';

interface Shot {
  x: number;
  y: number;
  result: 'save' | 'goal' | 'miss';
}

export default function DrillDetailScreen() {
  const { drillId } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [drill, setDrill] = useState<any>(null);
  const [practice, setPractice] = useState<any>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [viewMode, setViewMode] = useState<'track' | 'stats'>('track');
  const [showShotModal, setShowShotModal] = useState(false);
  const [pendingShotCoords, setPendingShotCoords] = useState<{ x: number; y: number } | null>(null);
  const slideAnim = useRef(new Animated.Value(1000)).current;
  const [showExportModal, setShowExportModal] = useState(false);
  const exportModalSlideAnim = useRef(new Animated.Value(1000)).current;

  useEffect(() => {
    fetchDrillData();
  }, [drillId]);

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: showShotModal ? 0 : 1000,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [showShotModal]);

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

  const fetchDrillData = async () => {
    try {
      setLoading(true);

      const { data: drillData, error: drillError } = await supabase
        .from('drills')
        .select('*, practices(*)')
        .eq('id', drillId)
        .single();

      if (drillError) throw drillError;

      setDrill(drillData);
      setPractice(drillData.practices);

      const { data: shotsData, error: shotsError } = await supabase
        .from('practice_shots')
        .select('x_position, y_position, result')
        .eq('drill_id', drillId);

      if (shotsError) throw shotsError;

      const loadedShots = (shotsData || []).map((shot: any) => ({
        x: shot.x_position,
        y: shot.y_position,
        result: shot.result,
      }));

      setShots(loadedShots);
    } catch (error: any) {
      console.error('Error fetching drill:', error);
      Alert.alert('Error', 'Failed to load drill data');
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

      const { error } = await supabase.from('practice_shots').insert({
        practice_id: practice.id,
        drill_id: drillId,
        x_position: shot.x,
        y_position: shot.y,
        result: shot.result,
        position: position,
        situation: 'Normal',
      });

      if (error) throw error;
    } catch (error: any) {
      console.error('Error saving shot:', error);
      Alert.alert('Error', 'Failed to save shot: ' + error.message);
    }
  };

  const isComplete = drill?.is_complete || false;

  const handleShotPress = (x: number, y: number) => {
    if (isComplete) return;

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
      const newShot = { x, y, result: 'miss' as const };
      setShots([...shots, newShot]);
      saveShotToDatabase(newShot);
      return;
    }

    setPendingShotCoords({ x, y });
    setShowShotModal(true);
  };

  const recordShot = async (result: 'save' | 'goal') => {
    if (!pendingShotCoords) return;

    const newShot = { ...pendingShotCoords, result };
    setShots([...shots, newShot]);
    await saveShotToDatabase(newShot);

    setShowShotModal(false);
    setPendingShotCoords(null);
  };

  const handleUndo = async () => {
    if (shots.length === 0) return;

    try {
      const lastShot = shots[shots.length - 1];
      const { error } = await supabase
        .from('practice_shots')
        .delete()
        .eq('drill_id', drillId)
        .eq('x_position', lastShot.x)
        .eq('y_position', lastShot.y)
        .eq('result', lastShot.result)
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) throw error;

      setShots(shots.slice(0, -1));
    } catch (error: any) {
      console.error('Error undoing shot:', error);
      Alert.alert('Error', 'Failed to undo shot');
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
    if (!drill || !practice || !shots) return;

    const stats = calculateStats();

    let csvContent = `Drill Stats Report
Generated: ${new Date().toLocaleString()}

DRILL INFORMATION
Drill Name,${drill.name}
Practice,${practice.name}
Location,${practice.location || 'N/A'}
Date,${new Date(practice.date || practice.created_at).toLocaleDateString()}

OVERALL STATISTICS
Total Shots,${stats.totalShots}
Saves,${stats.saves}
Goals,${stats.goals}
Misses,${stats.misses}
Save Percentage,${stats.savePercentage}%`;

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
        title: 'Drill Stats Report',
      });
      setShowExportModal(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to export data');
    }
  };

  const calculateStats = () => {
    const saves = shots.filter((s) => s.result === 'save').length;
    const goals = shots.filter((s) => s.result === 'goal').length;
    const misses = shots.filter((s) => s.result === 'miss').length;
    const totalShots = shots.length;
    const shotsOnGoal = saves + goals;
    const savePercentage = shotsOnGoal > 0 ? ((saves / shotsOnGoal) * 100).toFixed(1) : '0.0';

    return { saves, goals, misses, totalShots, shotsOnGoal, savePercentage };
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0041CD" />
        </View>
      </SafeAreaView>
    );
  }

  const stats = calculateStats();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={24} color="#000" />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.title}>{drill.name}</Text>
            <Text style={styles.subtitle}>{practice.name}</Text>
          </View>
          {isComplete ? (
            <TouchableOpacity onPress={handleExportPress} style={styles.exportButton}>
              <Download size={20} color="#0041CD" strokeWidth={2} />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>

        {!isComplete && (
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tab, viewMode === 'track' && styles.activeTab]}
              onPress={() => setViewMode('track')}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, viewMode === 'track' && styles.activeTabText]}>
                Shot Tracker
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, viewMode === 'stats' && styles.activeTab]}
              onPress={() => setViewMode('stats')}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, viewMode === 'stats' && styles.activeTabText]}>
                Drill Stats
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {!isComplete && viewMode === 'track' ? (
            <>
              <View style={styles.statsBar}>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{stats.totalShots}</Text>
                  <Text style={styles.statLabel}>Shots</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statValue, { color: '#0041CD' }]}>{stats.saves}</Text>
                  <Text style={styles.statLabel}>Saves</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statValue, { color: '#FF3B30' }]}>{stats.goals}</Text>
                  <Text style={styles.statLabel}>Goals</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statValue, { color: '#8E8E93' }]}>{stats.misses}</Text>
                  <Text style={styles.statLabel}>Misses</Text>
                </View>
              </View>

              <View style={styles.netContainer}>
                <GoalNet shots={shots} onPress={handleShotPress} interactive={true} showLegend={true} />
              </View>

              <View style={styles.actionButtons}>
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
                  style={[styles.endDrillButton, !shots.length && styles.endDrillButtonFull]}
                  onPress={async () => {
                    try {
                      await supabase
                        .from('drills')
                        .update({ is_complete: true })
                        .eq('id', drillId);
                      router.back();
                    } catch (error) {
                      console.error('Error completing drill:', error);
                      router.back();
                    }
                  }}
                  activeOpacity={0.8}
                >
                  <Flag size={20} color="#FF3B30" strokeWidth={2.5} />
                  <Text style={styles.endDrillButtonText}>End Drill</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              {stats.totalShots === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>No shots tracked yet</Text>
                  <Text style={styles.emptyStateSubtext}>
                    {!isComplete ? 'Switch to Shot Tracker to start recording' : 'No shots were recorded for this drill'}
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.savePercentageCard}>
                    <Text style={styles.savePercentageLabel}>Save Percentage</Text>
                    <Text style={styles.savePercentageValue}>{stats.savePercentage}%</Text>
                  </View>

                  <View style={styles.statsBar}>
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{stats.totalShots}</Text>
                      <Text style={styles.statLabel}>Shots</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={[styles.statValue, { color: '#0041CD' }]}>{stats.saves}</Text>
                      <Text style={styles.statLabel}>Saves</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={[styles.statValue, { color: '#FF3B30' }]}>{stats.goals}</Text>
                      <Text style={styles.statLabel}>Goals</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={[styles.statValue, { color: '#8E8E93' }]}>{stats.misses}</Text>
                      <Text style={styles.statLabel}>Misses</Text>
                    </View>
                  </View>

                  {shots.length > 0 && (
                    <View style={styles.section}>
                      <Text style={styles.sectionHeader}>SHOT MAP</Text>
                      <View style={styles.mapContainer}>
                        <GoalNet shots={shots} />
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
            </>
          )}
        </ScrollView>

        <Modal visible={showShotModal} transparent animationType="none">
          <View style={styles.modalOverlay}>
            <Animated.View
              style={[
                styles.slideUpModal,
                {
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              <View style={styles.modalHandle} />
              <Text style={styles.modalTitle}>Was it a save?</Text>
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.saveButton]}
                  onPress={() => recordShot('save')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalButtonText}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.goalButton]}
                  onPress={() => recordShot('goal')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalButtonText}>Goal</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={styles.cancelModalButton}
                onPress={() => {
                  setShowShotModal(false);
                  setPendingShotCoords(null);
                }}
              >
                <Text style={styles.cancelModalText}>Cancel</Text>
              </TouchableOpacity>
            </Animated.View>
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
                styles.slideUpModal,
                {
                  transform: [{
                    translateY: exportModalSlideAnim
                  }]
                }
              ]}>
              <Pressable onPress={(e) => e.stopPropagation()}>
                <View style={styles.modalHandle} />
                <Text style={styles.modalTitle}>Export Drill Stats</Text>
                <View style={styles.exportModalButtons}>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  title: {
    fontSize: 17,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    textAlign: 'center',
    marginTop: 2,
  },
  tabContainer: {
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
  activeTab: {
    position: 'relative',
  },
  tabText: {
    fontSize: 16,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
  },
  activeTabText: {
    fontFamily: 'Roboto-Bold',
    color: '#000000',
  },
  content: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 10,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E6EBEE',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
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
  netContainer: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  actionButtons: {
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
  endDrillButton: {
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
  endDrillButtonFull: {
    flex: 1,
  },
  endDrillButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
  emptyState: {
    marginHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 48,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyStateText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    marginTop: 8,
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
  mapContainer: {
    marginHorizontal: 20,
    alignItems: 'center',
  },
  chartContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    padding: 20,
  },
  pieChartWrapper: {
    position: 'relative',
  },
  listGroup: {
    marginHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgb(229, 229, 234)',
  },
  quadrantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 16,
    minHeight: 44,
  },
  quadrantInfo: {
    flex: 1,
  },
  quadrantName: {
    fontSize: 17,
    fontFamily: 'Roboto-Regular',
    color: '#000000',
    marginBottom: 2,
  },
  quadrantStats: {
    fontSize: 14,
    color: '#8E8E93',
  },
  quadrantPercentage: {
    alignItems: 'flex-end',
  },
  quadrantPercentageText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
  },
  separator: {
    height: 0.5,
    backgroundColor: 'rgb(229, 229, 234)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  slideUpModal: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#C7C7CC',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Roboto-Bold',
    textAlign: 'center',
    marginBottom: 24,
    color: '#000',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: '#0041CD',
  },
  goalButton: {
    backgroundColor: '#FF3B30',
  },
  modalButtonText: {
    color: '#FFF',
    fontSize: 17,
    fontFamily: 'Roboto-Bold',
  },
  cancelModalButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelModalText: {
    color: '#8E8E93',
    fontSize: 16,
  },
  exportModalButtons: {
    width: '100%',
    gap: 12,
  },
  exportOptionButton: {
    backgroundColor: '#F5F7F8',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  exportOptionText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#0041CD',
  },
});
