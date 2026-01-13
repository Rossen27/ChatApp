import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

// 創建 axios 實例
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 請求攔截器：自動添加 JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('jwt');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 響應攔截器：處理認證錯誤
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token 過期或無效，清除本地存儲並重定向到登入頁
      localStorage.removeItem('jwt');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// 認證 API
export const authAPI = {
  // 註冊
  register: async (userData) => {
    const { data } = await api.post('/api/register', userData);
    return data;
  },

  // 登入
  login: async (email, password) => {
    const { data } = await api.post('/api/login', { email, password });
    return data;
  },
};

// 用戶 API
export const userAPI = {
  // 獲取當前用戶信息
  getCurrentUser: async () => {
    const { data } = await api.get('/api/user');
    return data;
  },

  // 更新用戶信息
  updateUser: async (userData) => {
    const { data } = await api.put('/api/user', userData);
    return data;
  },

  // 獲取所有用戶列表（排除當前用戶）
  getUsers: async () => {
    const { data } = await api.get('/api/users');
    return data;
  },
};

// 房間 API
export const roomAPI = {
  // 獲取房間列表（用戶所在的房間）
  getRooms: async (name = '') => {
    const { data } = await api.get('/api/rooms', {
      params: name ? { name } : {},
    });
    return data;
  },

  // 創建房間
  createRoom: async (title, members) => {
    const { data } = await api.post('/api/rooms', {
      title,
      members, // 成員 ID 數組
    });
    return data;
  },
};

// 消息 API
export const messageAPI = {
  // 獲取房間消息列表（分頁）
  getRoomMessages: async (roomId, page = 1, take = 10) => {
    const { data } = await api.get(`/api/rooms/${roomId}/messages`, {
      params: { page, take },
    });
    return data;
  },

  // 發送消息到房間
  sendMessage: async (roomId, content) => {
    const { data } = await api.post(`/api/rooms/${roomId}/messages`, {
      content,
    });
    return data;
  },

  // 更新消息
  updateMessage: async (roomId, messageId, content) => {
    const { data } = await api.put(`/api/rooms/${roomId}/messages/${messageId}`, {
      content,
    });
    return data;
  },

  // 刪除消息
  deleteMessage: async (roomId, messageId) => {
    const { data } = await api.delete(`/api/rooms/${roomId}/messages/${messageId}`);
    return data;
  },

  // 發送圖片到房間
  sendImage: async (roomId, imageFile) => {
    const formData = new FormData();
    formData.append('image', imageFile);
    const { data } = await api.post(`/api/rooms/${roomId}/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },
};

export default api;