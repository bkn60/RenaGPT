import {useEffect, useRef} from 'react';
import {ArrowUp, Square} from 'lucide-react';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isGenerating: boolean;
  onStop?: () => void;
  autoFocus?: boolean;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  isGenerating,
  onStop,
  autoFocus = false,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating && value.trim()) {
        onSubmit();
      }
    }
  };

  const canSend = value.trim().length > 0 && !isGenerating;

  return (
    <div className="w-full max-w-[48rem] mx-auto px-4 sm:px-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) onSubmit();
        }}
        className="relative flex flex-col rounded-[26px] bg-[#f4f4f4] dark:bg-[#2f2f2f] border border-black/10 dark:border-white/10 shadow-xs px-4 py-2.5 focus-within:border-black/25 dark:focus-within:border-white/25 transition-colors"
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="RenaGPT'ye bir mesaj gönder..."
            aria-label="Mesaj yazın"
            className="flex-1 max-h-[200px] py-1.5 bg-transparent resize-none text-[15px] leading-6 text-[#0d0d0d] dark:text-[#ececec] placeholder-[#737373] dark:placeholder-[#9b9b9b] focus:outline-none"
          />

          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              title="Durdur"
              aria-label="Yanıtı durdur"
              className="w-9 h-9 rounded-full bg-[#0d0d0d] dark:bg-white text-white dark:text-[#0d0d0d] flex items-center justify-center shrink-0 hover:opacity-85 transition-opacity"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              title="Gönder"
              aria-label="Mesaj gönder"
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all ${
                canSend
                  ? 'bg-[#0d0d0d] dark:bg-white text-white dark:text-[#0d0d0d] hover:opacity-85 cursor-pointer'
                  : 'bg-black/10 dark:bg-white/15 text-black/30 dark:text-white/30 cursor-not-allowed'
              }`}
            >
              <ArrowUp className="w-5 h-5 stroke-[2.2]" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
