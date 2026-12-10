"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Ghost, LoaderCircle, ShieldCheck } from "lucide-react";
import { API_URL } from "@/lib/api";

type Mode = "login" | "register";

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [accountType, setAccountType] = useState<"buyer" | "creator">("buyer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/${mode === "register" ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "register"
          ? { name, username, email, password, accountType }
          : { email, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to continue. Please try again.");
      window.localStorage.setItem("ghoust_token", data.token);
      router.push("/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page">
    <div className="auth-orbit auth-orbit-one" /><div className="auth-orbit auth-orbit-two" />
    <div className="auth-wrap">
      <Link href="/" className="brand-lockup"><span className="brand-mark"><Ghost size={21}/></span><span className="display">ghoust<span className="brand-dot">.</span></span></Link>
      <section className="auth-card">
        <div className="auth-kicker"><ShieldCheck size={14}/> YOUR SPACE ON THE OTHER SIDE</div>
        <h1 className="display">{mode === "register" ? "Find your people." : "Welcome back."}</h1>
        <p className="auth-subtitle">{mode === "register" ? "Create your Ghoust Access and start exploring a different side of the market." : "Your next discovery is closer than you think."}</p>
        <form onSubmit={submit} className="auth-form">
          {mode === "register" && <>
            <label>Display name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" autoComplete="name" minLength={2} maxLength={80} required /></label>
            <label>Username<input value={username} onChange={e=>setUsername(e.target.value)} placeholder="yourhandle" autoComplete="username" minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" required /><small>Letters, numbers and underscores.</small></label>
            <label>How will you use Ghoust?
              <div className="account-choice">
                <button type="button" className={accountType === "buyer" ? "choice active" : "choice"} onClick={()=>setAccountType("buyer")}><strong>Explore</strong><span>Save finds and discover creators</span></button>
                <button type="button" className={accountType === "creator" ? "choice active" : "choice"} onClick={()=>setAccountType("creator")}><strong>Create</strong><span>Build a presence and offer your work</span></button>
              </div>
            </label>
          </>}
          <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required /></label>
          <label>Password<div className="password-field"><input type={showPassword ? "text" : "password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode === "register" ? "At least 10 characters" : "Your password"} autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={mode === "register" ? 10 : 1} maxLength={128} required /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={()=>setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="primary auth-submit" type="submit" disabled={busy}>{busy ? <><LoaderCircle size={17} className="spin"/> Please wait</> : <>{mode === "register" ? "Create your access" : "Enter Ghoust"} <ArrowRight size={17}/></>}</button>
        </form>
        <p className="auth-switch">{mode === "register" ? "Already have an account?" : "New to the underground?"} <Link href={mode === "register" ? "/login" : "/register"}>{mode === "register" ? "Sign in" : "Create an account"}</Link></p>
      </section>
      <Link href="/" className="auth-back">← Back to exploring</Link>
    </div>
  </main>;
}
