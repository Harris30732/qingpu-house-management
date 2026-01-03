import { useState, useEffect, useCallback } from 'react';
import {
  Layout,
  Menu,
  Avatar,
  Dropdown,
  Badge,
  Button,
  message,
  Space,
  Drawer,
  Grid,
  Row,
  Col,
  FloatButton,
  Card,
  Tooltip,
} from 'antd';
import {
  UserOutlined,
  HomeOutlined,
  ShopOutlined,
  LogoutOutlined,
  ReloadOutlined,
  MenuOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import useAppStore from '@/stores/useAppStore';
import { logout } from '@/utils/auth';
import { normalizeRole } from '@/types';
import UserManagement from '../UserManagement/UserManagement';
import CommunityManagement from '../CommunityManagement/CommunityManagement';
import PropertyManagement from '../PropertyManagement/PropertyManagement';
import StatisticsChart from '../Charts/StatisticsChart';
import PropertyFilters from '../Filters/PropertyFilters';
import PropertyTable from '../PropertyList/PropertyTable';

const { Header, Content } = Layout;
const { useBreakpoint } = Grid;

export default function MainLayout() {
  const { currentUser, dataLoaded, refreshData, silentRefreshData, loadAllData } = useAppStore();
  const [userModalVisible, setUserModalVisible] = useState(false);
  const [communityModalVisible, setCommunityModalVisible] = useState(false);
  const [propertyModalVisible, setPropertyModalVisible] = useState(false);

  // 標準化角色（處理大小寫）
  const userRole = normalizeRole(currentUser?.role);
  const [refreshing, setRefreshing] = useState(false);
  const [mobileMenuVisible, setMobileMenuVisible] = useState(false);
  const screens = useBreakpoint();
  const isMobile = !screens.md; // md 以下視為手機/小平台

  // 初次載入資料
  useEffect(() => {
    if (!dataLoaded) {
      loadAllData();
    }
  }, []);

  // 自動刷新機制（已暫時關閉）
  // useEffect(() => {
  //   // 立即執行一次靜默同步
  //   if (dataLoaded) {
  //     silentRefreshData();
  //   }

  //   const interval = setInterval(() => {
  //     if (dataLoaded) {
  //       silentRefreshData();
  //     }
  //   }, 30000); // 30秒

  //   return () => clearInterval(interval);
  // }, [dataLoaded, silentRefreshData]);

  const handleLogout = useCallback(() => {
    message.success('已登出');
    logout();
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
    message.success('資料已更新');
  }, [refreshData]);

  // 使用者下拉選單
  const userMenuItems: MenuProps['items'] = [
    ...(userRole === 'admin'
      ? [
          {
            key: 'user-management',
            icon: <UserOutlined />,
            label: '使用者管理',
            onClick: () => {
              setUserModalVisible(true);
              setMobileMenuVisible(false);
            },
          },
        ]
      : []),
    ...(userRole === 'manager' || userRole === 'admin'
      ? [
          {
            key: 'community-management',
            icon: <HomeOutlined />,
            label: '社區資料管理',
            onClick: () => {
              setCommunityModalVisible(true);
              setMobileMenuVisible(false);
            },
          },
          {
            key: 'property-management',
            icon: <ShopOutlined />,
            label: '房屋物件資料管理',
            onClick: () => {
              setPropertyModalVisible(true);
              setMobileMenuVisible(false);
            },
          },
        ]
      : []),
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '登出',
      onClick: handleLogout,
      danger: true,
    },
  ];

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return '#ff4d4f';
      case 'manager':
        return '#faad14';
      default:
        return '#52c41a';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin':
        return 'Admin';
      case 'manager':
        return 'Manager';
      default:
        return 'User';
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* Header */}
      <Header
        style={{
          background: 'linear-gradient(135deg, #4A90E2 0%, #357ABD 100%)',
          padding: isMobile ? '8px 12px' : '12px 24px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
          position: 'sticky',
          top: 0,
          zIndex: 999,
          height: 'auto',
          lineHeight: 'normal',
        }}
      >
        <Row align="middle" justify="space-between" style={{ flexWrap: 'nowrap' }}>
          <Col>
            <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 12 : 20 }}>
              <div
                className="header-logo"
                style={{
                  width: isMobile ? 36 : 48,
                  height: isMobile ? 36 : 48,
                  background: 'white',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: isMobile ? 18 : 22,
                  color: '#4A90E2',
                  fontWeight: 'bold',
                }}
              >
                青
              </div>
              <div style={{ color: 'white', lineHeight: 1 }}>
                <div
                  className="header-title"
                  style={{ fontSize: isMobile ? 15 : 20, fontWeight: 600, maxWidth: isMobile ? 180 : 'none' }}
                >
                  {isMobile ? '青埔房屋管理' : '青埔地區房屋銷售資料管理系統'}
                </div>
                {!isMobile && (
                  <div style={{ fontSize: 12, opacity: 0.85 }}>內部管理系統</div>
                )}
              </div>
            </div>
          </Col>

          <Col>
            <Space size={isMobile ? 'small' : 'middle'}>
              {/* 重新整理（桌面顯示） */}
              {!isMobile && (
                <Tooltip title="重新整理資料">
                  <Button
                    aria-label="refresh"
                    type="text"
                    icon={<ReloadOutlined spin={refreshing} />}
                    onClick={handleRefresh}
                    style={{ color: 'white' }}
                  />
                </Tooltip>
              )}

              {/* 快速新增按鈕已移至房屋物件表的放大模式中 */}

              {/* 手機選單按鈕 */}
              {isMobile && (
                <Button
                  type="text"
                  aria-label="open menu"
                  icon={<MenuOutlined />}
                  onClick={() => setMobileMenuVisible(true)}
                  style={{ color: 'white', fontSize: 20 }}
                />
              )}

              {/* 使用者選單（桌面） */}
              {!isMobile && (
                <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" arrow>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      padding: '6px 12px',
                      borderRadius: 20,
                      background: 'rgba(255,255,255,0.12)',
                    }}
                  >
                    <Badge dot={!dataLoaded} offset={[6, 6]}>
                      <Avatar
                        style={{ backgroundColor: getRoleColor(userRole) }}
                        size={isMobile ? 'default' : 'large'}
                      >
                        {currentUser?.name?.charAt(0) || 'U'}
                      </Avatar>
                    </Badge>
                    <div style={{ color: 'white' }} className="hide-mobile">
                      <div style={{ fontSize: 14, fontWeight: 500 }}>
                        {currentUser?.name}
                      </div>
                      <div style={{ fontSize: 12, opacity: 0.9 }}>{getRoleLabel(userRole)}</div>
                    </div>
                  </div>
                </Dropdown>
              )}

              {/* 使用者頭像（手機） */}
              {isMobile && (
                <Badge dot={!dataLoaded} offset={[6, 6]}>
                  <Avatar
                    style={{ backgroundColor: getRoleColor(userRole) }}
                    size="default"
                  >
                    {currentUser?.name?.charAt(0) || 'U'}
                  </Avatar>
                </Badge>
              )}
            </Space>
          </Col>
        </Row>
      </Header>

      {/* 手機側欄選單 */}
      <Drawer
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar style={{ backgroundColor: getRoleColor(userRole) }} size="large">
              {currentUser?.name?.charAt(0) || 'U'}
            </Avatar>
            <div>
              <div style={{ fontWeight: 600 }}>{currentUser?.name}</div>
              <div style={{ fontSize: 12, color: '#999' }}>{getRoleLabel(userRole)}</div>
            </div>
          </div>
        }
        placement="right"
        onClose={() => setMobileMenuVisible(false)}
        open={mobileMenuVisible}
        width={320}
      >
        <Card size="small" className="custom-card" style={{ marginBottom: 12 }}>
          <Space direction="vertical" style={{ width: '100%' }}>
            <Button block icon={<ReloadOutlined />} onClick={handleRefresh} aria-label="mobile-refresh">
              重新整理
            </Button>
            {(userRole === 'manager' || userRole === 'admin') && (
              <Button block icon={<PlusOutlined />} onClick={() => { setPropertyModalVisible(true); setMobileMenuVisible(false); }}>
                新增物件
              </Button>
            )}
          </Space>
        </Card>

        <Menu mode="inline" items={[
          ...(userRole === 'admin' ? [{ key: 'user', icon: <UserOutlined />, label: '使用者管理', onClick: () => { setUserModalVisible(true); setMobileMenuVisible(false); } }] : []),
          ...(userRole === 'manager' || userRole === 'admin' ? [
            { key: 'community', icon: <HomeOutlined />, label: '社區資料管理', onClick: () => { setCommunityModalVisible(true); setMobileMenuVisible(false); } },
            { key: 'property', icon: <ShopOutlined />, label: '房屋物件資料管理', onClick: () => { setPropertyModalVisible(true); setMobileMenuVisible(false); } },
          ] : []),
          { type: 'divider' },
          { key: 'logout', icon: <LogoutOutlined />, label: '登出', onClick: handleLogout },
        ]} />
      </Drawer>

      {/* Content */}
      <Content style={{ padding: isMobile ? '12px' : '24px', background: '#f5f8fa' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} lg={8}>
              <Card title="統計摘要" className="custom-card" style={{ height: '100%' }} styles={{ body: { padding: 12 } }}>
                <StatisticsChart compact />
              </Card>
            </Col>

            <Col xs={24} lg={16}>
              <Card className="custom-card" styles={{ body: { padding: 12 } }}>
                <PropertyFilters />
                <div style={{ marginTop: 12 }}>
                  <PropertyTable />
                </div>
              </Card>
            </Col>
          </Row>
        </div>
      </Content>

      {/* 管理模態 */}
      {userRole === 'admin' && (
        <UserManagement visible={userModalVisible} onClose={() => setUserModalVisible(false)} />
      )}

      {(userRole === 'manager' || userRole === 'admin') && (
        <>
          <CommunityManagement visible={communityModalVisible} onClose={() => setCommunityModalVisible(false)} />
          <PropertyManagement visible={propertyModalVisible} onClose={() => setPropertyModalVisible(false)} />
        </>
      )}

      {/* 回到頂部按鈕 */}
      <FloatButton.BackTop />
    </Layout>
  );
}