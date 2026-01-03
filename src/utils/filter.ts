import { PropertyWithCalculated, FilterOptions } from '@/types';

// 應用篩選條件
export const applyFilters = (
  properties: PropertyWithCalculated[],
  filters: FilterOptions
): PropertyWithCalculated[] => {
  let filtered = [...properties];

  // 社區名稱篩選
  if (filters.communities && filters.communities.length > 0) {
    filtered = filtered.filter(p => 
      filters.communities!.includes(p.community_name)
    );
  }

  // 建設公司篩選
  if (filters.builders && filters.builders.length > 0) {
    filtered = filtered.filter(p => 
      p.builder && filters.builders!.includes(p.builder)
    );
  }

  // 狀態篩選
  if (filters.statuses && filters.statuses.length > 0) {
    filtered = filtered.filter(p => 
      p.status && filters.statuses!.includes(p.status)
    );
  }

  // 總價範圍篩選
  if (filters.priceRange) {
    const [min, max] = filters.priceRange;
    filtered = filtered.filter(p => 
      p.total_price >= min && p.total_price <= max
    );
  }

  // 坪數範圍篩選
  if (filters.pingRange) {
    const [min, max] = filters.pingRange;
    filtered = filtered.filter(p => 
      p.total_ping >= min && p.total_ping <= max
    );
  }

  // 屋齡範圍篩選
  if (filters.ageRange && filters.ageRange.length === 2) {
    const [min, max] = filters.ageRange;
    filtered = filtered.filter(p => {
      if (p.age === undefined) return false;
      return p.age >= min && p.age <= max;
    });
  }

  return filtered;
};

// 取得數值範圍
export const getValueRange = (
  properties: PropertyWithCalculated[],
  field: 'total_price' | 'total_ping' | 'age'
): [number, number] => {
  if (properties.length === 0) return [0, 0];

  const values = properties
    .map(p => {
      if (field === 'age') return p.age || 0;
      return p[field] || 0;
    })
    .filter(v => v > 0);

  if (values.length === 0) return [0, 0];

  return [Math.min(...values), Math.max(...values)];
};

// 取得唯一值列表
export const getUniqueValues = (
  properties: PropertyWithCalculated[],
  field: 'community_name' | 'builder' | 'status'
): string[] => {
  const values = properties
    .map(p => {
      if (field === 'builder') return p.builder;
      return p[field];
    })
    .filter((v): v is string => !!v);

  return Array.from(new Set(values)).sort();
};