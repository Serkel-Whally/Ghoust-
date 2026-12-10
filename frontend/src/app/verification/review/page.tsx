"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, ExternalLink, Ghost, LoaderCircle, ShieldCheck, XCircle } from "lucide-react";
import { apiRequest } from "@/lib/api";

type Applicant = { _id: string; creatorName: string; reason: string; portfolioLinks: string[]; status: string; createdAt: string; userId: { _id: string; name: string; username: string; email: string } | null };
export default function VerificationReviewPage() {
  const router = useRouter();
  const [items, setItems] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Record<string,string>>({});
  const load = useCallback(async () => {
    const result = await apiRequest<{applications:Applicant[]}>("/api/verification/admin/applications?status=pending");
    setItems(result.applications);
  }, []);
  useEffect(() => {
    if (!window.localStorage.getItem("ghoust_token")) { router.replace("/login"); return; }
    void load().catch(e=>setError(e instanceof Error?e.message:"Could not load review queue.")).finally(()=>setLoading(false));
  }, [load,router]);
  async function review(id:string,status:"approved"|"rejected") {
    setBusyId(id);setError("");
    try {
      await apiRequest("/api/verification/admin/applications/"+id,{method:"PATCH",body:JSON.stringify({status,reviewNote:notes[id]||""})});
      setItems(current=>current.filter(item=>item._id!==id));
    } catch(e) { setError(e instanceof Error?e.message:"Could not save this review."); }
    finally { setBusyId(""); }
  }
  return <main className="account-page"><header className="account-header"><Link href="/" className="brand-lockup"><span className="brand-mark"><Ghost size={20}/></span><span className="display">ghoust<span className="brand-dot">.</span></span></Link><Link href="/account" className="logout-button">Account</Link></header>
    <div className="account-shell"><Link href="/account" className="back-link"><ArrowLeft size={15}/> Back to account</Link><div className="account-heading"><div><div className="eyebrow">Restricted · Admin</div><h1 className="display">Verification queue.</h1><p className="muted">Review creator applications before awarding the Ghoust Verified badge.</p></div><div className="account-avatar"><ShieldCheck size={25}/></div></div>
      {error&&<p className="form-error">{error}</p>}
      {loading?<div className="account-loading"><LoaderCircle className="spin"/> Loading applications…</div>:items.length===0?<div className="discover-empty"><BadgeCheck size={32}/><h2>Queue is clear.</h2><p>There are no pending creator applications right now.</p></div>:<div className="verification-queue">{items.map(item=><article className="card verification-app-card" key={item._id}><div className="verification-app-top"><div><span className="verification-status pending">PENDING REVIEW</span><h2>{item.creatorName}</h2><p>{item.userId?.name || "Ghoust creator"} · @{item.userId?.username || "unknown"} · {item.userId?.email || "Account unavailable"}</p></div><time>{new Date(item.createdAt).toLocaleDateString()}</time></div><p className="verification-reason">{item.reason}</p><div className="verification-links">{item.portfolioLinks.map(url=><a href={url} target="_blank" rel="noreferrer" key={url}>{url}<ExternalLink size={13}/></a>)}</div><label className="review-note-label">Review note (optional)<textarea value={notes[item._id]||""} onChange={e=>setNotes(current=>({...current,[item._id]:e.target.value}))} maxLength={1000} rows={3} placeholder="Explain the decision or any next steps…"/></label><div className="verification-review-actions"><button className="ghost-btn" disabled={busyId===item._id} onClick={()=>void review(item._id,"rejected")}><XCircle size={16}/> Reject</button><button className="primary" disabled={busyId===item._id} onClick={()=>void review(item._id,"approved")}>{busyId===item._id?<LoaderCircle size={16} className="spin"/>:<BadgeCheck size={16}/>} Approve creator</button></div></article>)}</div>}
    </div></main>;
}
