import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Login({ onSwitchToRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);

    if (result.success) {
      navigate('/');
    } else {
      setError(result.message);
    }

    setLoading(false);
  };

  return (
    <div className='min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 tech-grid relative overflow-hidden'>
      {/* 背景動態效果 */}
      <div className='absolute inset-0 overflow-hidden pointer-events-none'>
        <div className='absolute top-20 left-20 w-72 h-72 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float'></div>
        <div
          className='absolute top-40 right-20 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float'
          style={{ animationDelay: '2s' }}
        ></div>
        <div
          className='absolute bottom-20 left-1/2 w-72 h-72 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float'
          style={{ animationDelay: '4s' }}
        ></div>
      </div>

      <div className='relative z-10 w-full max-w-md p-8'>
        <div className='apple-card p-10'>
          <div className='text-center mb-10'>
            <div className='text-6xl mb-6 animate-float opacity-30'>💬</div>
            <h1 className='text-3xl font-semibold text-white mb-3 tracking-tight'>
              歡迎回來
            </h1>
            <p className='text-white/60 text-sm font-medium'>登入您的帳號以繼續</p>
          </div>

          <form onSubmit={handleSubmit} className='space-y-6'>
            {error && (
              <div className='bg-red-500/20 border border-red-500/30 rounded-xl p-4 text-red-300 text-sm mb-6'>
                {error}
              </div>
            )}

            <div>
              <label className='block text-white/80 text-sm mb-2 font-medium'>電子郵件</label>
              <input
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder='your@email.com'
                className='apple-input w-full px-4 py-3 text-white placeholder:text-white/40 text-sm'
              />
            </div>

            <div>
              <label className='block text-white/80 text-sm mb-2 font-medium'>密碼</label>
              <input
                type='password'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder='••••••••'
                className='apple-input w-full px-4 py-3 text-white placeholder:text-white/40 text-sm'
              />
            </div>

            <button
              type='submit'
              disabled={loading}
              className={`w-full py-3.5 rounded-xl font-semibold text-white transition-all duration-200 ${
                loading
                  ? 'bg-white/10 text-white/40 cursor-not-allowed'
                  : 'apple-button bg-indigo-500/90 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
              }`}
            >
              {loading ? '登入中...' : '登入'}
            </button>
          </form>

          <div className='mt-8 text-center'>
            <p className='text-white/60 text-sm font-medium'>
              還沒有帳號？{' '}
              <button
                onClick={onSwitchToRegister}
                className='text-white/80 hover:text-white font-semibold transition-colors'
              >
                立即註冊
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}