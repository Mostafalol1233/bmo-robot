import { TbCamera, TbFileText, TbPlayerStopFilled, TbSend, TbUser, TbX } from 'react-icons/tb';
import { useState, useRef, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from '@/contexts/TranslationContext';
import { onSpeechChange, speakText, stopVoice } from '@/lib/bmo-voice';
import type { ChatTurn } from '@/lib/bmo-chat';
import { AI_UNAVAILABLE_STATUS, aiUnavailableMessage } from '@/lib/ai-unavailable';
import BMOVisionPanel from './BMOVisionPanel';
import BMODocumentUpload from './BMODocumentUpload';
import bmoCloseSound from '@assets/bmo (mp3cut.net)(1)_1757268053074.mp3';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bmo';
  timestamp: Date;
  image?: string;
  documentName?: string;
}

interface ChatResponse {
  reply: string;
  audioUrl?: string;
  provider?: string;
  model?: string;
  language?: string;
  unavailable?: boolean;
}

interface SendPayload {
  message: string;
  history: ChatTurn[];
  documentId?: string;
}

interface ChatInterfaceProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Models sometimes answer in markdown. BMO's screen is plain text. */
function plainReply(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** The real BMO: same voice, history, language, camera and PDFs everywhere. */
export default function ChatInterface({ isOpen, onClose }: ChatInterfaceProps) {
  const { language } = useTranslation();
  const isRtl = language === 'ar';
  const voiceLang = language === 'ar' ? 'ar' : 'en';
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Hi friend! I'm BMO! Ask me anything — show me something, or give me a PDF to read!",
      sender: 'bmo',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [activeDoc, setActiveDoc] = useState<{ id: string; name: string } | null>(null);
  const [visionOpen, setVisionOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [provider, setProvider] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(() => { scrollToBottom(); }, [messages]);

  // The 3D face listens for this event so his mouth moves while BMO talks.
  useEffect(() => onSpeechChange((speaking) => {
    setIsPlayingAudio(speaking);
    window.dispatchEvent(new CustomEvent('bmo-speaking', { detail: speaking }));
  }), []);

  // The desktop's BMO Vision / BMO Library folders open these panels directly.
  useEffect(() => {
    const openVision = () => setVisionOpen(true);
    const openDocs = () => setDocsOpen(true);
    window.addEventListener('bmo-open-vision', openVision);
    window.addEventListener('bmo-open-documents', openDocs);
    return () => {
      window.removeEventListener('bmo-open-vision', openVision);
      window.removeEventListener('bmo-open-documents', openDocs);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopVoice();
      setVisionOpen(false);
      setDocsOpen(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const chatMutation = useMutation({
    mutationFn: async (payload: SendPayload): Promise<ChatResponse> => {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          language,
          context: undefined,
        }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    },
    onSuccess: (data) => {
      const unavailable = Boolean(data.unavailable) || !data.reply?.trim();
      setProvider(unavailable ? 'unavailable' : (data.provider || ''));
      const reply = unavailable && !data.reply?.trim() ? aiUnavailableMessage(language) : data.reply;
      setMessages((previous) => [...previous, {
        id: `${Date.now()}-bmo`,
        text: reply,
        sender: 'bmo',
        timestamp: new Date(),
      }]);
      if (!unavailable) void speakText(reply, voiceLang);
    },
    onError: () => {
      setProvider('unavailable');
      setMessages((previous) => [...previous, {
        id: `${Date.now()}-err`,
        text: aiUnavailableMessage(language),
        sender: 'bmo',
        timestamp: new Date(),
      }]);
    },
  });

  const handleSendMessage = () => {
    const text = inputValue.trim();
    if (!text || chatMutation.isPending) return;
    const history: ChatTurn[] = messages.map((message) => ({
      role: message.sender === 'user' ? 'user' : 'assistant',
      content: message.text,
    }));
    setMessages((previous) => [...previous, {
      id: `${Date.now()}-user`,
      text,
      sender: 'user',
      timestamp: new Date(),
    }]);
    chatMutation.mutate({ message: text, history, documentId: activeDoc?.id });
    setInputValue('');
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const handleVisionResult = (reply: string, image: string) => {
    setVisionOpen(false);
    setMessages((previous) => [
      ...previous,
      {
        id: `${Date.now()}-vision-user`,
        text: 'What is this, BMO?',
        sender: 'user',
        timestamp: new Date(),
        image,
      },
      { id: `${Date.now()}-vision-bmo`, text: reply, sender: 'bmo', timestamp: new Date() },
    ]);
    void speakText(reply, voiceLang);
  };

  const handleDocument = (doc: { id: string; name: string }) => {
    setActiveDoc(doc);
    setDocsOpen(false);
    setMessages((previous) => [...previous, {
      id: `${Date.now()}-doc`,
      text: `Loaded "${doc.name}"! Ask me to explain it, summarise it, or find something in it, friend!`,
      sender: 'bmo',
      timestamp: new Date(),
      documentName: doc.name,
    }]);
  };

  if (!isOpen && !visionOpen && !docsOpen) return null;

  return (
    <>
      {isOpen && (
    <div
      className="fixed inset-0 bg-background/90 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-slideIn"
      onClick={(event) => event.target === event.currentTarget && onClose()}
      data-testid="chat-interface"
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-label="BMO Chat"
    >
      <div className="bg-card border-4 border-primary/60 rounded-3xl p-6 max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl bmo-container">
        <div className="flex items-center justify-between mb-4 pb-4 border-b-2 border-primary/30">
          <div className="flex items-center gap-3">
            <div className="relative h-11 w-11 overflow-hidden rounded-2xl border-2 border-primary/60 bg-black/40">
              <img src="/games/bmo.jpg" alt="BMO" className="h-full w-full object-cover" />
            </div>
            <div>
              <span className="pixel-text text-sm text-foreground">BMO CHAT</span>
              <div className="flex items-center gap-2 mt-1">
                <div className={`w-2 h-2 rounded-full ${isPlayingAudio ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`} />
                <span className="text-xs text-muted-foreground">
                  {isPlayingAudio
                    ? 'BMO is talking...'
                    : provider === 'unavailable'
                      ? AI_UNAVAILABLE_STATUS
                      : provider
                        ? `Brain: ${provider}`
                        : 'Ready to chat'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => { setDocsOpen(false); setVisionOpen(true); }}
              className="inline-flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-primary/40 px-2 text-muted-foreground transition-colors hover:border-primary hover:bg-primary/10 hover:text-foreground"
              title="Open camera / share screen"
              aria-label="Open BMO vision"
              data-testid="button-open-vision"
            >
              <TbCamera size={17} />
              <span className="text-[9px] font-black tracking-wider">CAM</span>
            </button>
            <button
              onClick={() => { setVisionOpen(false); setDocsOpen(true); }}
              className="inline-flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-primary/40 px-2 text-muted-foreground transition-colors hover:border-primary hover:bg-primary/10 hover:text-foreground"
              title="Give BMO a PDF"
              aria-label="Open BMO documents"
              data-testid="button-open-documents"
            >
              <TbFileText size={17} />
              <span className="text-[9px] font-black tracking-wider">PDF</span>
            </button>
            {isPlayingAudio && (
              <button
                onClick={stopAudio}
                className="inline-flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-accent/50 px-2 text-accent transition-colors hover:bg-accent/10"
                aria-label="Stop audio"
                data-testid="button-stop-audio"
              >
                <TbPlayerStopFilled size={16} fill="currentColor" />
                <span className="text-[9px] font-black tracking-wider">STOP</span>
              </button>
            )}
            <button
              onClick={() => {
                const audio = new Audio(bmoCloseSound);
                audio.volume = 0.3;
                audio.play().catch(() => {});
                onClose();
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-foreground"
              aria-label="Close chat"
              data-testid="button-close-chat-interface"
            >
              <TbX size={20} />
            </button>
          </div>
        </div>

        {activeDoc && (
          <div className="mb-3 flex items-center gap-2 rounded-xl border-2 border-primary/30 bg-primary/10 px-3 py-2 text-xs">
            <TbFileText size={14} className="shrink-0 text-primary" />
            <span className="truncate flex-1 text-foreground">Talking about: {activeDoc.name}</span>
            <button onClick={() => setActiveDoc(null)} className="rounded-md p-1 text-muted-foreground hover:bg-primary/20 hover:text-foreground" aria-label="Forget document"><TbX size={14} /></button>
          </div>
        )}

        <div
          className="flex-1 overflow-y-auto mb-4 space-y-4 custom-scrollbar bg-background/95 rounded-2xl p-4 border-2 border-primary/40 bmo-screen min-h-64"
          data-testid="chat-messages-interface"
        >
          {messages.map((message) => (
            <div key={message.id} className="flex">
              <div className={`flex items-start gap-3 max-w-[85%] ${message.sender === 'user' ? 'ms-auto flex-row-reverse' : 'me-auto'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border-2 ${
                  message.sender === 'bmo' ? 'bg-primary border-primary/60' : 'bg-secondary border-secondary/60'
                }`}>
                  {message.sender === 'bmo'
                    ? <img src="/games/bmo.jpg" alt="BMO" className="h-full w-full object-cover" />
                    : <TbUser size={15} className="text-secondary-foreground" />}
                </div>
                <div className={`rounded-2xl p-3 max-w-full shadow-lg ${
                  message.sender === 'bmo'
                    ? 'bg-primary text-primary-foreground border-2 border-primary/60'
                    : 'bg-secondary text-secondary-foreground border-2 border-secondary/60'
                }`}>
                  {message.image && <img src={message.image} alt="What BMO looked at" className="mb-2 max-h-40 rounded-lg border-2 border-primary/30" />}
                  <p className="text-sm leading-relaxed font-medium whitespace-pre-wrap">
                    {message.sender === 'bmo' ? plainReply(message.text) : message.text}
                  </p>
                  {message.documentName && <p className="mt-1 text-[10px] opacity-70">PDF {message.documentName}</p>}
                </div>
              </div>
            </div>
          ))}

          {chatMutation.isPending && (
            <div className="flex">
              <div className="flex items-start gap-3 max-w-[85%] me-auto">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center border-2 border-primary/60 overflow-hidden">
                  <img src="/games/bmo.jpg" alt="BMO" className="h-full w-full object-cover" />
                </div>
                <div className="bg-primary text-primary-foreground border-2 border-primary/60 rounded-2xl p-3 shadow-lg">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-primary-foreground rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-primary-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <div className="w-2 h-2 bg-primary-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  </div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="flex gap-3">
          <textarea
            rows={1}
            placeholder="Type to BMO, or tap CAM / PDF..."
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={chatMutation.isPending}
            className="flex-1 bg-background border-2 border-primary/40 rounded-2xl px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none pixel-text disabled:opacity-50"
            style={{ minHeight: '48px', maxHeight: '96px' }}
            data-testid="input-chat-message-interface"
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || chatMutation.isPending}
            className="bg-primary text-primary-foreground rounded-2xl px-5 py-3 min-h-[48px] hover:bg-primary/90 disabled:bg-muted/20 transition-colors bmo-button flex items-center gap-2"
            data-testid="button-send-message-interface"
          >
            <TbSend size={16} />
            <span className="pixel-text text-xs">{chatMutation.isPending ? '...' : 'SEND'}</span>
          </button>
        </div>

        <div className="mt-3 pt-3 border-t border-primary/30 text-center">
          <p className="pixel-text text-xs text-foreground/80">
            {chatMutation.isPending ? 'BMO is thinking...' : 'Mathematical! Ask BMO anything!'}
          </p>
        </div>
      </div>
    </div>
      )}

      {visionOpen && (
        <BMOVisionPanel
          language={language}
          onResult={handleVisionResult}
          onClose={() => setVisionOpen(false)}
        />
      )}
      {docsOpen && (
        <BMODocumentUpload
          onUploaded={handleDocument}
          onClose={() => setDocsOpen(false)}
        />
      )}
    </>
  );

  function stopAudio() {
    stopVoice();
  }
}
