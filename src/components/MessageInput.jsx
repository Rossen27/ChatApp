import React, { useState, useRef } from 'react';
import { Button, Input } from '@heroui/react';
import { Image, Send, Loader2 } from 'lucide-react';
import { useSocket } from '../hooks/useSocket';

export default function MessageInput({ onSend, onSendImage, roomId }) {
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef(null);
  const { isConnected, sendMessage } = useSocket();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (message.trim() && !isSending) {
      const messageText = message.trim();
      setMessage('');
      setIsSending(true);

      // 先調用 onSend 更新 UI，讓用戶立即看到消息
      onSend(messageText);

      // 通過 WebSocket 發送消息（如果已連接）
      if (isConnected) {
        const sent = sendMessage({
          text: messageText,
          timestamp: new Date().toISOString(),
        });

        if (!sent) {
          console.warn('WebSocket 未連接，消息僅保存在本地');
        }
      } else {
        console.warn('WebSocket 未連接，消息僅保存在本地');
      }

      setIsSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 檢查是否為圖片文件
    if (!file.type.startsWith('image/')) {
      alert('請選擇圖片文件');
      return;
    }

    // 檢查文件大小（限制為 5MB）
    if (file.size > 5 * 1024 * 1024) {
      alert('圖片大小不能超過 5MB');
      return;
    }

    if (onSendImage && roomId) {
      setIsUploadingImage(true);
      onSendImage(file)
        .then(() => {
          console.log('圖片發送成功');
        })
        .catch((error) => {
          console.error('圖片發送失敗:', error);
          alert('圖片發送失敗，請重試');
        })
        .finally(() => {
          setIsUploadingImage(false);
          // 重置文件輸入
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        });
    }
  };

  const handleImageButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className='p-5 border-t border-white/10 glass relative'>
      <form onSubmit={handleSubmit} className='flex gap-3'>
        {/* 隱藏的文件輸入 */}
        <input
          ref={fileInputRef}
          type='file'
          accept='image/*'
          onChange={handleImageSelect}
          className='hidden'
        />
        
        {/* 圖片上傳按鈕 - Apple 風格 */}
        <button
          type='button'
          onClick={handleImageButtonClick}
          disabled={isUploadingImage}
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 ${
            !isUploadingImage
              ? 'bg-white/10 hover:bg-white/15 text-white border border-white/20 backdrop-blur-xl'
              : 'bg-white/5 text-white/40 cursor-not-allowed border border-white/10'
          }`}
          title='上傳圖片'
        >
          {isUploadingImage ? (
            <Loader2 className='w-5 h-5 animate-spin' />
          ) : (
            <Image className='w-5 h-5' />
          )}
        </button>
        
        <div className='flex-1'>
          <Input
            type='text'
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder='輸入消息...'
            classNames={{
              base: 'w-full',
              input: 'text-white placeholder:text-white/40 text-sm',
              inputWrapper: 'bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/20 focus-within:bg-white/8 focus-within:border-white/30 rounded-xl backdrop-blur-xl transition-all duration-200',
            }}
            endContent={
              message.trim() && (
                <div className='w-2 h-2 bg-indigo-400 rounded-full animate-pulse shadow-lg shadow-indigo-400/50'></div>
              )
            }
          />
        </div>
        <Button
          type='submit'
          disabled={!message.trim() || isSending}
          className='px-6 py-3 bg-indigo-500/90 hover:bg-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/20 transition-all duration-200'
          isLoading={isSending}
          endContent={!isSending && <Send className='w-4 h-4' />}
        >
          {isSending ? '發送中...' : '發送'}
        </Button>
      </form>
    </div>
  );
}
