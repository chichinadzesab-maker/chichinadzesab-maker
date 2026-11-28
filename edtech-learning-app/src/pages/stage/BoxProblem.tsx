import { useState } from "react";
import StageShell from "./StageShell";
import { BoxIllustration } from "@/components/Illustrations";

const STAGES = [
  { label:"Explainer", href:"/stereometry/box/explainer" },
  { label:"Problem",   href:"/stereometry/box/problem" },
  { label:"Game",      href:"/stereometry/box/game" },
];

const PROBLEMS = [
  {
    id: 1,
    a: 3, b: 4, c: 5,
    question: "A box has edges a = 3 cm, b = 4 cm, c = 5 cm. Find the length of the space diagonal d.",
    answer: Math.sqrt(3*3 + 4*4 + 5*5),
    hint: "Use d = √(a² + b² + c²). Start by computing a² + b² + c².",
    steps: ["a² = 9", "b² = 16", "c² = 25", "a²+b²+c² = 50", "d = √50 ≈ 7.07 cm"],
  },
  {
    id: 2,
    a: 6, b: 6, c: 6,
    question: "A cube has edge length a = b = c = 6 cm. Find the length of the space diagonal.",
    answer: Math.sqrt(3*36),
    hint: "For a cube: d = a√3. Try computing √(6² + 6² + 6²).",
    steps: ["a² = 36", "3a² = 108", "d = √108 = 6√3 ≈ 10.39 cm"],
  },
];

export default function BoxProblem() {
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState("");
  const [state, setState] = useState<"idle"|"correct"|"wrong">("idle");
  const [showHint, setShowHint] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  const prob = PROBLEMS[idx];

  const check = () => {
    const val = parseFloat(input);
    const correct = Math.abs(val - prob.answer) < 0.1;
    setState(correct ? "correct" : "wrong");
    if (correct) setShowSteps(true);
  };

  const next = () => {
    setIdx(i => (i + 1) % PROBLEMS.length);
    setInput(""); setState("idle"); setShowHint(false); setShowSteps(false);
  };

  const known = [
    { label:"a",  val:`${prob.a} cm` },
    { label:"b",  val:`${prob.b} cm` },
    { label:"c",  val:`${prob.c} cm` },
    { label:"d",  val: state === "correct" ? `${prob.answer.toFixed(2)} cm` : "?" },
  ];

  return (
    <StageShell
      breadcrumb="/geometry"
      code="GEO · 02"
      topic="The Box"
      stages={STAGES}
      currentStage={1}
    >
      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">

        {/* Left: problem + input */}
        <div className="flex flex-col gap-6">
          <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow p-7">
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#F5A623] mb-3">
              Problem {idx + 1} of {PROBLEMS.length}
            </div>
            <p className="text-[#1A1A1A] text-base leading-relaxed font-medium mb-6">
              {prob.question}
            </p>

            <div className="h-44 bg-[#FAFAF8] border border-[#E5DDD0] rounded-xl flex items-center justify-center mb-6">
              <BoxIllustration />
            </div>

            {/* Answer */}
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-xs font-mono uppercase tracking-wider text-[#888] block mb-1.5">
                  Your answer (cm)
                </label>
                <input
                  type="number" step="0.01"
                  value={input}
                  onChange={e => { setInput(e.target.value); setState("idle"); }}
                  onKeyDown={e => e.key === "Enter" && check()}
                  className={`w-full border-2 rounded-xl px-4 py-3 text-lg font-bold text-[#1A1A1A] focus:outline-none transition-colors bg-white ${
                    state === "correct" ? "border-[#22C55E]"
                    : state === "wrong" ? "border-[#EF4444]"
                    : "border-[#E5DDD0] focus:border-[#1A1A1A]"
                  }`}
                  placeholder="0.00"
                  disabled={state === "correct"}
                />
              </div>
              <button
                onClick={state === "correct" ? next : check}
                className={`self-end px-6 py-3 rounded-xl border-2 text-sm font-bold transition-all ${
                  state === "correct"
                    ? "bg-[#22C55E] border-[#22C55E] text-white"
                    : "bg-[#1A1A1A] border-[#1A1A1A] text-white hover:bg-[#333]"
                }`}
              >
                {state === "correct" ? "Next →" : "Check"}
              </button>
            </div>

            {state === "wrong" && (
              <p className="text-sm text-[#EF4444] mt-2">Not quite. Try again — remember the formula.</p>
            )}
            {state === "correct" && (
              <p className="text-sm text-[#22C55E] mt-2 font-semibold">✓ Correct! {prob.answer.toFixed(2)} cm.</p>
            )}
          </div>

          <button
            onClick={() => setShowHint(h => !h)}
            className="text-sm font-semibold text-[#888] hover:text-[#1A1A1A] transition-colors text-left underline underline-offset-2"
          >
            {showHint ? "Hide hint" : "Show hint"}
          </button>
          {showHint && (
            <div className="bg-[#FFF8EC] border-2 border-[#F5A623] rounded-xl p-5 text-sm text-[#666] leading-relaxed">
              {prob.hint}
            </div>
          )}
        </div>

        {/* Right: what-you-know panel */}
        <div className="flex flex-col gap-5">
          <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow p-6">
            <h3 className="text-[10px] font-mono uppercase tracking-widest text-[#888] mb-5">What you know</h3>
            <div className="flex flex-col gap-3">
              {known.map(({ label, val }) => (
                <div key={label} className="flex items-center justify-between py-2 border-b border-[#F0EBE3] last:border-0">
                  <span className="hand text-2xl text-[#888]">{label}</span>
                  <span className={`hand text-2xl ${val === "?" ? "text-[#ccc]" : "text-[#1A1A1A] font-semibold"}`}>
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#FAFAF8] border-2 border-[#E5DDD0] rounded-2xl p-6">
            <h3 className="text-[10px] font-mono uppercase tracking-widest text-[#888] mb-4">Formula</h3>
            <div className="hand text-3xl text-[#1A1A1A] mb-3">d = √(a² + b² + c²)</div>
            {showSteps && (
              <div className="mt-4 flex flex-col gap-2">
                {prob.steps.map((s, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-[#444]">
                    <span className="w-4 h-4 rounded-full bg-[#22C55E] flex items-center justify-center text-white text-[10px] shrink-0">✓</span>
                    <span className="hand text-lg">{s}</span>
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
