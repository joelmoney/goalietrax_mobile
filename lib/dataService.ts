import { supabase } from './supabase';
import { Storage } from './storage';

export const DataService = {
  async getGames(userId: string, forceRefresh = false) {
    const cacheKey = `games:${userId}`;

    if (!forceRefresh) {
      const cached = await Storage.getCache(cacheKey);
      if (cached) return { data: cached, fromCache: true };
    }

    try {
      const { data, error } = await supabase
        .from('games')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

      if (error) throw error;

      await Storage.setCache(cacheKey, data);
      return { data, fromCache: false };
    } catch (error) {
      const cached = await Storage.getCache(cacheKey, Infinity);
      if (cached) {
        return { data: cached, fromCache: true, error };
      }
      throw error;
    }
  },

  async getGame(gameId: string, forceRefresh = false) {
    const cacheKey = `game:${gameId}`;

    if (!forceRefresh) {
      const cached = await Storage.getCache(cacheKey);
      if (cached) return { data: cached, fromCache: true };
    }

    try {
      const { data, error } = await supabase
        .from('games')
        .select('*')
        .eq('id', gameId)
        .single();

      if (error) throw error;

      await Storage.setCache(cacheKey, data);
      return { data, fromCache: false };
    } catch (error) {
      const cached = await Storage.getCache(cacheKey, Infinity);
      if (cached) {
        return { data: cached, fromCache: true, error };
      }
      throw error;
    }
  },

  async getPractices(userId: string, forceRefresh = false) {
    const cacheKey = `practices:${userId}`;

    if (!forceRefresh) {
      const cached = await Storage.getCache(cacheKey);
      if (cached) return { data: cached, fromCache: true };
    }

    try {
      const { data, error } = await supabase
        .from('practices')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

      if (error) throw error;

      await Storage.setCache(cacheKey, data);
      return { data, fromCache: false };
    } catch (error) {
      const cached = await Storage.getCache(cacheKey, Infinity);
      if (cached) {
        return { data: cached, fromCache: true, error };
      }
      throw error;
    }
  },

  async getPractice(practiceId: string, forceRefresh = false) {
    const cacheKey = `practice:${practiceId}`;

    if (!forceRefresh) {
      const cached = await Storage.getCache(cacheKey);
      if (cached) return { data: cached, fromCache: true };
    }

    try {
      const { data, error } = await supabase
        .from('practices')
        .select('*')
        .eq('id', practiceId)
        .single();

      if (error) throw error;

      await Storage.setCache(cacheKey, data);
      return { data, fromCache: false };
    } catch (error) {
      const cached = await Storage.getCache(cacheKey, Infinity);
      if (cached) {
        return { data: cached, fromCache: true, error };
      }
      throw error;
    }
  },

  async getDrills(practiceId: string, forceRefresh = false) {
    const cacheKey = `drills:${practiceId}`;

    if (!forceRefresh) {
      const cached = await Storage.getCache(cacheKey);
      if (cached) return { data: cached, fromCache: true };
    }

    try {
      const { data, error } = await supabase
        .from('drills')
        .select('*')
        .eq('practice_id', practiceId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      await Storage.setCache(cacheKey, data);
      return { data, fromCache: false };
    } catch (error) {
      const cached = await Storage.getCache(cacheKey, Infinity);
      if (cached) {
        return { data: cached, fromCache: true, error };
      }
      throw error;
    }
  },

  async createGame(gameData: any, userId: string) {
    try {
      const { data, error } = await supabase
        .from('games')
        .insert(gameData)
        .select()
        .single();

      if (error) throw error;

      await Storage.invalidateCache(`games:${userId}`);

      return { data, success: true };
    } catch (error) {
      await Storage.queueOperation({
        type: 'INSERT',
        table: 'games',
        data: gameData,
      });

      return {
        data: { ...gameData, id: `temp-${Date.now()}`, _pending: true },
        success: false,
        error,
      };
    }
  },

  async updateGame(gameId: string, gameData: any, userId: string) {
    try {
      const { data, error } = await supabase
        .from('games')
        .update(gameData)
        .eq('id', gameId)
        .select()
        .single();

      if (error) throw error;

      await Storage.invalidateCache(`games:${userId}`);
      await Storage.invalidateCache(`game:${gameId}`);

      return { data, success: true };
    } catch (error) {
      await Storage.queueOperation({
        type: 'UPDATE',
        table: 'games',
        data: gameData,
        id: gameId,
      });

      return { data: { ...gameData, id: gameId, _pending: true }, success: false, error };
    }
  },

  async deleteGame(gameId: string, userId: string) {
    try {
      const { error } = await supabase.from('games').delete().eq('id', gameId);

      if (error) throw error;

      await Storage.invalidateCache(`games:${userId}`);
      await Storage.invalidateCache(`game:${gameId}`);

      return { success: true };
    } catch (error) {
      await Storage.queueOperation({
        type: 'DELETE',
        table: 'games',
        id: gameId,
      });

      return { success: false, error };
    }
  },

  async createPractice(practiceData: any, userId: string) {
    try {
      const { data, error } = await supabase
        .from('practices')
        .insert(practiceData)
        .select()
        .single();

      if (error) throw error;

      await Storage.invalidateCache(`practices:${userId}`);

      return { data, success: true };
    } catch (error) {
      await Storage.queueOperation({
        type: 'INSERT',
        table: 'practices',
        data: practiceData,
      });

      return {
        data: { ...practiceData, id: `temp-${Date.now()}`, _pending: true },
        success: false,
        error,
      };
    }
  },

  async updatePractice(practiceId: string, practiceData: any, userId: string) {
    try {
      const { data, error } = await supabase
        .from('practices')
        .update(practiceData)
        .eq('id', practiceId)
        .select()
        .single();

      if (error) throw error;

      await Storage.invalidateCache(`practices:${userId}`);
      await Storage.invalidateCache(`practice:${practiceId}`);

      return { data, success: true };
    } catch (error) {
      await Storage.queueOperation({
        type: 'UPDATE',
        table: 'practices',
        data: practiceData,
        id: practiceId,
      });

      return {
        data: { ...practiceData, id: practiceId, _pending: true },
        success: false,
        error,
      };
    }
  },

  async deletePractice(practiceId: string, userId: string) {
    try {
      const { error } = await supabase.from('practices').delete().eq('id', practiceId);

      if (error) throw error;

      await Storage.invalidateCache(`practices:${userId}`);
      await Storage.invalidateCache(`practice:${practiceId}`);

      return { success: true };
    } catch (error) {
      await Storage.queueOperation({
        type: 'DELETE',
        table: 'practices',
        id: practiceId,
      });

      return { success: false, error };
    }
  },
};
