"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Ghost, LoaderCircle, MessageCircle, ShieldCheck } from "lucide-react";
import { apiRequest } from "@/lib/api";

type Person = { _id: string; name: string; username: string; avatarUrl?: string; verified?: boolean };
type Conversation = {
  _id: string;
  listingId: { _id: string; title: string; slug: string; images?: string[]; status?: string } | null;
  buyerId: Person;
  creatorId: Person;
  lastMessageAt: string;
};

export default function ConnectInboxPage() {
  const router = useRouter();
  const [items, setItems] = useState<Conversation[]>([]);
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!window.localStorage.getItem("ghoust_token")) { router.replace("/login"); return; }
    Promise.all([
      apiRequest<{ conversations: Conversation[] }>("/api/connect/conversations"),
      apiRequest<{ user: { id: string } }>("/api/auth/me")
    ]).then(([data, account]) => { setItems(data.conversations); setUserId(account.user.id); })
      .catch(e => setError(e instanceof Error ? e.message : "Unable to load your conversations."))
      .finally(() => setLoading(false));
  }, [router]);

  return <main className="account-page">
    <header className="account-header"><Link href="/" className="brand-lockup"><span className="brand-mark"><Ghost size={20}/></span><span className="display">ghoust<span className="brand-dot">.</span></span></Link><nav className="discover-nav"><Link href="/discover">The Underground</Link><Link href="/account">Account</Link></nav></header>
    <div className="account-shell">
      <Link href="/discover" className="back-link"><ArrowLeft size={15}/> Back to discoveries</Link>
      <div className="account-heading"><div><div className="eyebrow">Ghoust Connect</div><h1 className="display">Your conversations.</h1><p className="muted">A direct line between curious buyers and independent creators.</p></div><div className="account-avatar"><MessageCircle size={24}/></div></div>
      <div className="connect-notice"><ShieldCheck size={17}/><span>Keep conversations on Ghoust. Never share passwords, verification codes or sensitive payment details.</span></div>
      {error && <p className="form-error">{error}</p>}
      {loading ? <div className="account-loading"><LoaderCircle className="spin"/> Opening Connect…</div> :
        items.length === 0 ? <div className="discover-empty"><MessageCircle size={32}/><h2>Your inbox is quiet.</h2><p>Open a listing and contact its creator to start a conversation.</p><Link href="/discover" className="primary">Explore the Underground</Link></div> :
        <div className="connect-list">{items.map(item => {
          const other = item.buyerId?._id === userId ? item.creatorId : item.buyerId;
          return <Link className="connect-row" href={"/connect/"+item._id} key={item._id}>
            <div className="connect-avatar">{other?.avatarUrl ? <img src={other.avatarUrl} alt=""/> : (other?.name || "G").slice(0,1).toUpperCase()}</div>
            <div className="connect-row-main"><div className="connect-row-top"><strong>{other?.name || "Ghoust member"}</strong><span>{new Date(item.lastMessageAt).toLocaleDateString()}</span></div><p>{item.listingId?.title || "Marketplace conversation"}</p><small>@{other?.username || "member"} {other?.verified && <span className="connect-verified">· Verified creator</span>}</small></div>
            <ArrowUpRight size={17}/>
          </Link>;
        })}</div>}
    </div>
  </main>;
}
