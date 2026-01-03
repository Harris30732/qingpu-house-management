import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { message, Spin } from 'antd';
import LoginPage from './main';
import MainLayout from './components/Layout/MainLayout';
import ErrorBoundary from './components/ErrorBoundary';
import useAppStore from './stores/useAppStore';
import { getToken, decodeToken } from './utils/auth';
import './styles/global.css';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { setCurrentUser, loadAllData } = useAppStore();

  const handleLoginSuccess = async () => {
    setIsLoading(true);
    try {
      // Step 1: 從 JWT Token 解碼使用者資訊
      console.log('Step 1: Decoding user info from JWT...');
      const token = getToken();
      if (token) {
        const decoded = decodeToken(token);
        console.log('Decoded token:', decoded);
        
        if (decoded) {
          // 欄位對應：email 當帳號，name 當顯示名稱
          const currentUser = {
            id: decoded.user_id,
            email: decoded.email,
            name: decoded.name || decoded.email?.split('@')[0] || 'User',
            role: decoded.role || 'user',
            title: decoded.title || '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          setCurrentUser(currentUser);
          message.success(`歡迎，${currentUser.name}`);
        }
      }

      // Step 2: 載入所有資料
      console.log('Step 2: Loading all data...');
      await loadAllData();
      
      setIsLoggedIn(true);
    } catch (error) {
      console.error('Login flow error:', error);
      message.error('登入流程發生錯誤，請重試');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Spin size="large" tip="載入中..." />
      </div>
    );
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <ErrorBoundary>
        {isLoggedIn ? (
          <MainLayout />
        ) : (
          <LoginPage onLoginSuccess={handleLoginSuccess} />
        )}
      </ErrorBoundary>
    </GoogleOAuthProvider>
  );
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <App />
);
