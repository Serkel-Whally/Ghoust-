"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ImagePlus, LoaderCircle, Plus, Store } from "lucide-react";
import { Account, apiRequest } from "@/lib/api";

type ListingItem = { _id: string; title: string; slug: string; price: number; currency: string; status: string; kind: string; createdAt: string };

export default function CreatorListingsPage() {
  const router = useRouter();
  const [items,setItems] = useState<ListingItem[]>([]);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [title,setTitle] = useState("");
  const [description,setDescription] = useState("");
  const [kind,setKind] = useState<"digital"|"physical"|"service">("digital");
  const [category,setCategory] = useState("Digital goods");
  const [price,setPrice] = useState("0");
  const [currency,setCurrency] = useState("USD");
  const [image,setImage] = useState("");
  const [tags,setTags] = useState("");

  useEffect(() => {
    if (!window.localStorage.getItem("ghoust_token")) { router.replace("/login"); return; }
    Promise.all([apiRequest<{user:Account}>("/api/auth/me"),apiRequest<{items:ListingItem[]}>("/api/listings/mine")])
      .then(([account,result]) => { if(account.user.accountType !== "creator") { router.replace("/account"); return; } setItems(result.items); })
      .catch(err => { setError(err instanceof Error ? err.message : "Unable to load creator tools."); })
      .finally(()=>setLoading(false));
  },[router]);

  async function publish(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const result=await apiRequest<{item:ListingItem}>("/api/listings",{method:"POST",body:JSON.stringify({
        title,description,kind,category,price:Number(price),currency,
        images:image.trim()?[image.trim()]:[],
        tags:tags.split(",").map(x=>x.trim()).filter(Boolean)
      })});
      setItems(current=>[result.item,...current]); setTitle(""); setDescription(""); setPrice("0"); setImage(""); setTags("");
      setNotice("Your listing is now live in the marketplace.");
    } catch(err) { setError(err instanceof Error?err.message:"Could not publish this listing."); }
    finally { setBusy(false); }
  }

  if(loading) return <main className="account-loading"><LoaderCircle className="spin"/> Loading creator studio…</main>;
  return <main className="account-page"><header className="account-header"><Link href="/" className="brand-lockup"><span className="brand-mark"><Store size={19}/></span><span className="display">ghoust<span className="brand-dot">.</span></span></Link><Link href="/account" className="logout-button">Account</Link></header>
    <div className="account-shell"><Link href="/account" className="back-link"><ArrowLeft size={15}/> Back to your account</Link>
      <div className="account-heading"><div><div className="eyebrow">Ghoust Creator Studio</div><h1 className="display">Your storefront.</h1><p className="muted">Publish something worth discovering.</p></div><div className="account-avatar"><Store size={25}/></div></div>
      <div className="creator-studio-grid">
        <section className="card account-content"><div className="content-heading"><div><h2><Plus size={17} style={{display:"inline",verticalAlign:"middle",marginRight:7}}/>Create a listing</h2><p>Listings are published immediately and can be edited later.</p></div></div>
          <form className="profile-form" onSubmit={publish}>
            <label>Listing title<input value={title} onChange={e=>setTitle(e.target.value)} minLength={4} maxLength={120} placeholder="Give your find a memorable name" required/></label>
            <label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)} minLength={20} maxLength={5000} rows={5} placeholder="What makes this worth discovering?" required/></label>
            <div className="creator-form-row"><label>Listing type<select value={kind} onChange={e=>setKind(e.target.value as typeof kind)}><option value="digital">Digital product</option><option value="physical">Physical item</option><option value="service">Specialist service</option></select></label><label>Category<input value={category} onChange={e=>setCategory(e.target.value)} maxLength={60} required/></label></div>
            <div className="creator-form-row"><label>Price<input type="number" min="0" max="100000000" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} required/></label><label>Currency<select value={currency} onChange={e=>setCurrency(e.target.value)}><option>USD</option><option>GHS</option><option>EUR</option><option>GBP</option><option>NGN</option></select></label></div>
            <label>Cover image URL <span className="muted">(optional)</span><input type="url" value={image} onChange={e=>setImage(e.target.value)} placeholder="https://…"/></label>
            <label>Tags <span className="muted">(comma separated)</span><input value={tags} onChange={e=>setTags(e.target.value)} placeholder="minimal, handmade, design"/></label>
            {error&&<p className="form-error">{error}</p>}{notice&&<p className="form-success">{notice}</p>}
            <button className="primary" type="submit" disabled={busy}>{busy?<><LoaderCircle size={16} className="spin"/> Publishing…</>:<>Publish listing <ArrowUpRight size={16}/></>}</button>
          </form>
        </section>
        <aside className="card account-content"><div className="content-heading"><div><h2>Your listings</h2><p>{items.length} published or draft listings</p></div></div>
          {items.length===0?<div className="creator-empty"><ImagePlus size={25}/><strong>Your storefront is waiting.</strong><span>Your first published listing will appear here.</span></div>:<div className="creator-list">{items.map(item=><div className="creator-list-item" key={item._id}><div><strong>{item.title}</strong><span>{item.kind} · {item.status}</span></div><b>{item.currency} {item.price.toFixed(2)}</b></div>)}</div>}
          <p className="creator-note">Payments, order management, seller verification and listing edits will be added before transactions are enabled.</p>
        </aside>
      </div>
    </div>
  </main>;
}
