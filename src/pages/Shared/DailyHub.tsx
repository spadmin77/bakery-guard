import {PageHeader} from '../../components/PageHeader'
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../lib/permissions';
import { useLanguage } from '../../hooks/useLanguage';
import { useRealtime } from '../../hooks/useRealtime';
import { vibrateConfirm } from '../../lib/haptics';
import { storage } from '../../lib/storage';
import { LoadingScreen } from '../../components/ui/LoadingScreen';
import type { HubMessage } from '../../types';

export const DailyHub: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const messages = useRealtime<HubMessage[]>('hub_messages');

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !user || sending) return;

    const nextMessage: HubMessage = {
      id: crypto.randomUUID(),
      sender_id: user.id,
      sender_name: user.name,
      sender_role: user.role,
      sender_avatar_url: user.avatar_url,
      message: message.trim(),
      created_at: new Date().toISOString()
    };

    vibrateConfirm();
    setSending(true);
    try {
      await storage.add('hub_messages', nextMessage);
      setMessage('');
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  if (messages === undefined) return <LoadingScreen />;

  return (
    <div className="min-h-screen bg-[#faf9f6] dark:bg-[#0f1115] pb-32">
      {/* Header */}
      <PageHeader title={t('dailyHub')}></PageHeader>

      <main className="narrow">
        <div
          ref={scrollRef}
          className="glass dark:glass-dark rounded-[2.5rem] p-4 h-[calc(100dvh-260px)] overflow-y-auto space-y-4 mb-4 scroll-smooth custom-scrollbar"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 ">
              <span className="material-symbols-outlined text-6xl mb-4 text-primary/40">chat_bubble</span>
              <p className="font-bold text-slate-500 dark:text-slate-400">{t('hubEmpty')}</p>
            </div>
          ) : (
            [...messages]
              .sort((a, b) => a.created_at.localeCompare(b.created_at))
              .map((msg) => {
                const isMe = msg.sender_id === user?.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    {!isMe && (
                      <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 mb-1 ml-4 px-1">
                        {msg.sender_name} • {msg.sender_role}
                      </span>
                    )}
                    <div className={`flex gap-2 max-w-[85%] ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                      {!isMe && (
                        <div className="flex-shrink-0 mt-auto">
                          {msg.sender_avatar_url ? (
                            <img
                              src={msg.sender_avatar_url}
                              alt={msg.sender_name}
                              className="w-8 h-8 rounded-full border border-primary/20 object-cover"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black">
                              {msg.sender_name[0]}
                            </div>
                          )}
                        </div>
                      )}
                      <div className={`px-4 py-3 rounded-2xl text-sm font-bold shadow-sm ${
                        isMe
                          ? 'bg-primary text-white rounded-tr-none'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-none border border-slate-100 dark:border-slate-700'
                      }`}>
                        {msg.message}
                        <div className={`text-[8px] mt-1.5  text-right ${isMe ? 'text-white/80' : 'text-slate-400'}`}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
          )}
        </div>

        {/* Message Input */}
        {can(user, 'chat.send') && <div className="chat-compose">
          <form
            onSubmit={handleSend}
            className="glass dark:glass-dark rounded-full p-2 flex items-center gap-2 border border-primary/20 shadow-xl"
          >
            <input
              type="text"
              value={message}
              maxLength={2000}
              onChange={(e) => setMessage(e.target.value)}
              aria-label={t('typeMessage')} placeholder={t('typeMessage')}
              className="flex-1 bg-transparent border-none outline-none px-4 py-2 text-sm font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
            />
            <button
              type="submit"
              aria-label={t('send')}
              disabled={!message.trim() || sending}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                message.trim() && !sending
                  ? 'bg-primary text-white shadow-lg active:scale-90'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              <span className="material-symbols-outlined">{sending ? 'sync' : 'send'}</span>
            </button>
          </form>
        </div>}
      </main>
    </div>
  );
};
