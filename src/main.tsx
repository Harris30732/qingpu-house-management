import { useState } from 'react';
import { Card, Button, Typography, message, Space } from 'antd';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import apiService from '@/services/api';
import { saveToken } from '@/utils/auth';
import useAppStore from '@/stores/useAppStore';
import { User } from '@/types';

const { Title, Text } = Typography;

interface LoginPageProps {
  onLoginSuccess: () => void;
}

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [loading, setLoading] = useState(false);
  const { setCurrentUser } = useAppStore();

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) {
      message.error('Google 登入失敗');
      return;
    }

    setLoading(true);
    try {
      const response = await apiService.googleLogin(credentialResponse.credential);
      
      if (response.access_token) {
        saveToken(response.access_token);
        message.success('登入成功！');
        onLoginSuccess();
      } else {
        message.error('登入失敗，請稍後再試');
      }
    } catch (error) {
      message.error('登入過程發生錯誤');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    message.error('Google 登入失敗，請重試');
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    }}>
      <Card
        style={{
          width: 450,
          borderRadius: 16,
          boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
        }}
      >
        <Space direction="vertical" size="large" style={{ width: '100%', textAlign: 'center' }}>
          {/* Logo 區域 */}
          <div style={{
            width: 80,
            height: 80,
            margin: '0 auto 20px',
            background: 'linear-gradient(135deg, #4A90E2 0%, #357ABD 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 36,
            color: 'white',
            fontWeight: 'bold',
          }}>
            青
          </div>

          <Title level={3} style={{ margin: 0 }}>
            青埔地區房屋銷售資料管理系統
          </Title>

          <Text type="secondary">
            請使用 Google 帳號登入系統
          </Text>

          <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center' }}>
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              locale="zh_TW"
            />
          </div>

          {loading && (
            <Text type="secondary">登入中，請稍候...</Text>
          )}

          {/* 測試模式 - 已關閉 */}

          <div style={{ marginTop: 30, paddingTop: 20, borderTop: '1px solid #f0f0f0' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              首次登入將自動建立帳號（預設權限：一般使用者）
            </Text>
          </div>
        </Space>
      </Card>
    </div>
  );
}