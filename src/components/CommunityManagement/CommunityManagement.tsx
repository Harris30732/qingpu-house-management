import { useState, useMemo } from 'react';
import { Modal, Table, Button, Space, Form, Input, message, Popconfirm, Row, Col } from 'antd';
import { EditOutlined, DeleteOutlined, PlusOutlined, HomeOutlined, SearchOutlined, CloseOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import useAppStore from '@/stores/useAppStore';
import apiService from '@/services/api';
import { Community } from '@/types';
import dayjs from 'dayjs';

interface CommunityManagementProps {
  visible: boolean;
  onClose: () => void;
}

export default function CommunityManagement({ visible, onClose }: CommunityManagementProps) {
  const { communities, currentUser, addCommunity, updateCommunity, deleteCommunity } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingCommunity, setEditingCommunity] = useState<Community | null>(null);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [form] = Form.useForm();

  // 搜尋過濾
  const filteredCommunities = useMemo(() => {
    if (!searchKeyword.trim()) return communities;
    const keyword = searchKeyword.toLowerCase();
    return communities.filter(c =>
      c.community_name?.toLowerCase().includes(keyword) ||
      c.builder?.toLowerCase().includes(keyword) ||
      c.completion_date?.toLowerCase().includes(keyword) ||
      c.unit_area_range?.toLowerCase().includes(keyword)
    );
  }, [communities, searchKeyword]);

  // 開啟新增視窗
  const handleAdd = () => {
    setEditingCommunity(null);
    form.resetFields();
    setEditModalVisible(true);
  };

  // 開啟編輯視窗
  const handleEdit = (community: Community) => {
    setEditingCommunity(community);
    form.setFieldsValue({
      community_name: community.community_name,
      builder: community.builder,
      completion_date: community.completion_date || '',
      total_units: community.total_units,
      unit_area_range: community.unit_area_range,
    });
    setEditModalVisible(true);
  };

  // 儲存（新增或編輯）
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      const communityData = {
        community_name: values.community_name,
        builder: values.builder || null,
        completion_date: values.completion_date || null,
        total_units: values.total_units || null,
        unit_area_range: values.unit_area_range || null,
      };

      if (editingCommunity) {
        // 更新社區
        const response = await apiService.updateCommunity(
          editingCommunity.id,
          communityData,
          currentUser?.name || ''
        );

        if (response.status === 'success') {
          updateCommunity(editingCommunity.id, {
            ...communityData,
            updated_at_source: dayjs().format('YYYY-MM-DD'),
            maintainer: currentUser?.name,
          });
          message.success('社區資料已更新');
        }
      } else {
        // 新增社區
        const response = await apiService.createCommunity(
          communityData,
          currentUser?.name || ''
        );

        if (response.status === 'success' && response.data) {
          addCommunity({
            ...response.data,
            agent: currentUser?.name,
            created_at_source: dayjs().format('YYYY-MM-DD'),
          });
          message.success('社區已新增');
        }
      }

      setEditModalVisible(false);
      setEditingCommunity(null);
      form.resetFields();
    } catch (error: any) {
      if (error.errorFields) {
        message.error('請填寫必填欄位');
      } else {
        message.error(editingCommunity ? '更新失敗' : '新增失敗');
      }
    } finally {
      setLoading(false);
    }
  };

  // 刪除社區
  const handleDelete = async (community: Community) => {
    setLoading(true);
    try {
      await apiService.deleteCommunity(community.id, currentUser?.name || '');
      deleteCommunity(community.id);
      message.success('社區已刪除');
    } catch (error) {
      message.error('刪除失敗');
    } finally {
      setLoading(false);
    }
  };

  const columns: ColumnsType<Community> = [
    {
      title: '社區名稱',
      dataIndex: 'community_name',
      key: 'community_name',
      width: 200,
      fixed: 'left',
      sorter: (a, b) => (a.community_name || '').localeCompare(b.community_name || ''),
      render: (value) => (
        <Space>
          <HomeOutlined />
          {value}
        </Space>
      ),
    },
    {
      title: '建設公司',
      dataIndex: 'builder',
      key: 'builder',
      width: 150,
      render: (value) => value || '-',
    },
    {
      title: '建築完成日',
      dataIndex: 'completion_date',
      key: 'completion_date',
      width: 120,
      render: (value) => value || '-',
      sorter: (a, b) => (a.completion_date || '').localeCompare(b.completion_date || ''),
    },
    {
      title: '屋齡',
      dataIndex: 'age',
      key: 'age',
      width: 100,
      render: (value) => value !== undefined && value !== null ? `${value} 年` : '-',
      sorter: (a, b) => (a.age || 0) - (b.age || 0),
    },
    {
      title: '總戶數',
      dataIndex: 'total_units',
      key: 'total_units',
      width: 100,
      align: 'right',
      render: (value) => value || '-',
    },
    {
      title: '建坪範圍',
      dataIndex: 'unit_area_range',
      key: 'unit_area_range',
      width: 150,
      render: (value) => value || '-',
    },
    {
      title: '新建人員',
      dataIndex: 'agent',
      key: 'agent',
      width: 150,
      render: (value) => value || '-',
    },
    {
      title: '新建日期',
      dataIndex: 'created_at_source',
      key: 'created_at_source',
      width: 120,
      render: (value) => value ? dayjs(value).format('YYYY/MM/DD') : '-',
    },
    {
      title: '更動人員',
      dataIndex: 'maintainer',
      key: 'maintainer',
      width: 150,
      render: (value) => value || '-',
    },
    {
      title: '更新日期',
      dataIndex: 'updated_at_source',
      key: 'updated_at_source',
      width: 120,
      render: (value) => value ? dayjs(value).format('YYYY/MM/DD') : '-',
    },
    {
      title: '操作',
      key: 'action',
      fixed: 'right',
      width: 150,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            編輯
          </Button>
          <Popconfirm
            title="確定要刪除此社區嗎？"
            description="刪除後相關物件將失去社區資訊"
            onConfirm={() => handleDelete(record)}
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
        </Space>
      ),
    },
  ];

  return (
    <>
      <Modal
        title="社區資料管理"
        open={visible}
        onCancel={onClose}
        width={1400}
        footer={[
          <Button key="add" type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增社區
          </Button>,
          <Button key="close" onClick={onClose}>
            關閉
          </Button>,
        ]}
      >
        {/* 搜尋列 */}
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={12}>
            <Input
              placeholder="搜尋社區...\uff08社區名稱、建設公司、完工日、建坪\uff09"
              prefix={<SearchOutlined />}
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              suffix={searchKeyword && <CloseOutlined onClick={() => setSearchKeyword('')} style={{ cursor: 'pointer' }} />}
              allowClear
            />
          </Col>
          <Col span={12} style={{ textAlign: 'right' }}>
            <span style={{ color: '#666' }}>筆數：{filteredCommunities.length} / {communities.length}</span>
          </Col>
        </Row>
        <Table
          columns={columns}
          dataSource={filteredCommunities}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1200 }}
          pagination={{
            defaultPageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 個社區`,
          }}
          size="small"
        />
      </Modal>

      {/* 新增/編輯社區視窗 */}
      <Modal
        title={editingCommunity ? '編輯社區' : '新增社區'}
        open={editModalVisible}
        onOk={handleSave}
        onCancel={() => {
          setEditModalVisible(false);
          setEditingCommunity(null);
          form.resetFields();
        }}
        confirmLoading={loading}
        okText="儲存"
        cancelText="取消"
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          style={{ marginTop: 20 }}
        >
          <Form.Item
            label="社區名稱"
            name="community_name"
            rules={[{ required: true, message: '請輸入社區名稱' }]}
          >
            <Input placeholder="請輸入社區名稱" />
          </Form.Item>

          <Form.Item
            label="建設公司"
            name="builder"
          >
            <Input placeholder="請輸入建設公司（選填）" />
          </Form.Item>

          <Form.Item
            label="建築完成日"
            name="completion_date"
          >
            <Input placeholder="請輸入建築完成日\uff08例：104Q3 或 2015-09-01\uff09" />
          </Form.Item>

          <Form.Item
            label="總戶數"
            name="total_units"
          >
            <Input placeholder="請輸入總戶數（選填）" />
          </Form.Item>

          <Form.Item
            label="建坪範圍"
            name="unit_area_range"
          >
            <Input placeholder="例如：30-50坪（選填）" />
          </Form.Item>

          <div style={{ 
            padding: 12, 
            background: '#f0f5ff', 
            border: '1px solid #adc6ff',
            borderRadius: 4,
            marginTop: 16,
            fontSize: 13,
            color: '#595959'
          }}>
            <div>💡 <strong>填寫提示：</strong></div>
            <div style={{ marginTop: 8 }}>
              • <strong>社區名稱</strong>為必填欄位<br />
              • 新增社區後，可在物件管理中選擇此社區<br />
              • 建議完整填寫社區資訊，有助於物件資料統計
            </div>
          </div>
        </Form>
      </Modal>
    </>
  );
}