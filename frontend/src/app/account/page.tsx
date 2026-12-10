"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BadgeCheck, Ghost, LogOut, Save, Store, UserRound, LoaderCircle, Sparkles } from "lucide-react";
import { Account, apiRequest } from "@/lib/api";

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<Account | null>(null);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!window.localStorage.getItem("ghoust_token")) { router.replace("/login"); return; }
    apiRequest<{user: Account}>("/api/auth/me")
      .then(({user}) => { setUser(user); setName(user.name); setBio(user.bio || ""); setAvatarUrl(user.avatarUrl || ""); })
      .catch(() => { window.localStorage.removeItem("ghoust_token"); router.replace("/login"); })
      .finally(() => setLoading(false));
  }, [router]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const result = await apiRequest<{user: Account}>("/api/auth/me", { method: "PATCH", body: JSON.stringify({name,bio,avatarUrl}) });
      setUser(result.user); setMessage("Your profile has been updated.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save your profile."); }
    finally { setBusy(false); }
  }

  function logout() { window.localStorage.removeItem("ghoust_token"); router.replace("/"); }

  if (loading) return <main className="account-loading"><LoaderCircle className="spin"/> Loading your space…</main>;
  if (!user) return null;

  return <main className="account-page">
    <header className="account-header"><Link href="/" className="brand-lockup"><span className="brand-mark"><Ghost size={20}/></span><span className="display">ghoust<span className="brand-dot">.</span></span></Link><button className="logout-button" onClick={logout}><LogOut size={16}/> Sign out</button></header>
    <div className="account-shell">
      <Link href="/" className="back-link"><ArrowLeft size={15}/> Back to the marketplace</Link>
      <div className="account-heading"><div><div className="eyebrow">Ghoust Access</div><h1 className="display">Your space.</h1><p className="muted">Manage your identity and how you show up on Ghoust.</p></div><div className="account-avatar">{user.name.slice(0,1).toUpperCase()}</div></div>
      <div className="account-grid">
        <aside className="account-sidebar card"><div className="account-side-user"><div className="mini-avatar">{user.name.slice(0,1).toUpperCase()}</div><div><strong>{user.name}</strong><span>@{user.username}</span></div></div><div className="account-nav-item active"><UserRound size={17}/> Profile</div><Link href="/creator/listings" className="account-nav-item"><Store size={17}/> Creator Studio <ArrowUpRight size={13}/></Link><Link href="/connect" className="account-nav-item"><BadgeCheck size={17}/> Ghoust Connect <ArrowUpRight size={13}/></Link><Link href="/verification" className="account-nav-item"><BadgeCheck size={17}/> Ghoust Verified <ArrowUpRight size={13}/></Link><Link href="/spotlight/manage" className="account-nav-item"><Sparkles size={17}/> Spotlight Studio <ArrowUpRight size={13}/></Link><div className="account-side-note">Your Ghoust identity, saved finds, creator tools and conversations live here.</div></aside>
        <section className="card account-content"><div className="content-heading"><div><h2>Personal profile</h2><p>These details help the community recognise you.</p></div><span className="account-type">{user.accountType === "creator" ? "CREATOR" : "EXPLORER"}</span></div>
          <form className="profile-form" onSubmit={save}>
            <label>Display name<input value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={80} required /></label>
            <label>Username<input value={user.username} disabled /><small>Your username is permanent for now.</small></label>
            <label>Email address<input value={user.email} disabled /><small>Email changes will be supported after verification is added.</small></label>
            <label>Profile image URL<input type="url" value={avatarUrl} onChange={e=>setAvatarUrl(e.target.value)} placeholder="https://…" /></label>
            <label>About you<textarea value={bio} onChange={e=>setBio(e.target.value)} rows={4} maxLength={500} placeholder="Tell the community what you're into…" /></label>
            {message && <p className="form-success">{message}</p>}{error && <p className="form-error">{error}</p>}
            <div className="profile-actions"><span>{bio.length}/500 characters</span><button className="primary" type="submit" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin"/> : <Save size={16}/>} Save changes</button></div>
          </form>
        </section>
      </div>
      {user.accountType === "creator" && <section className="creator-next card"><div><div className="eyebrow">Creator journey</div><h2 className="display">Your storefront starts here.</h2><p className="muted">Your creator profile is ready. Storefront publishing will unlock when seller tools and review safeguards are complete.</p></div><span className="soon-label">COMING NEXT</span></section>}
      <footer className="account-footer">Ghoust Access <span>·</span> Access another side of the market.</footer>
    </div>
  </main>;
}
