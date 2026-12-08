"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { ConversationWithMessages } from "@/types/chat";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { containsPhoneNumber } from "@/lib/phone-number-validator";
import { getPusherClient } from "@/lib/pusher";

export default function ChatPage() {
  const router = useRouter();
  const params = useParams<{ conversationId: string }>();
  const conversationId = params?.conversationId;
  const [data, setData] = useState<ConversationWithMessages | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const fetchConversation = async () => {
    setLoading(true);
    const res = await fetch(`/api/conversations/${conversationId}`);
    if (!res.ok) {
      setLoading(false);
      return;
    }
    const json = (await res.json()) as ConversationWithMessages;
    setData(json);
    setLoading(false);
  };

  useEffect(() => {
    if (!conversationId) return;
    fetchConversation();
  }, [conversationId]);  

  // Subscribe to Pusher for realtime updates on this conversation
  useEffect(() => {
    if (!conversationId) return;
    const pusher = getPusherClient();
    if (!pusher) return;

    const channelName = `private-chat-${conversationId}`;
    const channel = pusher.subscribe(channelName);

    const onNewMessage = (message: any) => {
      setData(prev => {
        if (!prev) return prev;
        // Avoid duplicates by id
        if (prev.messages.some(m => m.id === message.id)) return prev;
        return { ...prev, messages: [...prev.messages, message] } as ConversationWithMessages;
      });
    };

    channel.bind('new-message', onNewMessage);

    return () => {
      try {
        channel.unbind('new-message', onNewMessage);
        pusher.unsubscribe(channelName);
      } catch {}
    };
  }, [conversationId]);

  const onSend = async () => {
    if (!data || !message.trim()) return;
    
    const content = message.trim();
    
    // Check for phone numbers in the message
    if (containsPhoneNumber(content)) {
      toast.error('For your privacy and security, please do not share phone numbers in the chat. Use the platform\'s messaging system instead.');
      return;
    }
    
    const payload = { receiverId: data.expertId, content };
    setMessage("");
    await fetch('/api/send-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    await fetchConversation();
  };

  return (
    <div className="h-[100vh] sm:h-[calc(100vh-120px)] grid grid-cols-1 lg:grid-cols-3 gap-0 sm:gap-6">
      {/* Left list intentionally omitted here; your dashboard layout can include it */}
      <div className="lg:col-span-3">
        <Card className="h-full flex flex-col sm:rounded-lg sm:shadow-lg sm:border sm:border-gray-200 rounded-none sm:rounded-lg">
          {loading ? (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-500">Loading…</div>
          ) : data ? (
            <>
              <CardHeader className="border-b bg-white sm:bg-gray-50 flex-shrink-0">
                <div className="flex items-center gap-2 sm:gap-3 py-2">
                  <Avatar className="h-8 w-8 sm:h-10 sm:w-10 flex-shrink-0">
                    <AvatarImage src={data.expert.avatarUrl} />
                    <AvatarFallback className="text-xs sm:text-sm">{data.expert.name?.charAt(0) ?? 'E'}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-base sm:text-lg truncate">{data.expert.name}</CardTitle>
                    {data.expert.headline && (
                      <p className="text-[10px] sm:text-xs text-gray-500 truncate">{data.expert.headline}</p>
                    )}
                  </div>
                  <div className="ml-2 w-2 h-2 rounded-full bg-gray-400 flex-shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="p-0 flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto px-2 sm:px-4 py-3 sm:py-4 space-y-1 sm:space-y-2">
                  {data.messages.map(m => {
                    const own = m.senderId !== data.expertId;
                    return (
                      <div key={m.id} className={`flex w-full ${own ? 'justify-end' : 'justify-start'} mb-1`}>
                        <div className={`max-w-[85%] sm:max-w-[70%] flex flex-col ${own ? 'items-end' : 'items-start'}`}>
                          {/* Sender label - always visible on mobile */}
                          <div className={`text-[10px] sm:text-xs mb-0.5 px-2 ${own ? 'text-right' : 'text-left'} text-gray-500`}>
                            {own ? 'You' : data.expert.name}
                          </div>
                          
                          {/* Message bubble with iMessage-style design */}
                          <div className={`relative rounded-2xl shadow-sm px-3 py-2 sm:px-4 sm:py-2.5 ${
                            own 
                              ? 'bg-blue-500 text-white rounded-br-sm' 
                              : 'bg-gray-100 text-gray-900 rounded-bl-sm'
                          }`}>
                            <p className={`text-sm sm:text-[0.95rem] leading-5 sm:leading-6 break-words whitespace-pre-wrap ${
                              own ? 'text-white' : 'text-gray-900'
                            }`}>
                              {m.content}
                            </p>
                            <div className={`mt-1.5 flex items-center gap-1.5 ${
                              own ? 'justify-end' : 'justify-start'
                            }`}>
                              <span className={`text-[10px] sm:text-[11px] ${
                                own ? 'text-blue-100' : 'text-gray-500'
                              }`}>
                                {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-2 sm:p-4 border-t bg-white flex-shrink-0">
                  <div className="flex gap-1.5 sm:gap-2">
                    <Input
                      placeholder="Type a message..."
                      value={message}
                      onChange={e => setMessage(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(); } }}
                      className="flex-1 text-sm sm:text-base min-w-0"
                    />
                    <Button onClick={onSend} disabled={!message.trim()} className="h-9 w-9 sm:h-10 sm:w-10 p-0 flex-shrink-0">
                      <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
              Conversation not found. <button className="ml-2 underline" onClick={() => router.push('/consumer-dashboard/chats')}>Back</button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}


