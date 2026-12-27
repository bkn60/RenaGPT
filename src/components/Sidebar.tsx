import {useEffect, useRef, useState} from 'react';
import {
  Check,
  MessageSquare,
  Moon,
  PanelLeftClose,
  Pencil,
  Search,
  SquarePen,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {ChatSession, ThemeMode} from '../types/chat';
import {RenaAvatar} from './RenaAvatar';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  chats: ChatSession[];
  activeChatId: string | null;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

interface ChatGroup {
  label: string;
  items: ChatSession[];
}

function groupChatsByDate(chats: ChatSession[]): ChatGroup[] {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfSevenDays = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const today: ChatSession[] = [];
  const yesterday: ChatSession[] = [];
  const sevenDays: ChatSession[] = [];
  const older: ChatSession[] = [];

  for (const chat of chats) {
    if (chat.updatedAt >= startOfToday) {
      today.push(chat);
    } else if (chat.updatedAt >= startOfYesterday) {
      yesterday.push(chat);
    } else if (chat.updatedAt >= startOfSevenDays) {
      sevenDays.push(chat);
    } else {
      older.push(chat);
    }
  }

  const groups: ChatGroup[] = [];
  if (today.length > 0) groups.push({label: 'Bugün', items: today});
  if (yesterday.length > 0) groups.push({label: 'Dün', items: yesterday});
  if (sevenDays.length > 0) groups.push({label: 'Önceki 7 Gün', items: sevenDays});
  if (older.length > 0) groups.push({label: 'Daha Eski', items: older});
  return groups;
}

export function Sidebar({
  isOpen,
  onClose,
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onRenameChat,
  theme,
  onToggleTheme,
}: SidebarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const editInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  const filteredChats = searchQuery.trim()
    ? chats.filter((c) => c.title.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : chats;

  const groupedChats = groupChatsByDate(filteredChats);

  const commitRename = (id: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      onRenameChat(id, trimmed);
    }
    setEditingId(null);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Sohbet geçmişi"
        className={`fixed md:static inset-y-0 left-0 z-50 flex flex-col bg-[#f9f9f9] dark:bg-[#171717] text-[#0d0d0d] dark:text-[#ececec] border-r border-black/5 dark:border-white/5 transition-all duration-200 ease-out overflow-hidden shrink-0 ${
          isOpen
            ? 'w-[260px] translate-x-0'
            : 'w-[260px] -translate-x-full md:w-0 md:translate-x-0 md:border-r-0'
        }`}
      >
        <div className="flex flex-col h-full w-[260px]">
          {/* Sidebar top controls */}
          <div className="flex items-center justify-between px-3 pt-3 pb-2 h-14 shrink-0">
            <button
              type="button"
              onClick={onClose}
              title="Kenar çubuğunu kapat"
              aria-label="Kenar çubuğunu kapat"
              className="p-2 rounded-lg text-[#5d5d5d] dark:text-[#b4b4b4] hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#0d0d0d] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 dark:focus-visible:ring-white/30"
            >
              <PanelLeftClose className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((prev) => !prev);
                  setSearchQuery('');
                }}
                title="Sohbetlerde ara"
                aria-label="Sohbetlerde ara"
                className={`p-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 dark:focus-visible:ring-white/30 ${
                  searchOpen
                    ? 'bg-black/10 dark:bg-white/15 text-[#0d0d0d] dark:text-white'
                    : 'text-[#5d5d5d] dark:text-[#b4b4b4] hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#0d0d0d] dark:hover:text-white'
                }`}
              >
                <Search className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onNewChat();
                  if (window.innerWidth < 768) onClose();
                }}
                title="Yeni sohbet"
                aria-label="Yeni sohbet"
                className="p-2 rounded-lg text-[#5d5d5d] dark:text-[#b4b4b4] hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#0d0d0d] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 dark:focus-visible:ring-white/30"
              >
                <SquarePen className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Search input when active */}
          {searchOpen && (
            <div className="px-3 pb-2 shrink-0">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 absolute left-3 text-[#8e8e8e] pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Sohbet ara..."
                  className="w-full pl-9 pr-8 py-1.5 text-sm rounded-lg bg-black/5 dark:bg-white/10 text-[#0d0d0d] dark:text-[#ececec] placeholder-[#8e8e8e] focus:outline-none focus:ring-1 focus:ring-black/20 dark:focus:ring-white/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Aramayı temizle"
                    className="absolute right-2 p-0.5 text-[#8e8e8e] hover:text-[#0d0d0d] dark:hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Primary Sidebar Quick Action */}
          <div className="px-2 pb-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onNewChat();
                if (window.innerWidth < 768) onClose();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium text-[#0d0d0d] dark:text-[#ececec] hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <RenaAvatar size="sm" className="w-6 h-6" />
              <span>RenaGPT</span>
              <SquarePen className="w-4 h-4 ml-auto text-[#737373] dark:text-[#9b9b9b]" />
            </button>
          </div>

          {/* Scrollable Chat History */}
          <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-5">
            {groupedChats.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <MessageSquare className="w-5 h-5 mx-auto mb-2 text-[#8e8e8e] opacity-60" />
                <p className="text-xs text-[#737373] dark:text-[#8e8e8e]">
                  {searchQuery ? 'Eşleşen sohbet bulunamadı.' : 'Henüz sohbet geçmişi yok.'}
                </p>
              </div>
            ) : (
              groupedChats.map((group) => (
                <div key={group.label}>
                  <div className="px-2.5 pb-1.5 text-xs font-medium text-[#737373] dark:text-[#8e8e8e]">
                    {group.label}
                  </div>
                  <ul className="space-y-0.5">
                    {group.items.map((chat) => {
                      const isActive = chat.id === activeChatId;
                      const isEditing = editingId === chat.id;

                      return (
                        <li key={chat.id} className="group relative">
                          {isEditing ? (
                            <div className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-black/10 dark:bg-white/10">
                              <input
                                ref={editInputRef}
                                type="text"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitRename(chat.id);
                                  if (e.key === 'Escape') setEditingId(null);
                                }}
                                onBlur={() => commitRename(chat.id)}
                                className="flex-1 min-w-0 bg-transparent text-sm text-[#0d0d0d] dark:text-white focus:outline-none"
                              />
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  commitRename(chat.id);
                                }}
                                aria-label="Kaydet"
                                className="p-1 text-[#0d0d0d] dark:text-white"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div
                              className={`flex items-center rounded-lg transition-colors ${
                                isActive
                                  ? 'bg-black/8 dark:bg-[#2f2f2f]'
                                  : 'hover:bg-black/5 dark:hover:bg-[#212121]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectChat(chat.id);
                                  if (window.innerWidth < 768) onClose();
                                }}
                                className="flex-1 min-w-0 text-left px-2.5 py-2 text-sm truncate text-[#0d0d0d] dark:text-[#ececec] focus-visible:outline-none"
                              >
                                {chat.title}
                              </button>

                              <div
                                className={`flex items-center pr-1.5 gap-0.5 shrink-0 transition-opacity ${
                                  isActive
                                    ? 'opacity-100'
                                    : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingId(chat.id);
                                    setEditingTitle(chat.title);
                                  }}
                                  title="Yeniden adlandır"
                                  aria-label="Yeniden adlandır"
                                  className="p-1.5 rounded-md text-[#737373] dark:text-[#9b9b9b] hover:text-[#0d0d0d] dark:hover:text-white"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteChat(chat.id);
                                  }}
                                  title="Sohbeti sil"
                                  aria-label="Sohbeti sil"
                                  className="p-1.5 rounded-md text-[#737373] dark:text-[#9b9b9b] hover:text-red-600 dark:hover:text-red-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))
            )}
          </div>

          {/* Sidebar Footer */}
          <div className="p-2 border-t border-black/5 dark:border-white/5 shrink-0">
            <div className="flex items-center justify-between px-2 py-1.5 rounded-lg">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#10a37f] text-white font-semibold text-xs flex items-center justify-center shrink-0">
                  K
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">Kullanıcı</div>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleTheme}
                title={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
                aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
                className="p-2 rounded-lg text-[#5d5d5d] dark:text-[#b4b4b4] hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#0d0d0d] dark:hover:text-white transition-colors shrink-0"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
