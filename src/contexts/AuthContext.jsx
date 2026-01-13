import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, userAPI } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // 初始化：檢查是否有保存的 token 和用戶信息
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('jwt');
      const savedUser = localStorage.getItem('user');

      if (token && savedUser) {
        try {
          // 驗證 token 並獲取最新用戶信息
          const userData = await userAPI.getCurrentUser();
          setUser(userData);
          setIsAuthenticated(true);
        } catch (error) {
          // Token 無效，清除本地存儲
          localStorage.removeItem('jwt');
          localStorage.removeItem('user');
          setUser(null);
          setIsAuthenticated(false);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  // 登入
  const login = async (email, password) => {
    try {
      const { jwt } = await authAPI.login(email, password);
      localStorage.setItem('jwt', jwt);

      // 獲取用戶信息
      const userData = await userAPI.getCurrentUser();
      setUser(userData);
      setIsAuthenticated(true);
      localStorage.setItem('user', JSON.stringify(userData));

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || '登入失敗，請檢查您的憑證',
      };
    }
  };

  // 註冊
  const register = async (userData) => {
    try {
      await authAPI.register(userData);
      // 註冊成功後自動登入
      return await login(userData.email, userData.password);
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || '註冊失敗，請檢查您的輸入',
      };
    }
  };

  // 登出
  const logout = () => {
    localStorage.removeItem('jwt');
    localStorage.removeItem('user');
    setUser(null);
    setIsAuthenticated(false);
  };

  // 更新用戶信息
  const updateUser = async (userData) => {
    try {
      const updatedUser = await userAPI.updateUser(userData);
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      return { success: true, user: updatedUser };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || '更新失敗',
      };
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};