import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { X, Save, User, Mail, Lock } from 'lucide-react';
import { Input, Button } from '@heroui/react';

export default function UserSettings({ onClose }) {
  const { user, updateUser } = useAuth();
  const [formData, setFormData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    email: user?.email || '',
    password: '',
    password_confirm: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    // 清除錯誤和成功消息
    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    // 驗證密碼（如果提供了新密碼）
    if (formData.password) {
      if (formData.password.length < 6) {
        setError('密碼長度至少需要 6 個字符');
        setLoading(false);
        return;
      }
      if (formData.password !== formData.password_confirm) {
        setError('密碼不匹配');
        setLoading(false);
        return;
      }
    }

    try {
      // 準備更新數據
      const updateData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
      };

      // 如果提供了新密碼，必須同時提供 password 和 password_confirm
      if (formData.password && formData.password.trim() !== '') {
        updateData.password = formData.password;
        updateData.password_confirm = formData.password_confirm;
      }

      const result = await updateUser(updateData);

      if (result.success) {
        setSuccess('個人資料更新成功！');
        // 清空密碼字段
        setFormData({
          ...formData,
          password: '',
          password_confirm: '',
        });
        // 3秒後關閉設置頁面
        setTimeout(() => {
          if (onClose) onClose();
        }, 1500);
      } else {
        setError(result.message || '更新失敗');
      }
    } catch (error) {
      setError(error.response?.data?.message || '更新失敗，請重試');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4'>
      {/* 背景遮罩 */}
      <div
        className='absolute inset-0 bg-black/50 backdrop-blur-sm'
        onClick={onClose}
      ></div>

      {/* 設置面板 - Apple 風格 */}
      <div className='relative w-full max-w-2xl max-h-[90vh] overflow-y-auto apple-card p-8 animate-scale-in'>
        {/* 關閉按鈕 */}
        <button
          onClick={onClose}
          className='absolute top-6 right-6 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-all duration-200'
          aria-label='關閉'
        >
          <X className='w-5 h-5' />
        </button>

        {/* 標題 */}
        <div className='mb-8'>
          <h2 className='text-2xl font-semibold text-white mb-2 tracking-tight'>
            個人資料設置
          </h2>
          <p className='text-white/60 text-sm font-medium'>
            更新您的個人信息和密碼
          </p>
        </div>

        <form onSubmit={handleSubmit} className='space-y-6'>
          {/* 錯誤/成功消息 */}
          {error && (
            <div className='bg-red-500/20 border border-red-500/30 rounded-xl p-4 text-red-300 text-sm'>
              {error}
            </div>
          )}
          {success && (
            <div className='bg-green-500/20 border border-green-500/30 rounded-xl p-4 text-green-300 text-sm'>
              {success}
            </div>
          )}

          {/* 姓名 */}
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <label className='block text-white/80 text-sm mb-2 font-medium flex items-center gap-2'>
                <User className='w-4 h-4' />
                名字
              </label>
              <Input
                type='text'
                name='first_name'
                value={formData.first_name}
                onChange={handleChange}
                required
                placeholder='名字'
                classNames={{
                  base: 'w-full',
                  input: 'text-white placeholder:text-white/40 text-sm',
                  inputWrapper:
                    'bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/20 focus-within:bg-white/8 focus-within:border-white/30 rounded-xl backdrop-blur-xl transition-all duration-200',
                }}
              />
            </div>
            <div>
              <label className='block text-white/80 text-sm mb-2 font-medium flex items-center gap-2'>
                <User className='w-4 h-4' />
                姓氏
              </label>
              <Input
                type='text'
                name='last_name'
                value={formData.last_name}
                onChange={handleChange}
                required
                placeholder='姓氏'
                classNames={{
                  base: 'w-full',
                  input: 'text-white placeholder:text-white/40 text-sm',
                  inputWrapper:
                    'bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/20 focus-within:bg-white/8 focus-within:border-white/30 rounded-xl backdrop-blur-xl transition-all duration-200',
                }}
              />
            </div>
          </div>

          {/* 電子郵件 */}
          <div>
            <label className='block text-white/80 text-sm mb-2 font-medium flex items-center gap-2'>
              <Mail className='w-4 h-4' />
              電子郵件
            </label>
            <Input
              type='email'
              name='email'
              value={formData.email}
              onChange={handleChange}
              required
              placeholder='your@email.com'
              classNames={{
                base: 'w-full',
                input: 'text-white placeholder:text-white/40 text-sm',
                inputWrapper:
                  'bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/20 focus-within:bg-white/8 focus-within:border-white/30 rounded-xl backdrop-blur-xl transition-all duration-200',
              }}
            />
          </div>

          {/* 密碼分隔線 */}
          <div className='relative my-8'>
            <div className='absolute inset-0 flex items-center'>
              <div className='w-full border-t border-white/10'></div>
            </div>
            <div className='relative flex justify-center text-sm'>
              <span className='px-4 bg-transparent text-white/40 font-medium'>
                更改密碼（可選）
              </span>
            </div>
          </div>

          {/* 新密碼 */}
          <div>
            <label className='block text-white/80 text-sm mb-2 font-medium flex items-center gap-2'>
              <Lock className='w-4 h-4' />
              新密碼
            </label>
            <Input
              type='password'
              name='password'
              value={formData.password}
              onChange={handleChange}
              placeholder='留空則不更改密碼'
              minLength={6}
              classNames={{
                base: 'w-full',
                input: 'text-white placeholder:text-white/40 text-sm',
                inputWrapper:
                  'bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/20 focus-within:bg-white/8 focus-within:border-white/30 rounded-xl backdrop-blur-xl transition-all duration-200',
              }}
            />
            <p className='text-white/40 text-xs mt-1'>
              至少 6 個字符，留空則不更改
            </p>
          </div>

          {/* 確認密碼 */}
          {formData.password && (
            <div>
              <label className='block text-white/80 text-sm mb-2 font-medium flex items-center gap-2'>
                <Lock className='w-4 h-4' />
                確認新密碼
              </label>
              <Input
                type='password'
                name='password_confirm'
                value={formData.password_confirm}
                onChange={handleChange}
                placeholder='再次輸入新密碼'
                minLength={6}
                classNames={{
                  base: 'w-full',
                  input: 'text-white placeholder:text-white/40 text-sm',
                  inputWrapper:
                    'bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/20 focus-within:bg-white/8 focus-within:border-white/30 rounded-xl backdrop-blur-xl transition-all duration-200',
                }}
              />
            </div>
          )}

          {/* 按鈕 */}
          <div className='flex gap-3 justify-end pt-4'>
            <Button
              variant='bordered'
              onClick={onClose}
              className='text-white border-white/20 hover:border-white/30 hover:bg-white/10'
            >
              取消
            </Button>
            <Button
              type='submit'
              disabled={loading}
              className='px-6 bg-indigo-500/90 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-500/20'
              isLoading={loading}
              endContent={!loading && <Save className='w-4 h-4' />}
            >
              {loading ? '保存中...' : '保存更改'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
