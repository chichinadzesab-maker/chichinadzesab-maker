import { Link, useNavigate } from "react-router-dom";
import HeroMathViz from "@/components/HeroMathViz";
import Badge from "@/components/Badge";
import TopicCard from "@/components/TopicCard";
import Footer from "@/components/Footer";
import {
  AxiomsIllustration,
  BoxIllustration,
  PyramidIllustration,
  FunctionIllustration,
} from "@/components/Illustrations";
import logoVideo from "@/imports/AQPGcJsfyW4mAUSFzqCnnM694p5jMDzjlKlixYCJnaHOgdrtXeSTpQ7Gj47KpC--1i_tp0QdOhEwlBaYJb9Fl9ZA6OPvdD1XzT_GS6MlJQ.mp4";

// ─── Hero ──────────────────────────────────────────────────────────────────────
function Hero() {
  const navigate = useNavigate();
  return (
    <section className="grid-bg min-h-[88vh] flex items-center">
      <div className="max-w-7xl mx-auto px-6 py-20 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">

          {/* Left */}
          <div>
            {/* Video logo + tag pill */}
            <div className="flex items-center gap-3 mb-7">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#1A1A1A] shrink-0 float">
                <video
                  src={logoVideo}
                  autoPlay loop muted playsInline
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="inline-flex items-center gap-2 border-2 border-[#1A1A1A] rounded-full px-4 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-widest text-[#1A1A1A] bg-white/50">
                Geometry · Algebra · Puzzles
              </span>
            </div>

            {/* Headline */}
            <h1 className="text-5xl lg:text-6xl xl:text-[5rem] font-black leading-[1.05] text-[#1A1A1A] mb-6">
              Maths you can{" "}
              <span className="amber-underline">look at</span>
            </h1>

            <p className="text-lg text-[#555] leading-relaxed max-w-[420px] mb-10">
              Every topic starts with something you can rotate, drag and break.
              Then you solve with it — not with a wall of formulas.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/learn"
                className="bg-[#1A1A1A] text-white text-sm font-bold px-8 py-4 rounded-full border-2 border-[#1A1A1A] hover:bg-[#333] transition-colors"
              >
                Open the topics
              </Link>
              <Link
                to="/signup"
                className="bg-white text-[#1A1A1A] text-sm font-bold px-8 py-4 rounded-full border-2 border-[#1A1A1A] card-shadow-sm hover:translate-y-0.5 hover:shadow-none transition-all"
              >
                Save my progress
              </Link>
            </div>

            {/* Stats */}
            <div className="flex items-center gap-10 mt-14 pt-8 border-t-2 border-[#1A1A1A]/10">
              {[["6","Topics Live"],["3","Steps Per Topic"],["1","Lemur"]].map(([n, label]) => (
                <div key={label}>
                  <div className="text-4xl font-black text-[#1A1A1A]">{n}</div>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#999] mt-0.5">{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: animated math card */}
          <div className="flex justify-center lg:justify-end">
            <HeroMathViz />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Three Beats ───────────────────────────────────────────────────────────────
function ThreeBeats() {
  return (
    <section className="bg-[#F2EFE9] border-t-2 border-b-2 border-[#1A1A1A] py-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-xl mb-12">
          <h2 className="text-4xl lg:text-5xl font-black text-[#1A1A1A] mb-4 leading-tight">
            Every topic runs the same three beats
          </h2>
          <p className="text-[#777] text-base leading-relaxed">
            And the maths is set properly —{" "}
            <span className="hand text-xl text-[#1A1A1A]">√(a² + b² + c²)</span>{" "}
            is a formula, not a line of code.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { n: "01", title: "Explainer", desc: "An interactive model you can rotate and slice. Definitions appear on the object, not beside it." },
            { n: "02", title: "Problems",  desc: "Guided tasks with a live 'what you know' panel that fills in as you reason." },
            { n: "03", title: "Puzzle",    desc: "One playful challenge that only works if you actually understood the idea." },
          ].map(({ n, title, desc }) => (
            <div
              key={n}
              className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow p-7 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#1A1A1A] transition-all"
            >
              <span className="inline-block bg-[#F5A623] text-black text-[10px] font-mono font-bold px-2.5 py-1 rounded-md mb-5">
                {n}
              </span>
              <h3 className="text-xl font-black text-[#1A1A1A] mb-2">{title}</h3>
              <p className="text-sm text-[#666] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Start Somewhere ───────────────────────────────────────────────────────────
function StartSomewhere() {
  const navigate = useNavigate();

  const topics = [
    { code:"GEO", number:"01", title:"Axioms",    desc:"The rules of space, shown as objects you can move.",          badge:"ready"       as const, illustration:<AxiomsIllustration />,   href:"/stereometry/axioms/explainer" },
    { code:"GEO", number:"02", title:"The Box",   desc:"Edges, diagonals and sections of a rectangular solid.",       badge:"ready"       as const, illustration:<BoxIllustration />,     href:"/stereometry/box/explainer" },
    { code:"GEO", number:"03", title:"The Pyramid",desc:"Apexes, slant heights and the cuts that reveal them.",       badge:"ready"       as const, illustration:<PyramidIllustration />, href:"/stereometry/pyramid/explainer" },
    { code:"ALG", number:"01", title:"Functions", desc:"Drag the inputs, watch the curve answer back.",               badge:"coming-soon" as const, illustration:<FunctionIllustration />, href:"" },
  ];

  return (
    <section className="grid-bg py-20 border-b-2 border-[#1A1A1A]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-baseline justify-between mb-10">
          <h2 className="text-4xl font-black text-[#1A1A1A]">Start somewhere</h2>
          <Link to="/learn" className="text-sm font-semibold text-[#1A1A1A] underline underline-offset-4 hover:opacity-60 transition-opacity">
            All subjects →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {topics.map(t => (
            <TopicCard
              key={`${t.code}-${t.number}`}
              {...t}
              onClick={t.href ? () => navigate(t.href) : undefined}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Gamification ──────────────────────────────────────────────────────────────
const DAYS = ["M","T","W","T","F","S","S"];
const DONE = [true, true, true, true, false, false, false];

function StreakDot({ label, done, isToday }: { label:string; done:boolean; isToday?:boolean }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center text-sm font-bold transition-all ${
          done
            ? "bg-[#F5A623] border-[#D4891A] text-black"
            : isToday
            ? "bg-transparent border-[#F5A623] text-[#F5A623] pulse-amber"
            : "bg-white border-[#D5CCBF] text-[#bbb]"
        }`}
      >
        {done ? "✓" : label}
      </div>
      <span className="text-[9px] font-mono uppercase text-[#777]">{label}</span>
    </div>
  );
}

function Gamification() {
  const navigate = useNavigate();
  return (
    <section className="dark-bg border-t-2 border-b-2 border-[#1A1A1A] py-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

          {/* Left */}
          <div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#F5A623] mb-4">
              Gamification
            </p>
            <h2 className="text-4xl lg:text-5xl font-black text-white mb-5 leading-tight">
              Lemu's Math Quest
            </h2>
            <p className="text-[#888] text-base leading-relaxed max-w-md mb-10">
              Streaks, XP and boss puzzles. The same maths, wrapped in a reason to come back tomorrow.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => navigate("/stereometry/box/game")}
                className="bg-[#F5A623] text-black text-sm font-bold px-7 py-3.5 rounded-full border-2 border-[#F5A623] hover:bg-[#D4891A] transition-colors"
              >
                Play the quest
              </button>
              <button
                onClick={() => navigate("/signup")}
                className="bg-transparent text-white text-sm font-bold px-7 py-3.5 rounded-full border-2 border-white/40 hover:bg-white/10 transition-colors"
              >
                Track my progress
              </button>
            </div>
          </div>

          {/* Right: quest card */}
          <div className="flex justify-center lg:justify-end">
            <div className="w-full max-w-sm rounded-2xl overflow-hidden border-2 border-[#F5A623] bg-[#F2EFE9]" style={{ boxShadow: "0 0 0 4px rgba(245,166,35,0.15), 4px 4px 0 #F5A623" }}>
              {/* Streak header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-[#E5DDD0]">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🔥</span>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#555]">Week Streak</span>
                </div>
                <span className="text-[10px] font-mono text-[#888] font-semibold">4 / 7</span>
              </div>

              {/* Day dots */}
              <div className="px-5 py-4 flex items-center justify-between">
                {DAYS.map((d, i) => (
                  <StreakDot key={i} label={d} done={DONE[i]} isToday={i === 4} />
                ))}
              </div>

              {/* XP row */}
              <div className="px-5 pb-2 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#888]">XP</span>
                  <div className="hand text-2xl text-[#1A1A1A] leading-none">1,240</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#888]">Level</span>
                  <div className="hand text-2xl text-[#1A1A1A] leading-none">4</div>
                </div>
              </div>

              {/* XP bar */}
              <div className="px-5 pb-4">
                <div className="h-2 bg-[#E5DDD0] rounded-full overflow-hidden">
                  <div className="h-full bg-[#F5A623] rounded-full" style={{ width: "68%" }} />
                </div>
                <div className="flex justify-between text-[9px] font-mono text-[#999] mt-1">
                  <span>1,240 XP</span><span>1,500 XP</span>
                </div>
              </div>

              {/* Boss challenge */}
              <div className="mx-4 mb-4 bg-white rounded-xl border-2 border-[#1A1A1A] p-3 flex items-center justify-between">
                <div>
                  <div className="text-[9px] font-mono uppercase tracking-widest text-[#F5A623] mb-0.5">Boss Challenge</div>
                  <div className="text-sm font-black text-[#1A1A1A]">The Pyramid · Lv 4</div>
                </div>
                <div className="w-10 h-8 bg-[#F5F3EE] rounded-lg border border-[#E5E0D8] flex items-center justify-center">
                  <span className="text-lg">⚄</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Landing() {
  return (
    <>
      <Hero />
      <ThreeBeats />
      <StartSomewhere />
      <Gamification />
      <Footer />
    </>
  );
}
