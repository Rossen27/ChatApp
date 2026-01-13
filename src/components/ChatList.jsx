import React, { useState, useMemo } from 'react';
import { Plus, LogOut, Search, X, Check, Settings } from 'lucide-react';
import { Input, Button } from '@heroui/react';
import UserSettings from './UserSettings';

export default function ChatList({
  rooms,
  users,
  activeRoomId,
  onSelectRoom,
  onCreateRoom,
  currentUser,
  connectionStatus,
  loadingRooms,
  onLogout,
  unreadCounts = {},
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);

  const formatTime = (date) => {
    if (!date) return '';
    const now = new Date();
    const messageDate = new Date(date);
    const diff = now - messageDate;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '剛剛';
    if (minutes < 60) return `${minutes}分鐘前`;
    if (hours < 24) return `${hours}小時前`;
    if (days < 7) return `${days}天前`;
    return messageDate.toLocaleDateString('zh-TW', {
      month: 'short',
      day: 'numeric',
    });
  };

  // 過濾房間列表
  const filteredRooms = useMemo(() => {
    if (!searchQuery.trim()) {
      return rooms;
    }

    const query = searchQuery.toLowerCase().trim();
    return rooms.filter(
      (room) =>
        room.title?.toLowerCase().includes(query) ||
        room.last_message?.content?.toLowerCase().includes(query)
    );
  }, [rooms, searchQuery]);

  // 高亮搜索關鍵詞
  const highlightText = (text, query) => {
    if (!query.trim() || !text) return text;

    const parts = String(text).split(new RegExp(`(${query})`, 'gi'));
    return parts.map((part, index) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <span
          key={index}
          className='bg-cyan-500/30 text-cyan-100 font-semibold rounded px-1'
        >
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  const handleCreateRoom = async () => {
    if (!newRoomTitle.trim() || selectedMembers.length === 0) {
      return;
    }

    const memberIds = selectedMembers.map((m) => m.id);
    const result = await onCreateRoom(newRoomTitle.trim(), memberIds);

    if (result.success) {
      setNewRoomTitle('');
      setSelectedMembers([]);
      setShowCreateDialog(false);
    } else {
      alert(result.message || '創建房間失敗');
    }
  };

  const toggleMember = (user) => {
    setSelectedMembers((prev) => {
      const exists = prev.find((m) => m.id === user.id);
      if (exists) {
        return prev.filter((m) => m.id !== user.id);
      } else {
        return [...prev, user];
      }
    });
  };

  return (
    <div className='h-full flex flex-col'>
      {/* 標題欄 - Apple 風格 */}
      <div className='p-6 border-b border-white/10 glass relative'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-4'>
            <div className='w-14 h-14 rounded-full bg-gradient-to-br from-indigo-400/80 to-purple-400/80 flex items-center justify-center text-xl font-semibold text-white shadow-lg shadow-indigo-500/20'>
              {currentUser ? `${currentUser.first_name?.[0] || '👤'}` : '👤'}
            </div>
            <div>
              <h1 className='text-white font-semibold text-lg tracking-tight'>
                {currentUser
                  ? `${currentUser.first_name} ${currentUser.last_name}`
                  : '用戶'}
              </h1>
              <div className='flex items-center gap-2 mt-1'>
                <div
                  className={`w-2 h-2 rounded-full ${
                    connectionStatus === 'connected'
                      ? 'bg-green-400 shadow-green-400/50'
                      : connectionStatus === 'connecting'
                      ? 'bg-yellow-400 shadow-yellow-400/50'
                      : 'bg-red-400 shadow-red-400/50'
                  }`}
                ></div>
                <p className='text-white/60 text-sm font-medium'>
                  {connectionStatus === 'connected'
                    ? '在線'
                    : connectionStatus === 'connecting'
                    ? '連接中...'
                    : '離線'}
                </p>
              </div>
            </div>
          </div>
          <div className='flex gap-2'>
            <Button
              isIconOnly
              onClick={() => setShowSettings(true)}
              className='w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-xl transition-all duration-200'
              title='設置'
              aria-label='設置'
            >
              <Settings className='w-5 h-5' />
            </Button>
            <Button
              isIconOnly
              onClick={() => setShowCreateDialog(true)}
              className='w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-xl transition-all duration-200'
              title='創建房間'
              aria-label='創建房間'
            >
              <Plus className='w-5 h-5' />
            </Button>
            <Button
              isIconOnly
              onClick={onLogout}
              className='w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-xl transition-all duration-200'
              title='登出'
              aria-label='登出'
            >
              <LogOut className='w-5 h-5' />
            </Button>
          </div>
        </div>
      </div>

      {/* 搜索框 - Apple 風格 */}
      <div className='p-4 border-b border-white/10'>
        <Input
          type='text'
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder='搜索房間...'
          startContent={<Search className='w-4 h-4 text-white/40' />}
          endContent={
            searchQuery ? (
              <Button
                isIconOnly
                variant='light'
                size='sm'
                onClick={() => setSearchQuery('')}
                className='min-w-0 w-5 h-5'
                aria-label='清除搜索'
              >
                <X className='w-4 h-4 text-white/40 hover:text-white/60' />
              </Button>
            ) : null
          }
          classNames={{
            base: 'w-full',
            input: 'text-white placeholder:text-white/40 text-sm',
            inputWrapper: 'bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/20 focus-within:bg-white/8 focus-within:border-white/30 rounded-xl backdrop-blur-xl transition-all duration-200',
          }}
        />
        {searchQuery && (
          <div className='mt-2 text-xs text-cyan-400/70 px-1'>
            找到 {filteredRooms.length} 個結果
          </div>
        )}
      </div>

      {/* 房間列表 */}
      <div className='flex-1 overflow-y-auto'>
        {loadingRooms ? (
          <div className='flex flex-col items-center justify-center h-full p-8 text-center'>
            <div className='text-6xl mb-4 opacity-50 animate-spin'>⏳</div>
            <p className='text-cyan-300/70 text-lg mb-2'>載入房間中...</p>
          </div>
        ) : filteredRooms.length > 0 ? (
          filteredRooms.map((room, index) => (
            <div
              key={room.id}
              onClick={() => onSelectRoom(room.id)}
              className={`p-4 border-b border-white/5 cursor-pointer transition-all duration-200 hover:bg-white/5 ${
                activeRoomId === room.id
                  ? 'bg-white/10 border-l-2 border-l-white/30'
                  : unreadCounts[room.id] > 0
                  ? 'bg-white/5 border-l-2 border-l-indigo-400/50'
                  : ''
              }`}
              style={{
                animation: `slide-in 0.3s ease-out ${index * 0.1}s both`,
              }}
            >
              <div className='flex items-center gap-3'>
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-400/80 to-purple-400/80 flex items-center justify-center text-xl flex-shrink-0 shadow-lg shadow-indigo-500/20 ${
                    activeRoomId === room.id
                      ? 'ring-2 ring-white/20'
                      : ''
                  }`}
                >
                  💬
                </div>
                <div className='flex-1 min-w-0'>
                  <div className='flex items-center justify-between mb-1'>
                    <h3
                      className={`font-semibold truncate text-sm ${
                        activeRoomId === room.id
                          ? 'text-white'
                          : 'text-white/90'
                      }`}
                    >
                      {highlightText(room.title, searchQuery)}
                    </h3>
                    {room.last_message && (
                      <span
                        className={`text-xs flex-shrink-0 ml-2 font-medium ${
                          activeRoomId === room.id
                            ? 'text-white/50'
                            : 'text-white/40'
                        }`}
                      >
                        {formatTime(room.last_message.created_at)}
                      </span>
                    )}
                  </div>
                  <div className='flex items-center justify-between gap-2'>
                    <p
                      className={`text-sm truncate ${
                        activeRoomId === room.id
                          ? 'text-white/70'
                          : 'text-white/50'
                      }`}
                    >
                      {room.last_message
                        ? highlightText(room.last_message.content, searchQuery)
                        : '還沒有消息'}
                    </p>
                    {unreadCounts[room.id] > 0 && (
                      <span className='bg-indigo-500 text-white text-xs rounded-full px-2.5 py-1 min-w-[24px] text-center flex-shrink-0 shadow-lg shadow-indigo-500/30 font-semibold'>
                        {unreadCounts[room.id] > 99 ? '99+' : unreadCounts[room.id]}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : searchQuery ? (
          <div className='flex flex-col items-center justify-center h-full p-8 text-center'>
            <div className='text-6xl mb-4 opacity-50'>🔍</div>
            <p className='text-cyan-300/70 text-lg mb-2'>沒有找到匹配的房間</p>
            <p className='text-cyan-400/50 text-sm'>嘗試使用其他關鍵詞搜索</p>
          </div>
        ) : (
          <div className='flex flex-col items-center justify-center h-full p-8 text-center'>
            <div className='text-6xl mb-4 opacity-50 animate-float'>💬</div>
            <p className='text-cyan-300/70 text-lg mb-2'>還沒有房間</p>
            <p className='text-cyan-400/50 text-sm'>創建一個房間開始聊天</p>
          </div>
        )}
      </div>

      {/* 創建房間對話框 */}
      {showCreateDialog && (
        <div className='absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4'>
          <div className='bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 w-full max-w-md border border-cyan-500/30 glow-border shadow-2xl animate-slide-in max-h-[80vh] flex flex-col'>
            <h2 className='text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 mb-4 neon-blue'>
              創建新房間
            </h2>
            <div className='flex-1 overflow-y-auto space-y-4'>
              <div>
                <label className='block text-cyan-200 text-sm mb-2'>
                  房間名稱
                </label>
                <Input
                  type='text'
                  value={newRoomTitle}
                  onChange={(e) => setNewRoomTitle(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && newRoomTitle.trim() && selectedMembers.length > 0) {
                      handleCreateRoom();
                    } else if (e.key === 'Escape') {
                      setShowCreateDialog(false);
                    }
                  }}
                  placeholder='輸入房間名稱...'
                  autoFocus
                  classNames={{
                    base: 'w-full',
                    input: 'text-cyan-100 placeholder:text-cyan-400/50',
                    inputWrapper: 'glass-light border-cyan-500/30 hover:border-cyan-400/50 focus-within:border-cyan-400/50',
                  }}
                />
              </div>
              <div>
                <label className='block text-cyan-200 text-sm mb-2'>
                  選擇成員 ({selectedMembers.length} 已選擇)
                </label>
                <div className='max-h-48 overflow-y-auto space-y-2'>
                  {users.map((user) => {
                    const isSelected = selectedMembers.find((m) => m.id === user.id);
                    return (
                      <button
                        key={user.id}
                        onClick={() => toggleMember(user)}
                        className={`w-full p-3 rounded-xl text-left transition-all ${
                          isSelected
                            ? 'bg-gradient-to-r from-cyan-500/30 to-blue-500/30 border-2 border-cyan-400/50'
                            : 'glass-light border border-cyan-500/30 hover:border-cyan-400/50'
                        }`}
                      >
                        <div className='flex items-center gap-3'>
                          <div className='w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-sm'>
                            {user.first_name?.[0] || '👤'}
                          </div>
                          <div className='flex-1'>
                            <p className='text-cyan-100 font-medium'>
                              {user.first_name} {user.last_name}
                            </p>
                            <p className='text-cyan-300/60 text-xs'>{user.email}</p>
                          </div>
                          {isSelected && (
                            <Check className='w-5 h-5 text-cyan-400' />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className='flex gap-3 justify-end mt-4'>
              <Button
                variant='bordered'
                onClick={() => {
                  setNewRoomTitle('');
                  setSelectedMembers([]);
                  setShowCreateDialog(false);
                }}
                className='text-cyan-200 border-cyan-500/30 hover:border-cyan-400/50 hover:bg-cyan-500/10'
              >
                取消
              </Button>
              <Button
                onClick={handleCreateRoom}
                disabled={!newRoomTitle.trim() || selectedMembers.length === 0}
                color='primary'
                className='bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white font-semibold'
                endContent={<Check className='w-4 h-4' />}
              >
                創建
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 用戶設置對話框 */}
      {showSettings && (
        <UserSettings onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}
