import Badge from "./Badge";

type BadgeType = "ready" | "coming-soon" | "in-progress";

interface TopicCardProps {
  code: string;
  number: string;
  title: string;
  desc: string;
  badge: BadgeType;
  illustration: React.ReactNode;
  onClick?: () => void;
}

export default function TopicCard({ code, number, title, desc, badge, illustration, onClick }: TopicCardProps) {
  const available = badge === "ready";
  return (
    <div
      onClick={available ? onClick : undefined}
      className={`bg-white border-2 rounded-2xl overflow-hidden flex flex-col transition-all ${
        available
          ? "border-[#1A1A1A] card-shadow cursor-pointer hover:translate-y-0.5 hover:shadow-[2px_2px_0_#1A1A1A]"
          : "border-[#D1D5DB] card-shadow-gray opacity-65"
      }`}
    >
      <div className="flex items-center justify-between px-4 pt-4">
        <span className="text-[10px] font-mono uppercase tracking-widest text-[#888]">
          {code} · {number}
        </span>
        <Badge type={badge} />
      </div>

      <div className="h-36 mx-4 mt-3 mb-0 rounded-xl bg-[#F7F4EF] border border-[#E5DDD0] flex items-center justify-center overflow-hidden p-2">
        {illustration}
      </div>

      <div className="px-4 py-4 flex-1">
        <h3 className="text-lg font-black text-[#1A1A1A] mb-1">{title}</h3>
        <p className="text-sm text-[#666] leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}
