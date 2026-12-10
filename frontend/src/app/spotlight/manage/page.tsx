"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, CalendarClock, Ghost, LoaderCircle, Plus, Sparkles, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api";

type Listing = { _id: string; title: string; slug: string; category: string; kind: string; price: number; currency: string; images: string[]; sellerName: string; featured: boolean };
type Drop = { _id: string; title: string; description: string; startsAt: string; endsAt: string; active: boolean; listingId: { _id: string; title: string; slug: string } | null };
type Collection = { _id:string; title:string; slug:string; description:string; status:"draft"|"published"|"archived"; listingIds:Array<{_id:string;title:string}> };
export default function SpotlightManagePage() {
  const router = useRouter();
  const [listings,setListings]=useState<Listing[]>([]);
  const [drops,setDrops]=useState<Drop[]>([]);\n  const [collections,setCollections]=useState<Collection[]>([]);
  const [title,setTitle]=useState("");
  const [description,setDescription]=useState("");
  const [listingId,setListingId]=useState("");
  const [startsAt,setStartsAt]=useState("");
  const [endsAt,setEndsAt]=useState("");
  const [collectionTitle,setCollectionTitle]=useState("");
  const [collectionDescription,setCollectionDescription]=useState("");
  const [collectionCover,setCollectionCover]=useState("");
  const [collectionListingIds,setCollectionListingIds]=useState<string[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const load=useCallback(async()=>{
    const [listingData,dropData,collectionData]=await Promise.all([
      apiRequest<{listings:Listing[]}>("/api/spotlight/admin/listings"),
      apiRequest<{drops:Drop[]}>("/api/spotlight/admin/drops"),
      apiRequest<{collections:Collection[]}>("/api/spotlight/admin/collections")
    ]);
    setListings(listingData.listings);setDrops(dropData.drops);setCollections(collectionData.collections);
    if(!listingId && listingData.listings[0])setListingId(listingData.listings[0]._id);
  },[listingId]);
  useEffect(()=>{
    if(!window.localStorage.getItem("ghoust_token")){router.replace("/login");return;}
    void load().catch(e=>setError(e instanceof Error?e.message:"Administrator access is required.")).finally(()=>setLoading(false));
  },[load,router]);
  async function feature(id:string,featured:boolean){
    setBusy(id);setError("");setNotice("");
    try{await apiRequest("/api/spotlight/admin/listings/"+id+"/feature",{method:"PATCH",body:JSON.stringify({featured})});setListings(items=>items.map(item=>item._id===id?{...item,featured}:item));setNotice(featured?"Added to Editor's picks.":"Removed from Editor's picks.");}
    catch(e){setError(e instanceof Error?e.message:"Could not update this listing.");}
    finally{setBusy("");}
  }
  async function createDrop(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy("new-drop");setError("");setNotice("");
    try{
      const result=await apiRequest<{drop:Drop}>("/api/spotlight/admin/drops",{method:"POST",body:JSON.stringify({title,description,listingId,startsAt:new Date(startsAt).toISOString(),endsAt:new Date(endsAt).toISOString()})});
      setDrops(items=>[result.drop,...items]);setTitle("");setDescription("");setStartsAt("");setEndsAt("");setNotice("Your Spotlight drop has been scheduled.");
      await load();
    }catch(e){setError(e instanceof Error?e.message:"Could not schedule this drop.");}
    finally{setBusy("");}
  }
  async function createCollection(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy("new-collection");setError("");setNotice("");
    try{
      await apiRequest("/api/spotlight/collections",{method:"POST",body:JSON.stringify({title:collectionTitle,description:collectionDescription,coverImage:collectionCover||undefined,listingIds:collectionListingIds,status:"published"})});
      setCollectionTitle("");setCollectionDescription("");setCollectionCover("");setCollectionListingIds([]);setNotice("Your curated collection is now live on Spotlight.");await load();
    }catch(e){setError(e instanceof Error?e.message:"Could not publish this collection.");}
    finally{setBusy("");}
  }
  async function updateCollectionStatus(collection:Collection,status:Collection["status"]){
    setBusy(collection._id);setError("");setNotice("");
    try{await apiRequest("/api/spotlight/admin/collections/"+collection._id,{method:"PATCH",body:JSON.stringify({status})});setCollections(items=>items.map(item=>item._id===collection._id?{...item,status}:item));setNotice(status==="published"?"Collection published.":status==="archived"?"Collection archived.":"Collection saved as a draft.");}
    catch(e){setError(e instanceof Error?e.message:"Could not update this collection.");}
    finally{setBusy("");}
  }
  async function toggleDrop(drop:Drop){
    setBusy(drop._id);setError("");setNotice("");
    try{await apiRequest("/api/spotlight/admin/drops/"+drop._id,{method:"PATCH",body:JSON.stringify({active:!drop.active})});setDrops(items=>items.map(item=>item._id===drop._id?{...item,active:!item.active}:item));}
    catch(e){setError(e instanceof Error?e.message:"Could not update this drop.");}
    finally{setBusy("");}
  }
  return <main className="account-page spotlight-admin-page">
    <header className="account-header"><Link href="/" className="brand-lockup"><span className="brand-mark"><Ghost size={20}/></span><span className="display">ghoust<span className="brand-dot">.</span></span></Link><Link href="/spotlight" className="logout-button">View Spotlight</Link></header>
    <div className="account-shell"><Link href="/account" className="back-link"><ArrowLeft size={15}/> Back to account</Link><div className="account-heading"><div><div className="eyebrow">Restricted · Admin</div><h1 className="display">Shape the spotlight.</h1><p className="muted">Curate the finds, creators and timed releases people discover first.</p></div><div className="account-avatar"><Sparkles size={25}/></div></div>
      {error&&<p className="form-error">{error}</p>}{notice&&<p className="form-success">{notice}</p>}
      {loading?<div className="account-loading"><LoaderCircle className="spin"/> Loading Spotlight controls…</div>:error&&!listings.length&&!drops.length?<section className="card verification-panel"><BadgeCheck size={30}/><h2>Admin access required.</h2><p>{error} Confirm your account email is listed in the backend ADMIN_EMAILS environment variable.</p></section>:<>
        <section className="spotlight-admin-section"><div className="spotlight-admin-heading"><div><div className="eyebrow">Curate the marketplace</div><h2 className="display">Editor's picks</h2><p>Feature active listings on the public Spotlight page. Keep the selection intentional.</p></div><span>{listings.filter(item=>item.featured).length} selected</span></div>
          <div className="spotlight-admin-list">{listings.map(item=><div className="spotlight-admin-listing" key={item._id}><div className="spotlight-admin-thumb">{item.images?.[0]?<img src={item.images[0]} alt=""/>:<Ghost size={19}/>}</div><div className="spotlight-admin-listing-info"><strong>{item.title}</strong><small>{item.category} · {item.sellerName} · {item.currency} {item.price.toFixed(2)}</small></div><button className={item.featured?"spotlight-toggle active":"spotlight-toggle"} disabled={busy===item._id} onClick={()=>void feature(item._id,!item.featured)} aria-label={item.featured?"Remove from Spotlight":"Feature this listing"}>{busy===item._id?<LoaderCircle size={19} className="spin"/>:item.featured?<ToggleRight size={22}/>:<ToggleLeft size={22}/>}</button></div>)}
            {!listings.length&&<div className="spotlight-empty">No active listings are available to feature yet.</div>}
          </div>
        </section>
        <section className="spotlight-admin-section"><div className="spotlight-admin-heading"><div><div className="eyebrow">Build a rabbit hole</div><h2 className="display">Curated collections.</h2><p>Group active listings into a themed edit and publish it directly to the public Spotlight page.</p></div><Sparkles size={22}/></div>
          <form className="card spotlight-drop-form" onSubmit={createCollection}>
            <label>Collection title<input value={collectionTitle} onChange={e=>setCollectionTitle(e.target.value)} minLength={3} maxLength={90} required placeholder="Objects for a slower Sunday"/></label>
            <label>Collection story<textarea value={collectionDescription} onChange={e=>setCollectionDescription(e.target.value)} minLength={20} maxLength={600} required rows={3} placeholder="What connects these finds? Give the collection a point of view…"/></label>
            <label>Cover image URL <span className="muted">(optional)</span><input type="url" value={collectionCover} onChange={e=>setCollectionCover(e.target.value)} placeholder="https://…"/></label>
            <label>Choose listings<select multiple size={Math.min(6,Math.max(3,listings.length))} value={collectionListingIds} onChange={e=>setCollectionListingIds(Array.from(e.target.selectedOptions,option=>option.value))} required>{listings.map(item=><option value={item._id} key={item._id}>{item.title} — {item.sellerName}</option>)}</select><small className="muted">Select one or more active listings. Use Ctrl or ⌘ to select multiple on desktop.</small></label>
            <button className="primary" disabled={busy==="new-collection"||!listings.length||!collectionListingIds.length}>{busy==="new-collection"?<LoaderCircle size={16} className="spin"/>:<Plus size={16}/>} Publish collection</button>
          </form>
        </section>
        <section className="spotlight-admin-section"><div className="spotlight-admin-heading"><div><div className="eyebrow">Your editorial library</div><h2 className="display">Published collections.</h2><p>Manage visibility and reopen a collection whenever its edit is ready.</p></div><span>{collections.length} total</span></div>
          <div className="spotlight-admin-list">{collections.map(collection=><div className="spotlight-admin-listing" key={collection._id}><div className="spotlight-admin-thumb"><Sparkles size={19}/></div><div className="spotlight-admin-listing-info"><strong>{collection.title}</strong><small>{collection.listingIds.length} selected finds · /spotlight/collections/{collection.slug}</small><span className={collection.status==="published"?"drop-admin-status active":"drop-admin-status"}>{collection.status.toUpperCase()}</span></div>{collection.status==="published"?<button className="ghost-btn" disabled={busy===collection._id} onClick={()=>void updateCollectionStatus(collection,"archived")}>Archive</button>:<button className="ghost-btn" disabled={busy===collection._id} onClick={()=>void updateCollectionStatus(collection,"published")}>Publish</button>}</div>)}{!collections.length&&<div className="spotlight-empty">No collections yet. Publish your first curated edit above.</div>}</div>
        </section>
        <section className="spotlight-admin-section"><div className="spotlight-admin-heading"><div><div className="eyebrow">Timed releases</div><h2 className="display">Schedule a drop.</h2><p>Choose an active listing and define exactly when its drop goes live and ends.</p></div><CalendarClock size={22}/></div>
          <form className="card spotlight-drop-form" onSubmit={createDrop}>
            <label>Drop title<input value={title} onChange={e=>setTitle(e.target.value)} minLength={4} maxLength={100} required placeholder="A limited release, collection or launch"/></label>
            <label>Story behind the drop<textarea value={description} onChange={e=>setDescription(e.target.value)} minLength={20} maxLength={600} required rows={3} placeholder="Tell visitors what makes this release worth catching…"/></label>
            <label>Featured listing<select value={listingId} onChange={e=>setListingId(e.target.value)} required><option value="" disabled>Select an active listing</option>{listings.map(item=><option value={item._id} key={item._id}>{item.title} — {item.sellerName}</option>)}</select></label>
            <div className="spotlight-date-grid"><label>Starts at<input type="datetime-local" value={startsAt} onChange={e=>setStartsAt(e.target.value)} required/></label><label>Ends at<input type="datetime-local" value={endsAt} onChange={e=>setEndsAt(e.target.value)} required/></label></div>
            <button className="primary" disabled={busy==="new-drop"||!listings.length}>{busy==="new-drop"?<LoaderCircle size={16} className="spin"/>:<Plus size={16}/>} Schedule drop</button>
          </form>
        </section>
        <section className="spotlight-admin-section"><div className="spotlight-admin-heading"><div><div className="eyebrow">Release control</div><h2 className="display">Scheduled drops</h2><p>Pause or reactivate a drop without deleting its schedule.</p></div><span>{drops.length} total</span></div>
          <div className="spotlight-admin-list">{drops.map(drop=><div className="spotlight-admin-listing" key={drop._id}><div className="spotlight-admin-thumb"><CalendarClock size={19}/></div><div className="spotlight-admin-listing-info"><strong>{drop.title}</strong><small>{drop.listingId?.title || "Listing unavailable"} · {new Date(drop.startsAt).toLocaleString()} — {new Date(drop.endsAt).toLocaleString()}</small><span className={drop.active?"drop-admin-status active":"drop-admin-status"}>{drop.active?"ACTIVE":"PAUSED"}</span></div><button className="spotlight-toggle" disabled={busy===drop._id} onClick={()=>void toggleDrop(drop)} aria-label={drop.active?"Pause drop":"Activate drop"}>{busy===drop._id?<LoaderCircle size={19} className="spin"/>:drop.active?<ToggleRight size={22}/>:<ToggleLeft size={22}/>}</button></div>)}
            {!drops.length&&<div className="spotlight-empty">No drops scheduled yet.</div>}
          </div>
        </section>
      </>}
    </div>
  </main>;
}
