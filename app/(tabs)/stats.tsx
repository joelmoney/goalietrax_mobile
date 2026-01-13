import { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  TouchableOpacity,
  Animated,
  Alert,
  Share,
  ActionSheetIOS,
  Platform,
  Pressable,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { TrendingUp, Trophy, Target, Download } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { LineChart } from 'react-native-chart-kit';

const { width: screenWidth } = Dimensions.get('window');

type TimeFilter = '7days' | '30days' | 'all';

interface GameWithStats {
  id: string;
  name: string;
  opponent: string;
  location: string;
  date: string;
  time: string;
  save_percentage: number;
  shots_faced: number;
  saves: number;
  goals: number;
}

export default function StatsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const tabIndicatorAnim = useRef(new Animated.Value(2)).current;
  const [showExportModal, setShowExportModal] = useState(false);
  const exportModalSlideAnim = useRef(new Animated.Value(1000)).current;

  useEffect(() => {
    const positions = { '7days': 0, '30days': 1, 'all': 2 };
    Animated.spring(tabIndicatorAnim, {
      toValue: positions[timeFilter],
      useNativeDriver: true,
      tension: 80,
      friction: 10,
    }).start();
  }, [timeFilter]);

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
  const [games, setGames] = useState<GameWithStats[]>([]);
  const [trendData, setTrendData] = useState<number[]>([]);
  const [trendLabels, setTrendLabels] = useState<string[]>([]);

  const fetchStats = async () => {
    if (!user) return;

    try {
      setLoading(true);

      let query = supabase
        .from('games')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });

      const now = new Date();
      if (timeFilter === '7days') {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        query = query.gte('date', sevenDaysAgo.toISOString());
      } else if (timeFilter === '30days') {
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        query = query.gte('date', thirtyDaysAgo.toISOString());
      }

      const { data: gamesData } = await query;

      if (gamesData && gamesData.length > 0) {
        const gamesWithStats = await Promise.all(
          gamesData.map(async (game) => {
            const { data: gameShots } = await supabase
              .from('shots')
              .select('result')
              .eq('game_id', game.id);

            if (gameShots && gameShots.length > 0) {
              const saves = gameShots.filter(s => s.result === 'save').length;
              const goals = gameShots.filter(s => s.result === 'goal').length;
              const shotsFaced = saves + goals;
              const savePercentage = shotsFaced > 0 ? Math.round((saves / shotsFaced) * 1000) / 10 : 0;

              return {
                id: game.id,
                name: game.name || 'N/A',
                opponent: game.opponent || 'N/A',
                location: game.location || 'N/A',
                date: game.date,
                time: game.time || '',
                save_percentage: savePercentage,
                shots_faced: shotsFaced,
                saves,
                goals,
              };
            }

            return {
              id: game.id,
              name: game.name || 'N/A',
              opponent: game.opponent || 'N/A',
              location: game.location || 'N/A',
              date: game.date,
              time: game.time || '',
              save_percentage: 0,
              shots_faced: 0,
              saves: 0,
              goals: 0,
            };
          })
        );

        const validGames = gamesWithStats.filter(g => g.shots_faced > 0);
        setGames(validGames);

        const last15Games = validGames.slice(0, 15).reverse();
        setTrendData(last15Games.map(g => g.save_percentage));
        setTrendLabels(last15Games.map((g, i) => `G${i + 1}`));
      } else {
        setGames([]);
        setTrendData([]);
        setTrendLabels([]);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [user, timeFilter])
  );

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
    if (!games || games.length === 0) {
      Alert.alert('No Data', 'There are no stats to export.');
      return;
    }

    const filterLabel = timeFilter === '7days' ? 'Last 7 Days' : timeFilter === '30days' ? 'Last 30 Days' : 'All Time';

    let csvContent = `Stats Report - ${filterLabel}
Generated: ${new Date().toLocaleString()}

SUMMARY STATISTICS
Total Games,${games.length}
Average Save %,${averageSavePercentage}%
Total Saves,${totalSaves}
Total Shots Faced,${totalShots}

TOP PERFORMANCES BY SAVE PERCENTAGE`;

    topByPercentage.forEach((game, index) => {
      csvContent += `\n${index + 1}. ${game.name},vs ${game.opponent},${game.save_percentage}%,${game.date}`;
    });

    csvContent += '\n\nTOP PERFORMANCES BY SAVES';
    topBySaves.forEach((game, index) => {
      csvContent += `\n${index + 1}. ${game.name},vs ${game.opponent},${game.saves} saves,${game.date}`;
    });

    csvContent += '\n\nTOP PERFORMANCES BY SHOTS FACED';
    topByShots.forEach((game, index) => {
      csvContent += `\n${index + 1}. ${game.name},vs ${game.opponent},${game.shots_faced} shots,${game.date}`;
    });

    csvContent += '\n\nALL GAMES';
    games.forEach((game) => {
      csvContent += `\n${game.name},${game.opponent},${game.location},${new Date(game.date).toLocaleDateString()},${game.save_percentage}%,${game.saves} saves,${game.goals} goals,${game.shots_faced} shots`;
    });

    try {
      await Share.share({
        message: csvContent,
        title: `Stats Report - ${filterLabel}`,
      });
      setShowExportModal(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to export data');
    }
  };

  const topByPercentage = [...games].sort((a, b) => b.save_percentage - a.save_percentage).slice(0, 5);
  const topBySaves = [...games].sort((a, b) => b.saves - a.saves).slice(0, 5);
  const topByShots = [...games].sort((a, b) => b.shots_faced - a.shots_faced).slice(0, 5);

  const averageSavePercentage = games.length > 0
    ? Math.round((games.reduce((sum, g) => sum + g.save_percentage, 0) / games.length) * 10) / 10
    : 0;

  const totalSaves = games.reduce((sum, g) => sum + g.saves, 0);
  const totalShots = games.reduce((sum, g) => sum + g.shots_faced, 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={styles.logoBold}>Goalie</Text>
            <Text style={styles.logoRegular}>Trax</Text>
            <Text style={styles.logoSection}> / Stats</Text>
          </View>
          {games.length > 0 && (
            <TouchableOpacity onPress={handleExportPress} style={styles.exportButton}>
              <Download size={20} color="#0041CD" strokeWidth={2} />
            </TouchableOpacity>
          )}
        </View>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        <View style={styles.filterContainer}>
          <Animated.View
            style={[
              styles.tabIndicator,
              {
                transform: [
                  {
                    translateX: tabIndicatorAnim.interpolate({
                      inputRange: [0, 1, 2],
                      outputRange: [4, 118, 232],
                    }),
                  },
                ],
              },
            ]}
          />
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setTimeFilter('7days')}>
            <Text style={[styles.filterText, timeFilter === '7days' && styles.filterTextActive]}>
              Last Week
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setTimeFilter('30days')}>
            <Text style={[styles.filterText, timeFilter === '30days' && styles.filterTextActive]}>
              Last Month
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setTimeFilter('all')}>
            <Text style={[styles.filterText, timeFilter === 'all' && styles.filterTextActive]}>
              Overall
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#0041CD" />
          </View>
        ) : games.length === 0 ? (
          <View style={styles.empty}>
            <TrendingUp size={48} color="#8E8E93" strokeWidth={2} />
            <Text style={styles.emptyText}>No games yet</Text>
            <Text style={styles.emptySub}>Track games to see your performance trends</Text>
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>OVERVIEW</Text>
              <View style={styles.summaryCard}>
                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.summaryValue}>{games.length}</Text>
                    <Text style={styles.summaryLabel}>Games</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.summaryValue}>{averageSavePercentage}%</Text>
                    <Text style={styles.summaryLabel}>Avg Save %</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.summaryValue, { color: '#0041CD' }]}>{totalSaves}</Text>
                    <Text style={styles.summaryLabel}>Total Saves</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.summaryValue}>{totalShots}</Text>
                    <Text style={styles.summaryLabel}>Total Shots</Text>
                  </View>
                </View>
              </View>
            </View>

            {trendData.length > 1 && (
              <View style={styles.section}>
                <Text style={styles.sectionHeader}>PERFORMANCE TREND</Text>
                <View style={styles.card}>
                  <Text style={styles.chartSubtitle}>Save Percentage Over Last {trendData.length} Games</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <LineChart
                      data={{
                        labels: trendLabels,
                        datasets: [
                          {
                            data: trendData,
                          },
                        ],
                      }}
                      width={Math.max(screenWidth - 32, trendData.length * 40)}
                      height={220}
                      yAxisSuffix="%"
                      chartConfig={{
                        backgroundColor: '#FFFFFF',
                        backgroundGradientFrom: '#FFFFFF',
                        backgroundGradientTo: '#FFFFFF',
                        decimalPlaces: 1,
                        color: (opacity = 1) => `rgba(0, 65, 205, ${opacity})`,
                        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                        propsForDots: {
                          r: '4',
                          strokeWidth: '2',
                          stroke: '#0041CD',
                        },
                        propsForLabels: {
                          fontSize: 10,
                          fontFamily: 'Roboto-Regular',
                        },
                      }}
                      bezier
                      style={{
                        borderRadius: 16,
                      }}
                    />
                  </ScrollView>
                </View>
              </View>
            )}

            {topByPercentage.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionHeader}>TOP GAMES BY SAVE %</Text>
                <View style={styles.card}>
                  {topByPercentage.map((game, index) => (
                    <View key={game.id}>
                      {index > 0 && <View style={styles.separator} />}
                      <TouchableOpacity
                        style={styles.gameRow}
                        onPress={() => router.push(`/(tabs)/home/${game.id}`)}>
                        <View style={styles.rankBadge}>
                          <Text style={styles.rankText}>#{index + 1}</Text>
                        </View>
                        <View style={styles.gameInfo}>
                          <Text style={styles.gameDate}>
                            {new Date(game.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                            {game.time && ` - ${game.time}`}
                          </Text>
                          <Text style={styles.gameOpponent}>{game.name}</Text>
                          <Text style={[styles.gameDetails, { marginBottom: 4 }]}>vs {game.opponent}</Text>
                          <Text style={styles.gameDetails}>{game.location}</Text>
                        </View>
                        <View style={styles.gameStatBadge}>
                          <Text style={styles.gameStatValue}>{game.save_percentage}%</Text>
                          <Text style={styles.gameStatLabel}>{game.shots_faced} shots</Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {topBySaves.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionHeader}>MOST SAVES IN A GAME</Text>
                <View style={styles.card}>
                  {topBySaves.map((game, index) => (
                    <View key={game.id}>
                      {index > 0 && <View style={styles.separator} />}
                      <TouchableOpacity
                        style={styles.gameRow}
                        onPress={() => router.push(`/(tabs)/home/${game.id}`)}>
                        <View style={styles.rankBadge}>
                          <Text style={styles.rankText}>#{index + 1}</Text>
                        </View>
                        <View style={styles.gameInfo}>
                          <Text style={styles.gameDate}>
                            {new Date(game.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                            {game.time && ` - ${game.time}`}
                          </Text>
                          <Text style={styles.gameOpponent}>{game.name}</Text>
                          <Text style={[styles.gameDetails, { marginBottom: 4 }]}>vs {game.opponent}</Text>
                          <Text style={styles.gameDetails}>{game.location}</Text>
                        </View>
                        <View style={styles.gameStatBadge}>
                          <Text style={styles.gameStatValue}>{game.saves}</Text>
                          <Text style={styles.gameStatLabel}>saves</Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {topByShots.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionHeader}>MOST SHOTS FACED</Text>
                <View style={styles.card}>
                  {topByShots.map((game, index) => (
                    <View key={game.id}>
                      {index > 0 && <View style={styles.separator} />}
                      <TouchableOpacity
                        style={styles.gameRow}
                        onPress={() => router.push(`/(tabs)/home/${game.id}`)}>
                        <View style={styles.rankBadge}>
                          <Text style={styles.rankText}>#{index + 1}</Text>
                        </View>
                        <View style={styles.gameInfo}>
                          <Text style={styles.gameDate}>
                            {new Date(game.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                            {game.time && ` - ${game.time}`}
                          </Text>
                          <Text style={styles.gameOpponent}>{game.name}</Text>
                          <Text style={[styles.gameDetails, { marginBottom: 4 }]}>vs {game.opponent}</Text>
                          <Text style={styles.gameDetails}>{game.location}</Text>
                        </View>
                        <View style={styles.gameStatBadge}>
                          <Text style={styles.gameStatValue}>{game.shots_faced}</Text>
                          <Text style={styles.gameStatLabel}>shots</Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>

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
              <Text style={styles.modalTitle}>Export Stats</Text>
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
  safe: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 69,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E7EB',
  },
  logo: {
    flexDirection: 'row',
  },
  logoBold: {
    fontSize: 30,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    letterSpacing: -0.5,
  },
  logoRegular: {
    fontSize: 30,
    fontFamily: 'Roboto-Regular',
    color: '#000000',
    letterSpacing: -0.5,
  },
  logoSection: {
    fontSize: 30,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    letterSpacing: -0.5,
  },
  exportButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterContainer: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
    marginTop: 16,
    marginHorizontal: 20,
    marginBottom: 24,
  },
  tabIndicator: {
    position: 'absolute',
    left: 4,
    top: 4,
    bottom: 4,
    width: 110,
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
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: 'transparent',
    borderRadius: 8,
    alignItems: 'center',
    zIndex: 1,
  },
  filterText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterTextActive: {
    color: '#000000',
  },
  loading: {
    padding: 60,
    alignItems: 'center',
  },
  empty: {
    backgroundColor: '#FFF',
    margin: 20,
    borderRadius: 10,
    padding: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 20,
    fontFamily: 'Roboto-Bold',
    color: '#000',
    marginTop: 16,
  },
  emptySub: {
    fontSize: 15,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    marginTop: 4,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 20,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statBox: {
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 28,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
  },
  summaryLabel: {
    fontSize: 11,
    fontFamily: 'Roboto-Regular',
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
    letterSpacing: -0.08,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 20,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  chartSubtitle: {
    fontSize: 13,
    fontFamily: 'Roboto-Regular',
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 12,
  },
  separator: {
    height: 0.5,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
  },
  gameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 14,
    fontFamily: 'Roboto-Bold',
    color: '#0041CD',
  },
  gameInfo: {
    flex: 1,
  },
  gameDate: {
    fontSize: 13,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    marginBottom: 4,
  },
  gameOpponent: {
    fontSize: 17,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
  },
  gameDetails: {
    fontSize: 15,
    fontFamily: 'Roboto-Regular',
    color: '#6B7280',
  },
  gameStatBadge: {
    alignItems: 'flex-end',
  },
  gameStatValue: {
    fontSize: 20,
    fontFamily: 'Roboto-Bold',
    color: '#0041CD',
  },
  gameStatLabel: {
    fontSize: 12,
    fontFamily: 'Roboto-Regular',
    color: '#6B7280',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingBottom: 32,
    paddingHorizontal: 24,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#D1D5DB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Roboto-Bold',
    color: '#000',
    marginBottom: 20,
    textAlign: 'center',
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
