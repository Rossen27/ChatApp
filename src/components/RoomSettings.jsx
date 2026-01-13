import React, { useState, useEffect } from 'react';
import { X, Save, Users, UserPlus, UserMinus, Trash2, LogOut, Edit2 } from 'lucide-react';
import { Input, Button } from '@heroui/react';
import { roomAPI, userAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function RoomSettings({ room, onClose, onRoomDeleted, onRoomLeft }) {
  const { user: currentUser } = useAuth();
  const [formData, setFormData] = useState({
    title: room?.title || '',
  });
  const [allUsers, setAllUsers] = useState([]);
  const [roomMembers, setRoomMembers] = useState(room?.members || []);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('info'); // 'info' | 'members'

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const users = await userAPI.getUsers();
        setAllUsers(users);
      } catch (error) {
        console.error('獲取用戶列表失敗:', error);
      }
    };
    fetchUsers();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleUpdateRoom = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await roomAPI.updateRoom(room.id, formData.title);
      setSuccess('房間信息更新成功！');
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (error) {
      setError(error.response?.data?.message || '更新失敗，請重試');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRoom = async () => {
    if (!confirm('確定要刪除這個房間嗎？此操作無法撤銷。')) {
      return;
    }

    setLoading(true);
    try {
      await roomAPI.deleteRoom(room.id);
      if (onRoomDeleted) {
        onRoomDeleted(room.id);
      }
      onClose();
    } catch (error) {
      setError(error.response?.data?.message || '刪除失敗，請重試');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveRoom = async () => {
    if (!confirm('確定要離開這個房間嗎？')) {
      return;
    }

    setLoading(true);
    try {
      await roomAPI.leaveRoom(room.id);
      if (onRoomLeft) {
        onRoomLeft(room.id);
      }
      onClose();
    } catch (error) {
      setError(error.response?.data?.message || '離開失敗，請重試');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async (userId) => {
    setLoading(true);
    try {
      const updatedRoom = await roomAPI.updateRoomMembers(room.id, 'add', [userId]);
      setRoomMembers(updatedRoom.members || []);
      setSuccess('成員已添加');
      setTimeout(() => setSuccess(''), 2000);
    } catch (error) {
      setError(error.response?.data?.message || '添加成員失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!confirm('確定要移除這個成員嗎？')) {
      return;
    }

    setLoading(true);
    try {
      const updatedRoom = await roomAPI.updateRoomMembers(room.id, 'remove', [userId]);
      setRoomMembers(updatedRoom.members || []);
      setSuccess('成員已移除');
      setTimeout(() => setSuccess(''), 2000);
    } catch (error) {
      setError(error.response?.data?.message || '移除成員失敗');
    } finally {
      setLoading(false);
    }
  };

  const availableUsers = allUsers.filter(
    (user) => !roomMembers.some((member) => member.id === user.id)
  );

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
            房間設置
          </h2>
          <p className='text-white/60 text-sm font-medium'>
            管理房間信息和成員
          </p>
        </div>

        {/* 標籤頁 */}
        <div className='flex gap-2 mb-6 border-b border-white/10'>
          <button
            onClick={() => setActiveTab('info')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'info'
                ? 'text-white border-b-2 border-white/30'
                : 'text-white/60 hover:text-white/80'
            }`}
          >
            <Edit2 className='w-4 h-4 inline mr-2' />
            房間信息
          </button>
          <button
            onClick={() => setActiveTab('members')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'members'
                ? 'text-white border-b-2 border-white/30'
                : 'text-white/60 hover:text-white/80'
            }`}
          >
            <Users className='w-4 h-4 inline mr-2' />
            成員管理
          </button>
        </div>

        {/* 錯誤/成功消息 */}
        {error && (
          <div className='bg-red-500/20 border border-red-500/30 rounded-xl p-4 text-red-300 text-sm mb-6'>
            {error}
          </div>
        )}
        {success && (
          <div className='bg-green-500/20 border border-green-500/30 rounded-xl p-4 text-green-300 text-sm mb-6'>
            {success}
          </div>
        )}

        {/* 房間信息標籤頁 */}
        {activeTab === 'info' && (
          <form onSubmit={handleUpdateRoom} className='space-y-6'>
            <div>
              <label className='block text-white/80 text-sm mb-2 font-medium'>
                房間名稱
              </label>
              <Input
                type='text'
                name='title'
                value={formData.title}
                onChange={handleChange}
                required
                placeholder='輸入房間名稱...'
                classNames={{
                  base: 'w-full',
                  input: 'text-white placeholder:text-white/40 text-sm',
                  inputWrapper:
                    'bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/20 focus-within:bg-white/8 focus-within:border-white/30 rounded-xl backdrop-blur-xl transition-all duration-200',
                }}
              />
            </div>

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
        )}

        {/* 成員管理標籤頁 */}
        {activeTab === 'members' && (
          <div className='space-y-6'>
            {/* 當前成員列表 */}
            <div>
              <h3 className='text-white font-semibold text-sm mb-3'>當前成員</h3>
              <div className='space-y-2'>
                {roomMembers.map((member) => (
                  <div
                    key={member.id}
                    className='flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10'
                  >
                    <div className='flex items-center gap-3'>
                      <div className='w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400/80 to-purple-400/80 flex items-center justify-center text-sm font-semibold text-white'>
                        {member.first_name?.[0] || '👤'}
                      </div>
                      <div>
                        <p className='text-white font-medium text-sm'>
                          {member.first_name} {member.last_name}
                        </p>
                        <p className='text-white/50 text-xs'>{member.email}</p>
                      </div>
                    </div>
                    {member.id !== currentUser?.id && (
                      <Button
                        isIconOnly
                        variant='light'
                        size='sm'
                        onClick={() => handleRemoveMember(member.id)}
                        disabled={loading}
                        className='text-red-400 hover:text-red-300'
                        title='移除成員'
                      >
                        <UserMinus className='w-4 h-4' />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 添加成員 */}
            {availableUsers.length > 0 && (
              <div>
                <h3 className='text-white font-semibold text-sm mb-3'>添加成員</h3>
                <div className='space-y-2 max-h-64 overflow-y-auto'>
                  {availableUsers.map((user) => (
                    <div
                      key={user.id}
                      className='flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/8 transition-colors'
                    >
                      <div className='flex items-center gap-3'>
                        <div className='w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400/80 to-purple-400/80 flex items-center justify-center text-sm font-semibold text-white'>
                          {user.first_name?.[0] || '👤'}
                        </div>
                        <div>
                          <p className='text-white font-medium text-sm'>
                            {user.first_name} {user.last_name}
                          </p>
                          <p className='text-white/50 text-xs'>{user.email}</p>
                        </div>
                      </div>
                      <Button
                        isIconOnly
                        variant='light'
                        size='sm'
                        onClick={() => handleAddMember(user.id)}
                        disabled={loading}
                        className='text-green-400 hover:text-green-300'
                        title='添加成員'
                      >
                        <UserPlus className='w-4 h-4' />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 危險操作 */}
            <div className='pt-6 border-t border-white/10 space-y-3'>
              <Button
                variant='bordered'
                onClick={handleLeaveRoom}
                disabled={loading}
                className='w-full text-white border-yellow-500/50 hover:border-yellow-500/70 hover:bg-yellow-500/10'
                startContent={<LogOut className='w-4 h-4' />}
              >
                離開房間
              </Button>
              <Button
                variant='bordered'
                onClick={handleDeleteRoom}
                disabled={loading}
                className='w-full text-white border-red-500/50 hover:border-red-500/70 hover:bg-red-500/10'
                startContent={<Trash2 className='w-4 h-4' />}
              >
                刪除房間
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
