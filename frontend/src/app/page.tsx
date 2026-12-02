"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDownLeft, ArrowUpRight, ArrowRight, Wallet as WalletIcon,
  ShieldCheck, UserRound, LogOut, RefreshCw, Send, CheckCircle2,
  AlertCircle, Eye, EyeOff, CreditCard, Clock3
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type Wallet = {
  id: string;
  walletNumber: string;
  currency: string;
  balance: string | number;
  status: string;
  createdAt: string;
};

type Profile = {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  customer?: {
    id: string;
    phone: string | null;
    address: string | null;
    kycStatus: string;
  } | null;
};

async function api(path: string, token?: string, options: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

const money = (value: string | number, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency", currency, maximumFractionDigits: 2,
  }).format(Number(value));

export default function Home() {
  const [token, setToken] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [sourceWalletId, setSourceWalletId] = useState("");
  const [destinationWalletId, setDestinationWalletId] = useState("");
  const [amount, setAmount] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);

  async function loadDashboard(authToken: string) {
    setLoading(true);
    setError("");
    try {
      const [profileData, walletData] = await Promise.all([
        api("/api/profile/me", authToken),
        api("/api/wallets", authToken),
      ]);
      setProfile(profileData.profile);
      setWallets(walletData.wallets);
      setSourceWalletId((current: string) => current || walletData.wallets[0]?.id || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load your account");
      if (err instanceof Error && /token|auth/i.test(err.message)) logout();
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const saved = sessionStorage.getItem("fincore_token");
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (token) loadDashboard(token);
  }, [token]);

  function logout() {
    sessionStorage.removeItem("fincore_token");
    setToken("");
    setProfile(null);
    setWallets([]);
    setNotice("");
    setError("");
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (authMode === "register") {
        await api("/api/customers/register", undefined, {
          method: "POST",
          body: JSON.stringify({ email, password, fullName }),
        });
        setNotice("Registration successful. Please sign in.");
        setAuthMode("login");
      } else {
        const result = await api("/api/auth/login", undefined, {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        sessionStorage.setItem("fincore_token", result.token);
        setToken(result.token);
        setPassword("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api("/api/transfers", token, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          sourceWalletId,
          destinationWalletId: destinationWalletId.trim(),
          amount,
        }),
      });
      setNotice(`${result.message}. Reference: ${result.data.reference}`);
      setAmount("");
      setDestinationWalletId("");
      setShowTransfer(false);
      await loadDashboard(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transfer failed");
    } finally {
      setBusy(false);
    }
  }

  const totalBalance = wallets.reduce(
    (sum, wallet) => sum + Number(wallet.balance), 0
  );
  const kyc = profile?.customer?.kycStatus || "NOT AVAILABLE";

  if (!token) {
    return (
      <main className="min-h-screen bg-[#f4f7fb] flex">
        <section className="hidden lg:flex lg:w-1/2 bg-[#101f3d] text-white p-16 flex-col justify-between">
          <div className="flex items-center gap-3 text-2xl font-bold">
            <div className="bg-emerald-400 text-[#10213e] rounded-xl p-2"><WalletIcon size={26}/></div>
            FinCore
          </div>
          <div className="max-w-lg">
            <p className="text-emerald-300 text-sm font-semibold tracking-[.25em] uppercase mb-5">Banking, made clearer</p>
            <h1 className="text-5xl font-semibold leading-tight">Your money.<br/>Your control.</h1>
            <p className="text-slate-300 mt-6 text-lg leading-8">A simpler way to manage your digital wallet and move money securely.</p>
            <div className="mt-12 space-y-5 text-slate-200">
              <p className="flex items-center gap-3"><ShieldCheck className="text-emerald-300"/> Secure, authenticated access</p>
              <p className="flex items-center gap-3"><CreditCard className="text-emerald-300"/> Wallet balances in one place</p>
              <p className="flex items-center gap-3"><ArrowRight className="text-emerald-300"/> Straightforward wallet transfers</p>
            </div>
          </div>
          <p className="text-slate-400 text-sm">FinCore Digital Banking · Secure access</p>
        </section>

        <section className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md">
            <div className="lg:hidden flex items-center gap-2 font-bold text-2xl text-[#142442] mb-12">
              <WalletIcon className="text-emerald-600"/> FinCore
            </div>
            <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/70 p-8 sm:p-10">
              <p className="text-sm text-emerald-700 font-semibold mb-3">WELCOME TO FINCORE</p>
              <h2 className="text-3xl font-bold text-[#152440]">
                {authMode === "login" ? "Sign in to your account" : "Create your account"}
              </h2>
              <p className="text-slate-500 mt-2 mb-8">Access your digital banking dashboard.</p>
              {error && <div className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
              {notice && <div className="mb-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
              <form onSubmit={handleAuth} className="space-y-5">
                {authMode === "register" && (
                  <label className="block text-sm font-medium text-slate-700">
                    Full name
                    <input required minLength={2} maxLength={100} value={fullName} onChange={e => setFullName(e.target.value)} className="field mt-2" placeholder="Your full name"/>
                  </label>
                )}
                <label className="block text-sm font-medium text-slate-700">
                  Email address
                  <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="field mt-2" placeholder="you@example.com"/>
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Password
                  <span className="relative block mt-2">
                    <input required minLength={authMode === "register" ? 8 : 1} type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} className="field pr-12" placeholder="Enter your password"/>
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-3.5 text-slate-400" aria-label="Toggle password visibility">
                      {showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}
                    </button>
                  </span>
                </label>
                <button disabled={busy} className="w-full rounded-xl bg-[#142442] hover:bg-[#20385f] text-white font-semibold py-3.5 transition disabled:opacity-60">
                  {busy ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"}
                </button>
              </form>
              <p className="text-center text-sm text-slate-500 mt-7">
                {authMode === "login" ? "New to FinCore?" : "Already registered?"}{" "}
                <button onClick={() => {setAuthMode(authMode === "login" ? "register" : "login"); setError(""); setNotice("");}} className="font-semibold text-emerald-700 hover:underline">
                  {authMode === "login" ? "Create an account" : "Sign in"}
                </button>
              </p>
            </div>
            <p className="text-center text-xs text-slate-400 mt-6">Your session is stored only for this browser tab.</p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-[#182944]">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 h-18 min-h-[72px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#142442] text-emerald-300 p-2 rounded-xl"><WalletIcon size={23}/></div>
            <span className="text-xl font-bold tracking-tight">FinCore</span>
            <span className="hidden sm:inline text-xs bg-emerald-50 text-emerald-800 rounded-full px-3 py-1 font-semibold">DIGITAL BANKING</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-semibold">{profile?.fullName || "Your account"}</p>
              <p className="text-xs text-slate-500">{profile?.role || "Customer"}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#e8eef7] flex items-center justify-center font-bold text-[#263e64]">
              {profile?.fullName?.charAt(0)?.toUpperCase() || "F"}
            </div>
            <button onClick={logout} className="p-2.5 rounded-xl text-slate-500 hover:bg-slate-100" title="Sign out"><LogOut size={19}/></button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-5 lg:px-8 py-8">
        <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
          <div>
            <p className="text-sm text-slate-500 mb-2">YOUR FINANCIAL OVERVIEW</p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Welcome back{profile?.fullName ? `, ${profile.fullName.split(" ")[0]}` : ""}.</h1>
            <p className="text-slate-500 mt-2">Here&apos;s an overview of your FinCore account.</p>
          </div>
          <button onClick={() => loadDashboard(token)} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""}/> Refresh
          </button>
        </div>

        {error && <div className="mb-5 flex gap-2 items-center rounded-xl bg-red-50 border border-red-100 p-4 text-sm text-red-700"><AlertCircle size={18}/>{error}</div>}
        {notice && <div className="mb-5 flex gap-2 items-center rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-sm text-emerald-800"><CheckCircle2 size={18}/>{notice}</div>}

        <section className="grid md:grid-cols-3 gap-5 mb-8">
          <div className="md:col-span-2 rounded-3xl bg-[#142442] text-white p-7 sm:p-9 relative overflow-hidden">
            <div className="absolute -right-12 -top-24 w-72 h-72 rounded-full border-[40px] border-white/5"/>
            <div className="absolute right-20 -bottom-32 w-64 h-64 rounded-full border-[35px] border-emerald-300/10"/>
            <div className="relative">
              <div className="flex items-center gap-2 text-slate-300 text-sm"><WalletIcon size={17}/> Total wallet balance</div>
              <p className="text-4xl sm:text-5xl font-semibold mt-5 tracking-tight">{money(totalBalance)}</p>
              <p className="text-slate-300 text-sm mt-3">Across {wallets.length} wallet{wallets.length === 1 ? "" : "s"} · INR</p>
              <div className="mt-8 flex items-center gap-2 text-emerald-300 text-sm font-medium"><ShieldCheck size={17}/> Your wallet data is protected</div>
            </div>
          </div>
          <div className="rounded-3xl bg-white border border-slate-200 p-7 flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center"><ShieldCheck size={22}/></div>
              <p className="text-slate-500 text-sm mt-5">KYC verification</p>
              <p className="text-2xl font-bold mt-1">{kyc.replaceAll("_", " ")}</p>
            </div>
            <p className="text-xs text-slate-400 mt-6">Status provided by your customer profile</p>
          </div>
        </section>

        <div className="grid lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2">
            <div className="flex justify-between items-center mb-4">
              <div><h2 className="text-xl font-bold">Your wallets</h2><p className="text-sm text-slate-500 mt-1">Balances and wallet status</p></div>
              <span className="text-sm text-slate-500">{wallets.length} wallet(s)</span>
            </div>
            {loading && wallets.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-slate-500">Loading your wallets...</div>
            ) : wallets.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                <WalletIcon className="mx-auto text-slate-300" size={34}/>
                <p className="font-semibold mt-3">No wallets found</p>
                <p className="text-sm text-slate-500 mt-1">Your account does not have a wallet yet.</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {wallets.map(wallet => (
                  <article key={wallet.id} className="bg-white rounded-2xl border border-slate-200 p-6 hover:shadow-md transition">
                    <div className="flex justify-between items-start">
                      <div className="w-10 h-10 bg-[#edf2f9] text-[#29436b] rounded-xl flex items-center justify-center"><CreditCard size={20}/></div>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${wallet.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{wallet.status}</span>
                    </div>
                    <p className="text-sm text-slate-500 mt-5">Wallet balance</p>
                    <p className="text-2xl font-bold mt-1">{money(wallet.balance, wallet.currency)}</p>
                    <p className="text-xs text-slate-400 mt-4">Wallet number</p>
                    <p className="font-mono text-sm mt-1">{wallet.walletNumber}</p>
                    <p className="text-[11px] text-slate-400 mt-2 break-all">ID: {wallet.id}</p>
                  </article>
                ))}
              </div>
            )}
            <div className="mt-6 bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center justify-between gap-4">
                <div><h3 className="font-bold">Wallet transfers</h3><p className="text-sm text-slate-500 mt-1">Send funds to another active FinCore wallet.</p></div>
                <button onClick={() => setShowTransfer(!showTransfer)} className="shrink-0 rounded-xl bg-[#142442] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#20385f] inline-flex items-center gap-2"><Send size={15}/> Transfer</button>
              </div>
              {showTransfer && (
                <form onSubmit={handleTransfer} className="mt-6 pt-5 border-t border-slate-100 space-y-4">
                  <label className="block text-sm font-medium">Source wallet
                    <select required value={sourceWalletId} onChange={e => setSourceWalletId(e.target.value)} className="field mt-2">
                      {wallets.map(w => <option key={w.id} value={w.id}>{w.walletNumber} · {money(w.balance, w.currency)}</option>)}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">Destination wallet ID (UUID)
                    <input required value={destinationWalletId} onChange={e => setDestinationWalletId(e.target.value)} className="field mt-2 font-mono" placeholder="Paste recipient wallet UUID"/>
                  </label>
                  <label className="block text-sm font-medium">Amount (INR)
                    <input required type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className="field mt-2" placeholder="0.00"/>
                  </label>
                  <div className="flex gap-3">
                    <button disabled={busy || !wallets.length} className="rounded-xl bg-emerald-600 text-white px-5 py-3 font-semibold text-sm disabled:opacity-50">{busy ? "Processing..." : "Confirm transfer"}</button>
                    <button type="button" onClick={() => setShowTransfer(false)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold">Cancel</button>
                  </div>
                  <p className="text-xs text-slate-400">Transfers are processed by the FinCore API. Verify the recipient wallet ID before confirming.</p>
                </form>
              )}
            </div>
          </section>

          <aside className="space-y-6">
            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center gap-3 mb-5"><div className="w-10 h-10 rounded-xl bg-[#edf2f9] flex items-center justify-center"><UserRound size={20}/></div><div><h2 className="font-bold">Your profile</h2><p className="text-xs text-slate-500">Personal account details</p></div></div>
              <div className="space-y-4 text-sm">
                <div><p className="text-xs text-slate-400">Full name</p><p className="font-semibold mt-1">{profile?.fullName || "—"}</p></div>
                <div><p className="text-xs text-slate-400">Email</p><p className="font-medium mt-1 break-all">{profile?.email || "—"}</p></div>
                <div><p className="text-xs text-slate-400">Phone</p><p className="font-medium mt-1">{profile?.customer?.phone || "Not provided"}</p></div>
                <div><p className="text-xs text-slate-400">Address</p><p className="font-medium mt-1">{profile?.customer?.address || "Not provided"}</p></div>
                <div><p className="text-xs text-slate-400">Account role</p><p className="font-medium mt-1">{profile?.role || "—"}</p></div>
                <div><p className="text-xs text-slate-400">Member since</p><p className="font-medium mt-1">{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("en-IN") : "—"}</p></div>
              </div>
            </section>
            <section className="rounded-2xl bg-[#eaf5f1] border border-emerald-100 p-6">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold"><ShieldCheck size={19}/> Security reminder</div>
              <p className="text-sm text-emerald-900/80 leading-6 mt-3">Never share your password or authentication token. Always verify recipient details before sending money.</p>
            </section>
          </aside>
        </div>
        <footer className="text-center text-xs text-slate-400 py-10">FinCore Digital Banking · Secure wallet management</footer>
      </div>
    </main>
  );
}
