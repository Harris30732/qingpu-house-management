import { jwtDecode } from 'jwt-decode';
import { JWTPayload, normalizeRole } from '@/types';

// 權限層級（使用標準化後的小寫角色）
const ROLE_HIERARCHY: Record<'user' | 'manager' | 'admin', number> = {
  user: 0,
  manager: 1,
  admin: 2,
};

// 取得 Token
export const getToken = (): string | null => {
  return localStorage.getItem('access_token');
};

// 設置 Token
export const setToken = (token: string): void => {
  localStorage.setItem('access_token', token);
};

// 解析 JWT Token
export const decodeToken = (token: string): JWTPayload | null => {
  try {
    if (!token || token === 'test_admin_token') {
      return null;
    }
    return jwtDecode<JWTPayload>(token);
  } catch (error) {
    console.error('Invalid token:', error);
    return null;
  }
};

// 檢查 Token 是否過期
export const isTokenExpired = (token: string): boolean => {
  const decoded = decodeToken(token);
  if (!decoded) return true;
  
  const currentTime = Math.floor(Date.now() / 1000);
  return decoded.exp < currentTime;
};

// 檢查是否有權限（使用標準化角色）
export const hasRole = (userRole: string | undefined, requiredRole: 'user' | 'manager' | 'admin'): boolean => {
  const normalizedUserRole = normalizeRole(userRole);
  return ROLE_HIERARCHY[normalizedUserRole] >= ROLE_HIERARCHY[requiredRole];
};

// 取得使用者資訊
export const getCurrentUser = (): JWTPayload | null => {
  const token = localStorage.getItem('access_token');
  if (!token || isTokenExpired(token)) {
    localStorage.removeItem('access_token');
    return null;
  }
  return decodeToken(token);
};

// 登出
export const logout = () => {
  localStorage.removeItem('access_token');
  window.location.href = '/';
};

// 儲存 Token
export const saveToken = (token: string) => {
  localStorage.setItem('access_token', token);
};