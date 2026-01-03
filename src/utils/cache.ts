/**
 * 本地資料快取管理
 * 用於快速載入常用資料，減少 API 呼叫
 */

interface CacheItem<T> {
  data: T;
  timestamp: number;
  ttl: number; // 存活時間（毫秒）
}

class CacheManager {
  private prefix = 'qingpu_cache_';
  private defaultTTL = 5 * 60 * 1000; // 預設 5 分鐘

  /**
   * 設定快取
   */
  set<T>(key: string, data: T, ttl?: number): void {
    try {
      const cacheItem: CacheItem<T> = {
        data,
        timestamp: Date.now(),
        ttl: ttl || this.defaultTTL,
      };
      localStorage.setItem(this.prefix + key, JSON.stringify(cacheItem));
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  /**
   * 取得快取
   */
  get<T>(key: string): T | null {
    try {
      const item = localStorage.getItem(this.prefix + key);
      if (!item) return null;

      const cacheItem: CacheItem<T> = JSON.parse(item);
      const isExpired = Date.now() - cacheItem.timestamp > cacheItem.ttl;

      if (isExpired) {
        this.remove(key);
        return null;
      }

      return cacheItem.data;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  /**
   * 刪除快取
   */
  remove(key: string): void {
    try {
      localStorage.removeItem(this.prefix + key);
    } catch (error) {
      console.error('Cache remove error:', error);
    }
  }

  /**
   * 清空所有快取
   */
  clear(): void {
    try {
      const keys = Object.keys(localStorage);
      keys.forEach((key) => {
        if (key.startsWith(this.prefix)) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.error('Cache clear error:', error);
    }
  }

  /**
   * 檢查快取是否存在且未過期
   */
  has(key: string): boolean {
    return this.get(key) !== null;
  }
}

export const cacheManager = new CacheManager();

// 快取鍵常數
export const CACHE_KEYS = {
  COMMUNITIES: 'communities',
  PROPERTIES: 'properties',
  USERS: 'users',
  CHART_DATA: 'chart_data',
  FILTER_STATE: 'filter_state',
} as const;
