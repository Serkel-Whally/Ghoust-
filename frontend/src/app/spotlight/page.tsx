"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BadgeCheck, CalendarClock, Clock3, Ghost, LoaderCircle, Sparkles, Star } from "lucide-react";
import { apiRequest } from "@/lib/api";

type Listing = { _id: string; title: string; slug: string; description: string; kind: string; category: string; price: number; currency: string; images: string[]; sellerName: string; sellerId?: { verified?: boolean; username?: string } };
type Creator = { _id: string; name: string; username: string; bio: string; avatarUrl: string; verified: boolean };
type Drop = { _id: string; title: string; description: string; startsAt: string; endsAt: string; listingId: Listing };
type SpotlightData = { featuredListings: Listing[]; verifiedCreators: Creator[]; liveDrops: Drop[]; upcomingDrops: Drop[] };

function ListingCard({ item }: { item: Listing }) {
  return <article className="spotlight-listing card"><Link href={"/listing/"+item.slug} className="spotlight-art">{item.images?.[0] ? <img src={item.images[0]} alt={item.title}/> : <div className="discover-placeholder"><Ghost size={34}/></div>}<span className="spotlight-ribbon"><Sparkles size={11}/> EDITOR'S PICK</span></Link><div className="spotlight-listing-body"><div className="discover-meta">{item.category} <span>·</span> {item.kind}</div><h3>{item.title}</h3><p>{item.description}</p><div className="spotlight-card-foot"><div><strong>{item.currency} {item.price.toFixed(2)}</strong><small>by {item.sellerName} {item.sellerId?.verified && <span className="creator-verified"><BadgeCheck size={11}/> Verified</span>}</small></div><Link href={"/listing/"+item.slug} aria-label={"View "+item.title}><ArrowUpRight size={17}/></Link></div></div></article>;
}

export default function SpotlightPage() {
  const [data, setData] = useState<SpotlightData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { apiRequest<SpotlightData>("/api/spotlight").then(setData).catch(e => setError(e instanceof Error ? e.message : "Spotlight could not load.")).finally(() => setLoading(false)); }, []);
  return <main className="discover-page spotlight-page">
    <header className="account-header"><Link href="/" className="brand-lockup"><span className="brand-mark"><Ghost size={20}/></span><span className="display">ghoust<span className="brand-dot">.</span></span></Link><nav className="discover-nav"><Link href="/discover">The Underground</Link><Link href="/vault">Your Vault</Link><Link href="/account">Account</Link></nav></header>
    <section className="spotlight-hero"><div className="spotlight-hero-orb"/><div className="spotlight-hero-inner"><Link href="/" className="back-link"><ArrowLeft size={14}/> Marketplace home</Link><div className="eyebrow"><Sparkles size={13}/> THE GHOUST EDIT</div><h1 className="display">The things<br/>worth <span>looking twice at.</span></h1><p>Handpicked discoveries, independent creators and drops that won't wait around. This is what's glowing right now.</p><div className="spotlight-hero-foot"><span><Star size={13}/> Curated finds</span><span><BadgeCheck size={13}/> Verified voices</span><span><Clock3 size={13}/> Timed releases</span></div></div></section>
    <div className="spotlight-content">
      {error && <p className="form-error">{error}</p>}
      {loading ? <div className="account-loading"><LoaderCircle className="spin"/> Curating the underground…</div> : <>
        <section className="spotlight-section"><div className="spotlight-section-heading"><div><div className="eyebrow">Selected by Ghoust</div><h2 className="display">Editor's picks<span>.</span></h2><p>Discoveries selected to stand out from the crowd.</p></div><Link href="/discover" className="ghost-btn">Explore all <ArrowUpRight size={14}/></Link></div>
          {data?.featuredListings.length ? <div className="spotlight-grid">{data.featuredListings.map(item=><ListingCard key={item._id} item={item}/>)}</div> : <div className="spotlight-empty">The next editor's picks are being selected. Check back soon.</div>}
        </section>
        <section className="spotlight-section spotlight-creators-section"><div className="spotlight-section-heading"><div><div className="eyebrow">People behind the finds</div><h2 className="display">Creator spotlight<span>.</span></h2><p>Independent creators who have earned the Ghoust Verified mark.</p></div></div>
          {data?.verifiedCreators.length ? <div className="creator-spotlight-grid">{data.verifiedCreators.map(creator=><article className="creator-spotlight-card card" key={creator._id}><div className="creator-spotlight-avatar">{creator.avatarUrl ? <img src={creator.avatarUrl} alt=""/> : creator.name.slice(0,1).toUpperCase()}</div><div className="creator-spotlight-name">{creator.name} <BadgeCheck size={14}/></div><div className="muted">@{creator.username}</div><p>{creator.bio || "An independent creator on Ghoust."}</p><span className="verification-status approved">GHOUST VERIFIED</span></article>)}</div> : <div className="spotlight-empty">Creator spotlights will appear as creators earn verification.</div>}
        </section>
        <section className="spotlight-section"><div className="spotlight-section-heading"><div><div className="eyebrow">Here for a moment</div><h2 className="display">Live drops<span>.</span></h2><p>Limited-time discoveries, available while the window is open.</p></div></div>
          {data?.liveDrops.length ? <div className="drop-grid">{data.liveDrops.map(drop=><article className="drop-card card" key={drop._id}><div className="drop-image">{drop.listingId?.images?.[0] ? <img src={drop.listingId.images[0]} alt={drop.listingId.title}/> : <div className="discover-placeholder"><Clock3 size={34}/></div>}<span className="drop-live"><span/> LIVE DROP</span></div><div className="drop-body"><h3>{drop.title}</h3><p>{drop.description}</p><div className="drop-listing-name">{drop.listingId?.title}</div><div className="drop-time"><Clock3 size={13}/> Ends {new Date(drop.endsAt).toLocaleString()}</div>{drop.listingId && <Link className="primary" href={"/listing/"+drop.listingId.slug}>Explore this drop <ArrowUpRight size={15}/></Link>}</div></article>)}</div> : <div className="spotlight-empty">No live drops at the moment. The next release could be just around the corner.</div>}
        </section>
        <section className="spotlight-section upcoming-section"><div className="spotlight-section-heading"><div><div className="eyebrow">Mark your calendar</div><h2 className="display">Coming up<span>.</span></h2><p>Scheduled releases coming to the underground.</p></div></div>
          {data?.upcomingDrops.length ? <div className="upcoming-list">{data.upcomingDrops.map(drop=><div className="upcoming-row" key={drop._id}><div className="upcoming-date"><strong>{new Date(drop.startsAt).toLocaleDateString(undefined,{day:"2-digit"})}</strong><span>{new Date(drop.startsAt).toLocaleDateString(undefined,{month:"short"})}</span></div><div className="upcoming-info"><strong>{drop.title}</strong><p>{drop.description}</p><small>{drop.listingId?.title}</small></div><div className="upcoming-time"><CalendarClock size={14}/>{new Date(drop.startsAt).toLocaleTimeString(undefined,{hour:"2-digit",minute:"2-digit"})}</div></div>)}</div> : <div className="spotlight-empty">Upcoming drops will be announced here.</div>}
        </section>
      </>}
    </div>
    <footer className="account-footer">Ghoust Spotlight <span>·</span> Access another side of the market.</footer>
  </main>;
}
