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
  Alert,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { GestureHandlerRootView, Swipeable } from 'react-native-gesture-handler';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Plus, X, Trash2 } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

interface Drill {
  id: string;
  name: string;
  notes?: string;
  created_at: string;
  shots?: {
    total: number;
    saves: number;
    goals: number;
    misses: number;
    save_percentage: number;
  };
}

export default function PracticeDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [practice, setPractice] = useState<any>(null);
  const [drills, setDrills] = useState<Drill[]>([]);
  const [showAddDrillModal, setShowAddDrillModal] = useState(false);
  const [newDrillName, setNewDrillName] = useState('');
  const [newDrillNotes, setNewDrillNotes] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [drillToDelete, setDrillToDelete] = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(300)).current;
  const deleteModalFadeAnim = useRef(new Animated.Value(0)).current;
  const deleteModalSlideAnim = useRef(new Animated.Value(300)).current;

  useEffect(() => {
    fetchPracticeData();
  }, [id]);

  useEffect(() => {
    if (showAddDrillModal) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          friction: 9,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 300,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showAddDrillModal]);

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

  const fetchPracticeData = async () => {
    try {
      setLoading(true);

      const { data: practiceData, error: practiceError } = await supabase
        .from('practices')
        .select('*')
        .eq('id', id)
        .single();

      if (practiceError) throw practiceError;
      setPractice(practiceData);

      const { data: drillsData, error: drillsError } = await supabase
        .from('drills')
        .select('*')
        .eq('practice_id', id)
        .order('created_at', { ascending: true });

      if (drillsError) throw drillsError;

      const drillsWithStats = await Promise.all(
        (drillsData || []).map(async (drill) => {
          const { data: shotsData } = await supabase
            .from('practice_shots')
            .select('result')
            .eq('drill_id', drill.id);

          const total = shotsData?.length || 0;
          const saves = shotsData?.filter((s) => s.result === 'save').length || 0;
          const goals = shotsData?.filter((s) => s.result === 'goal').length || 0;
          const misses = shotsData?.filter((s) => s.result === 'miss').length || 0;
          const save_percentage = total > 0 ? Math.round((saves / (total - misses)) * 100) : 0;

          return {
            ...drill,
            shots: { total, saves, goals, misses, save_percentage },
          };
        })
      );

      setDrills(drillsWithStats);
    } catch (error: any) {
      console.error('Error fetching practice:', error);
      Alert.alert('Error', 'Failed to load practice data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddDrill = async () => {
    if (!newDrillName.trim()) {
      Alert.alert('Error', 'Please enter a drill name');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('drills')
        .insert({
          practice_id: id,
          user_id: user!.id,
          name: newDrillName.trim(),
          notes: newDrillNotes.trim() || null,
        })
        .select()
        .single();

      if (error) throw error;

      setNewDrillName('');
      setNewDrillNotes('');
      setShowAddDrillModal(false);
      fetchPracticeData();
    } catch (error: any) {
      console.error('Error adding drill:', error);
      Alert.alert('Error', 'Failed to add drill');
    }
  };

  const handleDeleteDrill = (drillId: string) => {
    setDrillToDelete(drillId);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteDrill = async () => {
    if (!drillToDelete) return;

    try {
      const { error } = await supabase
        .from('drills')
        .delete()
        .eq('id', drillToDelete);

      if (error) throw error;

      setDrills(drills.filter(drill => drill.id !== drillToDelete));
      setShowDeleteConfirm(false);
      setDrillToDelete(null);
      fetchPracticeData();
    } catch (error) {
      console.error('Error deleting drill:', error);
      Alert.alert('Error', 'Failed to delete drill');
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

  const calculatePracticeStats = () => {
    let totalShots = 0;
    let totalSaves = 0;
    let totalGoals = 0;
    let totalMisses = 0;

    drills.forEach((drill) => {
      if (drill.shots) {
        totalShots += drill.shots.total;
        totalSaves += drill.shots.saves;
        totalGoals += drill.shots.goals;
        totalMisses += drill.shots.misses;
      }
    });

    const savePercentage =
      totalShots > 0 ? Math.round((totalSaves / (totalShots - totalMisses)) * 100) : 0;

    return { totalShots, totalSaves, totalGoals, totalMisses, savePercentage };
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

  const practiceStats = calculatePracticeStats();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={24} color="#000" />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.title}>{practice.name || 'Practice'}</Text>
            {practice.location && <Text style={styles.subtitle}>at {practice.location}</Text>}
            <Text style={styles.dateText}>
              {new Date(practice.date || practice.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
              {practice.time && ` - ${practice.time}`}
            </Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.statsBar}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{practiceStats.totalShots}</Text>
              <Text style={styles.statLabel}>Shots</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: '#0041CD' }]}>{practiceStats.totalSaves}</Text>
              <Text style={styles.statLabel}>Saves</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: '#FF3B30' }]}>{practiceStats.totalGoals}</Text>
              <Text style={styles.statLabel}>Goals</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{practiceStats.savePercentage}%</Text>
              <Text style={styles.statLabel}>Save %</Text>
            </View>
          </View>

          <View style={styles.drillsSection}>
            <View style={styles.drillsHeader}>
              <Text style={styles.sectionTitle}>DRILLS</Text>
              <TouchableOpacity
                onPress={() => setShowAddDrillModal(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.addDrillLink}>+ Add Drill</Text>
              </TouchableOpacity>
            </View>

            {drills.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No drills yet</Text>
                <Text style={styles.emptyStateSubtext}>
                  Add a drill to start tracking shots
                </Text>
              </View>
            ) : (
              drills.map((drill) => {
                const isComplete = drill.shots && drill.shots.total > 0;
                return (
                  <Swipeable
                    key={drill.id}
                    renderRightActions={(progress, dragX) => renderRightActions(progress, dragX, () => handleDeleteDrill(drill.id))}
                  >
                    <TouchableOpacity
                      style={styles.drillCard}
                      onPress={() => router.push(`/practice/drill/${drill.id}`)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.drillCardContent}>
                        <View style={styles.drillCardLeft}>
                          <Text style={styles.drillDate}>
                            {new Date(drill.created_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                            {' - '}
                            {new Date(drill.created_at).toLocaleTimeString('en-US', {
                              hour: 'numeric',
                              minute: '2-digit',
                              hour12: true,
                            })}
                          </Text>
                          <Text style={styles.drillName}>{drill.name}</Text>
                          {drill.notes && <Text style={styles.drillNotes}>{drill.notes}</Text>}
                          {isComplete && drill.shots && (
                            <Text style={styles.drillStatsText}>
                              {drill.shots.save_percentage}% • {drill.shots.total} shots
                            </Text>
                          )}
                        </View>
                        <View style={isComplete ? styles.drillStatusBadgeComplete : styles.drillStatusBadgeInProgress}>
                          <Text style={styles.drillStatusText}>{isComplete ? 'Complete' : 'In Progress'}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  </Swipeable>
                );
              })
            )}
          </View>
        </ScrollView>

        <Modal
          visible={showAddDrillModal}
          transparent
          animationType="none"
          onRequestClose={() => setShowAddDrillModal(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setShowAddDrillModal(false)}>
            <Animated.View style={{ opacity: fadeAnim, ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0, 0, 0, 0.5)' }} />
          </Pressable>
          <Animated.View style={[styles.slideUpModal, { transform: [{ translateY: slideAnim }] }]}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={{ flex: 1 }}
              keyboardVerticalOffset={0}
            >
              <Pressable onPress={(e) => e.stopPropagation()}>
                <View style={styles.modalHandle} />
                <Text style={styles.modalTitle}>Add Drill</Text>

                <View style={styles.modalBody}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Drill Name</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g., 1 on 1, High shots"
                      placeholderTextColor="#999"
                      value={newDrillName}
                      onChangeText={setNewDrillName}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Notes (Optional)</Text>
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      placeholder="Add notes about this drill"
                      placeholderTextColor="#999"
                      value={newDrillNotes}
                      onChangeText={setNewDrillNotes}
                      multiline
                      numberOfLines={3}
                    />
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.addDrillButton}
                  onPress={handleAddDrill}
                  activeOpacity={0.8}
                >
                  <Text style={styles.addDrillButtonText}>Add Drill</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelModalButton}
                  onPress={() => setShowAddDrillModal(false)}
                >
                  <Text style={styles.cancelModalText}>Cancel</Text>
                </TouchableOpacity>
              </Pressable>
            </KeyboardAvoidingView>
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
                <Text style={styles.deleteModalTitle}>Delete Drill</Text>
                <Text style={styles.deleteModalMessage}>Are you sure you want to delete this drill? This action cannot be undone.</Text>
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
                  onPress={confirmDeleteDrill}
                  activeOpacity={0.7}
                >
                  <Text style={styles.deleteModalDeleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </Pressable>
        </Modal>
      </View>
    </SafeAreaView>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
    gap: 12,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontFamily: 'Roboto-Bold',
    color: '#000',
  },
  subtitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 2,
  },
  dateText: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 2,
  },
  content: {
    flex: 1,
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
  drillsSection: {
    marginTop: 24,
  },
  drillsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
    letterSpacing: -0.08,
    color: '#8E8E93',
  },
  addDrillLink: {
    fontSize: 16,
    color: '#0041CD',
    fontFamily: 'Roboto-Bold',
  },
  emptyState: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    fontFamily: 'Roboto-Bold',
    color: '#000',
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
  },
  drillCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  drillCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  drillCardLeft: {
    flex: 1,
  },
  drillDate: {
    fontSize: 13,
    color: '#8E8E93',
    marginBottom: 4,
  },
  drillName: {
    fontSize: 17,
    fontFamily: 'Roboto-Bold',
    marginBottom: 4,
    color: '#000',
  },
  drillNotes: {
    fontSize: 15,
    color: '#000',
    marginBottom: 4,
  },
  drillStatsText: {
    fontSize: 13,
    color: '#8E8E93',
  },
  drillStatusBadgeComplete: {
    backgroundColor: '#0041CD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginLeft: 8,
  },
  drillStatusBadgeInProgress: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginLeft: 8,
  },
  drillStatusText: {
    color: '#FFF',
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  slideUpModal: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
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
  modalBody: {
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontFamily: 'Roboto-Bold',
    marginBottom: 8,
    color: '#000',
  },
  input: {
    backgroundColor: '#F5F5F7',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#000',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  addDrillButton: {
    backgroundColor: '#0041CD',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  addDrillButtonText: {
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
  deleteButtonContainer: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    width: 80,
    marginBottom: 16,
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
    width: 80,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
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
