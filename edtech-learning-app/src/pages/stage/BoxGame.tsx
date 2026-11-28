import { useState } from "react";
import StageShell from "./StageShell";

const STAGES = [
  { label:"Explainer", href:"/stereometry/box/explainer" },
  { label:"Problem",   href:"/stereometry/box/problem" },
  { label:"Game",      href:"/stereometry/box/game" },
];

const PUZZLES = [
  {
    id: 1,
    boss: "The Box Keeper",
    challenge: "My box has edges 1, 1, 1. What is my space diagonal — to 3 decimal places?",
    answer: Math.sqrt(3),
    answerStr: "1.732",
    reward: 120,
  },
  {
    id: 2,
    boss: "The Diagonal Demon",
    challenge: "My space diagonal is 13 cm. My edges are a = 3, b = 4. What is c?",
    answer: 12,
    answerStr: "12",
    reward: 200,
  },
  {
    id: 3,
    boss: "The Phantom Cube",
    challenge: "A cube's space diagonal is 9√3 cm. What is the edge length?",
    answer: 9,
    answerStr: "9",
    reward: 280,
  },
];

export default function BoxGame() {
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [input, setInput] = useState("");
  const [state, setState] = useState<"idle"|"correct"|"wrong"|"done">("idle");
  const [xp, setXp] = useState(1240);
  const [hp, setHp] = useState(3); // boss HP

  const puzzle = PUZZLES[puzzleIdx];

  const attack = () => {
    const val = parseFloat(input);
    const correct = Math.abs(val - puzzle.answer) < 0.01;
    if (correct) {
      setXp(x => x + puzzle.reward);
      setHp(h => {
        const nh = h - 1;
        if (nh <= 0) { setState("done"); return 0; }
        return nh;
      });
      if (hp > 1) {
        setState("correct");
        setTimeout(() => {
          setPuzzleIdx(i => Math.min(i + 1, PUZZLES.length - 1));
          setInput("");
          setState("idle");
        }, 1400);
      }
    } else {
      setState("wrong");
      setTimeout(() => setState("idle"), 1200);
    }
  };

  const reset = () => {
    setPuzzleIdx(0); setInput(""); setState("idle"); setHp(3); setXp(1240);
  };

  return (
    <StageShell
      breadcrumb="/stereometry/box/problem"
      code="GEO · 02"
      topic="The Box"
      stages={STAGES}
      currentStage={2}
    >
      <div className="max-w-3xl mx-auto px-6 py-12">

        {/* XP bar */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <span className="text-lg">🔥</span>
            <span className="text-sm font-bold text-[#1A1A1A]">4 days</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#888]">XP</span>
            <span className="hand text-xl text-[#F5A623] font-bold">{xp.toLocaleString()}</span>
          </div>
        </div>
        <div className="h-2 bg-[#E5DDD0] rounded-full mb-8">
          <div className="h-full bg-[#F5A623] rounded-full transition-all" style={{ width: `${Math.min((xp - 1200) / 3, 100)}%` }} />
        </div>

        {state === "done" ? (
          /* Victory screen */
          <div className="bg-[#0F0F1A] border-2 border-[#F5A623] rounded-2xl p-10 text-center" style={{ boxShadow:"0 0 0 4px rgba(245,166,35,0.2)" }}>
            <div className="text-5xl mb-4">🏆</div>
            <h2 className="text-3xl font-black text-white mb-3">Boss Defeated!</h2>
            <p className="text-[#888] mb-2">You've mastered The Box.</p>
            <div className="hand text-4xl text-[#F5A623] mb-8">+{PUZZLES.reduce((a,p)=>a+p.reward,0)} XP</div>
            <button onClick={reset} className="bg-[#F5A623] text-black font-bold px-8 py-3.5 rounded-full border-2 border-[#D4891A] hover:bg-[#D4891A] transition-colors">
              Play again
            </button>
          </div>
        ) : (
          <>
            {/* Boss card */}
            <div className="bg-[#0F0F1A] border-2 border-[#1A1A1A] rounded-2xl card-shadow mb-6 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#222]">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">👾</span>
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-[#F5A623]">Boss Battle</div>
                    <div className="font-black text-white">{puzzle.boss}</div>
                  </div>
                </div>
                {/* HP bar */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-[#888]">HP</span>
                  <div className="flex gap-1">
                    {[0,1,2].map(i => (
                      <div key={i} className={`w-8 h-3 rounded-sm border ${i < hp ? "bg-[#EF4444] border-red-700" : "bg-[#1A1A2E] border-[#2A2A3E]"}`} />
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-6 py-8">
                <p className="text-white text-lg leading-relaxed mb-2">"{puzzle.challenge}"</p>
                <p className="text-[10px] font-mono text-[#F5A623] uppercase tracking-widest">+{puzzle.reward} XP on defeat</p>
              </div>
            </div>

            {/* Answer input */}
            <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow p-6">
              <label className="text-xs font-mono uppercase tracking-wider text-[#888] block mb-2">
                Your answer
              </label>
              <div className="flex gap-3">
                <input
                  type="number" step="any"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && attack()}
                  className={`flex-1 border-2 rounded-xl px-4 py-3 text-xl font-bold text-[#1A1A1A] focus:outline-none transition-colors bg-white ${
                    state === "correct" ? "border-[#22C55E] bg-green-50"
                    : state === "wrong" ? "border-[#EF4444] bg-red-50"
                    : "border-[#E5DDD0] focus:border-[#1A1A1A]"
                  }`}
                  placeholder="Enter your answer"
                />
                <button
                  onClick={attack}
                  className="px-8 py-3 bg-[#F5A623] text-black font-black rounded-xl border-2 border-[#D4891A] hover:bg-[#D4891A] transition-all active:scale-95 text-lg"
                >
                  ⚔️
                </button>
              </div>

              {state === "wrong"   && <p className="text-sm text-[#EF4444] mt-2">❌ Miss! The boss counter-attacks.</p>}
              {state === "correct" && <p className="text-sm text-[#22C55E] mt-2">✓ Hit! +{puzzle.reward} XP incoming...</p>}

              <div className="flex items-center justify-between mt-5 pt-4 border-t border-[#F0EBE3]">
                <button
                  className="text-xs font-semibold text-[#888] hover:text-[#1A1A1A] transition-colors underline underline-offset-2"
                  onClick={() => alert(`Hint: The answer is ${puzzle.answerStr}`)}
                >
                  Use hint (−50 XP)
                </button>
                <div className="flex gap-2 text-[10px] font-mono text-[#ccc]">
                  {PUZZLES.map((_, i) => (
                    <span key={i} className={`w-2 h-2 rounded-full inline-block ${i <= puzzleIdx ? "bg-[#F5A623]" : "bg-[#ddd]"}`} />
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </StageShell>
  );
}
