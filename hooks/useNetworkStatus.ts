import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { SyncService } from '@/lib/syncService';

export function useNetworkStatus() {
  const [isConnected, setIsConnected] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const connected = state.isConnected ?? false;
      const reachable = state.isInternetReachable ?? false;

      const wasOffline = !isConnected || !isInternetReachable;
      const isNowOnline = connected && reachable;

      setIsConnected(connected);
      setIsInternetReachable(reachable);

      if (wasOffline && isNowOnline) {
        SyncService.autoSync();
      }
    });

    return () => unsubscribe();
  }, [isConnected, isInternetReachable]);

  return {
    isConnected,
    isInternetReachable,
    isOnline: isConnected && isInternetReachable,
  };
}
