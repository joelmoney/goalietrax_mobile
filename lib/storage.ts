import AsyncStorage from '@react-native-async-storage/async-storage';

export interface QueuedOperation {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  data?: any;
  id?: string;
  timestamp: number;
}

export const Storage = {
  async setCache(key: string, data: any) {
    try {
      await AsyncStorage.setItem(
        `cache:${key}`,
        JSON.stringify({
          data,
          timestamp: Date.now(),
        })
      );
    } catch (error) {
      console.error('Error setting cache:', error);
    }
  },

  async getCache(key: string, maxAge = 3600000): Promise<any | null> {
    try {
      const cached = await AsyncStorage.getItem(`cache:${key}`);
      if (!cached) return null;

      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp > maxAge) {
        await AsyncStorage.removeItem(`cache:${key}`);
        return null;
      }
      return data;
    } catch (error) {
      console.error('Error getting cache:', error);
      return null;
    }
  },

  async invalidateCache(key: string) {
    try {
      await AsyncStorage.removeItem(`cache:${key}`);
    } catch (error) {
      console.error('Error invalidating cache:', error);
    }
  },

  async queueOperation(operation: Omit<QueuedOperation, 'timestamp'>) {
    try {
      const queue = await this.getQueue();
      queue.push({ ...operation, timestamp: Date.now() });
      await AsyncStorage.setItem('sync_queue', JSON.stringify(queue));
    } catch (error) {
      console.error('Error queuing operation:', error);
    }
  },

  async getQueue(): Promise<QueuedOperation[]> {
    try {
      const queue = await AsyncStorage.getItem('sync_queue');
      return queue ? JSON.parse(queue) : [];
    } catch (error) {
      console.error('Error getting queue:', error);
      return [];
    }
  },

  async clearQueue() {
    try {
      await AsyncStorage.removeItem('sync_queue');
    } catch (error) {
      console.error('Error clearing queue:', error);
    }
  },

  async updateQueue(queue: QueuedOperation[]) {
    try {
      await AsyncStorage.setItem('sync_queue', JSON.stringify(queue));
    } catch (error) {
      console.error('Error updating queue:', error);
    }
  },

  async clearAllCache() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter((key) => key.startsWith('cache:'));
      await AsyncStorage.multiRemove(cacheKeys);
    } catch (error) {
      console.error('Error clearing all cache:', error);
    }
  },
};
