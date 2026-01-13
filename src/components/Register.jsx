import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Register({ onSwitchToLogin }) {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    password_confirm: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.password_confirm) {
      setError('密碼不匹配');
      return;
    }

    if (formData.password.length < 6) {
      setError('密碼長度至少需要 6 個字符');
      return;
    }

    setLoading(true);

    const result = await register(formData);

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
            <div className='text-6xl mb-6 animate-float opacity-30'>🚀</div>
            <h1 className='text-3xl font-semibold text-white mb-3 tracking-tight'>
              建立新帳號
            </h1>
            <p className='text-white/60 text-sm font-medium'>加入我們開始聊天</p>
          </div>

          <form onSubmit={handleSubmit} className='space-y-6'>
            {error && (
              <div className='bg-red-500/20 border border-red-500/30 rounded-xl p-4 text-red-300 text-sm mb-6'>
                {error}
              </div>
            )}

            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='block text-white/80 text-sm mb-2 font-medium'>名字</label>
                <input
                  type='text'
                  name='first_name'
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                  placeholder='名字'
                  className='apple-input w-full px-4 py-3 text-white placeholder:text-white/40 text-sm'
                />
              </div>
              <div>
                <label className='block text-white/80 text-sm mb-2 font-medium'>姓氏</label>
                <input
                  type='text'
                  name='last_name'
                  value={formData.last_name}
                  onChange={handleChange}
                  required
                  placeholder='姓氏'
                  className='apple-input w-full px-4 py-3 text-white placeholder:text-white/40 text-sm'
                />
              </div>
            </div>

            <div>
              <label className='block text-white/80 text-sm mb-2 font-medium'>電子郵件</label>
              <input
                type='email'
                name='email'
                value={formData.email}
                onChange={handleChange}
                required
                placeholder='your@email.com'
                className='apple-input w-full px-4 py-3 text-white placeholder:text-white/40 text-sm'
              />
            </div>

            <div>
              <label className='block text-white/80 text-sm mb-2 font-medium'>密碼</label>
              <input
                type='password'
                name='password'
                value={formData.password}
                onChange={handleChange}
                required
                placeholder='••••••••'
                minLength={6}
                className='apple-input w-full px-4 py-3 text-white placeholder:text-white/40 text-sm'
              />
            </div>

            <div>
              <label className='block text-white/80 text-sm mb-2 font-medium'>確認密碼</label>
              <input
                type='password'
                name='password_confirm'
                value={formData.password_confirm}
                onChange={handleChange}
                required
                placeholder='••••••••'
                minLength={6}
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
              {loading ? '註冊中...' : '註冊'}
            </button>
          </form>

          <div className='mt-8 text-center'>
            <p className='text-white/60 text-sm font-medium'>
              已經有帳號？{' '}
              <button
                onClick={onSwitchToLogin}
                className='text-white/80 hover:text-white font-semibold transition-colors'
              >
                立即登入
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}