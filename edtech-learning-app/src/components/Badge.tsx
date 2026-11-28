type BadgeType = "ready" | "coming-soon" | "in-progress" | "game";

export default function Badge({ type }: { type: BadgeType }) {
  switch (type) {
    case "ready":
      return (
        <span className="inline-flex items-center gap-1.5 bg-[#F5A623] text-black text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-full shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-black" />
          Ready
        </span>
      );
    case "coming-soon":
      return (
        <span className="inline-flex items-center gap-1.5 bg-transparent text-[#888] text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-[#ccc] shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#aaa]" />
          Coming Soon
        </span>
      );
    case "in-progress":
      return (
        <span className="inline-flex items-center gap-1.5 bg-[#3B7FF5] text-white text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-full shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-white" />
          In Progress
        </span>
      );
    case "game":
      return (
        <span className="inline-flex items-center gap-1.5 text-[#F5A623] text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-[#F5A623] shrink-0">
          Game
        </span>
      );
  }
}
