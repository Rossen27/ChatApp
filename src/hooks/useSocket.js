import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:8080';

export function useSocket() {
  // 檢查是否有 token 來決定初始狀態
  const hasToken = useMemo(() => !!localStorage.getItem('jwt'), []);

  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(
    hasToken ? 'disconnected' : 'disconnected'
  );
  const socketRef = useRef(null);

  useEffect(() => {
    // 獲取 JWT token
    const token = localStorage.getItem('jwt');

    if (!token) {
      // 如果沒有 token，不創建連接
      return;
    }

    // 創建 Socket.IO 連接（注意：Socket.IO 使用 http:// 而不是 ws://）
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      auth: {
        token: token, // 可以將 token 傳遞給服務器（如果後端需要）
      },
    });

    socketRef.current = socket;

    // 連接成功
    socket.on('connect', () => {
      console.log('WebSocket 已連接:', socket.id);
      setIsConnected(true);
      setConnectionStatus('connected');
    });

    // 連接斷開
    socket.on('disconnect', (reason) => {
      console.log('WebSocket 已斷開:', reason);
      setIsConnected(false);
      setConnectionStatus('disconnected');
    });

    // 重新連接中
    socket.on('reconnect_attempt', (attemptNumber) => {
      console.log('嘗試重新連接:', attemptNumber);
      setConnectionStatus('connecting');
    });

    // 重新連接成功
    socket.on('reconnect', (attemptNumber) => {
      console.log('重新連接成功:', attemptNumber);
      setIsConnected(true);
      setConnectionStatus('connected');
    });

    // 連接錯誤
    socket.on('connect_error', (error) => {
      console.error('WebSocket 連接錯誤:', error);
      setConnectionStatus('disconnected');
    });

    // 清理函數
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []); // 當 token 改變時重新連接

  // 發送消息
  const sendMessage = (message) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('message', message);
      return true;
    }
    return false;
  };

  // 訂閱消息事件（後端發送 message 和 room）
  const onMessage = useCallback((callback) => {
    if (!socketRef.current) {
      console.warn('Socket 尚未初始化，無法訂閱消息');
      return () => {};
    }

    const messageHandler = (message, room) => {
      console.log('收到 Socket 消息:', message, room);
      callback(message, room);
    };

    console.log('設置 Socket 消息監聽器');
    socketRef.current.on('message', messageHandler);

    return () => {
      if (socketRef.current) {
        console.log('移除 Socket 消息監聽器');
        socketRef.current.off('message', messageHandler);
      }
    };
  }, []);

  // 加入房間（可選功能）
  const joinRoom = (roomId) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('join_room', roomId);
    }
  };

  // 離開房間（可選功能）
  const leaveRoom = (roomId) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('leave_room', roomId);
    }
  };

  return {
    isConnected,
    connectionStatus,
    sendMessage,
    onMessage,
    joinRoom,
    leaveRoom,
    socketRef,
  };
}
