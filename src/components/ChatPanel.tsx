import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";

export interface ChatMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
}

interface ChatPanelProps {
  messages: ChatMessage[];
  myId: string;
  onSend: (body: string) => Promise<void>;
  placeholder?: string;
  emptyText?: string;
}

export function ChatPanel({
  messages,
  myId,
  onSend,
  placeholder = "Write your letter…",
  emptyText = "No letters yet. The first word is yours.",
}: ChatPanelProps) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    try {
      await onSend(text);
      setBody("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="chat-scroll max-h-80 space-y-3 overflow-y-auto rounded-sm border border-ink/15 bg-parchment/50 p-4 shadow-[inset_0_0_18px_oklch(0.6_0.06_72/0.18)]">
        {messages.length === 0 ? (
          <p className="py-6 text-center font-fell text-sm italic text-ink-faded">{emptyText}</p>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === myId;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`chat-bubble ${mine ? "chat-bubble-mine" : ""}`}>
                  <p className="font-body text-sm leading-relaxed">{m.body}</p>
                  <p className="mt-1 text-right font-body text-[10px] italic opacity-70">
                    {new Date(m.created_at).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
      <form onSubmit={submit} className="mt-3 flex gap-2">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={2000}
          placeholder={placeholder}
          aria-label="Message"
          className="parchment-input flex-1 rounded-sm px-3 py-2 font-body text-base"
        />
        <button
          type="submit"
          disabled={busy || !body.trim()}
          className="btn-plaque inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm disabled:opacity-60"
          aria-label="Send letter"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
