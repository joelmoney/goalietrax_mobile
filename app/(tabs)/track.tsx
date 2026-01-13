import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
  SafeAreaView,
  ActivityIndicator,
  Modal,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
} from 'react-native';
import { GoalNet } from '@/components/GoalNet';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { X, RotateCcw, Flag } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PERIOD_SELECTOR_WIDTH = SCREEN_WIDTH - 48;
const HALF_WIDTH = (PERIOD_SELECTOR_WIDTH - 8) / 2;
const QUARTER_WIDTH = (PERIOD_SELECTOR_WIDTH - 8) / 4;

interface Shot {
  x: number;
  y: number;
  result: 'save' | 'goal' | 'miss';
  period: 'half_1' | 'half_2' | 'q1' | 'q2' | 'q3' | 'q4';
}

export default function TrackScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [trackingMode, setTrackingMode] = useState<'game' | 'practice'>(
    (params.mode as 'game' | 'practice') || 'game'
  );
  const [currentGameId, setCurrentGameId] = useState<string | null>(null);
  const [currentPracticeId, setCurrentPracticeId] = useState<string | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [shots, setShots] = useState<Shot[]>([]);
  const [gameFormat, setGameFormat] = useState<'halves' | 'quarters'>('halves');
  const [currentPeriod, setCurrentPeriod] = useState<'half_1' | 'half_2' | 'q1' | 'q2' | 'q3' | 'q4'>('half_1');
  const [opponent, setOpponent] = useState('');
  const [location, setLocation] = useState('');
  const [gameName, setGameName] = useState('');
  const [practiceName, setPracticeName] = useState('');
  const [focusAreas, setFocusAreas] = useState('');
  const [showEndGameModal, setShowEndGameModal] = useState(false);
  const [teamScore, setTeamScore] = useState('');
  const [opponentScore, setOpponentScore] = useState('');

  const formatIndicatorAnim = useRef(new Animated.Value(0)).current;
  const periodIndicatorAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadActiveSession();
  }, [user, trackingMode]);

  useEffect(() => {
    Animated.spring(formatIndicatorAnim, {
      toValue: gameFormat === 'halves' ? 0 : 1,
      useNativeDriver: true,
      tension: 80,
      friction: 10,
    }).start();
  }, [gameFormat]);

  useEffect(() => {
    const periodMap = {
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
  }, [currentPeriod]);

  useEffect(() => {
    if (params.gameId) {
      loadSpecificGame(params.gameId as string);
    }
  }, [params.gameId]);

  const loadSpecificGame = async (gameId: string) => {
    if (!user) return;
    setLoading(true);

    try {
      const { data: game, error: gameError } = await supabase
        .from('games')
        .select('*')
        .eq('id', gameId)
        .maybeSingle();

      if (gameError) throw gameError;

      if (game) {
        setCurrentGameId(game.id);
        setOpponent(game.opponent || '');
        setLocation(game.location || '');
        setGameName(game.name || '');
        setGameFormat(game.game_format || 'halves');

        const { data: shotData, error: shotsError } = await supabase
          .from('shots')
          .select('*')
          .eq('game_id', game.id);

        if (shotsError) throw shotsError;

        if (shotData) {
          const loadedShots = shotData.map(shot => ({
            x: shot.x_position,
            y: shot.y_position,
            result: shot.result as 'save' | 'goal' | 'miss',
            period: shot.period as 'half_1' | 'half_2' | 'q1' | 'q2' | 'q3' | 'q4',
          }));
          setShots(loadedShots);
        }

        setGameStarted(true);
      }
    } catch (error: any) {
      console.error('Error loading game:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadActiveSession = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    if (params.newSession === 'true') {
      setLoading(false);
      return;
    }

    try {
      if (trackingMode === 'game') {
        const { data: games, error: gamesError } = await supabase
          .from('games')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1);

        if (gamesError) throw gamesError;

        if (games && games.length > 0) {
          const game = games[0];
          setCurrentGameId(game.id);
          setOpponent(game.opponent || '');
          setLocation(game.location || '');
          setGameName(game.name || '');
          setGameFormat(game.game_format || 'halves');

          const { data: shotData, error: shotsError } = await supabase
            .from('shots')
            .select('*')
            .eq('game_id', game.id);

          if (shotsError) throw shotsError;

          if (shotData) {
            const loadedShots = shotData.map(shot => ({
              x: shot.x_position,
              y: shot.y_position,
              result: shot.result as 'save' | 'goal' | 'miss',
              period: shot.period as 'half_1' | 'half_2' | 'q1' | 'q2' | 'q3' | 'q4',
            }));
            setShots(loadedShots);
          }

          setGameStarted(true);
        }
      } else {
        const { data: practices, error: practicesError } = await supabase
          .from('practices')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1);

        if (practicesError) throw practicesError;

        if (practices && practices.length > 0) {
          const practice = practices[0];
          setCurrentPracticeId(practice.id);
          setPracticeName(practice.name || '');
          setFocusAreas(practice.focus_areas?.join(', ') || '');

          const { data: shotData, error: shotsError } = await supabase
            .from('practice_shots')
            .select('*')
            .eq('practice_id', practice.id);

          if (shotsError) throw shotsError;

          if (shotData) {
            const loadedShots = shotData.map(shot => ({
              x: shot.x_position,
              y: shot.y_position,
              result: shot.result as 'save' | 'goal' | 'miss',
              period: 'half_1' as const,
            }));
            setShots(loadedShots);
          }

          setGameStarted(true);
        }
      }
    } catch (error: any) {
      console.error('Error loading session:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartGame = async () => {
    if (!opponent.trim()) {
      Alert.alert('Error', 'Please enter opponent name');
      return;
    }

    console.log('Starting game with:', {
      user_id: user!.id,
      name: gameName || null,
      opponent: opponent,
      location: location || null,
      date: new Date().toISOString().split('T')[0],
      game_format: gameFormat,
    });

    try {
      const { data: game, error } = await supabase
        .from('games')
        .insert({
          user_id: user!.id,
          name: gameName || null,
          opponent: opponent,
          location: location || null,
          date: new Date().toISOString().split('T')[0],
          game_format: gameFormat,
        })
        .select()
        .single();

      console.log('Game creation response:', { game, error });

      if (error) throw error;
      setCurrentGameId(game.id);
      setGameStarted(true);
      console.log('Game started successfully:', game.id);
    } catch (error: any) {
      console.error('Error creating game:', error);
      Alert.alert('Error', error.message);
    }
  };

  const handleStartPractice = async () => {
    try {
      const { data: practice, error } = await supabase
        .from('practices')
        .insert({
          user_id: user!.id,
          name: practiceName || null,
          location: location || null,
          date: new Date().toISOString().split('T')[0],
        })
        .select()
        .single();

      if (error) throw error;
      router.push(`/(tabs)/practice/${practice.id}`);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const saveShotToDatabase = async (shot: Shot) => {
    try {
      if (trackingMode === 'game' && currentGameId) {
        const { error } = await supabase
          .from('shots')
          .insert({
            game_id: currentGameId,
            x_position: shot.x,
            y_position: shot.y,
            result: shot.result,
            period: shot.period,
          });

        if (error) throw error;
      } else if (trackingMode === 'practice' && currentPracticeId) {
        const { error } = await supabase
          .from('practice_shots')
          .insert({
            practice_id: currentPracticeId,
            x_position: shot.x,
            y_position: shot.y,
            result: shot.result,
          });

        if (error) throw error;
      }
    } catch (error: any) {
      console.error('Error saving shot:', error);
    }
  };

  const handleShotPress = async (x: number, y: number) => {
    if (x === -1 && y === -1) {
      const newShot = { x: 0, y: 0, result: 'miss' as const, period: currentPeriod };
      setShots([...shots, newShot]);
      await saveShotToDatabase(newShot);
      return;
    }

    if (Platform.OS === 'web') {
      const choice = prompt('Enter: 1 for Save, 2 for Goal');
      if (choice === '1') {
        const newShot = { x, y, result: 'save' as const, period: currentPeriod };
        setShots([...shots, newShot]);
        await saveShotToDatabase(newShot);
      } else if (choice === '2') {
        const newShot = { x, y, result: 'goal' as const, period: currentPeriod };
        setShots([...shots, newShot]);
        await saveShotToDatabase(newShot);
      }
    } else {
      Alert.alert(
        'Record Shot',
        'What was the result?',
        [
          {
            text: 'Save',
            onPress: async () => {
              const newShot = { x, y, result: 'save' as const, period: currentPeriod };
              setShots([...shots, newShot]);
              await saveShotToDatabase(newShot);
            },
          },
          {
            text: 'Goal',
            style: 'destructive',
            onPress: async () => {
              const newShot = { x, y, result: 'goal' as const, period: currentPeriod };
              setShots([...shots, newShot]);
              await saveShotToDatabase(newShot);
            },
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
    }
  };

  const handleUndo = async () => {
    if (shots.length === 0) return;

    try {
      const lastShot = shots[shots.length - 1];

      if (trackingMode === 'game' && currentGameId) {
        const { data: allShots } = await supabase
          .from('shots')
          .select('id')
          .eq('game_id', currentGameId)
          .order('created_at', { ascending: false })
          .limit(1);

        if (allShots && allShots.length > 0) {
          await supabase
            .from('shots')
            .delete()
            .eq('id', allShots[0].id);
        }
      } else if (trackingMode === 'practice' && currentPracticeId) {
        const { data: allShots } = await supabase
          .from('practice_shots')
          .select('id')
          .eq('practice_id', currentPracticeId)
          .order('created_at', { ascending: false })
          .limit(1);

        if (allShots && allShots.length > 0) {
          await supabase
            .from('practice_shots')
            .delete()
            .eq('id', allShots[0].id);
        }
      }

      setShots(shots.slice(0, -1));
    } catch (error: any) {
      console.error('Error undoing shot:', error);
      Alert.alert('Error', 'Failed to undo shot');
    }
  };

  const handleEndGame = async () => {
    if (!teamScore || !opponentScore) {
      Alert.alert('Error', 'Please enter both scores');
      return;
    }

    const team = parseInt(teamScore);
    const opp = parseInt(opponentScore);

    if (isNaN(team) || isNaN(opp)) {
      Alert.alert('Error', 'Please enter valid scores');
      return;
    }

    let result = 'tie';
    if (team > opp) result = 'win';
    if (team < opp) result = 'loss';

    try {
      const { error } = await supabase
        .from('games')
        .update({
          team_score: team,
          opponent_score: opp,
          result: result,
        })
        .eq('id', currentGameId);

      if (error) throw error;

      setShowEndGameModal(false);
      router.back();
    } catch (error: any) {
      console.error('Error ending game:', error);
      Alert.alert('Error', 'Failed to save game result');
    }
  };


  const currentPeriodShots = shots.filter(s => s.period === currentPeriod);
  const allShots = shots;
  const totalShots = allShots.length;
  const saves = allShots.filter(s => s.result === 'save').length;
  const goals = allShots.filter(s => s.result === 'goal').length;
  const misses = allShots.filter(s => s.result === 'miss').length;
  const shotsFaced = saves + goals;
  const savePercentage = shotsFaced > 0 ? ((saves / shotsFaced) * 100).toFixed(1) : '0.0';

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

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.container, styles.centered]}>
          <ActivityIndicator size="large" color="#0041CD" />
        </View>
      </SafeAreaView>
    );
  }

  if (!gameStarted) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Start New Session</Text>
            <View style={styles.modeToggle}>
              <TouchableOpacity
                style={[styles.modeButton, trackingMode === 'game' && styles.modeButtonActive]}
                onPress={() => setTrackingMode('game')}
                activeOpacity={0.8}
              >
                <Text style={[styles.modeButtonText, trackingMode === 'game' && styles.modeButtonTextActive]}>
                  Shot Tracker
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeButton, trackingMode === 'practice' && styles.modeButtonActive]}
                onPress={() => setTrackingMode('practice')}
                activeOpacity={0.8}
              >
                <Text style={[styles.modeButtonText, trackingMode === 'practice' && styles.modeButtonTextActive]}>
                  Game Stats
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={styles.scrollView} contentContainerStyle={styles.setupContainer}>
            {trackingMode === 'game' ? (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Game / Tournament Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter game or tournament name (optional)"
                    placeholderTextColor="#999"
                    value={gameName}
                    onChangeText={setGameName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Opponent *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter opponent name"
                    placeholderTextColor="#999"
                    value={opponent}
                    onChangeText={setOpponent}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Location</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter location (optional)"
                    placeholderTextColor="#999"
                    value={location}
                    onChangeText={setLocation}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Game Format *</Text>
                  <View style={styles.formatButtons}>
                    <Animated.View
                      style={[
                        styles.formatIndicator,
                        {
                          transform: [
                            {
                              translateX: formatIndicatorAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, 164],
                              }),
                            },
                          ],
                        },
                      ]}
                    />
                    <TouchableOpacity
                      style={styles.formatButton}
                      onPress={() => {
                        setGameFormat('halves');
                        setCurrentPeriod('half_1');
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.formatButtonText, gameFormat === 'halves' && styles.formatButtonTextActive]}>
                        Halves
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.formatButton}
                      onPress={() => {
                        setGameFormat('quarters');
                        setCurrentPeriod('q1');
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.formatButtonText, gameFormat === 'quarters' && styles.formatButtonTextActive]}>
                        Quarters
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.startButton, !opponent.trim() && styles.startButtonDisabled]}
                  onPress={handleStartGame}
                  disabled={!opponent.trim()}
                  activeOpacity={0.8}
                >
                  <Text style={styles.startButtonText}>Start Tracking</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Practice Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., Club Practice"
                    placeholderTextColor="#999"
                    value={practiceName}
                    onChangeText={setPracticeName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Location</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., Turf Field"
                    placeholderTextColor="#999"
                    value={location}
                    onChangeText={setLocation}
                  />
                </View>

                <TouchableOpacity
                  style={styles.startButton}
                  onPress={handleStartPractice}
                  activeOpacity={0.8}
                >
                  <Text style={styles.startButtonText}>Start Practice</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            {trackingMode === 'game' ? (
              <>
                {gameName && <Text style={styles.gameTitle}>{gameName}</Text>}
                <Text style={styles.title}>vs {opponent}</Text>
                {location && <Text style={styles.subtitle}>at {location}</Text>}
              </>
            ) : (
              <>
                <Text style={styles.title}>{practiceName || 'Practice Session'}</Text>
                {focusAreas && <Text style={styles.subtitle}>{focusAreas}</Text>}
              </>
            )}
          </View>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <X size={20} color="#8E8E93" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentContainer}
        >
          <View style={styles.statsCard}>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{totalShots}</Text>
                <Text style={styles.statLabel}>Shots</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statNumber, { color: '#0041CD' }]}>{saves}</Text>
                <Text style={styles.statLabel}>Saves</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statNumber, { color: '#FF3B30' }]}>{goals}</Text>
                <Text style={styles.statLabel}>Goals</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{savePercentage}%</Text>
                <Text style={styles.statLabel}>Save %</Text>
              </View>
            </View>
          </View>

          {trackingMode === 'game' && (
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
                            ? [0, HALF_WIDTH + 4, 0, 0]
                            : [0, QUARTER_WIDTH + 4, (QUARTER_WIDTH + 4) * 2, (QUARTER_WIDTH + 4) * 3],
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
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.periodButtonText, currentPeriod === 'half_1' && styles.periodButtonTextActive]}>
                      Half 1
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.periodButton}
                    onPress={() => setCurrentPeriod('half_2')}
                    activeOpacity={0.8}
                  >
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
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.periodButtonText, currentPeriod === 'q1' && styles.periodButtonTextActive]}>
                      Q1
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.periodButton}
                    onPress={() => setCurrentPeriod('q2')}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.periodButtonText, currentPeriod === 'q2' && styles.periodButtonTextActive]}>
                      Q2
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.periodButton}
                    onPress={() => setCurrentPeriod('q3')}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.periodButtonText, currentPeriod === 'q3' && styles.periodButtonTextActive]}>
                      Q3
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.periodButton}
                    onPress={() => setCurrentPeriod('q4')}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.periodButtonText, currentPeriod === 'q4' && styles.periodButtonTextActive]}>
                      Q4
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          <View style={styles.goalSection}>
            <View style={styles.goalCard}>
              <GoalNet
                shots={trackingMode === 'game' ? currentPeriodShots : allShots}
                onPress={handleShotPress}
                interactive
                showLegend
              />
            </View>
            <Text style={styles.instruction}>
              Tap inside goal to record save/goal, outside for miss
            </Text>
          </View>

          {(shots.length > 0 || trackingMode === 'game') && (
            <View style={styles.actionsSection}>
              {shots.length > 0 && (
                <TouchableOpacity
                  style={styles.undoButton}
                  onPress={handleUndo}
                  activeOpacity={0.8}
                >
                  <RotateCcw size={20} color="#0041CD" strokeWidth={2.5} />
                  <Text style={styles.undoButtonText}>Undo</Text>
                </TouchableOpacity>
              )}
              {trackingMode === 'game' && (
                <TouchableOpacity
                  style={styles.endGameButton}
                  onPress={() => setShowEndGameModal(true)}
                  activeOpacity={0.8}
                >
                  <Flag size={20} color="#FF3B30" strokeWidth={2.5} />
                  <Text style={styles.endGameButtonText}>End Game</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </ScrollView>

        <Modal
          visible={showEndGameModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowEndGameModal(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>End Game</Text>
                <TouchableOpacity onPress={() => setShowEndGameModal(false)}>
                  <X size={24} color="#8E8E93" strokeWidth={2} />
                </TouchableOpacity>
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
                    <Text style={styles.scoreLabel}>{opponent}</Text>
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
                  style={[styles.saveGameButton, (!teamScore || !opponentScore) && styles.saveGameButtonDisabled]}
                  onPress={handleEndGame}
                  disabled={!teamScore || !opponentScore}
                  activeOpacity={0.8}
                >
                  <Text style={styles.saveGameButtonText}>Save Game</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 69,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E7EB',
  },
  gameTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 2,
  },
  title: {
    fontSize: 30,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    letterSpacing: -0.5,
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
    marginTop: 16,
    gap: 8,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: 'transparent',
    borderRadius: 8,
    alignItems: 'center',
  },
  modeButtonActive: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6EBEE',
  },
  modeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  modeButtonTextActive: {
    color: '#0041CD',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 2,
  },
  setupContainer: {
    padding: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1F2937',
  },
  startButton: {
    backgroundColor: '#0041CD',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  startButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  startButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  saveButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 40,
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
  formatButtons: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
  },
  formatIndicator: {
    position: 'absolute',
    left: 4,
    top: 4,
    bottom: 4,
    width: 152,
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
  formatButton: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: 'transparent',
    borderRadius: 8,
    alignItems: 'center',
    zIndex: 1,
  },
  formatButtonText: {
    fontSize: 15,
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
  },
  formatButtonTextActive: {
    color: '#000000',
  },
  periodSelector: {
    position: 'relative',
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
  },
  periodIndicator: {
    position: 'absolute',
    left: 4,
    top: 4,
    bottom: 4,
    width: HALF_WIDTH,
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
    width: QUARTER_WIDTH,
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
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
  },
  periodButtonTextActive: {
    color: '#000000',
  },
  goalSection: {
    marginTop: 24,
    marginBottom: 20,
  },
  goalCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E6EBEE',
  },
  instruction: {
    textAlign: 'center',
    fontSize: 14,
    color: '#6B7280',
    marginTop: 16,
    paddingHorizontal: 24,
  },
  actionsSection: {
    flexDirection: 'row',
    marginHorizontal: 20,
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
    borderWidth: 2,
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
    borderWidth: 2,
    borderColor: '#E5E5EA',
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
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  modalBody: {
    padding: 24,
  },
  modalScroll: {
    padding: 24,
  },
  modalSection: {
    marginBottom: 24,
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
  notesInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: '#1F2937',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  saveGameButton: {
    backgroundColor: '#0041CD',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  saveGameButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  saveGameButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
