import { useMemo, useState } from 'react';
import { Card, Table, Tag, Space, Button, Tooltip, message, Popconfirm, Modal, Input, Form, InputNumber, Select, Row, Col, Divider } from 'antd';
import { EditOutlined, DeleteOutlined, ExpandOutlined, CompressOutlined, PlusOutlined, FullscreenOutlined, FullscreenExitOutlined, SearchOutlined, CloseOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import useAppStore from '@/stores/useAppStore';
import { applyFilters } from '@/utils/filter';
import { PropertyWithCalculated, Property, normalizeRole } from '@/types';
import dayjs from 'dayjs';
import apiService from '@/services/api';

const { TextArea } = Input;

export default function PropertyTable() {
  const { propertiesWithCalc, communities, filters, currentUser, deleteProperty, addProperty, updateProperty } = useAppStore();
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingProperty, setEditingProperty] = useState<PropertyWithCalculated | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [form] = Form.useForm();

  // 標準化角色（處理大小寫）
  const userRole = normalizeRole(currentUser?.role);

  // 應用篩選
  const filteredProperties = useMemo(() => {
    return applyFilters(propertiesWithCalc, filters);
  }, [propertiesWithCalc, filters]);

  // 是否有編輯權限（manager 或 admin）
  const canEdit = userRole === 'manager' || userRole === 'admin';

  // 格式化日期
  const formatDate = (date?: string) => {
    if (!date) return '-';
    return dayjs(date).format('YYYY/MM/DD');
  };

  // 格式化數字
  const formatNumber = (num?: number) => {
    if (num === undefined || num === null) return '-';
    return num.toLocaleString();
  };

  // 展開/收合所有
  const toggleExpandAll = () => {
    if (expandedRowKeys.length > 0) {
      setExpandedRowKeys([]);
    } else {
      setExpandedRowKeys(filteredProperties.map(p => p.id));
    }
  };

  // 基礎欄位（社區資料收合狀態）
  const baseColumns: ColumnsType<PropertyWithCalculated> = [
    {
      title: '社區名稱',
      dataIndex: 'community_name',
      key: 'community_name',
      fixed: 'left',
      width: 140,
      sorter: (a, b) => (a.community_name || '').localeCompare(b.community_name || ''),
    },
    {
      title: '總價 (萬)',
      dataIndex: 'total_price',
      key: 'total_price',
      width: 100,
      align: 'right',
      sorter: (a, b) => (a.total_price || 0) - (b.total_price || 0),
      render: (value) => formatNumber(value),
    },
    {
      title: '總坪',
      dataIndex: 'total_ping',
      key: 'total_ping',
      width: 80,
      align: 'right',
      sorter: (a, b) => (a.total_ping || 0) - (b.total_ping || 0),
      render: (value) => value?.toFixed(2),
    },
    {
      title: '車位坪數',
      dataIndex: 'parking_ping',
      key: 'parking_ping',
      width: 85,
      align: 'right',
      sorter: (a, b) => (a.parking_ping || 0) - (b.parking_ping || 0),
      render: (value) => value ? value.toFixed(2) : '-',
    },
    {
      title: '扣車坪',
      dataIndex: 'excluded_parking_ping',
      key: 'excluded_parking_ping',
      width: 80,
      align: 'right',
      sorter: (a, b) => (a.excluded_parking_ping || 0) - (b.excluded_parking_ping || 0),
      render: (value) => value ? value.toFixed(2) : '-',
    },
    {
      title: '車位價格',
      dataIndex: 'parking_price',
      key: 'parking_price',
      width: 90,
      align: 'right',
      sorter: (a, b) => (a.parking_price || 0) - (b.parking_price || 0),
      render: (value) => formatNumber(value),
    },
    {
      title: '單價',
      dataIndex: 'unit_price',
      key: 'unit_price',
      width: 80,
      align: 'right',
      sorter: (a, b) => (a.unit_price || 0) - (b.unit_price || 0),
      render: (value) => value ? value.toFixed(2) : '-',
    },
    {
      title: '樓層',
      dataIndex: 'floor_info',
      key: 'floor_info',
      width: 80,
      sorter: (a, b) => (a.floor_info || '').localeCompare(b.floor_info || ''),
      render: (value) => value || '-',
    },
    {
      title: '現址(戶籍地)',
      dataIndex: 'address',
      key: 'address',
      width: 200,
      ellipsis: true,
      sorter: (a, b) => (a.address || '').localeCompare(b.address || ''),
      render: (value) => (
        <Tooltip title={value}>
          {value || '-'}
        </Tooltip>
      ),
    },
    {
      title: '委託狀態',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      sorter: (a, b) => (a.status || '').localeCompare(b.status || ''),
      render: (value) => {
        if (!value) return '-';
        const colorMap: Record<string, string> = {
          '已成交': 'success',
          '委託中': 'processing',
          '已下架': 'default',
          '待確認': 'warning',
        };
        return <Tag color={colorMap[value] || 'default'}>{value}</Tag>;
      },
    },
    {
      title: '備註',
      dataIndex: 'notes',
      key: 'notes',
      width: 180,
      ellipsis: true,
      sorter: (a, b) => (a.notes || '').localeCompare(b.notes || ''),
      render: (value) => (
        <Tooltip title={value}>
          {value || '-'}
        </Tooltip>
      ),
    },
    {
      title: '新建人員',
      dataIndex: 'agent',
      key: 'agent',
      width: 100,
      sorter: (a, b) => (a.agent || '').localeCompare(b.agent || ''),
      render: (value) => value || '-',
    },
    {
      title: '新建日期',
      dataIndex: 'created_at_source',
      key: 'created_at_source',
      width: 110,
      sorter: (a, b) => (a.created_at_source || '').localeCompare(b.created_at_source || ''),
      render: (value) => formatDate(value),
    },
    {
      title: '更動人員',
      dataIndex: 'maintainer',
      key: 'maintainer',
      width: 100,
      sorter: (a, b) => (a.maintainer || '').localeCompare(b.maintainer || ''),
      render: (value) => value || '-',
    },
    {
      title: '更新日期',
      dataIndex: 'updated_at_source',
      key: 'updated_at_source',
      width: 110,
      sorter: (a, b) => (a.updated_at_source || '').localeCompare(b.updated_at_source || ''),
      render: (value) => formatDate(value),
    },
  ];

  // 社區相關欄位（展開時插入在社區名稱右側）
  const communityInfoColumns: ColumnsType<PropertyWithCalculated> = [
    {
      title: '建設公司',
      dataIndex: 'builder',
      key: 'builder',
      width: 110,
      sorter: (a, b) => (a.builder || '').localeCompare(b.builder || ''),
      render: (value) => value || '-',
    },
    {
      title: '建築完成日',
      dataIndex: 'completion_date',
      key: 'completion_date',
      width: 100,
      sorter: (a, b) => (a.completion_date || '').localeCompare(b.completion_date || ''),
      render: (value) => value || '-',
    },
    {
      title: '戶數',
      dataIndex: 'total_units',
      key: 'total_units',
      width: 70,
      align: 'right',
      sorter: (a, b) => (Number(a.total_units) || 0) - (Number(b.total_units) || 0),
      render: (value) => value ? formatNumber(Number(value)) : '-',
    },
    {
      title: '屋齡',
      dataIndex: 'age',
      key: 'age',
      width: 70,
      align: 'right',
      sorter: (a, b) => (a.age || 0) - (b.age || 0),
      render: (value) => value !== undefined && value !== null ? `${value}年` : '-',
    },
    {
      title: '建坪',
      dataIndex: 'unit_area_range',
      key: 'unit_area_range',
      width: 90,
      sorter: (a, b) => (a.unit_area_range || '').localeCompare(b.unit_area_range || ''),
      render: (value) => value || '-',
    },
  ];

  // 展開時欄位順序：建設公司 > 社區名稱 > 建築完成日 > 戶數 > 屋齡 > 建坪 > 其他物件欄位
  const expandedColumns: ColumnsType<PropertyWithCalculated> = [
    // 先放建設公司
    communityInfoColumns[0], // 建設公司
    // 再放社區名稱
    baseColumns[0], // 社區名稱
    // 再放其他社區資料
    ...communityInfoColumns.slice(1), // 建築完成日、戶數、屋齡、建坪
    // 最後放其他物件資料
    ...baseColumns.slice(1), // 總價、總坪等等
  ];

  // 操作欄位
  const actionColumn: ColumnsType<PropertyWithCalculated>[0] = {
    title: '操作',
    key: 'action',
    fixed: 'right',
    width: 120,
    render: (_, record) => (
      <Space size="small">
        {canEdit && (
          <>
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              onClick={() => {
                // 發送編輯事件到父組件
                const event = new CustomEvent('editProperty', { detail: record });
                window.dispatchEvent(event);
              }}
            >
              編輯
            </Button>
            <Popconfirm
              title="刪除物件"
              description="確定要刪除此物件嗎？"
              onConfirm={async () => {
                try {
                  const response = await apiService.deleteProperty(record.id, currentUser?.name || '');
                  if (response.status === 'success') {
                    deleteProperty(record.id);
                    message.success('物件已刪除');
                  } else {
                    message.error(response.message || '刪除失敗');
                  }
                } catch (error: any) {
                  console.error('Delete error:', error);
                  message.error('刪除失敗');
                }
              }}
              okText="確定"
              cancelText="取消"
            >
              <Button
                type="link"
                size="small"
                danger
                icon={<DeleteOutlined />}
              >
                刪除
              </Button>
            </Popconfirm>
          </>
        )}
      </Space>
    ),
  };

  // 最終欄位（根據展開狀態和全屏模式決定）
  const columns = useMemo(() => {
    const isExpanded = expandedRowKeys.length > 0;
    const cols = isExpanded ? expandedColumns : baseColumns;
    // 只有在全屏模式且有編輯權限時才顯示操作欄
    return (isFullscreen && canEdit) ? [...cols, actionColumn] : cols;
  }, [expandedRowKeys, canEdit, isFullscreen]);

  // 社區選項
  const communityOptions = useMemo(() => {
    return communities
      .filter(c => c.community_name)
      .map(c => ({
        label: `${c.community_name}${c.builder ? ` (${c.builder})` : ''}`,
        value: c.community_name,
      }));
  }, [communities]);

  // 開啟新增表單
  const handleAddNew = () => {
    setEditingProperty(null);
    form.resetFields();
    setEditModalVisible(true);
  };

  // 開啟編輯表單
  const handleEdit = (property: PropertyWithCalculated) => {
    setEditingProperty(property);
    form.setFieldsValue({
      community_name: property.community_name,
      total_price: property.total_price,
      total_ping: property.total_ping,
      parking_ping: property.parking_ping,
      parking_price: property.parking_price,
      floor_info: property.floor_info,
      address: property.address,
      status: property.status,
      layout: property.layout,
      notes: property.notes,
    });
    setEditModalVisible(true);
  };

  // 刪除物件
  const handleDelete = async (property: PropertyWithCalculated) => {
    setLoading(true);
    try {
      const response = await apiService.deleteProperty(property.id, currentUser?.name || '');
      if (response.status === 'success') {
        deleteProperty(property.id);
        message.success('物件已刪除');
      } else {
        message.error(response.message || '刪除失敗');
      }
    } catch (error: any) {
      console.error('Delete error:', error);
      message.error('刪除失敗');
    } finally {
      setLoading(false);
    }
  };

  // 儲存編輯/新增
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      const propertyData = {
        community_name: values.community_name,
        total_price: values.total_price,
        total_ping: values.total_ping,
        parking_ping: values.parking_ping || null,
        parking_price: values.parking_price || null,
        floor_info: values.floor_info || null,
        address: values.address || null,
        status: values.status || null,
        layout: values.layout || null,
        notes: values.notes || null,
      };

      if (editingProperty) {
        const response = await apiService.updateProperty(
          editingProperty.id,
          propertyData,
          currentUser?.name || ''
        );
        if (response.status === 'success') {
          updateProperty(editingProperty.id, {
            ...propertyData,
            updated_at_source: dayjs().format('YYYY-MM-DD'),
            maintainer: currentUser?.name,
          });
          message.success('物件已更新');
        } else {
          message.error(response.message || '更新失敗');
        }
      } else {
        const response = await apiService.createProperty(
          propertyData,
          currentUser?.name || ''
        );
        if (response.status === 'success' && response.data) {
          addProperty({
            ...response.data,
            agent: currentUser?.name,
            created_at_source: dayjs().format('YYYY-MM-DD'),
          });
          message.success('物件已新增');
        } else {
          message.error(response.message || '新增失敗');
        }
      }

      setEditModalVisible(false);
      setEditingProperty(null);
      form.resetFields();
    } catch (error: any) {
      console.error('Save error:', error);
      message.error('保存失敗');
    } finally {
      setLoading(false);
    }
  };

  // 全屏模式搜尋過濾
  const displayProperties = useMemo(() => {
    if (!searchKeyword.trim()) return filteredProperties;
    const keyword = searchKeyword.toLowerCase();
    return filteredProperties.filter(p =>
      p.community_name?.toLowerCase().includes(keyword) ||
      p.address?.toLowerCase().includes(keyword) ||
      p.floor_info?.toLowerCase().includes(keyword) ||
      p.notes?.toLowerCase().includes(keyword)
    );
  }, [filteredProperties, searchKeyword]);

  // 表格內容
  const tableContent = (
    <Table
      columns={columns}
      dataSource={displayProperties}
      rowKey="id"
      scroll={{ x: isFullscreen ? 2200 : 1600, y: isFullscreen ? 'calc(100vh - 280px)' : 400 }}
      pagination={{
        defaultPageSize: isFullscreen ? 20 : 10,
        showSizeChanger: true,
        showQuickJumper: true,
        showTotal: (total) => `共 ${total} 筆`,
        pageSizeOptions: ['10', '15', '20', '50', '100'],
      }}
      size="small"
      bordered
      rowClassName={(_, index) => index % 2 === 0 ? 'even-row' : 'odd-row'}
      virtual={displayProperties.length > 100}
    />
  );

  // 編輯/新增表單 Modal
  const editFormModal = (
    <Modal
      title={editingProperty ? '編輯物件' : '新增物件'}
      open={editModalVisible}
      onOk={handleSave}
      onCancel={() => {
        setEditModalVisible(false);
        setEditingProperty(null);
        form.resetFields();
      }}
      confirmLoading={loading}
      okText="儲存"
      cancelText="取消"
      width={800}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item
          label="社區名稱"
          name="community_name"
          rules={[{ required: true, message: '請選擇社區' }]}
        >
          <Select
            placeholder="選擇社區"
            showSearch
            optionFilterProp="label"
            options={communityOptions}
            disabled={!!editingProperty}
          />
        </Form.Item>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item label="總價（萬元）" name="total_price" rules={[{ required: true, message: '必填' }]}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item label="總坪數（坪）" name="total_ping" rules={[{ required: true, message: '必填' }]}>
              <InputNumber style={{ width: '100%' }} min={0} precision={2} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item label="車位坪數" name="parking_ping">
              <InputNumber style={{ width: '100%' }} min={0} precision={2} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item label="車位價格（萬元）" name="parking_price">
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item label="樓層資訊" name="floor_info">
              <Input placeholder="如：3F/15F" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item label="格局" name="layout">
              <Input placeholder="如：3房2廳2衛" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item label="委託狀態" name="status">
              <Select
                placeholder="選擇狀態"
                allowClear
                options={[
                  { label: '委託中', value: '委託中' },
                  { label: '已成交', value: '已成交' },
                  { label: '已下架', value: '已下架' },
                  { label: '待確認', value: '待確認' },
                ]}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="現址（戶籍地）" name="address">
              <Input placeholder="完整地址" />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item label="備註" name="notes">
          <TextArea rows={2} placeholder="其他說明" />
        </Form.Item>
      </Form>
    </Modal>
  );

  // 縮小狀態的卡片
  if (!isFullscreen) {
    return (
      <>
        <Card
          className="custom-card"
          title={
            <Space>
              <span>房屋物件清單</span>
              <Tag color="blue">{filteredProperties.length} 筆物件</Tag>
            </Space>
          }
          extra={
            <Space>
              <Button
                icon={expandedRowKeys.length > 0 ? <CompressOutlined /> : <ExpandOutlined />}
                onClick={toggleExpandAll}
                size="small"
              >
                {expandedRowKeys.length > 0 ? '收合社區資料' : '展開社區資料'}
              </Button>
              <Tooltip title="放大查看完整資料與編輯功能">
                <Button
                  type="primary"
                  icon={<FullscreenOutlined />}
                  onClick={() => setIsFullscreen(true)}
                >
                  放大
                </Button>
              </Tooltip>
            </Space>
          }
          style={{ cursor: 'pointer' }}
          styles={{ body: { padding: '8px 12px' } }}
        >
          {tableContent}
        </Card>
        {editFormModal}
      </>
    );
  }

  // 全屏模式
  return (
    <>
      <Modal
        title={null}
        open={isFullscreen}
        onCancel={() => setIsFullscreen(false)}
        width="95vw"
        style={{ top: 20 }}
        styles={{ body: { padding: '16px', maxHeight: 'calc(100vh - 100px)', overflow: 'auto' } }}
        footer={null}
        closable={false}
        maskClosable={true}
      >
        {/* 標題列 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Space size="large">
            <span style={{ fontSize: 18, fontWeight: 600 }}>房屋物件清單</span>
            <Tag color="blue" style={{ fontSize: 14 }}>{displayProperties.length} 筆物件</Tag>
          </Space>
          <Space>
            {canEdit && (
              <Button type="primary" icon={<PlusOutlined />} onClick={handleAddNew}>
                新增物件
              </Button>
            )}
            <Button
              icon={expandedRowKeys.length > 0 ? <CompressOutlined /> : <ExpandOutlined />}
              onClick={toggleExpandAll}
            >
              {expandedRowKeys.length > 0 ? '收合社區資料' : '展開社區資料'}
            </Button>
            <Button
              icon={<FullscreenExitOutlined />}
              onClick={() => setIsFullscreen(false)}
            >
              縮小
            </Button>
          </Space>
        </div>

        {/* 搜尋列 */}
        <div style={{ marginBottom: 12 }}>
          <Input
            placeholder="快速搜尋...（社區、地址、樓層、備註）"
            prefix={<SearchOutlined />}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            suffix={searchKeyword && <CloseOutlined onClick={() => setSearchKeyword('')} style={{ cursor: 'pointer' }} />}
            style={{ width: 400 }}
            allowClear
          />
        </div>

        <Divider style={{ margin: '12px 0' }} />

        {tableContent}
      </Modal>
      {editFormModal}
    </>
  );
}