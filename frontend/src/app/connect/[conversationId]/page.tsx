"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Ghost, LoaderCircle, Send, ShieldCheck } from "lucide-react";
import { apiRequest } from "@/lib/api";

type Message = { _id: string; conversationId: string; senderId: string; body: string; createdAt: string };
type Person = { _id: string; name: string; username: string; avatarUrl?: string; verified?: boolean };
type Conversation = { _id: string; listingId: { title: string; slug: string } | null; buyerId: Person; creatorId: Person };

export default function ConversationPage() {
  const params = useParams<{ conversationId: string }>();
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [userId, setUserId] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [messageData, inbox, account] = await Promise.all([
      apiRequest<{ messages: Message[] }>("/api/connect/conversations/"+encodeURIComponent(params.conversationId)+"/messages"),
      apiRequest<{ conversations: Conversation[] }>("/api/connect/conversations"),
      apiRequest<{ user: { id: string } }>("/api/auth/me")
    ]);
    setMessages(messageData.messages);
    setConversation(inbox.conversations.find(item => item._id === params.conversationId) || null);
    setUserId(account.user.id);
  }, [params.conversationId]);

  useEffect(() => {
    if (!window.localStorage.getItem("ghoust_token")) { router.replace("/login"); return; }
    void load().catch(e => setError(e instanceof Error ? e.message : "Unable to open this conversation.")).finally(() => setLoading(false));
  }, [load, router]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim() || sending) return;
    setSending(true); setError("");
    try {
      await apiRequest("/api/connect/conversations/"+encodeURIComponent(params.conversationId)+"/messages", { method: "POST", body: JSON.stringify({ body: body.trim() }) });
      setBody("");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Your message could not be sent."); }
    finally { setSending(false); }
  }

  const other = conversation ? (conversation.buyerId?._id === userId ? conversation.creatorId : conversation.buyerId) : null;

  return <main className="account-page">
    <header className="account-header"><Link href="/" className="brand-lockup"><span className="brand-mark"><Ghost size={20}/></span><span className="display">ghoust<span className="brand-dot">.</span></span></Link><Link href="/connect" className="logout-button">All conversations</Link></header>
    <div className="conversation-shell">
      <Link href="/connect" className="back-link"><ArrowLeft size={15}/> Back to inbox</Link>
      {loading ? <div className="account-loading"><LoaderCircle className="spin"/> Loading conversation…</div> :
        error && !conversation ? <div className="discover-empty"><Ghost size={30}/><h2>Conversation unavailable.</h2><p>{error}</p><Link href="/connect" className="primary">Return to inbox</Link></div> :
        <section className="conversation-card card">
          <div className="conversation-heading"><div className="connect-avatar">{(other?.name || "G").slice(0,1).toUpperCase()}</div><div><strong>{other?.name || "Ghoust member"}</strong><span>{conversation?.listingId?.title || "Marketplace conversation"}</span></div><ShieldCheck size={18}/></div>
          <div className="conversation-safety"><ShieldCheck size={15}/> Be respectful. Never send passwords, one-time codes or sensitive financial information.</div>
          <div className="message-list">{messages.length === 0 ? <div className="message-empty">This is the beginning. Say hello.</div> : messages.map(message => <div key={message._id} className={message.senderId === userId ? "message-bubble mine" : "message-bubble"}><p>{message.body}</p><time>{new Date(message.createdAt).toLocaleString()}</time></div>)}</div>
          {error && <p className="form-error">{error}</p>}
          <form className="message-compose" onSubmit={send}><textarea value={body} onChange={e=>setBody(e.target.value)} placeholder="Write a message…" maxLength={4000} rows={2} aria-label="Message" /><button className="primary" type="submit" disabled={sending || !body.trim()}>{sending ? <LoaderCircle size={17} className="spin"/> : <Send size={17}/>} Send</button></form>
          <div className="conversation-footnote">Messages are visible only to participants in this conversation.</div>
        </section>}
    </div>
  </main>;
}
