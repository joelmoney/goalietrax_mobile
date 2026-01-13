import { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, SafeAreaView, Animated, Modal, Pressable, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { GestureHandlerRootView, Swipeable } from 'react-native-gesture-handler';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Calendar, ChevronRight, Trash2, Plus } from 'lucide-react-native';
import { router, useFocusEffect } from 'expo-router';
import { Game } from '@/types/database';

export default function HomeScreen() {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<'games' | 'practices'>('games');
  const [games, setGames] = useState<Game[]>([]);
  const [practices, setPractices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [firstName, setFirstName] = useState<string>('');
  const [showGameModal, setShowGameModal] = useState(false);
  const [showPracticeModal, setShowPracticeModal] = useState(false);
  const [gameName, setGameName] = useState('');
  const [opponentName, setOpponentName] = useState('');
  const [gameLocation, setGameLocation] = useState('');
  const [selectedFormat, setSelectedFormat] = useState<'halves' | 'quarters' | null>(null);
  const [practiceName, setPracticeName] = useState('');
  const [practiceLocation, setPracticeLocation] = useState('');
  const slideAnimPractice = useRef(new Animated.Value(1000)).current;
  const fadeAnimPractice = useRef(new Animated.Value(0)).current;
  const [gameStats, setGameStats] = useState({
    total: 0,
    avgSavePercentage: 0,
  });
  const [practiceStats, setPracticeStats] = useState({
    total: 0,
    avgSavePercentage: 0,
  });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, type: 'game' | 'practice' } | null>(null);
  const slideAnim = useRef(new Animated.Value(1000)).current;
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;
  const deleteModalFadeAnim = useRef(new Animated.Value(0)).current;
  const deleteModalSlideAnim = useRef(new Animated.Value(300)).current;

  useEffect(() => {
    if (showGameModal) {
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
  }, [showGameModal]);

  useEffect(() => {
    if (showPracticeModal) {
      Animated.parallel([
        Animated.spring(slideAnimPractice, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(fadeAnimPractice, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnimPractice, {
          toValue: 1000,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnimPractice, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [showPracticeModal]);

  useEffect(() => {
    Animated.spring(tabIndicatorAnim, {
      toValue: viewMode === 'games' ? 0 : 1,
      useNativeDriver: true,
      tension: 80,
      friction: 10,
    }).start();
  }, [viewMode]);

  useEffect(() => {
    if (showDeleteConfirm) {
      Animated.parallel([
        Animated.timing(deleteModalFadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(deleteModalSlideAnim, {
          toValue: 0,
          useNativeDriver: true,
          friction: 9,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(deleteModalFadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(deleteModalSlideAnim, {
          toValue: 300,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showDeleteConfirm]);

  const fetchData = async () => {
    if (!user) {
      console.log('No user, skipping fetch');
      return;
    }

    console.log('Fetching data for user:', user.id);

    try {
      const { data: profileData } = await supabase
        .from('user_profiles')
        .select('full_name')
        .eq('user_id', user.id)
        .single();

      if (profileData?.full_name) {
        const name = profileData.full_name.split(' ')[0];
        setFirstName(name);
      }

      try {
      const [gamesResponse, practicesResponse] = await Promise.all([
        supabase
          .from('games')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('practices')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(5),
      ]);

      console.log('Games response:', gamesResponse);
      console.log('Practices response:', practicesResponse);

      if (gamesResponse.error) throw gamesResponse.error;
      if (practicesResponse.error) throw practicesResponse.error;

      const gamesData = gamesResponse.data || [];
      const practicesData = practicesResponse.data || [];

      console.log('Games data:', gamesData);
      console.log('Practices data:', practicesData);

      const gamesWithStats = await Promise.all(
        gamesData.map(async (game) => {
          const { data: shots } = await supabase
            .from('shots')
            .select('result')
            .eq('game_id', game.id);

          if (shots && shots.length > 0) {
            const saves = shots.filter(s => s.result === 'save').length;
            const goals = shots.filter(s => s.result === 'goal').length;
            const shotsFaced = saves + goals;
            const savePercentage = shotsFaced > 0 ? ((saves / shotsFaced) * 100) : 0;

            return {
              ...game,
              save_percentage: Math.round(savePercentage * 10) / 10,
              shots_faced: shotsFaced,
              goals_against: goals,
            };
          } else {
            const shotsFaced = game.shots_faced || 0;
            const goals = game.goals_against || 0;
            const saves = shotsFaced - goals;
            const savePercentage = shotsFaced > 0 ? ((saves / shotsFaced) * 100) : 0;

            return {
              ...game,
              save_percentage: Math.round(savePercentage * 10) / 10,
              shots_faced: shotsFaced,
              goals_against: goals,
            };
          }
        })
      );

      const practicesWithStats = await Promise.all(
        practicesData.map(async (practice) => {
          const { data: shots } = await supabase
            .from('practice_shots')
            .select('result')
            .eq('practice_id', practice.id);

          const saves = shots?.filter(s => s.result === 'save').length || 0;
          const goals = shots?.filter(s => s.result === 'goal').length || 0;
          const shotsFaced = saves + goals;
          const savePercentage = shotsFaced > 0 ? ((saves / shotsFaced) * 100) : 0;

          return {
            ...practice,
            save_percentage: Math.round(savePercentage * 10) / 10,
            shots_faced: shotsFaced,
          };
        })
      );

      setGames(gamesWithStats);
      setPractices(practicesWithStats);

      const totalGames = gamesWithStats.length;
      const totalPractices = practicesWithStats.length;
      const avgGameSavePercentage = totalGames > 0
        ? gamesWithStats.reduce((sum, game) => sum + (game.save_percentage || 0), 0) / totalGames
        : 0;
      const avgPracticeSavePercentage = totalPractices > 0
        ? practicesWithStats.reduce((sum, practice) => sum + (practice.save_percentage || 0), 0) / totalPractices
        : 0;

      setGameStats({
        total: totalGames,
        avgSavePercentage: Math.round(avgGameSavePercentage * 10) / 10,
      });
      setPracticeStats({
        total: totalPractices,
        avgSavePercentage: Math.round(avgPracticeSavePercentage * 10) / 10,
      });
      } catch (error) {
        console.error('Error fetching games/practices:', error);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [user])
  );

  const handleDeleteGame = (gameId: string) => {
    setItemToDelete({ id: gameId, type: 'game' });
    setShowDeleteConfirm(true);
  };

  const handleDeletePractice = (practiceId: string) => {
    setItemToDelete({ id: practiceId, type: 'practice' });
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      const table = itemToDelete.type === 'game' ? 'games' : 'practices';
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', itemToDelete.id);

      if (error) throw error;

      if (itemToDelete.type === 'game') {
        setGames(games.filter(game => game.id !== itemToDelete.id));
      } else {
        setPractices(practices.filter(practice => practice.id !== itemToDelete.id));
      }

      setShowDeleteConfirm(false);
      setItemToDelete(null);
      fetchData();
    } catch (error) {
      console.error('Error deleting item:', error);
    }
  };

  const renderRightActions = (progress: Animated.AnimatedInterpolation<number>, dragX: Animated.AnimatedInterpolation<number>, onDelete: () => void) => {
    const trans = dragX.interpolate({
      inputRange: [-80, 0],
      outputRange: [0, 80],
      extrapolate: 'clamp',
    });

    return (
      <Animated.View style={[styles.deleteButtonContainer, { transform: [{ translateX: trans }] }]}>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={onDelete}
          activeOpacity={0.8}>
          <Trash2 size={20} color="#FFFFFF" strokeWidth={2} />
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.logo}>
              <Text style={styles.logoBold}>Goalie</Text>
              <Text style={styles.logoRegular}>Trax</Text>
            </View>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => viewMode === 'games' ? setShowGameModal(true) : setShowPracticeModal(true)}
              activeOpacity={0.6}>
              <Plus size={20} color="#0041CD" strokeWidth={2.5} />
              <Text style={styles.addButtonText}>New {viewMode === 'games' ? 'Game' : 'Practice'}</Text>
            </TouchableOpacity>
          </View>
        <ScrollView
          style={styles.scrollView}
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
            </View>
          ) : (
            <>
              {firstName && (
                <View style={styles.welcomeContainer}>
                  <Text style={styles.welcomeText}>Welcome back, {firstName}!</Text>
                </View>
              )}

              <View style={styles.modeToggle}>
                <Animated.View
                  style={[
                    styles.tabIndicator,
                    {
                      transform: [
                        {
                          translateX: tabIndicatorAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, 172],
                          }),
                        },
                      ],
                    },
                  ]}
                />
                <TouchableOpacity
                  style={styles.modeButton}
                  onPress={() => setViewMode('games')}>
                  <Text style={[styles.modeButtonText, viewMode === 'games' && styles.modeButtonTextActive]}>
                    Games
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modeButton}
                  onPress={() => setViewMode('practices')}>
                  <Text style={[styles.modeButtonText, viewMode === 'practices' && styles.modeButtonTextActive]}>
                    Practices
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.statsCard}>
                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statNumber}>{viewMode === 'games' ? gameStats.total : practiceStats.total}</Text>
                    <Text style={styles.statLabel}>Total {viewMode === 'games' ? 'Games' : 'Practices'}</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statNumber}>{viewMode === 'games' ? gameStats.avgSavePercentage : practiceStats.avgSavePercentage}%</Text>
                    <Text style={styles.statLabel}>Average Save %</Text>
                  </View>
                </View>
              </View>

              {viewMode === 'games' && (
                <>
                  <View style={styles.section}>
                    <Text style={styles.sectionHeader}>RECENT GAMES</Text>
                    {games.length === 0 ? (
                      <View style={styles.emptyStateCard}>
                        <Calendar size={48} color="#8E8E93" strokeWidth={2} />
                        <Text style={styles.emptyText}>No games yet</Text>
                        <Text style={styles.emptySubtext}>Track your first game to get started</Text>
                      </View>
                    ) : (
                      games.map((game) => (
                        <Swipeable
                          key={game.id}
                          renderRightActions={(progress, dragX) => renderRightActions(progress, dragX, () => handleDeleteGame(game.id))}>
                          <TouchableOpacity
                            style={styles.gameCard}
                            onPress={() => router.push(`/(tabs)/home/${game.id}`)}
                            activeOpacity={0.6}>
                            <View style={styles.gameCardContent}>
                              <View style={styles.gameCardMain}>
                                <Text style={styles.gameCardDate}>
                                  {new Date(game.date).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                  })}
                                  {game.time && ` - ${game.time}`}
                                </Text>
                                <Text style={styles.gameCardTitle}>{game.name || 'N/A'}</Text>
                                <Text style={[styles.gameCardSubtitle, { marginBottom: 4 }]}>vs {game.opponent || 'N/A'}</Text>
                                <Text style={styles.gameCardSubtitle}>
                                  {game.location || 'N/A'} - {game.save_percentage}% - {game.shots_faced} shots
                                </Text>
                              </View>
                              <View style={styles.gameCardAccessory}>
                                {game.result ? (
                                  <View style={styles.resultContainer}>
                                    {game.team_score !== null && game.opponent_score !== null && (
                                      <Text style={styles.scoreText}>
                                        {game.team_score}-{game.opponent_score}
                                      </Text>
                                    )}
                                    <View style={[
                                      styles.resultBadge,
                                      game.result === 'win' && styles.resultWin,
                                      game.result === 'loss' && styles.resultLoss,
                                      game.result === 'tie' && styles.resultTie,
                                    ]}>
                                      <Text style={styles.resultBadgeText}>
                                        {game.result === 'win' ? 'W' : game.result === 'loss' ? 'L' : 'T'}
                                      </Text>
                                    </View>
                                  </View>
                                ) : (
                                  <View style={[styles.inProgressBadge]}>
                                    <Text style={styles.inProgressText}>In Progress</Text>
                                  </View>
                                )}
                              </View>
                            </View>
                          </TouchableOpacity>
                        </Swipeable>
                      ))
                    )}
                  </View>

                </>
              )}

              {viewMode === 'practices' && (
                <>
                  <View style={styles.section}>
                    <Text style={styles.sectionHeader}>RECENT PRACTICES</Text>
                    {practices.length === 0 ? (
                      <View style={styles.emptyStateCard}>
                        <Calendar size={48} color="#8E8E93" strokeWidth={2} />
                        <Text style={styles.emptyText}>No practices yet</Text>
                        <Text style={styles.emptySubtext}>Track your first practice to get started</Text>
                      </View>
                    ) : (
                      practices.map((practice) => (
                        <Swipeable
                          key={practice.id}
                          renderRightActions={(progress, dragX) => renderRightActions(progress, dragX, () => handleDeletePractice(practice.id))}>
                          <TouchableOpacity
                            style={styles.gameCard}
                            onPress={() => router.push(`/(tabs)/practice/${practice.id}`)}
                            activeOpacity={0.6}>
                            <View style={styles.gameCardContent}>
                              <View style={styles.gameCardMain}>
                                <Text style={styles.gameCardDate}>
                                  {new Date(practice.date || practice.created_at).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                  })}
                                  {practice.time && ` - ${practice.time}`}
                                </Text>
                                <Text style={styles.gameCardTitle}>{practice.name || 'Practice Session'}</Text>
                                {practice.location && (
                                  <Text style={[styles.gameCardSubtitle, { marginBottom: 4 }]}>
                                    at {practice.location}
                                  </Text>
                                )}
                                <Text style={styles.gameCardSubtitle}>
                                  {practice.save_percentage}% - {practice.shots_faced} shots
                                </Text>
                              </View>
                              <ChevronRight size={20} color="#C6C6C8" strokeWidth={2} />
                            </View>
                          </TouchableOpacity>
                        </Swipeable>
                      ))
                    )}
                  </View>

                </>
              )}
            </>
          )}
        </ScrollView>
        </View>
      </SafeAreaView>

      <Modal
        visible={showGameModal}
        transparent
        animationType="none"
        onRequestClose={() => {
          setShowGameModal(false);
          setGameName('');
          setOpponentName('');
          setGameLocation('');
          setSelectedFormat(null);
        }}>
        <Pressable
          style={styles.modalOverlay}
          onPress={() => {
            setShowGameModal(false);
            setGameName('');
            setOpponentName('');
            setGameLocation('');
            setSelectedFormat(null);
          }}>
          <Animated.View
            style={[
              styles.bottomSheetLarge,
              {
                transform: [{
                  translateY: slideAnim
                }]
              }
            ]}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.keyboardAvoidingView}
              keyboardVerticalOffset={0}
            >
              <Pressable onPress={(e) => e.stopPropagation()} style={styles.modalContentWrapper}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>New Game</Text>

              <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Game Name</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g., Championship Game"
                    placeholderTextColor="#C6C6C8"
                    value={gameName}
                    onChangeText={setGameName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Opponent Name</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g., Eagles"
                    placeholderTextColor="#C6C6C8"
                    value={opponentName}
                    onChangeText={setOpponentName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Location</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g., Home Field"
                    placeholderTextColor="#C6C6C8"
                    value={gameLocation}
                    onChangeText={setGameLocation}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Game Format</Text>
                  <View style={styles.formatButtons}>
                    <TouchableOpacity
                      style={[
                        styles.formatButton,
                        selectedFormat === 'halves' && styles.formatButtonSelected
                      ]}
                      onPress={() => setSelectedFormat('halves')}>
                      <Text style={[
                        styles.formatButtonText,
                        selectedFormat === 'halves' && styles.formatButtonTextSelected
                      ]}>Halves</Text>
                      <Text style={[
                        styles.formatButtonSubtext,
                        selectedFormat === 'halves' && styles.formatButtonSubtextSelected
                      ]}>2 periods</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.formatButton,
                        selectedFormat === 'quarters' && styles.formatButtonSelected
                      ]}
                      onPress={() => setSelectedFormat('quarters')}>
                      <Text style={[
                        styles.formatButtonText,
                        selectedFormat === 'quarters' && styles.formatButtonTextSelected
                      ]}>Quarters</Text>
                      <Text style={[
                        styles.formatButtonSubtext,
                        selectedFormat === 'quarters' && styles.formatButtonSubtextSelected
                      ]}>4 periods</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={() => {
                    setShowGameModal(false);
                    setGameName('');
                    setOpponentName('');
                    setGameLocation('');
                    setSelectedFormat(null);
                  }}>
                  <Text style={styles.modalButtonTextCancel}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    styles.modalButtonPrimary,
                    (!gameName || !opponentName || !selectedFormat) && styles.modalButtonDisabled
                  ]}
                  disabled={!gameName || !opponentName || !selectedFormat}
                  onPress={async () => {
                    try {
                      const now = new Date();
                      const timeString = now.toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true,
                      });
                      const { data: game, error } = await supabase
                        .from('games')
                        .insert({
                          user_id: user!.id,
                          name: gameName,
                          opponent: opponentName,
                          location: gameLocation,
                          date: now.toISOString().split('T')[0],
                          time: timeString,
                          game_format: selectedFormat,
                        })
                        .select()
                        .single();

                      if (error) throw error;
                      setShowGameModal(false);
                      setGameName('');
                      setOpponentName('');
                      setGameLocation('');
                      setSelectedFormat(null);
                      router.push(`/(tabs)/home/${game.id}`);
                    } catch (error: any) {
                      console.error('Error creating game:', error);
                    }
                  }}>
                  <Text style={[
                    styles.modalButtonText,
                    (!gameName || !opponentName || !selectedFormat) && styles.modalButtonTextDisabled
                  ]}>Create Game</Text>
                </TouchableOpacity>
              </View>
              </Pressable>
            </KeyboardAvoidingView>
          </Animated.View>
        </Pressable>
      </Modal>

      <Modal
        visible={showPracticeModal}
        transparent
        animationType="none"
        onRequestClose={() => {
          setShowPracticeModal(false);
          setPracticeName('');
          setPracticeLocation('');
        }}>
        <Animated.View style={[styles.modalOverlay, { opacity: fadeAnimPractice }]}>
        <Pressable
          style={styles.modalOverlayPressable}
          onPress={() => {
            setShowPracticeModal(false);
            setPracticeName('');
            setPracticeLocation('');
          }}>
          <Animated.View
            style={[
              styles.bottomSheetLarge,
              {
                transform: [{
                  translateY: slideAnimPractice
                }]
              }
            ]}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.keyboardAvoidingView}
              keyboardVerticalOffset={0}
            >
              <Pressable onPress={(e) => e.stopPropagation()} style={styles.modalContentWrapper}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>New Practice</Text>

              <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Practice Name</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g., Morning Drills"
                    placeholderTextColor="#9CA3AF"
                    value={practiceName}
                    onChangeText={setPracticeName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Location (Optional)</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g., Ice Zone Arena"
                    placeholderTextColor="#9CA3AF"
                    value={practiceLocation}
                    onChangeText={setPracticeLocation}
                  />
                </View>
              </ScrollView>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={() => {
                    setShowPracticeModal(false);
                    setPracticeName('');
                    setPracticeLocation('');
                  }}>
                  <Text style={[styles.modalButtonText, styles.cancelText]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    styles.modalButtonPrimary,
                    !practiceName && styles.modalButtonDisabled
                  ]}
                  disabled={!practiceName}
                  onPress={async () => {
                    if (!practiceName) return;

                    try {
                      const now = new Date();
                      const timeString = now.toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true,
                      });
                      const { data: practice, error } = await supabase
                        .from('practices')
                        .insert({
                          user_id: user?.id,
                          name: practiceName,
                          location: practiceLocation || null,
                          date: now.toISOString().split('T')[0],
                          time: timeString,
                        })
                        .select()
                        .single();

                      if (error) throw error;
                      setShowPracticeModal(false);
                      setPracticeName('');
                      setPracticeLocation('');
                      router.push({ pathname: '/(tabs)/track', params: { mode: 'practice', practiceId: practice.id } });
                    } catch (error: any) {
                      console.error('Error creating practice:', error);
                    }
                  }}>
                  <Text style={[
                    styles.modalButtonText,
                    !practiceName && styles.modalButtonTextDisabled
                  ]}>Create Practice</Text>
                </TouchableOpacity>
              </View>
              </Pressable>
            </KeyboardAvoidingView>
          </Animated.View>
        </Pressable>
        </Animated.View>
      </Modal>

      <Modal
        visible={showDeleteConfirm}
        transparent
        animationType="none"
        onRequestClose={() => setShowDeleteConfirm(false)}
      >
        <Animated.View
          style={[
            styles.deleteModalBackground,
            { opacity: deleteModalFadeAnim }
          ]}
        />
        <Pressable
          style={styles.deleteModalKeyboardView}
          onPress={() => setShowDeleteConfirm(false)}
        >
          <Animated.View
            style={[
              styles.deleteModalContent,
              { transform: [{ translateY: deleteModalSlideAnim }] }
            ]}
          >
            <View style={styles.deleteModalHeader}>
              <Text style={styles.deleteModalTitle}>
                Delete {itemToDelete?.type === 'game' ? 'Game' : 'Practice'}
              </Text>
              <Text style={styles.deleteModalMessage}>
                Are you sure you want to delete this {itemToDelete?.type === 'game' ? 'game' : 'practice'}? This action cannot be undone.
              </Text>
            </View>
            <View style={styles.deleteModalButtons}>
              <TouchableOpacity
                style={styles.deleteModalCancelButton}
                onPress={() => setShowDeleteConfirm(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.deleteModalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteModalDeleteButton}
                onPress={confirmDelete}
                activeOpacity={0.7}
              >
                <Text style={styles.deleteModalDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Pressable>
      </Modal>
    </GestureHandlerRootView>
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
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  addButtonText: {
    fontSize: 16,
    fontFamily: 'Roboto-Medium',
    color: '#0041CD',
  },
  scrollView: {
    flex: 1,
  },
  welcomeContainer: {
    marginTop: 20,
    marginHorizontal: 20,
  },
  welcomeText: {
    fontSize: 24,
    fontFamily: 'Roboto-Bold',
    color: '#000',
    letterSpacing: -0.5,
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
  gameCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  gameCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  gameCardMain: {
    flex: 1,
  },
  gameCardDate: {
    fontSize: 12,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    marginBottom: 4,
  },
  gameCardTitle: {
    fontSize: 17,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
  },
  gameCardSubtitle: {
    fontSize: 15,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
  },
  gameCardAccessory: {
    marginLeft: 12,
  },
  resultBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultWin: {
    backgroundColor: '#34C759',
  },
  resultLoss: {
    backgroundColor: '#FF3B30',
  },
  resultTie: {
    backgroundColor: '#FF9500',
  },
  resultBadgeText: {
    fontSize: 13,
    fontFamily: 'Roboto-Bold',
    color: '#FFFFFF',
  },
  resultContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scoreText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#000000',
  },
  inProgressBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#007AFF',
  },
  inProgressText: {
    fontSize: 11,
    fontFamily: 'Roboto-Bold',
    color: '#FFFFFF',
  },
  separator: {
    height: 0.5,
    backgroundColor: '#C6C6C8',
    marginLeft: 16,
  },
  emptyStateCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 10,
    padding: 48,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  emptyText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#000000',
    marginTop: 12,
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 15,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    textAlign: 'center',
  },
  actionSection: {
    padding: 16,
    paddingTop: 24,
    paddingBottom: 32,
  },
  primaryButton: {
    backgroundColor: '#0041CD',
    borderRadius: 16,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#FFFFFF',
    letterSpacing: -0.41,
  },
  loadingContainer: {
    padding: 48,
    alignItems: 'center',
  },
  modeToggle: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
    marginTop: 16,
    marginHorizontal: 20,
  },
  tabIndicator: {
    position: 'absolute',
    left: 4,
    top: 4,
    bottom: 4,
    width: 164,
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
  modeButton: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: 'transparent',
    borderRadius: 8,
    alignItems: 'center',
    zIndex: 1,
  },
  modeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  modeButtonTextActive: {
    color: '#0041CD',
  },
  deleteButtonContainer: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    width: 80,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    height: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalOverlayPressable: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  keyboardAvoidingView: {
    width: '100%',
    backgroundColor: '#FFFFFF',
  },
  bottomSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#E6EBEE',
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
  sheetTitle: {
    fontSize: 30,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    textAlign: 'left',
    marginBottom: 20,
  },
  sheetOption: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderTopWidth: 0.5,
    borderTopColor: '#C6C6C8',
  },
  sheetOptionLast: {
    borderBottomWidth: 0.5,
    borderBottomColor: '#C6C6C8',
  },
  sheetOptionText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#0041CD',
    textAlign: 'center',
  },
  sheetOptionSubtext: {
    fontSize: 13,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    textAlign: 'center',
    marginTop: 4,
  },
  cancelText: {
    color: '#FF3B30',
  },
  bottomSheetLarge: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34,
    paddingHorizontal: 20,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: '#E6EBEE',
  },
  modalContentWrapper: {
    backgroundColor: '#FFFFFF',
  },
  formContainer: {
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 15,
    fontFamily: 'Roboto-Medium',
    color: '#000000',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    fontFamily: 'Roboto-Regular',
    color: '#000000',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  formatButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  formatButton: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  formatButtonSelected: {
    backgroundColor: '#E3F2FF',
    borderColor: '#0041CD',
  },
  formatButtonText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#000000',
    marginBottom: 4,
  },
  formatButtonTextSelected: {
    color: '#0041CD',
  },
  formatButtonSubtext: {
    fontSize: 13,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
  },
  formatButtonSubtextSelected: {
    color: '#0041CD',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 0.5,
    borderTopColor: '#C6C6C8',
    backgroundColor: '#FFFFFF',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F2F7',
  },
  modalButtonPrimary: {
    backgroundColor: '#0041CD',
  },
  modalButtonDisabled: {
    backgroundColor: '#C6C6C8',
    opacity: 0.5,
  },
  modalButtonText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#FFFFFF',
  },
  modalButtonTextCancel: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#000000',
  },
  modalButtonTextDisabled: {
    color: '#8E8E93',
  },
  deleteModalBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  deleteModalKeyboardView: {
    flex: 1,
    justifyContent: 'flex-end',
    pointerEvents: 'box-none',
  },
  deleteModalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  deleteModalHeader: {
    marginBottom: 24,
  },
  deleteModalTitle: {
    fontSize: 20,
    fontFamily: 'Roboto-Bold',
    marginBottom: 8,
    color: '#000',
  },
  deleteModalMessage: {
    fontSize: 16,
    color: '#8E8E93',
    lineHeight: 22,
  },
  deleteModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  deleteModalCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
  },
  deleteModalCancelText: {
    fontSize: 16,
    fontFamily: 'Roboto-Bold',
    color: '#000',
  },
  deleteModalDeleteButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
  },
  deleteModalDeleteText: {
    fontSize: 16,
    fontFamily: 'Roboto-Bold',
    color: '#FFF',
  },
});
