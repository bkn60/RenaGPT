import {useEffect, useRef, useState} from 'react';
import {
  Check,
  ChevronDown,
  Moon,
  PanelLeft,
  SquarePen,
  Sun,
} from 'lucide-react';
import {ChatComposer} from './components/ChatComposer';
import {ChatMessage} from './components/ChatMessage';
import {RenaAvatar} from './components/RenaAvatar';
import {Sidebar} from './components/Sidebar';
import {ChatSession, FeedbackState, Message, ThemeMode} from './types/chat';

const STORAGE_CHATS_KEY = 'renagpt_chats_v1';
const STORAGE_ACTIVE_KEY = 'renagpt_active_chat_v1';
const STORAGE_THEME_KEY = 'renagpt_theme_v1';
const RENA_FIXED_REPLY = 'senin ben allahını sikeyim';

const STARTER_PROMPTS = [
  'Evrenin sırrı nedir?',
  'Bana Python ile bir kod yaz',
  'Bugün akşam ne yemek yapsam?',
  'Kuantum fiziğini kısaca açıkla',
];

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function makeTitleFromPrompt(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Yeni sohbet';
  return cleaned.length > 42 ? `${cleaned.slice(0, 42)}...` : cleaned;
}

function getThinkingDurationMs(promptText: string): number {
  const len = promptText.trim().length;
  const clamped = Math.min(len, 320);
  const baseMs = 1200 + Math.sqrt(clamped) * 190;
  const jitterMs = (Math.random() - 0.5) * 300;
  return Math.round(Math.max(1200, Math.min(4800, baseMs + jitterMs)));
}

function loadSavedChats(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_CHATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'dark';
}

export default function App() {
  const [chats, setChats] = useState<ChatSession[]>(() => loadSavedChats());
  const [activeChatId, setActiveChatId] = useState<string | null>(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_ACTIVE_KEY);
      const savedChats = loadSavedChats();
      if (savedId && savedChats.some((c) => c.id === savedId)) {
        return savedId;
      }
      return null;
    } catch {
      return null;
    }
  });
  const [theme, setTheme] = useState<ThemeMode>(() => loadSavedTheme());
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [composerText, setComposerText] = useState('');
  const [streamingInfo, setStreamingInfo] = useState<{
    chatId: string;
    messageId: string;
    phase: 'thinking' | 'typing';
    visibleChars: number;
  } | null>(null);

  const modelMenuRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const streamTimerRef = useRef<number | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  // Persist chats and activeChatId
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(chats));
    } catch {
      // Ignore
    }
  }, [chats]);

  useEffect(() => {
    try {
      if (activeChatId) {
        localStorage.setItem(STORAGE_ACTIVE_KEY, activeChatId);
      } else {
        localStorage.removeItem(STORAGE_ACTIVE_KEY);
      }
    } catch {
      // Ignore
    }
  }, [activeChatId]);

  // Close model dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Cleanup streaming timer on unmount
  useEffect(() => {
    return () => {
      if (streamTimerRef.current !== null) {
        window.clearTimeout(streamTimerRef.current);
      }
    };
  }, []);

  const activeChat = chats.find((c) => c.id === activeChatId) ?? null;

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [activeChat?.messages.length, streamingInfo?.phase, streamingInfo?.visibleChars]);

  const stopStreaming = () => {
    if (streamTimerRef.current !== null) {
      window.clearTimeout(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setStreamingInfo(null);
  };

  const runRenaReplyStream = (
    chatId: string,
    assistantMessageId: string,
    promptText: string
  ) => {
    stopStreaming();

    const thinkingMs = getThinkingDurationMs(promptText);
    const totalLength = RENA_FIXED_REPLY.length;
    let step = 0;

    setStreamingInfo({
      chatId,
      messageId: assistantMessageId,
      phase: 'thinking',
      visibleChars: 0,
    });

    const tick = () => {
      step += 1;
      if (step >= totalLength) {
        setStreamingInfo(null);
        streamTimerRef.current = null;
        return;
      }
      setStreamingInfo({
        chatId,
        messageId: assistantMessageId,
        phase: 'typing',
        visibleChars: step,
      });
      streamTimerRef.current = window.setTimeout(tick, 40);
    };

    streamTimerRef.current = window.setTimeout(() => {
      setStreamingInfo({
        chatId,
        messageId: assistantMessageId,
        phase: 'typing',
        visibleChars: 1,
      });
      step = 1;
      streamTimerRef.current = window.setTimeout(tick, 40);
    }, thinkingMs);
  };

  const handleNewChat = () => {
    stopStreaming();
    setActiveChatId(null);
    setComposerText('');
  };

  const handleSendMessage = (overrideText?: string) => {
    const text = (overrideText ?? composerText).trim();
    if (!text || streamingInfo) return;

    const now = Date.now();
    const userMessage: Message = {
      id: createId(),
      role: 'user',
      content: text,
      createdAt: now,
    };
    const assistantMessage: Message = {
      id: createId(),
      role: 'assistant',
      content: RENA_FIXED_REPLY,
      createdAt: now + 1,
      feedback: 'none',
    };

    let targetChatId = activeChatId;

    if (!targetChatId || !chats.some((c) => c.id === targetChatId)) {
      const newChat: ChatSession = {
        id: createId(),
        title: makeTitleFromPrompt(text),
        messages: [userMessage, assistantMessage],
        createdAt: now,
        updatedAt: now,
      };
      targetChatId = newChat.id;
      setChats((prev) => [newChat, ...prev]);
      setActiveChatId(newChat.id);
    } else {
      const currentId = targetChatId;
      setChats((prev) =>
        prev
          .map((chat) =>
            chat.id === currentId
              ? {
                  ...chat,
                  title:
                    chat.messages.length === 0 ? makeTitleFromPrompt(text) : chat.title,
                  messages: [...chat.messages, userMessage, assistantMessage],
                  updatedAt: now,
                }
              : chat
          )
          .sort((a, b) => b.updatedAt - a.updatedAt)
      );
    }

    if (!overrideText) {
      setComposerText('');
    }
    runRenaReplyStream(targetChatId, assistantMessage.id, text);
  };

  const handleRegenerate = () => {
    if (!activeChat || streamingInfo) return;
    const lastAssistantIndex = [...activeChat.messages]
      .map((m) => m.role)
      .lastIndexOf('assistant');
    if (lastAssistantIndex === -1) return;

    const lastAssistant = activeChat.messages[lastAssistantIndex];
    const precedingUser = [...activeChat.messages.slice(0, lastAssistantIndex)]
      .reverse()
      .find((m) => m.role === 'user');
    const refreshedId = createId();
    const now = Date.now();
    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== activeChat.id) return chat;
        const idx = chat.messages.findIndex((m) => m.id === lastAssistant.id);
        if (idx === -1) return chat;
        const nextMessages = [...chat.messages];
        nextMessages[idx] = {
          id: refreshedId,
          role: 'assistant',
          content: RENA_FIXED_REPLY,
          createdAt: now,
          feedback: 'none',
        };
        return {...chat, messages: nextMessages, updatedAt: now};
      })
    );
    runRenaReplyStream(activeChat.id, refreshedId, precedingUser?.content ?? '');
  };

  const handleFeedback = (messageId: string, feedback: FeedbackState) => {
    if (!activeChat) return;
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === activeChat.id
          ? {
              ...chat,
              messages: chat.messages.map((m) =>
                m.id === messageId ? {...m, feedback} : m
              ),
            }
          : chat
      )
    );
  };

  const handleDeleteChat = (id: string) => {
    if (streamingInfo?.chatId === id) {
      stopStreaming();
    }
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (activeChatId === id) {
      setActiveChatId(null);
    }
  };

  const handleRenameChat = (id: string, title: string) => {
    setChats((prev) =>
      prev.map((chat) => (chat.id === id ? {...chat, title} : chat))
    );
  };

  const isEmptyState = !activeChat || activeChat.messages.length === 0;
  const lastAssistantId = activeChat
    ? [...activeChat.messages].reverse().find((m) => m.role === 'assistant')?.id
    : undefined;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white dark:bg-[#212121] text-[#0d0d0d] dark:text-[#ececec]">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={(id) => {
          stopStreaming();
          setActiveChatId(id);
        }}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onRenameChat={handleRenameChat}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        {/* Top Bar */}
        <header className="h-14 px-3 sm:px-4 flex items-center justify-between gap-4 shrink-0 z-20">
          <div className="flex items-center gap-1 min-w-0">
            {!sidebarOpen && (
              <>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  title="Kenar çubuğunu aç"
                  aria-label="Kenar çubuğunu aç"
                  className="p-2 rounded-lg text-[#5d5d5d] dark:text-[#b4b4b4] hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#0d0d0d] dark:hover:text-white transition-colors shrink-0"
                >
                  <PanelLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNewChat}
                  title="Yeni sohbet"
                  aria-label="Yeni sohbet"
                  className="p-2 rounded-lg text-[#5d5d5d] dark:text-[#b4b4b4] hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#0d0d0d] dark:hover:text-white transition-colors shrink-0"
                >
                  <SquarePen className="w-5 h-5" />
                </button>
              </>
            )}

            {sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                title="Kenar çubuğunu aç"
                aria-label="Kenar çubuğunu aç"
                className="p-2 rounded-lg md:hidden text-[#5d5d5d] dark:text-[#b4b4b4] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0"
              >
                <PanelLeft className="w-5 h-5" />
              </button>
            )}

            {/* Model Selector Dropdown */}
            <div className="relative" ref={modelMenuRef}>
              <button
                type="button"
                onClick={() => setModelMenuOpen((prev) => !prev)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-base font-semibold text-[#0d0d0d] dark:text-[#ececec] hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                <span>RenaGPT</span>
                <ChevronDown className="w-4 h-4 text-[#737373] dark:text-[#9b9b9b]" />
              </button>

              {modelMenuOpen && (
                <div className="absolute left-0 mt-1.5 w-72 rounded-2xl bg-white dark:bg-[#2f2f2f] border border-black/10 dark:border-white/10 shadow-xl p-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => setModelMenuOpen(false)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-left transition-colors"
                  >
                    <RenaAvatar size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-[#0d0d0d] dark:text-[#ececec]">
                        RenaGPT
                      </div>
                      <div className="text-xs text-[#737373] dark:text-[#9b9b9b] truncate">
                        Günlük görevler için ideal
                      </div>
                    </div>
                    <Check className="w-4 h-4 text-[#0d0d0d] dark:text-white shrink-0" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? 'Açık tema' : 'Koyu tema'}
              aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
              className="p-2 rounded-lg text-[#5d5d5d] dark:text-[#b4b4b4] hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#0d0d0d] dark:hover:text-white transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={handleNewChat}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-[#0d0d0d] dark:text-[#ececec] hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <SquarePen className="w-4 h-4" />
              <span>Yeni sohbet</span>
            </button>
          </div>
        </header>

        {/* Empty / New Chat View vs Active Chat Thread */}
        {isEmptyState ? (
          <main className="flex-1 flex flex-col items-center justify-center px-4 pb-10 overflow-y-auto">
            <div className="w-full max-w-[48rem] flex flex-col items-center">
              <RenaAvatar size="lg" className="mb-5 shadow-sm" />
              <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-center text-[#0d0d0d] dark:text-[#ececec] mb-7 text-balance">
                Bugün nasıl yardımcı olabilirim?
              </h1>

              <div className="w-full">
                <ChatComposer
                  value={composerText}
                  onChange={setComposerText}
                  onSubmit={() => handleSendMessage()}
                  isGenerating={Boolean(streamingInfo)}
                  onStop={stopStreaming}
                  autoFocus
                />
              </div>

              {/* Starter Prompts */}
              <div className="w-full max-w-[48rem] px-4 sm:px-6 mt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSendMessage(prompt)}
                      className="text-left px-4 py-3 rounded-2xl border border-black/10 dark:border-white/10 bg-transparent hover:bg-black/[0.03] dark:hover:bg-white/[0.05] text-sm text-[#3d3d3d] dark:text-[#c9c9c9] transition-colors truncate"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </main>
        ) : (
          <>
            <main className="flex-1 overflow-y-auto pt-2 pb-6">
              {activeChat.messages.map((msg) => {
                const isThisActive =
                  streamingInfo?.chatId === activeChat.id &&
                  streamingInfo?.messageId === msg.id;
                const isThisThinking = isThisActive && streamingInfo?.phase === 'thinking';
                const isThisTyping = isThisActive && streamingInfo?.phase === 'typing';

                const displayedMessage = isThisTyping
                  ? {
                      ...msg,
                      content: msg.content.slice(0, streamingInfo.visibleChars),
                    }
                  : msg;

                return (
                  <ChatMessage
                    key={msg.id}
                    message={displayedMessage}
                    isThinking={isThisThinking}
                    isStreaming={isThisTyping}
                    isLastAssistant={msg.id === lastAssistantId}
                    onFeedback={handleFeedback}
                    onRegenerate={handleRegenerate}
                  />
                );
              })}
              <div ref={messagesEndRef} />
            </main>

            <footer className="shrink-0 pt-2 pb-3 bg-white dark:bg-[#212121]">
              <ChatComposer
                value={composerText}
                onChange={setComposerText}
                onSubmit={() => handleSendMessage()}
                isGenerating={Boolean(streamingInfo)}
                onStop={stopStreaming}
              />
              <p className="text-center text-xs text-[#737373] dark:text-[#8e8e8e] mt-2 px-4">
                RenaGPT hata yapabilir. Önemli bilgileri kontrol edin.
              </p>
            </footer>
          </>
        )}

        {isEmptyState && (
          <footer className="shrink-0 pb-3 px-4">
            <p className="text-center text-xs text-[#737373] dark:text-[#8e8e8e]">
              RenaGPT hata yapabilir. Önemli bilgileri kontrol edin.
            </p>
          </footer>
        )}
      </div>
    </div>
  );
}
