import { useState } from "react";
import StageShell from "./StageShell";
import { PyramidIllustration } from "@/components/Illustrations";

const STAGES = [
  { label:"Explainer", href:"/stereometry/pyramid/explainer" },
  { label:"Problem",   href:"/stereometry/pyramid/problem" },
];

const PROBLEMS = [
  {
    q: "A square pyramid has base edge a = 6 cm and height h = 8 cm. Find its volume.",
    answer: (1/3) * 36 * 8,
    hint: "V = ⅓ · A_base · h. For a square base: A = a².",
    steps:["A_base = 6² = 36 cm²", "V = ⅓ × 36 × 8", "V = 96 cm³"],
  },
  {
    q: "A pyramid has volume 200 cm³ and a square base with side 10 cm. Find the height h.",
    answer: 6,
    hint: "Rearrange V = ⅓ · a² · h to find h = 3V / a².",
    steps:["h = 3V / a²", "h = 3 × 200 / 100", "h = 6 cm"],
  },
];

export default function PyramidProblem() {
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState("");
  const [state, setState] = useState<"idle"|"correct"|"wrong">("idle");
  const [showHint, setShowHint] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  const prob = PROBLEMS[idx];

  const check = () => {
    const val = parseFloat(input);
    const ok = Math.abs(val - prob.answer) < 0.5;
    setState(ok ? "correct" : "wrong");
    if (ok) setShowSteps(true);
  };

  return (
    <StageShell
      breadcrumb="/geometry"
      code="GEO · 03"
      topic="The Pyramid"
      stages={STAGES}
      currentStage={1}
    >
      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        {/* Left */}
        <div className="flex flex-col gap-5">
          <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow p-7">
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#F5A623] mb-3">Problem {idx+1} / {PROBLEMS.length}</div>
            <p className="text-[#1A1A1A] text-base font-medium leading-relaxed mb-6">{prob.q}</p>
            <div className="h-44 bg-[#FAFAF8] border border-[#E5DDD0] rounded-xl flex items-center justify-center mb-6">
              <PyramidIllustration />
            </div>

            <div className="flex gap-3">
              <input
                type="number" step="0.01"
                value={input}
                onChange={e => { setInput(e.target.value); setState("idle"); }}
                onKeyDown={e => e.key === "Enter" && (state === "correct" ? (setIdx(i=>(i+1)%PROBLEMS.length), setInput(""), setState("idle"), setShowHint(false), setShowSteps(false)) : check())}
                className={`flex-1 border-2 rounded-xl px-4 py-3 text-lg font-bold text-[#1A1A1A] focus:outline-none bg-white transition-colors ${
                  state === "correct" ? "border-[#22C55E]" : state === "wrong" ? "border-[#EF4444]" : "border-[#E5DDD0] focus:border-[#1A1A1A]"
                }`}
                placeholder="0.00"
                disabled={state === "correct"}
              />
              <button
                onClick={() => state === "correct" ? (setIdx(i=>(i+1)%PROBLEMS.length), setInput(""), setState("idle"), setShowHint(false), setShowSteps(false)) : check()}
                className={`px-6 py-3 rounded-xl border-2 text-sm font-bold transition-all ${
                  state === "correct" ? "bg-[#22C55E] border-[#22C55E] text-white" : "bg-[#1A1A1A] border-[#1A1A1A] text-white hover:bg-[#333]"
                }`}
              >
                {state === "correct" ? "Next →" : "Check"}
              </button>
            </div>
            {state === "wrong"   && <p className="text-sm text-[#EF4444] mt-2">Try again.</p>}
            {state === "correct" && <p className="text-sm text-[#22C55E] mt-2 font-semibold">✓ Correct!</p>}
          </div>

          <button onClick={() => setShowHint(h=>!h)} className="text-sm font-semibold text-[#888] hover:text-[#1A1A1A] transition-colors text-left underline underline-offset-2">
            {showHint ? "Hide hint" : "Show hint"}
          </button>
          {showHint && <div className="bg-[#FFF8EC] border-2 border-[#F5A623] rounded-xl p-5 text-sm text-[#666] leading-relaxed">{prob.hint}</div>}
        </div>

        {/* Right */}
        <div className="flex flex-col gap-5">
          <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow p-6">
            <h3 className="text-[10px] font-mono uppercase tracking-widest text-[#888] mb-4">Formula</h3>
            <div className="hand text-3xl text-[#1A1A1A] mb-2">V = ⅓ · a² · h</div>
            {showSteps && (
              <div className="mt-5 flex flex-col gap-2 pt-4 border-t border-[#F0EBE3]">
                {prob.steps.map((s,i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-[#444]">
                    <span className="w-4 h-4 rounded-full bg-[#22C55E] text-white text-[9px] flex items-center justify-center shrink-0">✓</span>
                    <span className="hand text-xl">{s}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </StageShell>
  );
}
