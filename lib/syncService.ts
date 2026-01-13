import { Storage, QueuedOperation } from './storage';
import { supabase } from './supabase';

export const SyncService = {
  async syncPendingOperations() {
    const queue = await Storage.getQueue();
    if (queue.length === 0) {
      return { success: 0, failed: 0, total: 0 };
    }

    const failed: QueuedOperation[] = [];
    let successCount = 0;

    for (const operation of queue) {
      try {
        switch (operation.type) {
          case 'INSERT':
            await supabase.from(operation.table).insert(operation.data);
            break;
          case 'UPDATE':
            if (!operation.id) throw new Error('Update operation requires id');
            await supabase
              .from(operation.table)
              .update(operation.data)
              .eq('id', operation.id);
            break;
          case 'DELETE':
            if (!operation.id) throw new Error('Delete operation requires id');
            await supabase.from(operation.table).delete().eq('id', operation.id);
            break;
        }
        successCount++;
      } catch (error) {
        console.error('Failed to sync operation:', error);
        failed.push(operation);
      }
    }

    await Storage.updateQueue(failed);

    return {
      success: successCount,
      failed: failed.length,
      total: queue.length,
    };
  },

  async autoSync() {
    try {
      const queue = await Storage.getQueue();
      if (queue.length > 0) {
        const result = await this.syncPendingOperations();
        console.log('Auto-sync completed:', result);
        return result;
      }
      return { success: 0, failed: 0, total: 0 };
    } catch (error) {
      console.error('Auto-sync failed:', error);
      return { success: 0, failed: 0, total: 0 };
    }
  },

  async getPendingCount(): Promise<number> {
    const queue = await Storage.getQueue();
    return queue.length;
  },
};
