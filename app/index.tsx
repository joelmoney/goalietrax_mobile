import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { router } from 'expo-router';
import { Shield } from 'lucide-react-native';

export default function Index() {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (user) {
      router.replace('/(tabs)/home');
    } else {
      router.replace('/(auth)/sign-in');
    }
  }, [user, loading]);

  return (
    <View style={styles.container}>
      <Shield size={64} color="#007AFF" strokeWidth={1.5} />
      <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    gap: 16,
  },
  loader: {
    marginTop: 8,
  },
  text: {
    fontSize: 17,
    color: '#8E8E93',
    marginTop: 8,
  },
});
