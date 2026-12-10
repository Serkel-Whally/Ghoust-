"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, ExternalLink, Ghost, LoaderCircle, ShieldCheck } from "lucide-react";
import { apiRequest } from "@/lib/api";

type Application = { _id: string; creatorName: string; reason: string; portfolioLinks: string[]; status: "pending" | "approved" | "rejected"; reviewNote: string; createdAt: string; reviewedAt?: string };
type VerificationState = { verified: boolean; accountType: string; application: Application | null };

export default function VerificationPage() {
  const router = useRouter();
  const [state, setState] = useState<VerificationState | null>(null);
  const [creatorName, setCreatorName] = useState("");
  const [reason, setReason] = useState("");
  const [links, setLinks] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!window.localStorage.getItem("ghoust_token")) { router.replace("/login"); return; }
    Promise.all([
      apiRequest<VerificationState>("/api/verification/me"),
      apiRequest<{ user: { name: string } }>("/api/auth/me")
    ]).then(([verification, account]) => {
      setState(verification); setCreatorName(account.user.name);
    }).catch(e => setError(e instanceof Error ? e.message : "Unable to load verification status."))
      .finally(() => setLoading(false));
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const portfolioLinks = links.split(/[\n,]+/).map(value => value.trim()).filter(Boolean);
    try {
      const result = await apiRequest<{ application: Application }>("/api/verification", {
        method: "POST", body: JSON.stringify({ creatorName, reason, portfolioLinks })
      });
      setState(current => current ? { ...current, application: result.application } : current);
      setNotice("Your application has been submitted for review.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not submit your application."); }
    finally { setBusy(false); }
  }

  if (loading) return <main className="account-loading"><LoaderCircle className="spin"/> Loading verification…</main>;
  return <main className="account-page">
    <header className="account-header"><Link href="/" className="brand-lockup"><span className="brand-mark"><Ghost size={20}/></span><span className="display">ghoust<span className="brand-dot">.</span></span></Link><Link href="/account" className="logout-button">Account</Link></header>
    <div className="account-shell">
      <Link href="/account" className="back-link"><ArrowLeft size={15}/> Back to your account</Link>
      <div className="account-heading"><div><div className="eyebrow">Ghoust Verified</div><h1 className="display">Trust is earned.</h1><p className="muted">A real review for creators building something worth discovering.</p></div><div className="account-avatar"><BadgeCheck size={26}/></div></div>
      {error && <p className="form-error">{error}</p>}{notice && <p className="form-success">{notice}</p>}
      {state?.accountType !== "creator" ? <section className="card verification-panel"><ShieldCheck size={30}/><h2>Creator accounts only.</h2><p>Ghoust Verified is currently available to creator accounts. You can continue exploring with your existing account.</p><Link className="primary" href="/discover">Explore the Underground</Link></section> :
        state?.verified ? <section className="card verification-panel verified-panel"><BadgeCheck size={34}/><h2>You're Ghoust Verified.</h2><p>Your creator profile has passed Ghoust's review. Keep your profile and portfolio accurate.</p><span className="verification-status approved">VERIFIED CREATOR</span></section> :
        state?.application?.status === "pending" ? <section className="card verification-panel"><LoaderCircle size={30}/><h2>Your application is in review.</h2><p>Submitted {new Date(state.application.createdAt).toLocaleDateString()}. Our review team will assess the information and portfolio links you provided.</p><span className="verification-status pending">PENDING REVIEW</span></section> :
        <section className="card verification-form-panel"><div className="verification-intro"><h2>{state?.application?.status === "rejected" ? "Apply again." : "Apply for verification."}</h2><p>Tell us who you are, what you create and where we can independently review your work. Submit links to public portfolios or professional profiles only—never passwords or private identity documents.</p></div>
          {state?.application?.status === "rejected" && <div className="verification-review-note"><strong>Previous review</strong><p>{state.application.reviewNote || "Your previous application was not approved. You may submit an updated application."}</p></div>}
          <form className="profile-form" onSubmit={submit}>
            <label>Creator or studio name<input value={creatorName} onChange={e=>setCreatorName(e.target.value)} minLength={2} maxLength={100} required /></label>
            <label>Tell us about your work<textarea value={reason} onChange={e=>setReason(e.target.value)} minLength={80} maxLength={1500} rows={6} required placeholder="What do you create or offer? Who do you serve? What makes your work authentic?" /><small>{reason.length}/1500 characters · At least 80 required</small></label>
            <label>Portfolio or professional links<textarea value={links} onChange={e=>setLinks(e.target.value)} rows={4} required placeholder={"https://yourportfolio.com\nhttps://professional-profile.com"} /><small>Enter 1–5 public URLs, separated by new lines or commas.</small></label>
            <div className="verification-privacy"><ShieldCheck size={16}/> Applications are visible only to authorised Ghoust reviewers.</div>
            <button className="primary verification-submit" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin"/> : <BadgeCheck size={16}/>} Submit for review</button>
          </form>
        </section>}
      <footer className="account-footer">Ghoust Verified <span>·</span> Authentic creators. Clearer trust.</footer>
    </div>
  </main>;
}
