import { useNavigate } from "react-router-dom";
import TopicCard from "@/components/TopicCard";
import Footer from "@/components/Footer";
import { AxiomsIllustration, BoxIllustration, PyramidIllustration, SphereIllustration, TriangleIllustration } from "@/components/Illustrations";

export default function Geometry() {
  const navigate = useNavigate();

  const stereo = [
    { number:"01", title:"Axioms",      desc:"Points, lines and planes — and what they are allowed to do.",                          badge:"ready"       as const, ill:<AxiomsIllustration />,   href:"/stereometry/axioms/explainer" },
    { number:"02", title:"The Box",     desc:"Edges, face diagonals, space diagonals and the angles between them.",                  badge:"ready"       as const, ill:<BoxIllustration />,     href:"/stereometry/box/explainer" },
    { number:"03", title:"The Pyramid", desc:"Apex, height, slant height, and cross-sections you can slide.",                       badge:"ready"       as const, ill:<PyramidIllustration />, href:"/stereometry/pyramid/explainer" },
    { number:"04", title:"The Sphere",  desc:"Great circles, tangent planes and the geometry of the round.",                        badge:"in-progress" as const, ill:<SphereIllustration />,  href:"" },
  ];

  const plani = [
    { number:"01", title:"The Triangle",desc:"Heights, medians, bisectors and the four classic centres.",                           badge:"in-progress" as const, ill:<TriangleIllustration />, href:"" },
  ];

  return (
    <>
      {/* Page header */}
      <section className="grid-bg border-b-2 border-[#1A1A1A] py-16">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-[10px] font-mono uppercase tracking-widest text-[#888] mb-2">Subject</p>
          <h1 className="text-5xl font-black text-[#1A1A1A] mb-3">Geometry</h1>
          <p className="text-[#666] text-base leading-relaxed max-w-md">
            Stereometry and planimetry, built on models you can turn in your hands.
          </p>
        </div>
      </section>

      {/* Stereometry */}
      <section className="grid-bg py-14 border-b-2 border-[#1A1A1A]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-baseline justify-between mb-7">
            <h2 className="text-2xl font-black text-[#1A1A1A]">Stereometry</h2>
            <span className="text-xs font-mono text-[#999]">3 / 4 ready</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {stereo.map(t => (
              <TopicCard
                key={t.number}
                code="GEO" number={t.number} title={t.title} desc={t.desc} badge={t.badge}
                illustration={t.ill}
                onClick={t.href ? () => navigate(t.href) : undefined}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Planimetry */}
      <section className="grid-bg py-14">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-baseline justify-between mb-7">
            <h2 className="text-2xl font-black text-[#1A1A1A]">Planimetry</h2>
            <span className="text-xs font-mono text-[#999]">0 / 1 ready</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {plani.map(t => (
              <TopicCard
                key={t.number}
                code="PLN" number={t.number} title={t.title} desc={t.desc} badge={t.badge}
                illustration={t.ill}
                onClick={t.href ? () => navigate(t.href) : undefined}
              />
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
