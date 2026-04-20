"use client";
import { useState, useEffect } from "react";

const STYLES = [
  { value: "hook-first", label: "Hook-First" },
  { value: "educational", label: "Educational" },
  { value: "storytelling", label: "Storytelling" },
];

const AUDIENCES = [
  { value: "gen-z", label: "Gen Z" },
  { value: "entrepreneurs", label: "Entrepreneurs" },
  { value: "fitness", label: "Fitness" },
  { value: "finance", label: "Finance" },
  { value: "lifestyle", label: "Lifestyle" },
];

const TABS = [
  { key: "tiktok", label: "TikTok Scripts", icon: "🎵" },
  { key: "instagram", label: "Instagram", icon: "📸" },
  { key: "twitter", label: "Tweet Thread", icon: "✦" },
  { key: "email", label: "Email", icon: "✉" },
];

const FREE_LIMIT = 3;

interface Output {
  tiktok: string[];
  instagram: string[];
  twitter: string;
  email: string;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [manualTranscript, setManualTranscript] = useState("");
  const [style, setStyle] = useState("hook-first");
  const [audience, setAudience] = useState("gen-z");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [output, setOutput] = useState<Output | null>(null);
  const [activeTab, setActiveTab] = useState("tiktok");
  const [copiedKey, setCopiedKey] = useState("");
  const [usedCount, setUsedCount] = useState(0);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [licenseInput, setLicenseInput] = useState("");
  const [licenseLoading, setLicenseLoading] = useState(false);
  const [licenseError, setLicenseError] = useState("");
  const [licenseSuccess, setLicenseSuccess] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    const count = parseInt(localStorage.getItem("viralize_count") || "0");
    const license = localStorage.getItem("viralize_license");
    setUsedCount(count);
    if (license === "unlocked") setIsUnlocked(true);
  }, []);

  async function generate() {
    if (!url.trim() && !manualTranscript.trim()) {
      setError("Please enter a YouTube URL or paste a transcript.");
      return;
    }
    if (!isUnlocked && usedCount >= FREE_LIMIT) {
      setShowPaywall(true);
      return;
    }
    setError("");
    setLoading(true);
    setOutput(null);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, manualTranscript, style, audience }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate");
      setOutput(data.output);
      setIsDemo(data.demo || false);
      setActiveTab("tiktok");

      if (!isUnlocked) {
        const newCount = usedCount + 1;
        setUsedCount(newCount);
        localStorage.setItem("viralize_count", String(newCount));
        if (newCount >= FREE_LIMIT) setTimeout(() => setShowPaywall(true), 1000);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyLicense() {
    if (!licenseInput.trim()) { setLicenseError("Please enter your license key."); return; }
    setLicenseLoading(true);
    setLicenseError("");
    try {
      const res = await fetch("/api/verify-license", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ licenseKey: licenseInput.trim() }),
      });
      const data = await res.json();
      if (data.valid) {
        localStorage.setItem("viralize_license", "unlocked");
        setIsUnlocked(true);
        setLicenseSuccess(true);
        setTimeout(() => { setShowPaywall(false); setLicenseSuccess(false); }, 1500);
      } else {
        setLicenseError(data.error || "Invalid license key.");
      }
    } catch { setLicenseError("Could not verify. Try again."); }
    finally { setLicenseLoading(false); }
  }

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  function exportAll() {
    if (!output) return;
    let content = `VIRALIZE — Full Content Pack\n${"═".repeat(50)}\n\n`;
    content += `TIKTOK SCRIPTS\n${"─".repeat(40)}\n`;
    output.tiktok.forEach((s, i) => content += `\nScript ${i + 1}:\n${s}\n`);
    content += `\nINSTAGRAM CAPTIONS\n${"─".repeat(40)}\n`;
    output.instagram.forEach((s, i) => content += `\nCaption ${i + 1}:\n${s}\n`);
    content += `\nTWEET THREAD\n${"─".repeat(40)}\n${output.twitter}\n`;
    content += `\nEMAIL\n${"─".repeat(40)}\n${output.email}\n`;
    const blob = new Blob([content], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "viralize-content-pack.txt";
    a.click();
  }

  const remaining = Math.max(0, FREE_LIMIT - usedCount);

  return (
    <main className="min-h-screen bg-[#080808] text-white font-mono">

      {/* Paywall Modal */}
      {showPaywall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
          <div className="bg-[#111] border border-white/10 rounded-2xl p-8 max-w-md w-full">
            {licenseSuccess ? (
              <div className="text-center py-6">
                <div className="text-4xl mb-4">✦</div>
                <div className="font-sans text-xl font-black text-[#c8f135] mb-2">Unlocked!</div>
                <p className="text-white/50 text-sm">Enjoy unlimited generations.</p>
              </div>
            ) : (
              <>
                <div className="text-center mb-8">
                  <div className="text-xs font-bold tracking-widest text-[#c8f135] uppercase mb-3">Free limit reached</div>
                  <h2 className="font-sans text-2xl font-black mb-3">Get your full content pack</h2>
                  <p className="text-white/40 text-sm leading-relaxed">Upgrade to generate unlimited TikTok scripts, Instagram captions, tweet threads, and emails from any video.</p>
                </div>
                <a href={process.env.NEXT_PUBLIC_LEMONSQUEEZY_URL || "#"} target="_blank" rel="noopener noreferrer"
                  className="block w-full py-4 bg-[#c8f135] text-black font-sans font-black text-base rounded-xl hover:bg-[#b8e025] transition-all text-center mb-6">
                  Upgrade — $19/mo ✦
                </a>
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex-1 h-px bg-white/10" />
                  <span className="text-xs text-white/20">already purchased?</span>
                  <div className="flex-1 h-px bg-white/10" />
                </div>
                <input type="text" value={licenseInput} onChange={e => setLicenseInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && verifyLicense()}
                  placeholder="Enter your license key..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-[#c8f135] transition-colors font-mono mb-3" />
                {licenseError && <div className="mb-3 text-red-400 text-xs">{licenseError}</div>}
                <button onClick={verifyLicense} disabled={licenseLoading}
                  className="w-full py-3 bg-white/5 border border-white/10 text-white/60 font-sans font-bold text-sm rounded-xl hover:border-white/30 transition-all disabled:opacity-40 mb-4">
                  {licenseLoading ? "Verifying..." : "Unlock with License Key"}
                </button>
                <button onClick={() => setShowPaywall(false)} className="w-full text-xs text-white/20 hover:text-white/40 transition-colors py-2">maybe later</button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <header className="border-b border-white/10 px-6 py-5">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="font-sans text-xl font-black tracking-tight">virali<span className="text-[#c8f135]">ze</span></div>
          <div className="flex items-center gap-3">
            {isUnlocked
              ? <div className="text-xs text-[#c8f135] border border-[#c8f135]/30 px-3 py-1 rounded-full">✦ Unlocked</div>
              : <div className="text-xs text-white/30 border border-white/10 px-3 py-1 rounded-full">{remaining} free left</div>
            }
            <div className="text-xs bg-[#c8f135] text-black px-3 py-1 rounded-full font-semibold">BETA</div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-16">

        {/* Hero */}
        <div className="text-center mb-16">
          <h1 className="font-sans text-5xl md:text-6xl font-black tracking-tight leading-tight mb-4">
            One video.<br /><span className="text-[#c8f135]">A full week of content.</span>
          </h1>
          <p className="text-white/50 text-sm max-w-lg mx-auto leading-relaxed mb-6">
            Paste your YouTube link → get TikTok scripts, Instagram captions, a tweet thread, and an email in 30 seconds.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {["TikTok Scripts", "Instagram Captions", "Tweet Thread", "Email"].map(p => (
              <span key={p} className="text-xs px-3 py-1 bg-white/5 border border-white/10 rounded-full text-white/40">{p}</span>
            ))}
          </div>
        </div>

        {/* Free trial bar */}
        {!isUnlocked && (
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-6 flex items-center justify-between">
            <div className="text-xs text-white/50">Free tier: <span className="text-[#c8f135]">{usedCount}/{FREE_LIMIT} generations used</span></div>
            <button onClick={() => setShowPaywall(true)} className="text-xs bg-[#c8f135] text-black px-4 py-2 rounded-lg font-semibold hover:bg-[#b8e025] transition-colors">Upgrade — $19/mo</button>
          </div>
        )}

        {/* Input */}
        <div className="bg-[#111] border border-white/10 rounded-2xl p-8 mb-4">
          <div className="text-xs font-bold tracking-widest text-white/30 uppercase mb-6">01 — Your Content</div>
          <div className="mb-5">
            <label className="text-xs text-white/40 block mb-2">YouTube URL</label>
            <input type="text" value={url} onChange={e => setUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-[#c8f135] transition-colors font-mono" />
          </div>
          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-xs text-white/20">or paste transcript below</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>
          <div>
            <label className="text-xs text-white/40 block mb-2">Transcript / Summary</label>
            <textarea value={manualTranscript} onChange={e => setManualTranscript(e.target.value)}
              placeholder="Paste your transcript here. On YouTube: click '...' under any video → 'Open transcript' → copy all text."
              rows={5} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-[#c8f135] transition-colors font-mono resize-none leading-relaxed" />
          </div>
        </div>

        {/* Customize */}
        <div className="bg-[#111] border border-white/10 rounded-2xl p-8 mb-4">
          <div className="text-xs font-bold tracking-widest text-white/30 uppercase mb-6">02 — Customize</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            <div>
              <div className="text-xs text-white/40 mb-3">Content Style</div>
              <div className="flex flex-wrap gap-2">
                {STYLES.map(s => (
                  <button key={s.value} onClick={() => setStyle(s.value)}
                    className={`px-4 py-2 rounded-full text-xs border transition-all ${style === s.value ? "bg-[#c8f135] border-[#c8f135] text-black font-semibold" : "border-white/10 text-white/40 hover:border-white/30"}`}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs text-white/40 mb-3">Target Audience</div>
              <div className="flex flex-wrap gap-2">
                {AUDIENCES.map(a => (
                  <button key={a.value} onClick={() => setAudience(a.value)}
                    className={`px-4 py-2 rounded-full text-xs border transition-all ${audience === a.value ? "bg-[#c8f135] border-[#c8f135] text-black font-semibold" : "border-white/10 text-white/40 hover:border-white/30"}`}>
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button onClick={generate} disabled={loading}
            className="w-full py-4 bg-[#c8f135] text-black font-sans font-black text-base rounded-xl hover:bg-[#b8e025] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            {loading ? (
              <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31.4" strokeDashoffset="10" /></svg>Generating your content pack...</>
            ) : "✦ Generate Full Content Pack"}
          </button>

          {error && <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">{error}</div>}
        </div>

        {/* Results */}
        {output && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-sans text-xl font-black">Your Content Pack ✦</h2>
              <button onClick={exportAll} className="text-xs border border-white/10 px-4 py-2 rounded-lg text-white/40 hover:border-[#c8f135] hover:text-[#c8f135] transition-all">↓ Export All (.txt)</button>
            </div>

            {isDemo && (
              <div className="mb-4 text-xs text-yellow-400/60 border border-yellow-400/20 bg-yellow-400/5 rounded-lg px-4 py-3">
                ⚠️ Demo mode — add your Anthropic API key to generate real content from your video
              </div>
            )}

            {/* Tabs */}
            <div className="flex gap-2 mb-4 flex-wrap">
              {TABS.map(tab => (
                <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 rounded-xl text-xs border transition-all flex items-center gap-2 ${activeTab === tab.key ? "bg-[#c8f135] border-[#c8f135] text-black font-semibold" : "border-white/10 text-white/40 hover:border-white/30"}`}>
                  <span>{tab.icon}</span>{tab.label}
                </button>
              ))}
            </div>

            {/* TikTok */}
            {activeTab === "tiktok" && (
              <div className="flex flex-col gap-4">
                {output.tiktok.map((script, i) => (
                  <div key={i} className="bg-[#111] border border-white/10 rounded-2xl p-6 hover:border-[#c8f135]/40 transition-all">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-bold tracking-widest text-[#c8f135] uppercase">Script {i + 1} of {output.tiktok.length}</span>
                      <span className="text-xs text-white/20">~{Math.round(script.split(" ").length / 2.5)}s</span>
                    </div>
                    <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap mb-4">{script}</p>
                    <div className="flex justify-end">
                      <button onClick={() => copy(script, `tiktok-${i}`)}
                        className={`text-xs px-4 py-2 rounded-lg border transition-all ${copiedKey === `tiktok-${i}` ? "border-[#c8f135] text-[#c8f135]" : "border-white/10 text-white/30 hover:border-white/30"}`}>
                        {copiedKey === `tiktok-${i}` ? "✓ Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Instagram */}
            {activeTab === "instagram" && (
              <div className="flex flex-col gap-4">
                {output.instagram.map((caption, i) => (
                  <div key={i} className="bg-[#111] border border-white/10 rounded-2xl p-6 hover:border-[#c8f135]/40 transition-all">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-bold tracking-widest text-[#c8f135] uppercase">Caption {i + 1} of {output.instagram.length}</span>
                    </div>
                    <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap mb-4">{caption}</p>
                    <div className="flex justify-end">
                      <button onClick={() => copy(caption, `ig-${i}`)}
                        className={`text-xs px-4 py-2 rounded-lg border transition-all ${copiedKey === `ig-${i}` ? "border-[#c8f135] text-[#c8f135]" : "border-white/10 text-white/30 hover:border-white/30"}`}>
                        {copiedKey === `ig-${i}` ? "✓ Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Twitter */}
            {activeTab === "twitter" && (
              <div className="bg-[#111] border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold tracking-widest text-[#c8f135] uppercase">Tweet Thread</span>
                  <button onClick={() => copy(output.twitter, "twitter")}
                    className={`text-xs px-4 py-2 rounded-lg border transition-all ${copiedKey === "twitter" ? "border-[#c8f135] text-[#c8f135]" : "border-white/10 text-white/30 hover:border-white/30"}`}>
                    {copiedKey === "twitter" ? "✓ Copied" : "Copy All"}
                  </button>
                </div>
                <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">{output.twitter}</p>
              </div>
            )}

            {/* Email */}
            {activeTab === "email" && (
              <div className="bg-[#111] border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold tracking-widest text-[#c8f135] uppercase">Email</span>
                  <button onClick={() => copy(output.email, "email")}
                    className={`text-xs px-4 py-2 rounded-lg border transition-all ${copiedKey === "email" ? "border-[#c8f135] text-[#c8f135]" : "border-white/10 text-white/30 hover:border-white/30"}`}>
                    {copiedKey === "email" ? "✓ Copied" : "Copy"}
                  </button>
                </div>
                <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">{output.email}</p>
              </div>
            )}
          </div>
        )}

        <footer className="mt-24 border-t border-white/10 pt-8 flex items-center justify-between">
          <p className="text-xs text-white/20">built with <span className="text-[#c8f135]">✦</span> viralize</p>
          <p className="text-xs text-white/20">one video. a full week of content.</p>
        </footer>
      </div>
    </main>
  );
}
