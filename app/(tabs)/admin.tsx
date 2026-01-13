import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Alert, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Users, Target, TrendingUp, Award, Activity, UserCheck, Clock, Calendar, BarChart2, Download } from 'lucide-react-native';

interface AdminStats {
  totalUsers: number;
  totalGames: number;
  totalShots: number;
  averageSavePercentage: number;
  totalPractices: number;
  totalCoaches: number;
  totalDrills: number;
  activePlayers: number;
  avgGamesPerUser: number;
  avgPracticesPerUser: number;
  topGoalie: { name: string; savePercentage: number } | null;
  recentActivity: string;
  newUsersThisWeek: number;
  newUsersThisMonth: number;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    checkAuthAndLoadStats();
  }, [user]);

  const checkAuthAndLoadStats = async () => {
    if (!user) {
      setIsAuthorized(false);
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('super_admin')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!profile?.super_admin) {
      setIsAuthorized(false);
      setLoading(false);
      return;
    }

    setIsAuthorized(true);
    await loadStats();
  };

  const loadStats = async () => {
    try {
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const [
        usersResult,
        gamesResult,
        shotsResult,
        practicesResult,
        coachesResult,
        drillsResult,
        activePlayersResult,
        allProfilesResult,
        userGameCountsResult,
        userPracticeCountsResult,
        recentGamesResult,
        recentPracticesResult,
        newUsersWeekResult,
        newUsersMonthResult,
      ] = await Promise.all([
        supabase.from('user_profiles').select('user_id', { count: 'exact', head: true }),
        supabase.from('games').select('id', { count: 'exact', head: true }),
        supabase.from('shots').select('result, user_id'),
        supabase.from('practices').select('id', { count: 'exact', head: true }),
        supabase.from('user_profiles').select('user_id', { count: 'exact', head: true }).eq('role', 'coach'),
        supabase.from('drills').select('id', { count: 'exact', head: true }),
        supabase.from('games').select('user_id'),
        supabase.from('user_profiles').select('user_id, full_name'),
        supabase.from('games').select('user_id'),
        supabase.from('practices').select('user_id'),
        supabase.from('games').select('created_at').order('created_at', { ascending: false }).limit(1),
        supabase.from('practices').select('created_at').order('created_at', { ascending: false }).limit(1),
        supabase.from('user_profiles').select('created_at', { count: 'exact', head: true }).gte('created_at', oneWeekAgo.toISOString()),
        supabase.from('user_profiles').select('created_at', { count: 'exact', head: true }).gte('created_at', oneMonthAgo.toISOString()),
      ]);

      const totalShots = shotsResult.data?.length || 0;
      const saves = shotsResult.data?.filter(s => s.result === 'save').length || 0;
      const averageSavePercentage = totalShots > 0 ? Math.round((saves / totalShots) * 100) : 0;

      const uniquePlayers = new Set(activePlayersResult.data?.map(g => g.user_id)).size;

      const totalUsers = usersResult.count || 0;
      const totalGames = gamesResult.count || 0;
      const totalPractices = practicesResult.count || 0;

      const avgGamesPerUser = totalUsers > 0 ? Math.round((totalGames / totalUsers) * 10) / 10 : 0;
      const avgPracticesPerUser = totalUsers > 0 ? Math.round((totalPractices / totalUsers) * 10) / 10 : 0;

      const userShotStats = shotsResult.data?.reduce((acc, shot) => {
        if (!acc[shot.user_id]) {
          acc[shot.user_id] = { total: 0, saves: 0 };
        }
        acc[shot.user_id].total++;
        if (shot.result === 'save') {
          acc[shot.user_id].saves++;
        }
        return acc;
      }, {} as Record<string, { total: number; saves: number }>) || {};

      let topGoalie = null;
      let topSavePercentage = 0;
      for (const [userId, stats] of Object.entries(userShotStats)) {
        if (stats.total >= 10) {
          const savePercentage = Math.round((stats.saves / stats.total) * 100);
          if (savePercentage > topSavePercentage) {
            topSavePercentage = savePercentage;
            const profile = allProfilesResult.data?.find(p => p.user_id === userId);
            topGoalie = {
              name: profile?.full_name || 'Unknown',
              savePercentage,
            };
          }
        }
      }

      const lastGameDate = recentGamesResult.data?.[0]?.created_at;
      const lastPracticeDate = recentPracticesResult.data?.[0]?.created_at;
      let recentActivity = 'No recent activity';

      if (lastGameDate || lastPracticeDate) {
        const mostRecent = !lastPracticeDate || (lastGameDate && new Date(lastGameDate) > new Date(lastPracticeDate))
          ? lastGameDate
          : lastPracticeDate;

        if (mostRecent) {
          const timeDiff = now.getTime() - new Date(mostRecent).getTime();
          const hoursDiff = Math.floor(timeDiff / (1000 * 60 * 60));
          if (hoursDiff < 1) {
            recentActivity = 'Less than 1 hour ago';
          } else if (hoursDiff < 24) {
            recentActivity = `${hoursDiff} hour${hoursDiff > 1 ? 's' : ''} ago`;
          } else {
            const daysDiff = Math.floor(hoursDiff / 24);
            recentActivity = `${daysDiff} day${daysDiff > 1 ? 's' : ''} ago`;
          }
        }
      }

      setStats({
        totalUsers,
        totalGames,
        totalShots,
        averageSavePercentage,
        totalPractices,
        totalCoaches: coachesResult.count || 0,
        totalDrills: drillsResult.count || 0,
        activePlayers: uniquePlayers,
        avgGamesPerUser,
        avgPracticesPerUser,
        topGoalie,
        recentActivity,
        newUsersThisWeek: newUsersWeekResult.count || 0,
        newUsersThisMonth: newUsersMonthResult.count || 0,
      });
    } catch (error) {
      console.error('Error loading admin stats:', error);
    } finally {
      setLoading(false);
    }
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

  if (!isAuthorized) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.unauthorizedContainer}>
          <Text style={styles.unauthorizedText}>Unauthorized Access</Text>
          <Text style={styles.unauthorizedSubtext}>You do not have permission to view this page</Text>
        </View>
      </SafeAreaView>
    );
  }

  const exportData = async () => {
    if (!stats) return;

    const csvContent = `Admin Dashboard Report
Generated: ${new Date().toLocaleString()}

USER METRICS
Total Users,${stats.totalUsers}
Coaches,${stats.totalCoaches}
Active Players,${stats.activePlayers}
New Users (This Week),${stats.newUsersThisWeek}
New Users (This Month),${stats.newUsersThisMonth}

GAME STATISTICS
Total Games,${stats.totalGames}
Total Shots,${stats.totalShots}
Average Save %,${stats.averageSavePercentage}%

PRACTICE STATISTICS
Total Practices,${stats.totalPractices}
Total Drills,${stats.totalDrills}

ENGAGEMENT METRICS
Avg Games Per User,${stats.avgGamesPerUser}
Avg Practices Per User,${stats.avgPracticesPerUser}

PERFORMANCE
Top Goalie,${stats.topGoalie?.name || 'N/A'}
Top Save %,${stats.topGoalie?.savePercentage || 0}%

SYSTEM HEALTH
Recent Activity,${stats.recentActivity}`;

    try {
      await Share.share({
        message: csvContent,
        title: 'Admin Dashboard Report',
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to export data');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Admin Dashboard</Text>
            <Text style={styles.headerSubtitle}>System Overview</Text>
          </View>
          <TouchableOpacity
            style={styles.exportButton}
            onPress={exportData}
            activeOpacity={0.7}>
            <Download size={20} color="#0041CD" strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>USER METRICS</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <Users size={24} color="#0041CD" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.totalUsers || 0}</Text>
                <Text style={styles.statLabel}>Total Users</Text>
              </View>

              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <UserCheck size={24} color="#34C759" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.totalCoaches || 0}</Text>
                <Text style={styles.statLabel}>Coaches</Text>
              </View>

              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <Activity size={24} color="#FF9500" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.activePlayers || 0}</Text>
                <Text style={styles.statLabel}>Active Players</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionHeader}>GAME STATISTICS</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <Target size={24} color="#0041CD" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.totalGames || 0}</Text>
                <Text style={styles.statLabel}>Total Games</Text>
              </View>

              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <Award size={24} color="#FF3B30" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.totalShots || 0}</Text>
                <Text style={styles.statLabel}>Total Shots</Text>
              </View>

              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <TrendingUp size={24} color="#34C759" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.averageSavePercentage || 0}%</Text>
                <Text style={styles.statLabel}>Avg Save %</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionHeader}>PRACTICE STATISTICS</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <Activity size={24} color="#5856D6" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.totalPractices || 0}</Text>
                <Text style={styles.statLabel}>Total Practices</Text>
              </View>

              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <Target size={24} color="#FF9500" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.totalDrills || 0}</Text>
                <Text style={styles.statLabel}>Total Drills</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionHeader}>USER ACTIVITY</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <Calendar size={24} color="#5856D6" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.newUsersThisWeek || 0}</Text>
                <Text style={styles.statLabel}>New This Week</Text>
              </View>

              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <Calendar size={24} color="#0041CD" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.newUsersThisMonth || 0}</Text>
                <Text style={styles.statLabel}>New This Month</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionHeader}>ENGAGEMENT METRICS</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <BarChart2 size={24} color="#34C759" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.avgGamesPerUser || 0}</Text>
                <Text style={styles.statLabel}>Avg Games/User</Text>
              </View>

              <View style={styles.statCard}>
                <View style={styles.statIconContainer}>
                  <BarChart2 size={24} color="#FF9500" strokeWidth={2} />
                </View>
                <Text style={styles.statNumber}>{stats?.avgPracticesPerUser || 0}</Text>
                <Text style={styles.statLabel}>Avg Practices/User</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionHeader}>PERFORMANCE ANALYTICS</Text>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <View style={styles.infoIconContainer}>
                  <Award size={20} color="#FFD700" strokeWidth={2} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Top Goalie</Text>
                  <Text style={styles.infoValue}>
                    {stats?.topGoalie ? `${stats.topGoalie.name} (${stats.topGoalie.savePercentage}%)` : 'No data'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionHeader}>SYSTEM HEALTH</Text>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <View style={styles.infoIconContainer}>
                  <Clock size={20} color="#8E8E93" strokeWidth={2} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Recent Activity</Text>
                  <Text style={styles.infoValue}>{stats?.recentActivity || 'No activity'}</Text>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unauthorizedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  unauthorizedText: {
    fontSize: 24,
    fontFamily: 'Roboto-Bold',
    color: '#FF3B30',
    marginBottom: 8,
  },
  unauthorizedSubtext: {
    fontSize: 16,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    height: 69,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 30,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 15,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
  },
  exportButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F7',
    borderRadius: 22,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    marginTop: 24,
    marginBottom: 8,
  },
  sectionHeader: {
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
    letterSpacing: -0.08,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    flex: 1,
    minWidth: 100,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  statIconContainer: {
    marginBottom: 12,
  },
  statNumber: {
    fontSize: 32,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F5F7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 13,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#000000',
  },
});
