import { create } from 'zustand';
import { User, Community, Property, PropertyWithCalculated, FilterOptions, ChartType } from '@/types';
import apiService from '@/services/api';
import { message } from 'antd';
import { cacheManager, CACHE_KEYS } from '@/utils/cache';

interface AppState {
  // 使用者資料
  currentUser: User | null;
  users: User[];
  
  // 資料集合
  communities: Community[];
  properties: Property[];
  
  // 計算後的物件列表
  propertiesWithCalc: PropertyWithCalculated[];
  
  // 篩選條件
  filters: FilterOptions;
  
  // 圖表類型
  chartType: ChartType;
  
  // 載入狀態
  loading: boolean;
  dataLoaded: boolean;
  lastSyncTime?: number;
  isSyncing?: boolean;
  
  // Actions
  setCurrentUser: (user: User | null) => void;
  loadAllData: () => Promise<void>;
  refreshData: () => Promise<void>;
  silentRefreshData: () => Promise<void>;
  calculateProperties: () => void;
  
  // 篩選相關
  setFilters: (filters: Partial<FilterOptions>) => void;
  resetFilters: () => void;
  applyQuickFilter: (type: 'studio' | 'two-room' | 'three-room' | 'large') => void;
  
  // 圖表
  setChartType: (type: ChartType) => void;
  
  // CRUD 操作
  addCommunity: (community: Community) => void;
  updateCommunity: (id: string, community: Partial<Community>) => void;
  deleteCommunity: (id: string) => void;
  
  addProperty: (property: Property) => void;
  updateProperty: (id: string, property: Partial<Property>) => void;
  deleteProperty: (id: string) => void;
  
  updateUser: (id: string, user: Partial<User>) => void;
}

const useAppStore = create<AppState>((set, get) => ({
  currentUser: null,
  users: [],
  communities: [],
  properties: [],
  propertiesWithCalc: [],
  filters: {},
  chartType: 'price',
  loading: false,
  dataLoaded: false,
  lastSyncTime: undefined,
  isSyncing: false,

  setCurrentUser: (user) => set({ currentUser: user }),

  // 載入所有資料
  loadAllData: async () => {
    set({ loading: true });
    try {
      const response = await apiService.getAllData();
      console.log('All data response:', response);
      
      // API 回傳 { properties_for_sale, communities, users }
      const { properties_for_sale, communities, users } = response;
      
      // 緩存社區和統計資料（快取時間：10 分鐘）
      if (communities) {
        cacheManager.set(CACHE_KEYS.COMMUNITIES, communities, 10 * 60 * 1000);
      }
      if (properties_for_sale) {
        cacheManager.set(CACHE_KEYS.PROPERTIES, properties_for_sale, 10 * 60 * 1000);
      }
      
      // 從 users 列表中更新 currentUser 的 role（以後端資料為準）
      const currentUser = get().currentUser;
      if (currentUser && users) {
        const matchedUser = users.find(
          (u: User) => u.email === currentUser.email || u.id === currentUser.id
        );
        if (matchedUser && matchedUser.role !== currentUser.role) {
          console.log('Updating currentUser role from API:', matchedUser.role);
          set({ currentUser: { ...currentUser, ...matchedUser } });
        }
      }
      
      set({
        properties: properties_for_sale || [],
        communities: communities || [],
        users: users || [],
        dataLoaded: true,
        lastSyncTime: Date.now(),
      });
      
      // 計算擴展屬性
      get().calculateProperties();
      
      message.success(`資料載入成功：${(properties_for_sale || []).length} 筆物件、${(communities || []).length} 個社區`);
    } catch (error) {
      console.error('Load data error:', error);
      
      // 嘗試使用快取資料
      const cachedCommunities = cacheManager.get<Community[]>(CACHE_KEYS.COMMUNITIES);
      const cachedProperties = cacheManager.get<Property[]>(CACHE_KEYS.PROPERTIES);
      
      if (cachedCommunities || cachedProperties) {
        set({
          communities: cachedCommunities || [],
          properties: cachedProperties || [],
          dataLoaded: true,
        });
        get().calculateProperties();
        message.warning('使用快取資料');
      } else {
        message.error('載入資料失敗');
      }
    } finally {
      set({ loading: false });
    }
  },

  // 重新整理資料
  refreshData: async () => {
    await get().loadAllData();
  },

  // 靜默重新整理資料（不顯示 loading 和提示訊息）
  silentRefreshData: async () => {
    // 避免重複同步
    if (get().isSyncing) {
      return;
    }

    set({ isSyncing: true });
    try {
      const response = await apiService.getAllData();
      const { properties_for_sale, communities, users } = response;
      
      // 更新快取
      if (communities) {
        cacheManager.set(CACHE_KEYS.COMMUNITIES, communities, 10 * 60 * 1000);
      }
      if (properties_for_sale) {
        cacheManager.set(CACHE_KEYS.PROPERTIES, properties_for_sale, 10 * 60 * 1000);
      }
      
      set({
        properties: properties_for_sale || [],
        communities: communities || [],
        users: users || [],
        lastSyncTime: Date.now(),
      });
      
      get().calculateProperties();
      console.log('Silent sync completed at', new Date().toLocaleTimeString());
    } catch (error) {
      console.error('Silent refresh error:', error);
      // 不顯示錯誤提示，靜默處理
    } finally {
      set({ isSyncing: false });
    }
  },

  // 計算物件擴展屬性
  calculateProperties: () => {
    const { properties, communities } = get();
    
    // 建立社區查找表提升效能
    const communityMap = new Map(communities.map(c => [c.community_name, c]));
    
    const propertiesWithCalc: PropertyWithCalculated[] = properties.map((prop) => {
      const community = communityMap.get(prop.community_name);
      
      // 計算扣車坪
      const excludedParkingPing = prop.parking_ping 
        ? prop.total_ping - prop.parking_ping 
        : prop.total_ping;
      
      // 計算單價 (總價 - 車位價格) / 扣車坪
      const netPrice = (prop.total_price || 0) - (prop.parking_price || 0);
      const unitPrice = excludedParkingPing > 0 ? netPrice / excludedParkingPing : 0;
      
      // 屋齡直接從社區取得（API 已計算好）
      const age = community?.age;
      
      return {
        ...prop,
        excluded_parking_ping: excludedParkingPing,
        unit_price: Math.round(unitPrice * 100) / 100,
        age,
        builder: community?.builder,
        unit_area_range: community?.unit_area_range,
        completion_date: community?.completion_date,
        total_units: community?.total_units,
      };
    });
    
    set({ propertiesWithCalc });
  },

  // 設定篩選條件
  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    }));
  },

  // 重置篩選
  resetFilters: () => set({ filters: {} }),

  // 快速篩選
  applyQuickFilter: (type) => {
    const ranges: Record<string, [number, number]> = {
      studio: [0, 20],
      'two-room': [20, 32],
      'three-room': [32, 50],
      large: [50, 999],
    };
    
    set((state) => ({
      filters: {
        ...state.filters,
        pingRange: ranges[type],
        quickFilter: type,
      },
    }));
  },

  // 設定圖表類型
  setChartType: (type) => set({ chartType: type }),

  // ========== CRUD 操作 ==========
  
  addCommunity: (community) => {
    set((state) => ({
      communities: [...state.communities, community],
    }));
    get().calculateProperties();
  },

  updateCommunity: (id, updatedData) => {
    set((state) => ({
      communities: state.communities.map((c) =>
        c.id === id ? { ...c, ...updatedData } : c
      ),
    }));
    get().calculateProperties();
  },

  deleteCommunity: (id) => {
    set((state) => ({
      communities: state.communities.filter((c) => c.id !== id),
    }));
    get().calculateProperties();
  },

  addProperty: (property) => {
    set((state) => ({
      properties: [...state.properties, property],
    }));
    get().calculateProperties();
  },

  updateProperty: (id, updatedData) => {
    set((state) => ({
      properties: state.properties.map((p) =>
        p.id === id ? { ...p, ...updatedData } : p
      ),
    }));
    get().calculateProperties();
  },

  deleteProperty: (id) => {
    set((state) => ({
      properties: state.properties.filter((p) => p.id !== id),
    }));
    get().calculateProperties();
  },

  updateUser: (id, updatedData) => {
    set((state) => ({
      users: state.users.map((u) => (u.id === id ? { ...u, ...updatedData } : u)),
    }));
  },
}));

export default useAppStore;