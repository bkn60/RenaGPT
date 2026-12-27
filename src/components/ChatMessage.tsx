import {useState} from 'react';
import {Check, Copy, RotateCcw, ThumbsDown, ThumbsUp} from 'lucide-react';
import {FeedbackState, Message} from '../types/chat';
import {RenaAvatar} from './RenaAvatar';

interface ChatMessageProps {
  message: Message;
  isThinking?: boolean;
  isStreaming?: boolean;
  isLastAssistant?: boolean;
  onFeedback?: (messageId: string, feedback: FeedbackState) => void;
  onRegenerate?: () => void;
}

export function ChatMessage({
  message,
  isThinking = false,
  isStreaming = false,
  isLastAssistant = false,
  onFeedback,
  onRegenerate,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  };

  if (message.role === 'user') {
    return (
      <div className="w-full py-3">
        <div className="max-w-[48rem] mx-auto px-4 sm:px-6 flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl px-5 py-2.5 bg-[#f4f4f4] dark:bg-[#2f2f2f] text-[#0d0d0d] dark:text-[#ececec] text-[15px] leading-relaxed whitespace-pre-wrap break-words">
            {message.content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-3 group">
      <div className="max-w-[48rem] mx-auto px-4 sm:px-6 flex items-start gap-4">
        <RenaAvatar size="md" className="mt-0.5" />

        <div className="flex-1 min-w-0">
          {isThinking ? (
            <div
              className="flex items-center gap-2.5 h-8 text-[15px] font-medium select-none"
              role="status"
              aria-live="polite"
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#0d0d0d] dark:bg-[#ececec] animate-pulse"
                aria-hidden="true"
              />
              <span className="thinking-shimmer">Düşünüyor...</span>
            </div>
          ) : (
            <div className="text-[15px] leading-7 text-[#0d0d0d] dark:text-[#ececec] whitespace-pre-wrap break-words">
              {message.content}
              {isStreaming && (
                <span
                  className="inline-block w-2 h-4 ml-1 align-middle bg-[#0d0d0d] dark:bg-[#ececec] rounded-xs animate-pulse"
                  aria-hidden="true"
                />
              )}
            </div>
          )}

          {!isThinking && !isStreaming && (
            <div
              className={`flex items-center gap-1 mt-1.5 -ml-1.5 transition-opacity duration-150 ${
                isLastAssistant
                  ? 'opacity-100'
                  : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100'
              }`}
            >
              <button
                type="button"
                onClick={handleCopy}
                title={copied ? 'Kopyalandı' : 'Kopyala'}
                aria-label={copied ? 'Kopyalandı' : 'Yanıtı kopyala'}
                className="p-1.5 rounded-lg text-[#737373] dark:text-[#9b9b9b] hover:text-[#0d0d0d] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>

              {onFeedback && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onFeedback(message.id, message.feedback === 'up' ? 'none' : 'up')
                    }
                    title="İyi yanıt"
                    aria-label="İyi yanıt"
                    className={`p-1.5 rounded-lg transition-colors ${
                      message.feedback === 'up'
                        ? 'text-[#0d0d0d] dark:text-white bg-black/5 dark:bg-white/10'
                        : 'text-[#737373] dark:text-[#9b9b9b] hover:text-[#0d0d0d] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onFeedback(message.id, message.feedback === 'down' ? 'none' : 'down')
                    }
                    title="Kötü yanıt"
                    aria-label="Kötü yanıt"
                    className={`p-1.5 rounded-lg transition-colors ${
                      message.feedback === 'down'
                        ? 'text-[#0d0d0d] dark:text-white bg-black/5 dark:bg-white/10'
                        : 'text-[#737373] dark:text-[#9b9b9b] hover:text-[#0d0d0d] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <ThumbsDown className="w-4 h-4" />
                  </button>
                </>
              )}

              {isLastAssistant && onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  title="Yeniden oluştur"
                  aria-label="Yanıtı yeniden oluştur"
                  className="p-1.5 rounded-lg text-[#737373] dark:text-[#9b9b9b] hover:text-[#0d0d0d] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
