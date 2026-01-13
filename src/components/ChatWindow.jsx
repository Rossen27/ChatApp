import React, { useState, useEffect, useRef } from 'react';
import MessageInput from './MessageInput';
import RoomSettings from './RoomSettings';
import { useSocket } from '../hooks/useSocket';
import { messageAPI } from '../services/api';
import { Settings, Edit2, Trash2, MoreVertical } from 'lucide-react';
import { Button } from '@heroui/react';

export default function ChatWindow({
  room,
  currentUser,
  onSendMessage,
  onRoomDeleted,
  onRoomLeft,
}) {
  const { isConnected } = useSocket();
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [showRoomSettings, setShowRoomSettings] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editMessageContent, setEditMessageContent] = useState('');
  const messagesEndRef = useRef(null);
  const roomIdRef = useRef(null); // 追蹤當前房間 ID，避免重複載入

  // 從後端獲取房間消息（只在房間切換時載入，不重複載入）
  useEffect(() => {
    // 如果房間 ID 沒有變化，不重新載入
    if (roomIdRef.current === room?.id) {
      console.log(
        '房間 ID 未變化，跳過重新載入。當前:',
        roomIdRef.current,
        '新:',
        room?.id
      );
      return;
    }

    // 更新房間 ID 引用
    roomIdRef.current = room?.id;

    const loadMessagesFromBackend = async () => {
      if (!room?.id || !currentUser) return;

      console.log('初始載入消息，房間 ID:', room.id);
      setLoadingMessages(true);
      try {
        const { messages: backendMessages } = await messageAPI.getRoomMessages(
          room.id,
          1,
          50
        );

        // 轉換後端消息格式為前端格式，並確保按時間正序排列（最舊的在前面，最新的在後面）
        const roomMessages = backendMessages
          .map((msg) => ({
            id: `m${msg.id}`,
            text: msg.content,
            senderId: msg.sender?.id,
            senderName: msg.sender
              ? `${msg.sender.first_name} ${msg.sender.last_name}`
              : '未知用戶',
            type: msg.type || 'text',
            timestamp: new Date(msg.created_at),
          }))
          .sort((a, b) => a.timestamp - b.timestamp); // 確保按時間正序排列

        console.log('初始載入完成，設置消息數量:', roomMessages.length);
        setMessages(roomMessages);

        // 同時保存到 localStorage 作為備份
        const savedMessages = JSON.parse(
          localStorage.getItem('messages') || '{}'
        );
        savedMessages[`room-${room.id}`] = roomMessages.map((msg) => ({
          ...msg,
          timestamp: msg.timestamp.toISOString(),
        }));
        localStorage.setItem('messages', JSON.stringify(savedMessages));
      } catch (error) {
        console.error('從後端載入消息失敗:', error);
        // 如果後端載入失敗，嘗試從 localStorage 載入
        const savedMessages = JSON.parse(
          localStorage.getItem('messages') || '{}'
        );
        const roomMessages = savedMessages[`room-${room.id}`] || [];
        setMessages(
          roomMessages.map((msg) => ({
            ...msg,
            timestamp: new Date(msg.timestamp),
          }))
        );
      } finally {
        setLoadingMessages(false);
      }
    };

    loadMessagesFromBackend();
    // 只在房間 ID 變化時重新載入
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.id]); // 只依賴 room.id，避免不必要的重新載入

  // 監聽消息更新事件（當收到新消息時）
  useEffect(() => {
    if (!room?.id) return;

    let updateTimeout = null;
    let isUpdating = false;

    const handleMessageUpdate = () => {
      console.log('ChatWindow 收到消息更新事件，房間 ID:', room?.id);

      // 防抖處理，避免短時間內多次更新
      if (updateTimeout) {
        clearTimeout(updateTimeout);
      }

      // 如果正在更新，延遲執行而不是跳過
      if (isUpdating) {
        console.log('正在更新中，延遲執行更新');
        updateTimeout = setTimeout(() => {
          handleMessageUpdate();
        }, 500);
        return;
      }

      updateTimeout = setTimeout(async () => {
        if (!room?.id || !currentUser) {
          console.log('跳過載入消息：房間或用戶不存在');
          return;
        }

        isUpdating = true;
        try {
          console.log('開始從後端載入消息，房間 ID:', room.id);
          const { messages: backendMessages } =
            await messageAPI.getRoomMessages(room.id, 1, 50);

          console.log('後端返回的消息數量:', backendMessages.length);
          if (backendMessages.length > 0) {
            console.log(
              '最新消息 ID:',
              backendMessages[backendMessages.length - 1]?.id
            );
            console.log(
              '最新消息內容:',
              backendMessages[backendMessages.length - 1]?.content
            );
          }

          const roomMessages = backendMessages
            .map((msg) => ({
              id: `m${msg.id}`,
              text: msg.content,
              senderId: msg.sender?.id,
              senderName: msg.sender
                ? `${msg.sender.first_name} ${msg.sender.last_name}`
                : '未知用戶',
              type: msg.type || 'text',
              timestamp: new Date(msg.created_at),
            }))
            .sort((a, b) => a.timestamp - b.timestamp); // 確保按時間正序排列

          console.log('設置消息，數量:', roomMessages.length);
          console.log(
            '消息 ID 列表:',
            roomMessages.map((m) => m.id)
          );
          if (roomMessages.length > 0) {
            console.log('最新消息內容:', roomMessages[roomMessages.length - 1]);
            console.log(
              '最新消息文本:',
              roomMessages[roomMessages.length - 1].text
            );
          }
          console.log('設置消息到狀態，數量:', roomMessages.length);
          setMessages(roomMessages);

          // 確保消息設置後自動滾動到底部
          setTimeout(() => {
            if (messagesEndRef.current) {
              messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
              console.log('已滾動到底部');
            } else {
              console.warn('messagesEndRef 為 null，無法滾動');
            }
          }, 400);
        } catch (error) {
          console.error('更新消息失敗:', error);
        } finally {
          isUpdating = false;
        }
      }, 100); // 100ms 防抖
    };

    window.addEventListener('message-update', handleMessageUpdate);
    return () => {
      window.removeEventListener('message-update', handleMessageUpdate);
      if (updateTimeout) {
        clearTimeout(updateTimeout);
      }
    };
  }, [room?.id, currentUser?.id]); // 只依賴 currentUser.id，避免 currentUser 對象變化導致重新設置監聽器

  useEffect(() => {
    // 自動滾動到底部
    if (messages.length > 0) {
      // 使用 setTimeout 確保 DOM 已更新
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [messages]);

  // 監聽 localStorage 變化（僅用於跨標籤頁同步，不覆蓋當前消息）
  useEffect(() => {
    if (!room?.id) return;

    // 只監聽其他視窗的 localStorage 變化（跨標籤頁同步）
    // 注意：storage 事件只在其他標籤頁觸發時才會觸發，同標籤頁不會觸發
    const handleStorageChange = (e) => {
      if (e.key === 'messages' && e.newValue) {
        // 只有當是其他視窗觸發的變化時才更新
        const savedMessages = JSON.parse(e.newValue || '{}');
        const roomMessages = savedMessages[`room-${room.id}`] || [];
        if (roomMessages.length > 0) {
          console.log('從其他視窗同步消息，數量:', roomMessages.length);
          setMessages(
            roomMessages.map((msg) => ({
              ...msg,
              timestamp: new Date(msg.timestamp),
            }))
          );
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [room?.id]);

  const formatTime = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleTimeString('zh-TW', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDate = (date) => {
    if (!date) return '';
    const messageDate = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (messageDate.toDateString() === today.toDateString()) {
      return '今天';
    } else if (messageDate.toDateString() === yesterday.toDateString()) {
      return '昨天';
    } else {
      return messageDate.toLocaleDateString('zh-TW', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }
  };

  const handleSend = (text) => {
    onSendMessage(text);
    // 注意：不再在這裡更新本地消息列表
    // 因為消息會通過 Socket 或 API 更新事件來更新
    // 這樣可以確保消息的一致性
  };

  const handleSendImage = async (imageFile) => {
    if (!room?.id || !currentUser) {
      console.error('無法發送圖片：房間或用戶不存在');
      return;
    }

    try {
      console.log('發送圖片到房間:', room.id);
      await messageAPI.sendImage(room.id, imageFile);
      console.log('圖片發送成功，觸發更新');
      // 發送成功後，觸發消息更新事件
      setTimeout(() => {
        window.dispatchEvent(new Event('message-update'));
      }, 300);
    } catch (error) {
      console.error('發送圖片失敗:', error);
      throw error; // 重新拋出錯誤，讓 MessageInput 處理
    }
  };

  const handleUpdateMessage = async (messageId, content) => {
    if (!room?.id || !content.trim()) return;

    try {
      await messageAPI.updateMessage(room.id, messageId, content.trim());
      setEditingMessageId(null);
      setEditMessageContent('');
      // 觸發消息更新
      setTimeout(() => {
        window.dispatchEvent(new Event('message-update'));
      }, 300);
    } catch (error) {
      console.error('更新消息失敗:', error);
      alert(error.response?.data?.message || '更新消息失敗');
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!confirm('確定要刪除這條消息嗎？')) return;

    if (!room?.id) return;

    try {
      await messageAPI.deleteMessage(room.id, messageId);
      // 觸發消息更新
      setTimeout(() => {
        window.dispatchEvent(new Event('message-update'));
      }, 300);
    } catch (error) {
      console.error('刪除消息失敗:', error);
      alert(error.response?.data?.message || '刪除消息失敗');
    }
  };

  return (
    <div className='flex flex-col h-full glass relative'>
      {/* 聊天標題欄 - Apple 風格 */}
      <div className='p-6 border-b border-white/10 glass relative'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-4'>
            <div className='w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-400/80 to-purple-400/80 flex items-center justify-center text-xl shadow-lg shadow-indigo-500/20'>
              💬
            </div>
            <div>
              <h2 className='text-white font-semibold text-lg tracking-tight'>
                {room?.title || '房間'}
              </h2>
              <div className='flex items-center gap-2 mt-1'>
                <div
                  className={`w-2 h-2 rounded-full ${
                    isConnected
                      ? 'bg-green-400 shadow-green-400/50'
                      : 'bg-yellow-400 shadow-yellow-400/50'
                  }`}
                ></div>
                <p className='text-white/60 text-sm font-medium'>
                  {isConnected ? '在線' : '連接中...'}
                </p>
              </div>
            </div>
          </div>
          <Button
            isIconOnly
            onClick={() => setShowRoomSettings(true)}
            className='w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-xl transition-all duration-200'
            title='房間設置'
            aria-label='房間設置'
          >
            <Settings className='w-5 h-5' />
          </Button>
        </div>
      </div>

      {/* 消息區域 - Apple 風格 */}
      <div className='flex-1 overflow-y-auto p-6'>
        {loadingMessages ? (
          <div className='flex flex-col items-center justify-center h-full text-center'>
            <div className='text-6xl mb-4 opacity-30 animate-spin'>⏳</div>
            <p className='text-white/50 text-lg mb-2 font-medium'>
              載入消息中...
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className='flex flex-col items-center justify-center h-full text-center'>
            <div className='text-6xl mb-4 opacity-20 animate-float'>💬</div>
            <p className='text-white/60 text-lg mb-2 font-medium'>還沒有消息</p>
            <p className='text-white/40 text-sm'>開始對話吧！</p>
          </div>
        ) : (
          <div className='space-y-3'>
            {messages.map((message, index) => {
              const isOwn = message.senderId === currentUser?.id;
              const prevMessage = index > 0 ? messages[index - 1] : null;
              const showDateSeparator =
                !prevMessage ||
                new Date(message.timestamp).toDateString() !==
                  new Date(prevMessage.timestamp).toDateString();

              return (
                <React.Fragment key={message.id}>
                  {showDateSeparator && (
                    <div className='flex items-center justify-center my-6'>
                      <div className='px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-xl'>
                        <span className='text-xs text-white/50 font-medium'>
                          {formatDate(message.timestamp)}
                        </span>
                      </div>
                    </div>
                  )}
                  <div
                    className={`flex ${
                      isOwn ? 'justify-end' : 'justify-start'
                    } animate-fade-in`}
                    style={{ animationDelay: `${index * 0.03}s` }}
                  >
                    <div
                      className={`max-w-[70%] rounded-3xl px-4 py-2.5 group relative ${
                        isOwn
                          ? 'bg-indigo-500/90 text-white shadow-lg shadow-indigo-500/20'
                          : 'bg-white/10 text-white/90 border border-white/10 backdrop-blur-xl shadow-lg'
                      }`}
                    >
                      {editingMessageId === message.id ? (
                        <div className='space-y-2'>
                          <input
                            type='text'
                            value={editMessageContent}
                            onChange={(e) =>
                              setEditMessageContent(e.target.value)
                            }
                            className='w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none focus:border-white/40'
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                const numericId = message.id
                                  .toString()
                                  .startsWith('m')
                                  ? parseInt(message.id.toString().substring(1))
                                  : message.id;
                                handleUpdateMessage(
                                  numericId,
                                  editMessageContent
                                );
                              } else if (e.key === 'Escape') {
                                setEditingMessageId(null);
                                setEditMessageContent('');
                              }
                            }}
                          />
                          <div className='flex gap-2'>
                            <Button
                              size='sm'
                              onClick={() => {
                                const numericId = message.id
                                  .toString()
                                  .startsWith('m')
                                  ? parseInt(message.id.toString().substring(1))
                                  : message.id;
                                handleUpdateMessage(
                                  numericId,
                                  editMessageContent
                                );
                              }}
                              className='bg-indigo-500/90 text-white text-xs'
                            >
                              保存
                            </Button>
                            <Button
                              size='sm'
                              variant='light'
                              onClick={() => {
                                setEditingMessageId(null);
                                setEditMessageContent('');
                              }}
                              className='text-white/60 text-xs'
                            >
                              取消
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {!isOwn && (
                            <p className='text-xs text-white/50 mb-1.5 font-medium'>
                              {message.senderName || '未知用戶'}
                            </p>
                          )}
                          {message.type === 'image' ? (
                            <img
                              src={message.text}
                              alt='消息圖片'
                              className='max-w-full rounded-2xl shadow-lg'
                              onError={(e) => {
                                e.target.src = message.text;
                              }}
                            />
                          ) : (
                            <p className='text-sm whitespace-pre-wrap wrap-break-word leading-relaxed'>
                              {message.text}
                            </p>
                          )}
                          <div className='flex items-center justify-between mt-1.5'>
                            <p
                              className={`text-xs ${
                                isOwn ? 'text-white/50' : 'text-white/40'
                              }`}
                            >
                              {formatTime(message.timestamp)}
                            </p>
                            {isOwn && message.type !== 'image' && (
                              <div className='flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity'>
                                <Button
                                  isIconOnly
                                  size='sm'
                                  variant='light'
                                  onClick={() => {
                                    setEditingMessageId(message.id);
                                    setEditMessageContent(message.text);
                                  }}
                                  className='w-6 h-6 min-w-0 text-white/60 hover:text-white'
                                  title='編輯'
                                >
                                  <Edit2 className='w-3 h-3' />
                                </Button>
                                <Button
                                  isIconOnly
                                  size='sm'
                                  variant='light'
                                  onClick={() => {
                                    const numericId = message.id
                                      .toString()
                                      .startsWith('m')
                                      ? parseInt(
                                          message.id.toString().substring(1)
                                        )
                                      : message.id;
                                    handleDeleteMessage(numericId);
                                  }}
                                  className='w-6 h-6 min-w-0 text-red-400 hover:text-red-300'
                                  title='刪除'
                                >
                                  <Trash2 className='w-3 h-3' />
                                </Button>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* 輸入框 */}
      <MessageInput
        onSend={handleSend}
        onSendImage={handleSendImage}
        roomId={room?.id}
      />

      {/* 房間設置對話框 */}
      {showRoomSettings && room && (
        <RoomSettings
          room={room}
          onClose={() => setShowRoomSettings(false)}
          onRoomDeleted={onRoomDeleted}
          onRoomLeft={onRoomLeft}
        />
      )}
    </div>
  );
}
