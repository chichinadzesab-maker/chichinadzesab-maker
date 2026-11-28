import { Link } from "react-router-dom";

interface Stage { label: string; href: string; }

interface StageShellProps {
  breadcrumb: string;
  code: string;
  topic: string;
  stages: Stage[];
  currentStage: number;
  children: React.ReactNode;
}

export default function StageShell({ breadcrumb, code, topic, stages, currentStage, children }: StageShellProps) {
  return (
    <div className="min-h-screen bg-[#F2EFE9]">
      {/* Stage header */}
      <div className="border-b-2 border-[#1A1A1A] bg-[#F2EFE9] px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Link to={breadcrumb.startsWith("/") ? breadcrumb : "/" + breadcrumb}
              className="text-sm font-medium text-[#888] hover:text-[#1A1A1A] transition-colors">
              ← Back
            </Link>
            <span className="text-[#ccc]">|</span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#888]">
              {code} · {topic}
            </span>
          </div>
          {/* Stage dots */}
          <div className="flex items-center gap-2">
            {stages.map((s, i) => (
              <div key={s.label} className="flex items-center gap-2">
                {i > 0 && <div className="w-6 h-px bg-[#ccc]" />}
                {s.href ? (
                  <Link
                    to={s.href}
                    className={`flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest px-3 py-1.5 rounded-full border transition-colors ${
                      i === currentStage
                        ? "bg-[#1A1A1A] text-white border-[#1A1A1A]"
                        : "text-[#888] border-[#ccc] hover:border-[#1A1A1A]"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${i === currentStage ? "bg-white" : "bg-[#ccc]"}`} />
                    {s.label}
                  </Link>
                ) : (
                  <span
                    className={`flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest px-3 py-1.5 rounded-full border ${
                      i === currentStage
                        ? "bg-[#1A1A1A] text-white border-[#1A1A1A]"
                        : "text-[#ccc] border-[#e5e0d8]"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${i === currentStage ? "bg-white" : "bg-[#ddd]"}`} />
                    {s.label}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
