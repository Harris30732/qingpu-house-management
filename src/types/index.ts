// 使用者角色（支援大小寫）
export type UserRole = 'user' | 'manager' | 'admin' | 'User' | 'Manager' | 'Admin';

// 標準化角色（轉為小寫）
export const normalizeRole = (role: string | undefined): 'user' | 'manager' | 'admin' => {
  if (!role) return 'user';
  const lowerRole = role.toLowerCase();
  if (lowerRole === 'admin') return 'admin';
  if (lowerRole === 'manager') return 'manager';
  return 'user';
};

// 使用者資料
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  title?: string;
  is_active?: boolean;
  last_login?: string;
  agent?: string;
  maintainer?: string;
  created_at?: string;
  updated_at?: string;
  created_at_source?: string;
  updated_at_source?: string;
  imported_at?: string;
}

// 社區資料
export interface Community {
  id: string;
  community_name: string;
  builder?: string;
  completion_date?: string;
  total_units?: string;
  unit_area_range?: string;
  age?: number;
  property_type?: string;
  agent?: string;
  maintainer?: string;
  created_at_source?: string;
  updated_at_source?: string;
  imported_at?: string;
}

// 物件資料
export interface Property {
  id: string;
  community_name: string;
  total_price: number;
  total_ping: number;
  parking_ping?: number;
  parking_price?: number;
  floor_info?: string;
  address?: string;
  status?: string;
  layout?: string;
  notes?: string;
  agent?: string;
  maintainer?: string;
  created_at_source?: string;
  updated_at_source?: string;
  imported_at?: string;
  photo_paths?: string[];
  cover_photo_path?: string;
}

// 計算屬性（前端運算）
export interface PropertyWithCalculated extends Property {
  excluded_parking_ping?: number; // 扣車坪
  unit_price?: number; // 單價
  age?: number; // 屋齡
  builder?: string; // 建設公司
  unit_area_range?: string; // 建坪
  completion_date?: string; // 建築完成日
  total_units?: string; // 戶數
}

// 篩選條件
export interface FilterOptions {
  communities?: string[];
  builders?: string[];
  statuses?: string[];
  priceRange?: [number, number];
  pingRange?: [number, number];
  ageRange?: [number, number];
  quickFilter?: 'studio' | 'two-room' | 'three-room' | 'large' | null;
}

// 統計圖表類型
export type ChartType = 'price' | 'status' | 'builder' | 'community' | 'age';

// API 回應格式
export interface ApiResponse<T = any> {
  status: 'success' | 'error';
  message?: string;
  data?: T;
  count?: number;
}

// JWT Token 內容
export interface JWTPayload {
  user_id: string;
  email: string;
  username?: string;
  display_name?: string;
  name?: string;
  title?: string;
  role: UserRole;
  iat: number;
  exp: number;
}
