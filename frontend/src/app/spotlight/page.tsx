"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BadgeCheck, Clock3, Ghost, LoaderCircle, Sparkles, Star } from "lucide-react";
import { apiRequest } from "@/lib/api";

type Listing = { _id:string; title:string; slug:string; description:string; category:string; kind:string; price:number; currency:string; images:string[]; sellerName:string; spotlightLabel?:string; spotlightUntil?:string; sellerId?:{verified:boolean} };
type Collection = { _id:string; title:string; slug:string; description:string; coverImage?:string; listingIds:Listing[] };
type Creator = { _id:string; name:string; username:string; bio:string; avatarUrl:string };
type Feed = { featured:Listing[]; drops:Listing[]; collections:Collection[]; creators:Creator[] };

function ListingCard({item,drop=false}:{item:Listing;drop?:boolean}) {
  const remaining = item.spotlightUntil ? Math.max(0,Math.ceil((new Date(item.spotlightUntil).getTime()-Date.now())/86400000)) : 0;
  return <article className="discover-card">
    <div className="discover-image">{item.images?.[0] ? <img src={item.images[0]} alt={item.title}/> : <div className="discover-placeholder"><Ghost size={35}/></div>}
      <span className="featured-tag">{drop ? item.spotlightLabel || "LIMITED DROP" : "GHOUST PICK"}</span>
    </div>
    <div className="discover-card-body"><div className="discover-meta">{item.category} <span>·</span> {item.kind}</div><h2>{item.title}</h2><p>{item.description}</p>
      <div className="discover-card-foot"><div><strong>{item.currency} {item.price.toFixed(2)}</strong><small>by {item.sellerName} {item.sellerId?.verified && <span className="creator-verified"><BadgeCheck size={11}/> Verified</span>}</small>{drop&&<small className="spotlight-countdown"><Clock3 size={11}/> {remaining===0?"Ending soon":`${remaining} days left`}</small>}</div><Link href={"/listing/"+item.slug} aria-label={"View "+item.title}><ArrowUpRight size={17}/></Link></div>
    </div>
  </article>;
}

export default function SpotlightPage() {
  const [feed,setFeed]=useState<Feed>({featured:[],drops:[],collections:[],creators:[]});
  const [loading,setLoading]=useState(true); const [error,setError]=useState("");
  useEffect(()=>{apiRequest<Feed>("/api/spotlight").then(setFeed).catch(e=>setError(e instanceof Error?e.message:"Spotlight is unavailable right now.")).finally(()=>setLoading(false));},[]);
  return <main className="discover-page"><header className="account-header"><Link href="/" className="brand-lockup"><span className="brand-mark"><Ghost size={20}/></span><span className="display">ghoust<span className="brand-dot">.</span></span></Link><nav className="discover-nav"><Link href="/discover">The Underground</Link><Link href="/vault">Your Vault</Link></nav></header>
    <div className="discover-shell spotlight-shell"><Link href="/" className="spotlight-back"><ArrowLeft size={14}/> Back to Ghoust</Link>
      <div className="spotlight-hero"><div className="eyebrow"><Sparkles size={13}/> THE EDITORIAL FRONT ROW</div><h1 className="display">Ghoust <span>Spotlight.</span></h1><p className="muted">The finds, makers and limited releases worth knowing about. Selected from the real Ghoust marketplace.</p></div>
      {loading?<div className="account-loading"><LoaderCircle className="spin"/> Gathering the latest discoveries…</div>:error?<div className="discover-empty"><Ghost size={32}/><h2>Spotlight is taking a breather.</h2><p>{error}</p></div>:<>
        <section className="spotlight-section"><div className="spotlight-section-head"><div><div className="eyebrow">CURATED FINDS</div><h2 className="display">In the spotlight<span>.</span></h2></div><Link href="/discover">Explore all <ArrowUpRight size={14}/></Link></div>
          {feed.featured.length?<div className="discover-grid">{feed.featured.map(item=><ListingCard key={item._id} item={item}/>)}</div>:<div className="spotlight-empty">No editorial picks are live yet. New creator listings will appear here when selected.</div>}
        </section>
        <section className="spotlight-section"><div className="spotlight-section-head"><div><div className="eyebrow">HERE FOR A LIMITED TIME</div><h2 className="display">The drops<span>.</span></h2></div></div>
          {feed.drops.length?<div className="discover-grid">{feed.drops.map(item=><ListingCard key={item._id} item={item} drop/>)}</div>:<div className="spotlight-empty">No active drops at the moment. Check back for the next release.</div>}
        </section>
        <section className="spotlight-section"><div className="spotlight-section-head"><div><div className="eyebrow">HAND-PICKED PATHS</div><h2 className="display">Collections<span>.</span></h2></div></div>
          {feed.collections.length?<div className="spotlight-collections">{feed.collections.map(collection=><article className="spotlight-collection card" key={collection._id}>{collection.coverImage&&<Link href={"/spotlight/collections/"+collection.slug}><img src={collection.coverImage} alt=""/></Link>}<div><div className="eyebrow">{collection.listingIds.length} FINDS</div><h3>{collection.title}</h3><p>{collection.description}</p><Link className="spotlight-collection-open" href={"/spotlight/collections/"+collection.slug}>Explore this collection <ArrowUpRight size={13}/></Link></div></article>)}</div>:<div className="spotlight-empty">Curated collections are being assembled. The best discoveries will be grouped here.</div>}
        </section>
        <section className="spotlight-section"><div className="spotlight-section-head"><div><div className="eyebrow">PEOPLE TO KNOW</div><h2 className="display">Verified creators<span>.</span></h2></div></div>
          {feed.creators.length?<div className="spotlight-creators">{feed.creators.map(creator=><Link href={"/discover"} className="spotlight-creator card" key={creator._id}><span className="spotlight-avatar">{creator.avatarUrl?<img src={creator.avatarUrl} alt=""/>:creator.name.slice(0,1).toUpperCase()}</span><span><strong>{creator.name} <BadgeCheck size={13}/></strong><small>@{creator.username}</small><p>{creator.bio||"Independent creator on Ghoust."}</p></span><ArrowUpRight size={16}/></Link>)}</div>:<div className="spotlight-empty">Verified creators will be featured here as the community grows.</div>}
        </section>
      </>}
    </div>
  </main>;
}
