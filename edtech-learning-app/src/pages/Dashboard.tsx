import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Footer from "@/components/Footer";

const DAYS = ["M","T","W","T","F","S","S"];
const DONE = [true, true, true, true, false, false, false];

const TOPICS = [
  { code:"GEO·01", title:"Axioms",      pct:100, href:"/stereometry/axioms/explainer" },
  { code:"GEO·02", title:"The Box",      pct:67,  href:"/stereometry/box/explainer" },
  { code:"GEO·03", title:"The Pyramid",  pct:33,  href:"/stereometry/pyramid/explainer" },
  { code:"GEO·04", title:"The Sphere",   pct:0,   href:"" },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<{ email: string } | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("lemu_user");
    if (!raw) { navigate("/login"); return; }
    setUser(JSON.parse(raw));
  }, [navigate]);

  if (!user) return null;

  return (
    <>
      <div className="grid-bg min-h-screen">
        <div className="max-w-4xl mx-auto px-6 py-16">
          {/* Header */}
          <div className="mb-12">
            <p className="text-[10px] font-mono uppercase tracking-widest text-[#888] mb-2">Dashboard</p>
            <h1 className="text-4xl font-black text-[#1A1A1A] mb-1">
              Good to have you back.
            </h1>
            <p className="text-[#777] text-sm">{user.email}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Streak card */}
            <div className="bg-[#0F0F1A] border-2 border-[#1A1A1A] rounded-2xl card-shadow p-6 col-span-1 md:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">🔥</span>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#F5A623]">Current Streak</span>
                  </div>
                  <div className="hand text-6xl text-white leading-none">4</div>
                  <div className="text-sm text-[#888] mt-1">days in a row</div>
                </div>

                <div className="flex items-end gap-2">
                  {DAYS.map((d, i) => (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <div className={`w-9 h-9 rounded-xl border-2 flex items-center justify-center text-sm font-bold ${
                        DONE[i] ? "bg-[#F5A623] border-[#D4891A] text-black" : "bg-[#1A1A2E] border-[#2A2A3E] text-[#444]"
                      }`}>
                        {DONE[i] ? "✓" : ""}
                      </div>
                      <span className="text-[9px] font-mono text-[#555]">{d}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* XP bar */}
              <div className="mt-6">
                <div className="flex justify-between text-[10px] font-mono text-[#666] mb-1.5">
                  <span>1,240 XP · Level 4</span><span>Next level: 1,500 XP</span>
                </div>
                <div className="h-2.5 bg-[#1A1A2E] rounded-full overflow-hidden">
                  <div className="h-full bg-[#F5A623] rounded-full" style={{ width: "68%" }} />
                </div>
              </div>
            </div>

            {/* Progress */}
            <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow p-6 col-span-1 md:col-span-2">
              <h2 className="text-lg font-black text-[#1A1A1A] mb-6">Your progress</h2>
              <div className="flex flex-col gap-4">
                {TOPICS.map(t => (
                  <div key={t.code} className="flex items-center gap-4">
                    <div className="w-24 shrink-0">
                      <div className="text-[9px] font-mono uppercase tracking-widest text-[#999]">{t.code}</div>
                      <div className="text-sm font-bold text-[#1A1A1A] truncate">{t.title}</div>
                    </div>
                    <div className="flex-1 h-2.5 bg-[#F0EBE3] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${t.pct}%`, background: t.pct === 100 ? "#22C55E" : "#F5A623" }}
                      />
                    </div>
                    <span className="text-xs font-mono text-[#888] w-8 text-right">{t.pct}%</span>
                    {t.href && (
                      <Link
                        to={t.href}
                        className="text-xs font-bold text-[#1A1A1A] underline underline-offset-2 hover:opacity-60 shrink-0"
                      >
                        {t.pct === 0 ? "Start" : t.pct === 100 ? "Review" : "Continue"}
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Quick actions */}
            <div className="bg-[#F5A623] border-2 border-[#1A1A1A] rounded-2xl card-shadow p-6">
              <h3 className="text-lg font-black text-black mb-2">Pick up where you left off</h3>
              <p className="text-sm text-black/70 mb-5">The Box · Problem set</p>
              <button
                onClick={() => navigate("/stereometry/box/problem")}
                className="bg-black text-white text-sm font-bold px-6 py-3 rounded-full hover:bg-[#333] transition-colors"
              >
                Continue →
              </button>
            </div>

            <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow p-6">
              <h3 className="text-lg font-black text-[#1A1A1A] mb-2">Boss challenge waiting</h3>
              <p className="text-sm text-[#666] mb-5">The Pyramid · Level 4 — defeat the keeper to unlock Sphere.</p>
              <button
                onClick={() => navigate("/stereometry/box/game")}
                className="bg-[#1A1A1A] text-white text-sm font-bold px-6 py-3 rounded-full hover:bg-[#333] transition-colors"
              >
                Play quest
              </button>
            </div>
          </div>

          <div className="mt-10 text-center">
            <button
              onClick={() => { localStorage.removeItem("lemu_user"); navigate("/"); }}
              className="text-sm text-[#999] hover:text-[#1A1A1A] transition-colors underline underline-offset-2"
            >
              Log out
            </button>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
