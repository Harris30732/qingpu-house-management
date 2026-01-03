import { useState, useMemo } from 'react';
import { Modal, Form, Input, InputNumber, Select, message, Button, Space, Empty, Card, Row, Col, Divider, Popconfirm, Tag } from 'antd';
import { EditOutlined, DeleteOutlined, SearchOutlined, CloseOutlined } from '@ant-design/icons';
import useAppStore from '@/stores/useAppStore';
import apiService from '@/services/api';
import { Property } from '@/types';
import dayjs from 'dayjs';

const { TextArea } = Input;

interface PropertyManagementProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * 新的物件管理組件 - 直接編輯主頁物件清單
 * 功能：搜尋 + 篩選 + 編輯 + 新增 + 刪除
 */
export default function PropertyManagement({ visible, onClose }: PropertyManagementProps) {
  const { properties, communities, currentUser, updateProperty, deleteProperty, addProperty } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedCommunityFilter, setSelectedCommunityFilter] = useState<string | null>(null);
  const [form] = Form.useForm();
  const [showForm, setShowForm] = useState(false);

  // 搜尋和篩選邏輯
  const filteredProperties = useMemo(() => {
    let result = properties;

    // 按社區篩選
    if (selectedCommunityFilter) {
      result = result.filter(p => p.community_name === selectedCommunityFilter);
    }

    // 按關鍵字搜尋
    if (searchKeyword.trim()) {
      const keyword = searchKeyword.toLowerCase();
      result = result.filter(p =>
        p.community_name?.toLowerCase().includes(keyword) ||
        p.address?.toLowerCase().includes(keyword) ||
        p.floor_info?.toLowerCase().includes(keyword) ||
        p.layout?.toLowerCase().includes(keyword) ||
        p.notes?.toLowerCase().includes(keyword) ||
        p.total_price?.toString().includes(keyword) ||
        p.total_ping?.toString().includes(keyword)
      );
    }

    return result;
  }, [properties, searchKeyword, selectedCommunityFilter]);

  // 社區選項 - 過濾掉空值
  const communityOptions = useMemo(() => {
    return communities
      .filter(c => c.community_name) // 過濾掉沒有名稱的社區
      .map(c => ({
        label: `${c.community_name}${c.builder ? ` (${c.builder})` : ''}`,
        value: c.community_name,
      }));
  }, [communities]);

  // 開啟新增表單
  const handleAddNew = () => {
    setEditingProperty(null);
    form.resetFields();
    setShowForm(true);
  };

  // 開啟編輯表單
  const handleEdit = (property: Property) => {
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
    setShowForm(true);
  };

  // 刪除物件
  const handleDelete = async (property: Property) => {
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
      message.error('刪除失敗：' + (error.message || ''));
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
        // 編輯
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
        // 新增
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

      setShowForm(false);
      setEditingProperty(null);
      form.resetFields();
    } catch (error: any) {
      console.error('Save error:', error);
      message.error('保存失敗：' + (error.message || ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="房屋物件資料管理"
      open={visible}
      onCancel={onClose}
      width={1200}
      styles={{ body: { padding: '20px' } }}
      footer={null}
    >
      {!showForm ? (
        <div>
          {/* 搜尋和篩選 */}
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col xs={24} sm={12}>
              <Input
                placeholder="搜尋物件...（社區、地址、樓層、格局、備註、價格、坪數）"
                prefix={<SearchOutlined />}
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                suffix={searchKeyword && <CloseOutlined onClick={() => setSearchKeyword('')} style={{ cursor: 'pointer' }} />}
                allowClear
              />
            </Col>
            <Col xs={24} sm={8}>
              <Select
                placeholder="按社區篩選"
                allowClear
                style={{ width: '100%' }}
                value={selectedCommunityFilter}
                onChange={setSelectedCommunityFilter}
                options={communityOptions}
                showSearch
                optionFilterProp="label"
              />
            </Col>
            <Col xs={24} sm={4}>
              <Button type="primary" block onClick={handleAddNew}>
                + 新增物件
              </Button>
            </Col>
          </Row>

          {/* 物件列表 */}
          {filteredProperties.length === 0 ? (
            <Empty description={searchKeyword || selectedCommunityFilter ? '找不到符合的物件' : '暫無物件'} />
          ) : (
            <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
              {filteredProperties.map((property) => (
                <Card
                  key={property.id}
                  style={{ marginBottom: 12 }}
                  hoverable
                >
                  <Row gutter={16} align="middle">
                    <Col xs={24} sm={6}>
                      <div style={{ fontWeight: 600, color: '#1890ff', marginBottom: 4 }}>
                        {property.community_name}
                      </div>
                      <div style={{ fontSize: 12, color: '#999' }}>
                        {property.total_price?.toLocaleString()}萬 | {property.total_ping?.toFixed(2)}坪
                      </div>
                      <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                        {property.status && <Tag color="blue">{property.status}</Tag>}
                      </div>
                    </Col>
                    <Col xs={24} sm={10}>
                      <div style={{ fontSize: 13, color: '#333', marginBottom: 4 }}>
                        📍 {property.address ? property.address.substring(0, 40) : '-'}
                      </div>
                      <div style={{ fontSize: 12, color: '#666' }}>
                        {property.floor_info && `樓層: ${property.floor_info}`}
                        {property.layout && ` | 格局: ${property.layout}`}
                      </div>
                      {property.notes && (
                        <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
                          備註: {property.notes.substring(0, 30)}...
                        </div>
                      )}
                    </Col>
                    <Col xs={24} sm={8} style={{ textAlign: 'right' }}>
                      <Space size="small">
                        <Button
                          type="primary"
                          size="small"
                          icon={<EditOutlined />}
                          onClick={() => handleEdit(property)}
                        >
                          編輯
                        </Button>
                        <Popconfirm
                          title="刪除物件"
                          description="確定要刪除此物件嗎？"
                          onConfirm={() => handleDelete(property)}
                          okText="確定"
                          cancelText="取消"
                        >
                          <Button
                            danger
                            size="small"
                            icon={<DeleteOutlined />}
                            loading={loading}
                          >
                            刪除
                          </Button>
                        </Popconfirm>
                      </Space>
                    </Col>
                  </Row>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div>
          {/* 編輯/新增表單 */}
          <div style={{ marginBottom: 16 }}>
            <Button onClick={() => { setShowForm(false); setEditingProperty(null); form.resetFields(); }}>
              ← 返回列表
            </Button>
            <span style={{ marginLeft: 16, fontWeight: 600, fontSize: 16 }}>
              {editingProperty ? '編輯物件' : '新增物件'}
            </span>
          </div>

          <Form
            form={form}
            layout="vertical"
          >
            {/* 社區選擇 */}
            <div style={{
              padding: 16,
              background: '#e6f7ff',
              border: '1px solid #91d5ff',
              borderRadius: 4,
              marginBottom: 16
            }}>
              <Form.Item
                label={<span style={{ fontWeight: 600 }}>📍 社區名稱</span>}
                name="community_name"
                rules={[{ required: true, message: '請選擇社區' }]}
                style={{ marginBottom: 0 }}
              >
                <Select
                  placeholder="選擇社區"
                  showSearch
                  optionFilterProp="label"
                  options={communityOptions}
                  disabled={!!editingProperty}
                />
              </Form.Item>
            </div>

            <Divider style={{ margin: '16px 0' }} />

            {/* 物件資訊 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
              <Form.Item
                label="總價（萬元）*"
                name="total_price"
                rules={[{ required: true, message: '請輸入總價' }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>

              <Form.Item
                label="總坪數（坪）*"
                name="total_ping"
                rules={[{ required: true, message: '請輸入總坪數' }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} precision={2} />
              </Form.Item>

              <Form.Item
                label="車位坪數（坪）"
                name="parking_ping"
              >
                <InputNumber style={{ width: '100%' }} min={0} precision={2} />
              </Form.Item>

              <Form.Item
                label="車位價格（萬元）"
                name="parking_price"
              >
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>

              <Form.Item
                label="樓層資訊"
                name="floor_info"
              >
                <Input placeholder="如：3F/15F" />
              </Form.Item>

              <Form.Item
                label="格局"
                name="layout"
              >
                <Input placeholder="如：3房2廳2衛" />
              </Form.Item>

              <Form.Item
                label="委託狀態"
                name="status"
              >
                <Select
                  placeholder="選擇狀態"
                  options={[
                    { label: '委託中', value: '委託中' },
                    { label: '已成交', value: '已成交' },
                    { label: '已下架', value: '已下架' },
                    { label: '待確認', value: '待確認' },
                  ]}
                />
              </Form.Item>
            </div>

            <Form.Item
              label="現址（戶籍地）"
              name="address"
            >
              <Input placeholder="完整地址" />
            </Form.Item>

            <Form.Item
              label="備註"
              name="notes"
            >
              <TextArea rows={3} placeholder="其他說明" />
            </Form.Item>

            {/* 按鈕 */}
            <Form.Item>
              <Space>
                <Button type="primary" onClick={handleSave} loading={loading}>
                  💾 儲存
                </Button>
                <Button onClick={() => { setShowForm(false); setEditingProperty(null); form.resetFields(); }}>
                  取消
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </div>
      )}
    </Modal>
  );
}
