import React, { useState, useEffect } from 'react';
import ChatList from './ChatList';
import ChatWindow from './ChatWindow';
import { useSocket } from '../hooks/useSocket';
import { useAuth } from '../contexts/AuthContext';
import { userAPI, roomAPI, messageAPI } from '../services/api';

export default function ChatApp() {
  const { user: currentUser, logout } = useAuth();
  const {
    isConnected,
    connectionStatus,
    sendMessage,
    onMessage,
    joinRoom,
    socketRef,
  } = useSocket();

  // 房間列表（從後端獲取）
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]); // 用於創建房間時選擇成員
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [loadingRooms, setLoadingRooms] = useState(true);

  // 未讀消息計數（從 localStorage 載入）
  const [unreadCounts, setUnreadCounts] = useState(() => {
    const saved = localStorage.getItem('unreadCounts');
    return saved ? JSON.parse(saved) : {};
  });

  // 從後端獲取房間列表
  const fetchRooms = async () => {
    if (!currentUser) return;

    setLoadingRooms(true);
    try {
      const roomsList = await roomAPI.getRooms();
      setRooms(roomsList);
    } catch (error) {
      console.error('獲取房間列表失敗:', error);
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, [currentUser]);

  // 獲取用戶列表（用於創建房間）
  useEffect(() => {
    const fetchUsers = async () => {
      if (!currentUser) return;

      try {
        const usersList = await userAPI.getUsers();
        setUsers(usersList);
      } catch (error) {
        console.error('獲取用戶列表失敗:', error);
      }
    };

    fetchUsers();
  }, [currentUser]);

  // 選擇房間
  const handleSelectRoom = (roomId) => {
    setActiveRoomId(roomId);
    // 清除該房間的未讀計數
    setUnreadCounts((prev) => {
      const newCounts = { ...prev };
      delete newCounts[roomId];
      localStorage.setItem('unreadCounts', JSON.stringify(newCounts));
      return newCounts;
    });
    // 加入 Socket 房間
    if (isConnected && joinRoom) {
      joinRoom(`room:${roomId}`);
    }
  };

  // 創建房間
  const handleCreateRoom = async (title, memberIds) => {
    if (!title.trim() || !memberIds || memberIds.length === 0) {
      return { success: false, message: '請輸入房間名稱並選擇至少一個成員' };
    }

    try {
      const newRoom = await roomAPI.createRoom(title.trim(), memberIds);
      // 重新獲取房間列表
      const roomsList = await roomAPI.getRooms();
      setRooms(roomsList);
      // 自動選擇新創建的房間
      setActiveRoomId(newRoom.id);
      if (isConnected && joinRoom) {
        joinRoom(`room:${newRoom.id}`);
      }
      return { success: true, room: newRoom };
    } catch (error) {
      console.error('創建房間失敗:', error);
      return {
        success: false,
        message: error.response?.data?.message || '創建房間失敗',
      };
    }
  };

  // 監聽 WebSocket 消息
  useEffect(() => {
    if (!isConnected) return;

    let lastMessageId = null; // 追蹤最後處理的消息 ID，避免重複處理

    const unsubscribe = onMessage((messageData, roomData) => {
      console.log('ChatApp 收到消息:', messageData, roomData);
      console.log('當前 activeRoomId:', activeRoomId);
      console.log('收到消息的房間 ID:', roomData?.id);
      console.log(
        '房間 ID 匹配:',
        activeRoomId && roomData && roomData.id === activeRoomId
      );

      // 檢查是否為重複消息
      if (lastMessageId === messageData?.id) {
        console.log('跳過重複消息，ID:', messageData.id);
        return;
      }
      lastMessageId = messageData?.id;

      // 後端發送的消息格式：message 對象和 room 對象
      // 如果收到新消息，重新載入當前房間的消息
      // 注意：roomData.id 是數字，activeRoomId 也可能是數字，需要確保類型一致
      const roomIdMatch =
        activeRoomId &&
        roomData &&
        (roomData.id === activeRoomId ||
          roomData.id === Number(activeRoomId) ||
          Number(roomData.id) === activeRoomId);

      if (roomIdMatch) {
        console.log(
          '觸發消息更新事件，房間 ID:',
          activeRoomId,
          '消息 ID:',
          messageData.id
        );
        // 觸發消息更新（ChatWindow 會重新載入）
        window.dispatchEvent(new Event('message-update'));
      } else {
        console.log(
          '不匹配當前房間，不觸發更新。activeRoomId:',
          activeRoomId,
          'roomData.id:',
          roomData?.id,
          '類型:',
          typeof activeRoomId,
          typeof roomData?.id
        );
        // 如果不在當前房間，增加未讀計數
        if (roomData && messageData) {
          const roomId = roomData.id;
          setUnreadCounts((prev) => {
            const newCount = (prev[roomId] || 0) + 1;
            const newCounts = { ...prev, [roomId]: newCount };
            localStorage.setItem('unreadCounts', JSON.stringify(newCounts));
            console.log(
              '增加未讀計數，房間 ID:',
              roomId,
              '未讀數量:',
              newCount
            );
            return newCounts;
          });
        }
      }

      // 更新房間列表的最後消息
      if (roomData && messageData) {
        setRooms((prevRooms) =>
          prevRooms.map((room) =>
            room.id === roomData.id
              ? {
                  ...room,
                  last_message: messageData,
                }
              : room
          )
        );
      }
    });

    // 監聽房間更新事件
    const handleRoomUpdated = (updatedRoom) => {
      setRooms((prevRooms) =>
        prevRooms.map((room) =>
          room.id === updatedRoom.id ? updatedRoom : room
        )
      );
    };

    // 監聽房間刪除事件
    const handleRoomDeletedSocket = (roomId) => {
      setRooms((prevRooms) => prevRooms.filter((r) => r.id !== roomId));
      if (activeRoomId === roomId) {
        setActiveRoomId(null);
      }
    };

    // 監聽成員離開事件
    const handleMemberLeft = ({ userId, roomId }) => {
      if (userId === currentUser?.id && roomId === activeRoomId) {
        setActiveRoomId(null);
      }
      // 重新載入房間列表
      fetchRooms();
    };

    // 監聽消息更新事件
    const handleMessageUpdated = (messageData, roomData) => {
      if (activeRoomId && roomData && roomData.id === activeRoomId) {
        window.dispatchEvent(new Event('message-update'));
      }
    };

    // 監聽消息刪除事件
    const handleMessageDeleted = ({ messageId, roomId }, roomData) => {
      if (activeRoomId && roomData && roomData.id === activeRoomId) {
        window.dispatchEvent(new Event('message-update'));
      }
    };

    if (isConnected && socketRef?.current) {
      socketRef.current.on('room_updated', handleRoomUpdated);
      socketRef.current.on('room_deleted', handleRoomDeletedSocket);
      socketRef.current.on('member_left', handleMemberLeft);
      socketRef.current.on('message_updated', handleMessageUpdated);
      socketRef.current.on('message_deleted', handleMessageDeleted);
    }

    return () => {
      if (unsubscribe) unsubscribe();
      if (socketRef?.current) {
        socketRef.current.off('room_updated', handleRoomUpdated);
        socketRef.current.off('room_deleted', handleRoomDeletedSocket);
        socketRef.current.off('member_left', handleMemberLeft);
        socketRef.current.off('message_updated', handleMessageUpdated);
        socketRef.current.off('message_deleted', handleMessageDeleted);
      }
    };
  }, [isConnected, onMessage, activeRoomId, currentUser, socketRef]);

  // 當選擇房間時，加入 Socket 房間
  useEffect(() => {
    if (activeRoomId && isConnected && joinRoom) {
      joinRoom(`room:${activeRoomId}`);
    }
  }, [activeRoomId, isConnected, joinRoom]);

  const handleSendMessage = async (text) => {
    if (!activeRoomId || !text.trim() || !currentUser) return;

    // 通過後端 API 發送消息到房間
    try {
      console.log('發送消息到房間:', activeRoomId, '內容:', text.trim());
      await messageAPI.sendMessage(activeRoomId, text.trim());
      console.log('消息發送成功，等待後端處理後更新');

      // 發送成功後，等待一小段時間確保後端已保存，然後觸發更新
      // 使用較長的延遲確保數據庫已保存
      setTimeout(() => {
        console.log('觸發消息更新事件');
        window.dispatchEvent(new Event('message-update'));
      }, 300);
    } catch (error) {
      console.error('發送消息失敗:', error);
    }

    // 通過 WebSocket 發送消息（後端會廣播給房間內所有連接的客戶端）
    if (isConnected) {
      sendMessage(text.trim());
    }
  };

  const handleRoomDeleted = (roomId) => {
    // 從房間列表中移除
    setRooms((prevRooms) => prevRooms.filter((r) => r.id !== roomId));
    // 如果當前房間被刪除，清空活動房間
    if (activeRoomId === roomId) {
      setActiveRoomId(null);
    }
  };

  const handleRoomLeft = (roomId) => {
    // 從房間列表中移除
    setRooms((prevRooms) => prevRooms.filter((r) => r.id !== roomId));
    // 如果當前房間被離開，清空活動房間
    if (activeRoomId === roomId) {
      setActiveRoomId(null);
    }
  };

  const activeRoom = rooms.find((room) => room.id === activeRoomId);

  return (
    <div className='h-screen flex bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 relative overflow-hidden'>
      {/* Apple 風格背景動態效果 */}
      <div className='absolute inset-0 overflow-hidden pointer-events-none'>
        <div className='absolute top-0 left-0 w-[600px] h-[600px] bg-indigo-500/10 rounded-full filter blur-[120px] animate-float'></div>
        <div
          className='absolute top-0 right-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full filter blur-[120px] animate-float'
          style={{ animationDelay: '2s' }}
        ></div>
        <div
          className='absolute bottom-0 left-1/2 w-[400px] h-[400px] bg-blue-500/10 rounded-full filter blur-[120px] animate-float'
          style={{ animationDelay: '4s' }}
        ></div>
      </div>

      <div className='w-80 border-r border-white/10 glass relative z-10'>
        <ChatList
          rooms={rooms}
          users={users}
          activeRoomId={activeRoomId}
          onSelectRoom={handleSelectRoom}
          onCreateRoom={handleCreateRoom}
          currentUser={currentUser}
          connectionStatus={connectionStatus}
          loadingRooms={loadingRooms}
          onLogout={logout}
          unreadCounts={unreadCounts}
        />
      </div>
      <div className='flex-1 flex flex-col relative z-10'>
        {activeRoom ? (
          <ChatWindow
            room={activeRoom}
            currentUser={currentUser}
            onSendMessage={handleSendMessage}
            onRoomDeleted={handleRoomDeleted}
            onRoomLeft={handleRoomLeft}
          />
        ) : (
          <div className='flex-1 flex items-center justify-center glass-light'>
            <div className='text-center animate-fade-in'>
              <div className='text-8xl mb-6 animate-float opacity-30'>💬</div>
              <h2 className='text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 mb-3 neon-blue'>
                選擇一個聊天開始對話
              </h2>
              <p className='text-cyan-300/70 text-lg'>
                從左側選擇一個聯繫人開始聊天
              </p>
              <div className='mt-8 flex justify-center gap-2'>
                <div className='w-2 h-2 bg-cyan-400 rounded-full animate-pulse'></div>
                <div
                  className='w-2 h-2 bg-blue-400 rounded-full animate-pulse'
                  style={{ animationDelay: '0.2s' }}
                ></div>
                <div
                  className='w-2 h-2 bg-purple-400 rounded-full animate-pulse'
                  style={{ animationDelay: '0.4s' }}
                ></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
