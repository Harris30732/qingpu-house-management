import { useState, useEffect } from 'react';
import { Modal, Table, Button, Space, Tag, Form, Input, Select, Switch, message } from 'antd';
import { EditOutlined, UserOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import useAppStore from '@/stores/useAppStore';
import apiService from '@/services/api';
import { User } from '@/types';
import dayjs from 'dayjs';

interface UserManagementProps {
  visible: boolean;
  onClose: () => void;
}

export default function UserManagement({ visible, onClose }: UserManagementProps) {
  const { users, currentUser, updateUser } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();

  // 載入完整使用者資料 (從 store 取得，已由 all-data API 載入)
  useEffect(() => {
    if (visible) {
      // 資料已由 loadAllData 載入，不需額外呼叫 API
    }
  }, [visible]);

  // 開啟編輯視窗
  const handleEdit = (user: User) => {
    setEditingUser(user);
    form.setFieldsValue({
      name: user.name || '',
      email: user.email || '',
      role: user.role,
      is_active: user.is_active,
      title: user.title,
    });
    setEditModalVisible(true);
  };

  // 儲存編輯
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      
      if (!editingUser) return;

      setLoading(true);

      // 準備更新資料 - 欄位對應：name=顯示名稱, email=帳號
      const updateData: any = {
        name: values.name || editingUser.name,
        email: values.email || editingUser.email,
        title: values.title || '',
        role: values.role || editingUser.role,
        is_active: values.is_active !== undefined ? values.is_active : editingUser.is_active,
      };

      console.log('Update user request:', {
        user_id: editingUser.id,
        user: currentUser?.name || 'system',
        data: updateData,
      });

      // 呼叫 API 更新
      const response = await apiService.updateUser(
        editingUser.id,
        updateData,
        currentUser?.name || 'system'
      );

      console.log('Update user response:', response);

      if (response.status === 'success') {
        // 更新本地狀態
        updateUser(editingUser.id, {
          ...editingUser,
          name: updateData.name,
          email: updateData.email,
          title: updateData.title,
          role: updateData.role,
          is_active: updateData.is_active,
          updated_at_source: dayjs().format('YYYY-MM-DD'),
        });

        message.success('使用者資料已更新');
        setEditModalVisible(false);
        setEditingUser(null);
        form.resetFields();
      } else {
        message.error(response.message || '更新失敗');
      }
    } catch (error: any) {
      console.error('Update user error:', error);
      if (error.errorFields) {
        message.error('請填寫必填欄位');
      } else {
        message.error('更新失敗：' + (error.response?.data?.message || error.message || '請稍後再試'));
      }
    } finally {
      setLoading(false);
    }
  };

  // 角色標籤顏色
  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'red';
      case 'manager':
        return 'orange';
      default:
        return 'green';
    }
  };

  // 角色標籤文字
  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin':
        return '系統管理員';
      case 'manager':
        return '管理者';
      default:
        return '一般使用者';
    }
  };

  const columns: ColumnsType<User> = [
    {
      title: '名稱',
      dataIndex: 'name',
      key: 'name',
      width: 150,
      render: (value) => (
        <Space>
          <UserOutlined />
          {value || '-'}
        </Space>
      ),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      width: 200,
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 120,
      render: (role) => (
        <Tag color={getRoleColor(role)}>
          {getRoleLabel(role)}
        </Tag>
      ),
      filters: [
        { text: '系統管理員', value: 'admin' },
        { text: '管理者', value: 'manager' },
        { text: '一般使用者', value: 'user' },
      ],
      onFilter: (value, record) => record.role === value,
    },
    {
      title: '職稱',
      dataIndex: 'title',
      key: 'title',
      width: 120,
      render: (value) => value || '-',
    },
    {
      title: '啟用狀態',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 100,
      align: 'center',
      render: (value) => (
        <Tag color={value ? 'success' : 'default'}>
          {value ? '啟用' : '停用'}
        </Tag>
      ),
      filters: [
        { text: '啟用', value: true },
        { text: '停用', value: false },
      ],
      onFilter: (value, record) => record.is_active === value,
    },
    {
      title: '最後登入',
      dataIndex: 'last_login',
      key: 'last_login',
      width: 150,
      render: (value) => value ? dayjs(value).format('YYYY/MM/DD HH:mm') : '-',
    },
    {
      title: '建立日期',
      dataIndex: 'created_at_source',
      key: 'created_at_source',
      width: 120,
      render: (value) => value ? dayjs(value).format('YYYY/MM/DD') : '-',
    },
    {
      title: '操作',
      key: 'action',
      fixed: 'right',
      width: 100,
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<EditOutlined />}
          onClick={() => handleEdit(record)}
        >
          編輯
        </Button>
      ),
    },
  ];

  return (
    <>
      <Modal
        title="使用者管理"
        open={visible}
        onCancel={onClose}
        width={1200}
        footer={[
          <Button key="close" onClick={onClose}>
            關閉
          </Button>,
        ]}
      >
        <Table
          columns={columns}
          dataSource={users}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1000 }}
          pagination={{
            defaultPageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 位使用者`,
          }}
          size="small"
        />
      </Modal>

      {/* 編輯使用者視窗 */}
      <Modal
        title={`編輯使用者 - ${editingUser?.email}`}
        open={editModalVisible}
        onOk={handleSave}
        onCancel={() => {
          setEditModalVisible(false);
          setEditingUser(null);
          form.resetFields();
        }}
        confirmLoading={loading}
        okText="儲存"
        cancelText="取消"
      >
        <Form
          form={form}
          layout="vertical"
          style={{ marginTop: 20 }}
        >
          <Form.Item
            label="名稱"
            name="name"
            rules={[{ required: true, message: '請輸入名稱' }]}
          >
            <Input placeholder="請輸入名稱" />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[{ required: true, message: '請輸入 Email' }, { type: 'email', message: '請輸入有效的 Email' }]}
          >
            <Input placeholder="請輸入 Email" disabled />
          </Form.Item>

          <Form.Item
            label="職稱"
            name="title"
          >
            <Input placeholder="請輸入職稱（選填）" />
          </Form.Item>

          <Form.Item
            label="角色"
            name="role"
            rules={[{ required: true, message: '請選擇角色' }]}
          >
            <Select
              disabled={editingUser?.id === currentUser?.id}
              options={[
                { label: '一般使用者', value: 'user' },
                { label: '管理者', value: 'manager' },
                { label: '系統管理員', value: 'admin' },
              ]}
            />
          </Form.Item>

          <Form.Item
            label="啟用狀態"
            name="is_active"
            valuePropName="checked"
          >
            <Switch 
              checkedChildren="啟用" 
              unCheckedChildren="停用"
              disabled={editingUser?.id === currentUser?.id}
            />
          </Form.Item>

          {editingUser?.id === currentUser?.id && (
            <div style={{ 
              padding: 12, 
              background: '#fff7e6', 
              border: '1px solid #ffd591',
              borderRadius: 4,
              marginTop: 16 
            }}>
              ⚠️ 無法修改自己的角色和啟用狀態
            </div>
          )}
        </Form>
      </Modal>
    </>
  );
}