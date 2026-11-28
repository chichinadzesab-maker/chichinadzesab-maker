import { useNavigate } from "react-router-dom";
import Badge from "@/components/Badge";
import Footer from "@/components/Footer";
import { FunctionIllustration, BoxIllustration } from "@/components/Illustrations";

export default function Learn() {
  const navigate = useNavigate();

  return (
    <>
      {/* Header */}
      <section className="grid-bg border-b-2 border-[#1A1A1A] py-16 pb-12">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-[10px] font-mono uppercase tracking-widest text-[#888] mb-3">Library</p>
          <h1 className="text-5xl lg:text-6xl font-black text-[#1A1A1A] mb-4">Pick a subject</h1>
          <p className="text-[#666] max-w-md text-base leading-relaxed">
            Each subject is a stack of topics. Topics unlock as fast as you want — nothing here is gated behind a timer.
          </p>
        </div>
      </section>

      {/* Cards */}
      <section className="grid-bg py-14">
        <div className="max-w-7xl mx-auto px-6 flex flex-col gap-6">

          {/* Geometry — READY */}
          <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow p-8">
            <div className="flex items-start justify-between flex-wrap gap-4 mb-5">
              <div>
                <h2 className="text-2xl font-black text-[#1A1A1A] mb-1">Geometry</h2>
                <p className="text-sm text-[#666]">Stereometry and planimetry, built on models you can turn in your hands.</p>
              </div>
              <Badge type="ready" />
            </div>
            <div className="flex flex-wrap gap-2 mb-6">
              {["Axioms","The Box","The Pyramid","The Sphere","The Triangle"].map(t => (
                <span
                  key={t}
                  className="text-xs font-semibold px-3 py-1.5 rounded-full border-2 border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white transition-colors cursor-pointer"
                >
                  {t}
                </span>
              ))}
            </div>
            <button
              onClick={() => navigate("/geometry")}
              className="bg-[#1A1A1A] text-white text-sm font-bold px-7 py-3 rounded-full hover:bg-[#333] transition-colors"
            >
              Enter geometry
            </button>
          </div>

          {/* Bottom row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Algebra — coming soon */}
            <div className="bg-white border-2 border-[#D1D5DB] rounded-2xl card-shadow-gray p-8 opacity-70">
              <div className="flex items-start justify-between flex-wrap gap-4 mb-5">
                <div>
                  <h2 className="text-2xl font-black text-[#1A1A1A] mb-1">Algebra</h2>
                  <p className="text-sm text-[#888]">Functions and linear equations, drawn as things that move.</p>
                </div>
                <Badge type="coming-soon" />
              </div>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="h-28 bg-[#F5F3EE] rounded-xl border border-[#E5E0D8] flex items-center justify-center p-2">
                  <FunctionIllustration />
                </div>
                <div className="h-28 bg-[#F5F3EE] rounded-xl border border-[#E5E0D8] flex items-center justify-center p-2">
                  <svg viewBox="0 0 160 110" className="w-full h-full" fill="none">
                    <line x1="20" y1="88" x2="140" y2="88" stroke="#9CA3AF" strokeWidth="1.5"/>
                    <line x1="20" y1="88" x2="20" y2="15" stroke="#9CA3AF" strokeWidth="1.5"/>
                    <line x1="20" y1="75" x2="140" y2="25" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round"/>
                    <circle cx="80" cy="50" r="4" fill="white" stroke="#1A1A1A" strokeWidth="2"/>
                  </svg>
                </div>
              </div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-[#aaa]">In the workshop now</p>
            </div>

            {/* Math Quest — game */}
            <div className="bg-[#0F0F1A] border-2 border-[#1A1A1A] rounded-2xl card-shadow p-8">
              <div className="flex items-start justify-between flex-wrap gap-4 mb-5">
                <div>
                  <h2 className="text-2xl font-black text-white mb-1">Lemu's Math Quest</h2>
                  <p className="text-sm text-[#777]">Levels, streaks and boss puzzles. Opens in a new tab.</p>
                </div>
                <Badge type="game" />
              </div>
              {/* Preview card */}
              <div className="bg-[#F2EFE9] rounded-xl border-2 border-[#333] h-24 flex items-center justify-center mb-5">
                <div className="flex items-center gap-2">
                  <div className="w-12 h-8 rounded-md border-2 border-[#1A1A1A] bg-white flex items-center justify-center gap-1.5">
                    <span className="text-base font-black">+</span>
                    <span className="text-sm">⚄</span>
                  </div>
                  <span className="hand text-2xl text-[#1A1A1A]">= ?</span>
                </div>
              </div>
              <button
                onClick={() => navigate("/stereometry/box/game")}
                className="bg-[#F5A623] text-black text-sm font-bold px-7 py-3 rounded-full border-2 border-[#F5A623] hover:bg-[#D4891A] transition-colors"
              >
                Launch the game
              </button>
            </div>
          </div>

          <p className="text-center text-sm text-[#888] mt-6">
            Missing something you need?{" "}
            <button
              onClick={() => navigate("/signup")}
              className="underline underline-offset-2 text-[#1A1A1A] font-semibold hover:opacity-60"
            >
              Make an account
            </button>
            {" "}and tell us what to build next.
          </p>
        </div>
      </section>

      <Footer />
    </>
  );
}
