import axios, { AxiosInstance, AxiosError } from 'axios';
import { message } from 'antd';

// @ts-ignore
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://findmyhome.zeabur.app/webhook';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // 請求攔截器 - 自動添加 Token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
          // @ts-ignore
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // 回應攔截器 - 統一錯誤處理
    this.api.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        this.handleError(error);
        return Promise.reject(error);
      }
    );
  }

  private handleError(error: AxiosError) {
    if (error.response) {
      const status = error.response.status;
      const data: any = error.response.data;

      switch (status) {
        case 401:
          message.error('登入已過期，請重新登入');
          localStorage.removeItem('access_token');
          window.location.href = '/';
          break;
        case 403:
          message.error('您沒有權限執行此操作');
          break;
        case 404:
          console.warn('資源不存在:', error.config?.url);
          // 不顯示 404 提示，讓呼叫者處理
          break;
        case 500:
          message.error(`伺服器錯誤: ${data?.message || '請稍後重試'}`);
          break;
        case 502:
        case 503:
          message.error('服務暫時無法使用，請稍後重試');
          break;
        default:
          message.error(`請求失敗: ${data?.message || error.message}`);
      }
    } else if (error.request) {
      message.error('網路連線失敗，請檢查您的網路');
    } else {
      message.error(`發生錯誤: ${error.message}`);
    }
  }

  // Google OAuth 登入
  async googleLogin(idToken: string) {
    const response = await this.api.post('/auth/google', { id_token: idToken });
    return response.data;
  }

  // 取得所有資料 (公開API) - 使用 GET 請求
  async getAllData() {
    const response = await this.api.get('/all-data');
    return response.data;
  }

  // ========== 使用者管理 API ==========
  
  // 創建使用者
  async createUser(data: any, user: string) {
    const response = await this.api.post('/admin/users', {
      action: 'create',
      user,
      data,
    });
    return response.data;
  }

  // 更新使用者資料
  async updateUser(userId: string, data: any, user: string) {
    const response = await this.api.post('/admin/users', {
      action: 'update',
      user,
      id: userId,
      data,
    });
    return response.data;
  }

  // ========== 社區管理 API ==========
  
  // 新增社區
  async createCommunity(data: any, user: string) {
    const response = await this.api.post('/admin/communities', {
      action: 'create',
      user,
      data,
    });
    return response.data;
  }

  // 更新社區
  async updateCommunity(communityId: string, data: any, user: string) {
    const response = await this.api.post('/admin/communities', {
      action: 'update',
      user,
      id: communityId,
      data,
    });
    return response.data;
  }

  // 刪除社區
  async deleteCommunity(communityId: string, user: string) {
    const response = await this.api.post('/admin/communities', {
      action: 'delete',
      user,
      id: communityId,
    });
    return response.data;
  }

  // ========== 物件管理 API ==========
  
  // 新增物件
  async createProperty(data: any, user: string) {
    const response = await this.api.post('/admin/properties', {
      action: 'create',
      user,
      data,
    });
    return response.data;
  }

  // 更新物件
  async updateProperty(propertyId: string, data: any, user: string) {
    const response = await this.api.post('/admin/properties', {
      action: 'update',
      user,
      id: propertyId,
      data,
    });
    return response.data;
  }

  // 刪除物件
  async deleteProperty(propertyId: string, user: string) {
    const response = await this.api.post('/admin/properties', {
      action: 'delete',
      user,
      id: propertyId,
    });
    return response.data;
  }

  // 上傳照片
  async uploadPhoto(formData: FormData) {
    const response = await this.api.post('/admin/photos/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }
}

export default new ApiService();