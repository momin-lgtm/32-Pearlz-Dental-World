import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, MessageSquare, Send, X } from 'lucide-react';
import type { ClinicInfo } from '../types/clinic.ts';

interface DentalReceptionistChatProps {
  clinicInfo: ClinicInfo;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestWhatsApp?: boolean;
  leadCaptured?: boolean;
}

const QUICK_PROMPTS = [
  'What treatments do you offer?',
  'I want to book an appointment inquiry',
  'Where is the clinic located?',
];

export default function DentalReceptionistChat({
  clinicInfo,
}: DentalReceptionistChatProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(
    () => `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
  );
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello! Welcome to ${clinicInfo.name}. I am your virtual dental receptionist. Ask me about our treatments, location in Sanat Nagar, Rawalpora, or share your name and phone number to request an appointment callback.`,
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const historyPayload = nextMessages
        .filter((m) => m.id !== 'welcome')
        .slice(0, -1)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          sessionId,
        }),
      });
      let data: {
        reply?: string;
        error?: string;
        sessionId?: string;
        suggestWhatsApp?: boolean;
        leadCaptured?: boolean;
      } | null = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (typeof data?.sessionId === 'string' && data.sessionId) {
        setSessionId(data.sessionId);
      }

      if (!res.ok || !data?.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'assistant',
            text:
              data?.error ||
              `I am having trouble connecting right now. You can call or WhatsApp our clinic directly at ${clinicInfo.phone}.`,
            suggestWhatsApp: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply || '',
          suggestWhatsApp: Boolean(data.suggestWhatsApp),
          leadCaptured: Boolean(data.leadCaptured),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: `Connection issue—please reach our clinic team directly on ${clinicInfo.phone} or WhatsApp.`,
          suggestWhatsApp: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="32 Pearlz AI Dental Receptionist"
            className="mb-3 w-[calc(100vw-2rem)] sm:w-[380px] max-h-[75vh] rounded-3xl bg-white border border-[#DCE7EF] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-[#123B60] text-white flex items-center justify-between gap-3 border-b border-white/10">
              <div>
                <p className="font-display text-sm font-bold flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#EAF4FB]" aria-hidden="true" />
                  Dental Receptionist
                </p>
                <p className="text-xs text-white/75">
                  32 Pearlz Dental World · Srinagar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close receptionist chat"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F8FA]">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-[#1769AA] text-white'
                        : 'bg-white border border-[#DCE7EF] text-[#152B40]'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.leadCaptured && (
                    <span className="mt-1 text-[11px] font-medium text-[#1769AA]">
                      Inquiry saved to clinic CRM & reception team
                    </span>
                  )}

                  {msg.suggestWhatsApp && (
                    <a
                      href={`https://wa.me/${clinicInfo.whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#DCE7EF] text-xs font-semibold text-[#152B40] hover:border-[#1769AA] hover:text-[#1769AA] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#1769AA]" />
                      Continue on WhatsApp
                    </a>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-start">
                  <div className="rounded-2xl px-4 py-2.5 bg-white border border-[#DCE7EF] text-xs text-[#687C8F]">
                    Typing response...
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Quick Prompts */}
            {messages.length <= 2 && (
              <div className="px-4 pb-2 flex flex-wrap gap-1.5 bg-[#F5F8FA]">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE7EF] text-[#152B40] hover:border-[#1769AA] hover:text-[#1769AA] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={handleFormSubmit}
              className="p-3 bg-white border-t border-[#DCE7EF] flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about services or book a callback..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] text-xs sm:text-sm text-[#152B40] placeholder:text-[#687C8F]/75 focus:border-[#1769AA] focus:bg-white transition-colors"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="w-10 h-10 rounded-xl bg-[#1769AA] text-white flex items-center justify-center hover:bg-[#123B60] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close dental receptionist' : 'Open dental receptionist chat'}
        className="inline-flex items-center gap-2.5 px-4 h-12 rounded-2xl bg-[#1769AA] border border-[#123B60]/20 text-white text-xs sm:text-sm font-semibold shadow-xl hover:bg-[#123B60] transition-colors cursor-pointer"
      >
        <MessageSquare className="w-4 h-4 text-[#EAF4FB]" />
        <span className="whitespace-nowrap">
          {open ? 'Close Assistant' : 'Ask Receptionist'}
        </span>
      </button>
    </div>
  );
}
