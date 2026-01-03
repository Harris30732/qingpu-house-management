import { useMemo, useState } from 'react';
import { Card, Radio, Space, Typography, Empty, Select, Segmented } from 'antd';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from 'recharts';
import useAppStore from '@/stores/useAppStore';
import { applyFilters } from '@/utils/filter';

const { Title, Text } = Typography;

const COLORS = ['#4A90E2', '#5CB85C', '#F0AD4E', '#D9534F', '#5BC0DE', '#9B59B6', '#E74C3C', '#3498DB', '#1ABC9C', '#F39C12'];

const PRICE_INTERVAL_OPTIONS = [
  { label: '300萬', value: 300 },
  { label: '500萬', value: 500 },
  { label: '1000萬', value: 1000 },
];

interface StatisticsChartProps {
  compact?: boolean;
}

export default function StatisticsChart({ compact = false }: StatisticsChartProps) {
  const { propertiesWithCalc, filters, chartType, setChartType } = useAppStore();
  const [priceInterval, setPriceInterval] = useState(500);

  const filteredProperties = useMemo(() => {
    return applyFilters(propertiesWithCalc, filters);
  }, [propertiesWithCalc, filters]);

  const chartHeight = compact ? 220 : 320;

  const dynamicPriceRanges = useMemo(() => {
    if (filteredProperties.length === 0) return [];
    const prices = filteredProperties.map(p => p.total_price).filter(p => p > 0);
    if (prices.length === 0) return [];
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const ranges: { label: string; min: number; max: number }[] = [];
    let start = Math.floor(minPrice / priceInterval) * priceInterval;
    while (start < maxPrice) {
      const end = start + priceInterval;
      ranges.push({ label: `${start}-${end}萬`, min: start, max: end });
      start = end;
    }
    return ranges;
  }, [filteredProperties, priceInterval]);

  const chartData = useMemo(() => {
    if (filteredProperties.length === 0) return [];
    switch (chartType) {
      case 'price':
        return dynamicPriceRanges.map(range => ({
          name: range.label,
          count: filteredProperties.filter(p => p.total_price >= range.min && p.total_price < range.max).length,
        })).filter(item => item.count > 0);
      case 'status': {
        const statusMap = new Map<string, number>();
        filteredProperties.forEach(p => {
          const status = p.status || '未分類';
          statusMap.set(status, (statusMap.get(status) || 0) + 1);
        });
        return Array.from(statusMap.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
      }
      case 'community': {
        const communityMap = new Map<string, number>();
        filteredProperties.forEach(p => {
          communityMap.set(p.community_name || '未知', (communityMap.get(p.community_name || '未知') || 0) + 1);
        });
        return Array.from(communityMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 10);
      }
      case 'age': {
        const ageMap = new Map<string, { order: number; count: number }>();
        const ageRanges = [
          { label: '0-5年', min: 0, max: 5, order: 0 },
          { label: '6-10年', min: 6, max: 10, order: 1 },
          { label: '11-15年', min: 11, max: 15, order: 2 },
          { label: '16-20年', min: 16, max: 20, order: 3 },
          { label: '21-25年', min: 21, max: 25, order: 4 },
          { label: '26-30年', min: 26, max: 30, order: 5 },
          { label: '30年以上', min: 31, max: 999, order: 6 },
        ];
        ageRanges.forEach(range => {
          const count = filteredProperties.filter(p => 
            p.age !== undefined && p.age !== null && p.age >= range.min && p.age <= range.max
          ).length;
          if (count > 0) {
            ageMap.set(range.label, { order: range.order, count });
          }
        });
        return Array.from(ageMap.entries()).map(([name, data]) => ({ name, order: data.order, count: data.count })).sort((a, b) => a.order - b.order);
      }
      case 'builder': {
        const builderMap = new Map<string, number>();
        filteredProperties.forEach(p => {
          builderMap.set(p.builder || '未知', (builderMap.get(p.builder || '未知') || 0) + 1);
        });
        return Array.from(builderMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 10);
      }
      default:
        return [];
    }
  }, [filteredProperties, chartType, dynamicPriceRanges]);

  const getChartTitle = () => {
    switch (chartType) {
      case 'price': return '物件總價分布';
      case 'status': return '委託狀態統計';
      case 'builder': return '建設公司 Top 10';
      case 'community': return '社區熱度 Top 10';
      case 'age': return '屋齡分布趨勢';
      default: return '統計圖表';
    }
  };

  const renderChart = () => {
    if (chartData.length === 0) return <Empty description="暫無資料" style={{ padding: '60px 0' }} />;
    switch (chartType) {
      case 'status':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <PieChart>
              <Pie 
                data={chartData} 
                cx="35%" 
                cy="50%" 
                labelLine={false} 
                label={false}
                outerRadius={compact ? 60 : 90} 
                dataKey="value"
              >
                {chartData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(value: number) => [`${value} 筆`, '數量']} />
              <Legend 
                layout="vertical" 
                align="right" 
                verticalAlign="middle"
                formatter={(value: string) => {
                  const item = chartData.find(d => d.name === value) as { name: string; value: number } | undefined;
                  const total = (chartData as { name: string; value: number }[]).reduce((sum, d) => sum + d.value, 0);
                  const percent = item ? ((item.value / total) * 100).toFixed(0) : 0;
                  return `${value} ${percent}%`;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        );
      case 'community':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 100, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={95} style={{ fontSize: 11 }} tickFormatter={(v: string) => v.length > 10 ? v.substring(0, 10) + '...' : v} />
              <Tooltip />
              <Bar dataKey="count" name="物件數" radius={[0, 8, 8, 0]}>
                {chartData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );
      case 'age':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 60, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={55} style={{ fontSize: 11 }} />
              <Tooltip formatter={(value: number) => [`${value} 筆`, '物件數']} />
              <Bar dataKey="count" name="物件數" radius={[0, 8, 8, 0]}>
                {chartData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );
      case 'builder':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 100, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={95} style={{ fontSize: 11 }} tickFormatter={(v: string) => v.length > 10 ? v.substring(0, 10) + '...' : v} />
              <Tooltip />
              <Bar dataKey="count" name="物件數" radius={[0, 8, 8, 0]}>
                {chartData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );
      default:
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 100, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={95} style={{ fontSize: 11 }} tickFormatter={(v: string) => v.length > 15 ? v.substring(0, 15) + '...' : v} />
              <Tooltip formatter={(value: number) => [`${value} 筆`, '物件數']} />
              <Bar dataKey="count" name="物件數" radius={[0, 8, 8, 0]}>
                {chartData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );
    }
  };

  const chartOptions = [
    { label: ' 總價', value: 'price' },
    { label: ' 狀態', value: 'status' },
    { label: ' 社區', value: 'community' },
    { label: ' 屋齡', value: 'age' },
    { label: ' 建商', value: 'builder' },
  ];

  if (compact) {
    return (
      <div>
        <div style={{ marginBottom: 12 }}>
          <Title level={5} style={{ margin: '0 0 8px 0' }}>
            {getChartTitle()}
            <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>(共 {filteredProperties.length} 筆)</Text>
          </Title>
          <Segmented size="small" options={chartOptions} value={chartType} onChange={(value) => setChartType(value as any)} style={{ marginBottom: 8 }} />
          {chartType === 'price' && <Select size="small" value={priceInterval} onChange={setPriceInterval} options={PRICE_INTERVAL_OPTIONS} style={{ width: 90, marginLeft: 8 }} />}
        </div>
        {renderChart()}
      </div>
    );
  }

  return (
    <Card className="custom-card" title={
      <Space style={{ width: '100%', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Title level={4} style={{ margin: 0 }}>{getChartTitle()}<Text type="secondary" style={{ fontSize: 14, marginLeft: 8, fontWeight: 'normal' }}>(共 {filteredProperties.length} 筆物件)</Text></Title>
        <Space>
          {chartType === 'price' && <Select value={priceInterval} onChange={setPriceInterval} options={PRICE_INTERVAL_OPTIONS} style={{ width: 100 }} />}
          <Radio.Group value={chartType} onChange={(e) => setChartType(e.target.value)} buttonStyle="solid" size="small">
            <Radio.Button value="price">總價分布</Radio.Button>
            <Radio.Button value="status">狀態統計</Radio.Button>
            <Radio.Button value="community">社區熱度</Radio.Button>
            <Radio.Button value="age">屋齡分布</Radio.Button>
            <Radio.Button value="builder">建設公司</Radio.Button>
          </Radio.Group>
        </Space>
      </Space>
    }>
      {renderChart()}
    </Card>
  );
}
