import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import ChatApp from './components/ChatApp';
import Login from './components/Login';
import Register from './components/Register';

// 保護路由組件
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className='min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900'>
        <div className='text-cyan-400 text-xl'>載入中...</div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to='/login' replace />;
};

// 認證頁面組件（登入/註冊切換）
const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);

  return isLogin ? (
    <Login onSwitchToRegister={() => setIsLogin(false)} />
  ) : (
    <Register onSwitchToLogin={() => setIsLogin(true)} />
  );
};

export default function App() {
  return (
    <Routes>
      <Route
        path='/'
        element={
          <ProtectedRoute>
            <ChatApp />
          </ProtectedRoute>
        }
      />
      <Route path='/login' element={<AuthPage />} />
      <Route path='*' element={<Navigate to='/' replace />} />
    </Routes>
  );
}
