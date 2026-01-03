import { Property, PropertyWithCalculated } from '@/types';
import dayjs from 'dayjs';

// 計算扣車坪
export const calculateExcludedParkingPing = (property: Property): number => {
  return property.parking_ping 
    ? property.total_ping - property.parking_ping 
    : property.total_ping;
};

// 計算單價
export const calculateUnitPrice = (property: Property): number => {
  const excludedPing = calculateExcludedParkingPing(property);
  const netPrice = (property.total_price || 0) - (property.parking_price || 0);
  return excludedPing > 0 ? Math.round((netPrice / excludedPing) * 100) / 100 : 0;
};

// 計算屋齡
export const calculateAge = (completionDate?: string): number | undefined => {
  if (!completionDate) return undefined;
  const completionYear = dayjs(completionDate).year();
  const currentYear = dayjs().year();
  return currentYear - completionYear;
};

// 取得房型標籤
export const getRoomTypeLabel = (ping: number): string => {
  if (ping < 20) return '套房';
  if (ping < 32) return '兩房';
  if (ping < 50) return '三房';
  return '三房以上';
};

// 格式化價格
export const formatPrice = (price: number): string => {
  return `${price.toLocaleString()} 萬`;
};

// 格式化坪數
export const formatPing = (ping: number): string => {
  return `${ping.toFixed(2)} 坪`;
};