import { useMemo } from 'react';
import { Card, Space, Button, Select, Slider, InputNumber, Row, Col, Tag } from 'antd';
import { FilterOutlined, ReloadOutlined } from '@ant-design/icons';
import useAppStore from '@/stores/useAppStore';
import { getValueRange, getUniqueValues } from '@/utils/filter';

export default function PropertyFilters() {
  const { 
    propertiesWithCalc, 
    filters, 
    setFilters, 
    resetFilters, 
    applyQuickFilter 
  } = useAppStore();

  // 取得所有社區名稱
  const communityOptions = useMemo(() => {
    return getUniqueValues(propertiesWithCalc, 'community_name').map(name => ({
      label: name,
      value: name,
    }));
  }, [propertiesWithCalc]);

  // 根據選擇的社區取得對應的建設公司
  const builderOptions = useMemo(() => {
    let builders: string[] = [];
    
    // 如果有選擇社區，只顯示這些社區對應的建商
    if (filters.communities && filters.communities.length > 0) {
      const buildersForSelectedCommunities = new Set<string>();
      propertiesWithCalc.forEach(property => {
        if (property.community_name && filters.communities?.includes(property.community_name)) {
          if (property.builder) {
            buildersForSelectedCommunities.add(property.builder);
          }
        }
      });
      builders = Array.from(buildersForSelectedCommunities).sort();
    } else {
      // 未選擇社區時顯示所有建商
      builders = getUniqueValues(propertiesWithCalc, 'builder');
    }
    
    return builders.map(name => ({
      label: name,
      value: name,
    }));
  }, [propertiesWithCalc, filters.communities]);

  // 取得所有狀態
  const statusOptions = useMemo(() => {
    return getUniqueValues(propertiesWithCalc, 'status').map(name => ({
      label: name,
      value: name,
    }));
  }, [propertiesWithCalc]);

  // 取得價格範圍
  const priceRange = useMemo(() => {
    return getValueRange(propertiesWithCalc, 'total_price');
  }, [propertiesWithCalc]);

  // 取得坪數範圍
  const pingRange = useMemo(() => {
    return getValueRange(propertiesWithCalc, 'total_ping');
  }, [propertiesWithCalc]);

  // 取得屋齡範圍
  const ageRange = useMemo(() => {
    const range = getValueRange(propertiesWithCalc, 'age');
    return range[1] > 0 ? range : [0, 50];
  }, [propertiesWithCalc]);

  // 處理篩選變更
  const handleFilterChange = (key: string, value: any) => {
    // 如果改變社區選擇，清除無效的建商選項
    if (key === 'communities' && value.length > 0) {
      const buildersForSelectedCommunities = new Set<string>();
      propertiesWithCalc.forEach(property => {
        if (value.includes(property.community_name)) {
          if (property.builder) {
            buildersForSelectedCommunities.add(property.builder);
          }
        }
      });
      
      // 過濾掉無效的建商選項
      if (filters.builders && filters.builders.length > 0) {
        const validBuilders = filters.builders.filter(b => buildersForSelectedCommunities.has(b));
        setFilters({ [key]: value, builders: validBuilders });
        return;
      }
    }
    
    setFilters({ [key]: value });
  };

  // 重置所有篩選
  const handleReset = () => {
    resetFilters();
  };

  // 計算已套用的篩選數量
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.communities && filters.communities.length > 0) count++;
    if (filters.builders && filters.builders.length > 0) count++;
    if (filters.statuses && filters.statuses.length > 0) count++;
    if (filters.priceRange) count++;
    if (filters.pingRange) count++;
    if (filters.ageRange) count++;
    return count;
  }, [filters]);

  return (
    <Card 
      className="custom-card"
      title={
        <Space>
          <FilterOutlined />
          <span>物件篩選</span>
          {activeFilterCount > 0 && (
            <Tag color="blue">{activeFilterCount} 個篩選條件</Tag>
          )}
        </Space>
      }
      extra={
        <Button 
          icon={<ReloadOutlined />} 
          onClick={handleReset}
          disabled={activeFilterCount === 0}
        >
          重置篩選
        </Button>
      }
    >
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {/* 快速篩選按鈕 */}
        <div>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>快速篩選：</div>
          <Space wrap>
            <Button 
              type={filters.quickFilter === 'studio' ? 'primary' : 'default'}
              onClick={() => applyQuickFilter('studio')}
            >
              套房 (20坪以下)
            </Button>
            <Button 
              type={filters.quickFilter === 'two-room' ? 'primary' : 'default'}
              onClick={() => applyQuickFilter('two-room')}
            >
              兩房 (20-32坪)
            </Button>
            <Button 
              type={filters.quickFilter === 'three-room' ? 'primary' : 'default'}
              onClick={() => applyQuickFilter('three-room')}
            >
              三房 (32-50坪)
            </Button>
            <Button 
              type={filters.quickFilter === 'large' ? 'primary' : 'default'}
              onClick={() => applyQuickFilter('large')}
            >
              三房以上 (50坪以上)
            </Button>
          </Space>
        </div>

        {/* 進階篩選 */}
        <Row gutter={[16, 24]}>
          {/* 社區名稱與建設公司 */}
          <Col xs={24} sm={12} lg={6}>
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>社區名稱：</div>
            <Select
              mode="multiple"
              allowClear
              placeholder="選擇社區"
              style={{ width: '100%' }}
              options={communityOptions}
              value={filters.communities}
              onChange={(value) => handleFilterChange('communities', value)}
              maxTagCount="responsive"
            />
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>建設公司：</div>
            <Select
              mode="multiple"
              allowClear
              placeholder="選擇建設公司"
              style={{ width: '100%' }}
              options={builderOptions}
              value={filters.builders}
              onChange={(value) => handleFilterChange('builders', value)}
              maxTagCount="responsive"
              disabled={filters.communities && filters.communities.length === 0 && false}
            />
          </Col>

          {/* 委託狀態 */}
          <Col xs={24} sm={12} lg={6}>
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>委託狀態：</div>
            <Select
              mode="multiple"
              allowClear
              placeholder="選擇狀態"
              style={{ width: '100%' }}
              options={statusOptions}
              value={filters.statuses}
              onChange={(value) => handleFilterChange('statuses', value)}
              maxTagCount="responsive"
            />
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>樓層類型：</div>
            <Select
              mode="multiple"
              allowClear
              placeholder="請選擇"
              style={{ width: '100%' }}
              options={getUniqueValues(propertiesWithCalc, 'community_name').filter((v): v is string => !!v).map(v => ({ label: v, value: v }))}
              maxTagCount="responsive"
            />
          </Col>

          {/* 總價範圍 */}
          <Col xs={24} sm={12} lg={6}>
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>總價範圍（萬元）：</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <InputNumber
                min={priceRange[0]}
                max={priceRange[1]}
                value={filters.priceRange?.[0] || priceRange[0]}
                onChange={(value) => {
                  if (value !== null) {
                    handleFilterChange('priceRange', [value, filters.priceRange?.[1] || priceRange[1]]);
                  }
                }}
                style={{ width: '45%' }}
              />
              <span>~</span>
              <InputNumber
                min={priceRange[0]}
                max={priceRange[1]}
                value={filters.priceRange?.[1] || priceRange[1]}
                onChange={(value) => {
                  if (value !== null) {
                    handleFilterChange('priceRange', [filters.priceRange?.[0] || priceRange[0], value]);
                  }
                }}
                style={{ width: '45%' }}
              />
            </div>
            <Slider
              range
              min={priceRange[0]}
              max={priceRange[1]}
              value={filters.priceRange || priceRange}
              onChange={(value) => handleFilterChange('priceRange', value)}
              style={{ marginTop: 0 }}
            />
          </Col>

          {/* 坪數範圍 */}
          <Col xs={24} sm={12} lg={6}>
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>總坪數（坪）：</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <InputNumber
                min={pingRange[0]}
                max={pingRange[1]}
                value={filters.pingRange?.[0] || pingRange[0]}
                onChange={(value) => {
                  if (value !== null) {
                    handleFilterChange('pingRange', [value, filters.pingRange?.[1] || pingRange[1]]);
                  }
                }}
                style={{ width: '45%' }}
                precision={2}
              />
              <span>~</span>
              <InputNumber
                min={pingRange[0]}
                max={pingRange[1]}
                value={filters.pingRange?.[1] || pingRange[1]}
                onChange={(value) => {
                  if (value !== null) {
                    handleFilterChange('pingRange', [filters.pingRange?.[0] || pingRange[0], value]);
                  }
                }}
                style={{ width: '45%' }}
                precision={2}
              />
            </div>
            <Slider
              range
              min={pingRange[0]}
              max={pingRange[1]}
              step={0.1}
              value={filters.pingRange || pingRange}
              onChange={(value) => handleFilterChange('pingRange', value)}
              style={{ marginTop: 0 }}
            />
          </Col>

          {/* 屋齡範圍 */}
          <Col xs={24} sm={12} lg={6}>
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>屋齡（年）：</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <InputNumber
                min={ageRange[0]}
                max={ageRange[1]}
                value={filters.ageRange?.[0] || ageRange[0]}
                onChange={(value) => {
                  if (value !== null) {
                    handleFilterChange('ageRange', [value, filters.ageRange?.[1] || ageRange[1]]);
                  }
                }}
                style={{ width: '45%' }}
              />
              <span>~</span>
              <InputNumber
                min={ageRange[0]}
                max={ageRange[1]}
                value={filters.ageRange?.[1] || ageRange[1]}
                onChange={(value) => {
                  if (value !== null) {
                    handleFilterChange('ageRange', [filters.ageRange?.[0] || ageRange[0], value]);
                  }
                }}
                style={{ width: '45%' }}
              />
            </div>
            <Slider
              range
              min={ageRange[0]}
              max={ageRange[1]}
              value={filters.ageRange || ageRange}
              onChange={(value) => handleFilterChange('ageRange', value)}
              style={{ marginTop: 0 }}
            />
          </Col>
        </Row>
      </Space>
    </Card>
  );
}