export function AxiomsIllustration() {
  return (
    <svg viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <line x1="18" y1="95" x2="182" y2="28" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round"/>
      <line x1="38" y1="22" x2="162" y2="103" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="100" cy="60" r="5.5" fill="#1A1A1A"/>
      <circle cx="18"  cy="95" r="4"   fill="white" stroke="#1A1A1A" strokeWidth="2"/>
      <circle cx="182" cy="28" r="4"   fill="white" stroke="#1A1A1A" strokeWidth="2"/>
      <circle cx="38"  cy="22" r="4"   fill="white" stroke="#1A1A1A" strokeWidth="2"/>
      <circle cx="162" cy="103" r="4"  fill="white" stroke="#1A1A1A" strokeWidth="2"/>
      <text x="105" y="64" fontSize="9" fontFamily="JetBrains Mono,monospace" fill="#888">P</text>
    </svg>
  );
}

export function BoxIllustration() {
  return (
    <svg viewBox="0 0 200 130" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* back face */}
      <rect x="68" y="15" width="76" height="58" stroke="#1A1A1A" strokeWidth="1.4" strokeDasharray="5 3" fill="none"/>
      {/* front face */}
      <rect x="44" y="47" width="76" height="58" stroke="#1A1A1A" strokeWidth="2" fill="rgba(255,255,255,0.8)"/>
      {/* connectors */}
      <line x1="44"  y1="47"  x2="68"  y2="15"  stroke="#1A1A1A" strokeWidth="1.5"/>
      <line x1="120" y1="47"  x2="144" y2="15"  stroke="#1A1A1A" strokeWidth="1.5"/>
      <line x1="120" y1="105" x2="144" y2="73"  stroke="#1A1A1A" strokeWidth="1.5"/>
      <line x1="44"  y1="105" x2="68"  y2="73"  stroke="#1A1A1A" strokeWidth="1.3" strokeDasharray="4 3"/>
      {/* front corners */}
      {[[44,47],[120,47],[120,105],[44,105]].map(([x,y],i) => (
        <circle key={i} cx={x} cy={y} r="3.5" fill="#1A1A1A"/>
      ))}
      {/* back corners */}
      {[[68,15],[144,15],[144,73],[68,73]].map(([x,y],i) => (
        <circle key={i+4} cx={x} cy={y} r="3" fill="white" stroke="#1A1A1A" strokeWidth="1.5"/>
      ))}
      {/* face diagonal */}
      <line x1="44" y1="105" x2="120" y2="47" stroke="#F5A623" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}

export function PyramidIllustration() {
  return (
    <svg viewBox="0 0 200 140" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* base */}
      <path d="M50 112 L150 112 L125 98 L75 98 Z" stroke="#1A1A1A" strokeWidth="1.4" strokeDasharray="5 3" fill="rgba(255,255,255,0.5)"/>
      {/* visible sides */}
      <path d="M100 18 L50 112"  stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round"/>
      <path d="M100 18 L150 112" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round"/>
      <line x1="50" y1="112" x2="150" y2="112" stroke="#1A1A1A" strokeWidth="2"/>
      {/* dashed back edges */}
      <path d="M100 18 L75 98"  stroke="#1A1A1A" strokeWidth="1.3" strokeDasharray="4 3"/>
      <path d="M100 18 L125 98" stroke="#1A1A1A" strokeWidth="1.3" strokeDasharray="4 3"/>
      <line x1="75" y1="98" x2="125" y2="98" stroke="#1A1A1A" strokeWidth="1.3" strokeDasharray="4 3"/>
      {/* height */}
      <line x1="100" y1="18" x2="100" y2="98" stroke="#1A1A1A" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.5"/>
      <circle cx="100" cy="18" r="4.5" fill="#1A1A1A"/>
      <circle cx="50"  cy="112" r="3.5" fill="white" stroke="#1A1A1A" strokeWidth="1.8"/>
      <circle cx="150" cy="112" r="3.5" fill="white" stroke="#1A1A1A" strokeWidth="1.8"/>
    </svg>
  );
}

export function FunctionIllustration() {
  return (
    <svg viewBox="0 0 200 130" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <line x1="28" y1="108" x2="178" y2="108" stroke="#9CA3AF" strokeWidth="1.5"/>
      <line x1="28" y1="108" x2="28"  y2="18"  stroke="#9CA3AF" strokeWidth="1.5"/>
      <path d="M27 22 L28 18 L29 22" stroke="#9CA3AF" strokeWidth="1.5" fill="none"/>
      <path d="M174 106 L178 108 L174 110" stroke="#9CA3AF" strokeWidth="1.5" fill="none"/>
      <path d="M38 103 Q75 32 118 56 Q148 72 172 48" stroke="#1A1A1A" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
      <circle cx="118" cy="56" r="4.5" fill="white" stroke="#1A1A1A" strokeWidth="2"/>
    </svg>
  );
}

export function SphereIllustration() {
  return (
    <svg viewBox="0 0 200 140" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <circle cx="100" cy="70" r="52" stroke="#1A1A1A" strokeWidth="2" fill="rgba(255,255,255,0.4)"/>
      <ellipse cx="100" cy="70" rx="52" ry="17" stroke="#1A1A1A" strokeWidth="1.4" strokeDasharray="5 3" fill="none"/>
      <ellipse cx="100" cy="70" rx="17" ry="52" stroke="#1A1A1A" strokeWidth="1.4" strokeDasharray="5 3" fill="none"/>
      <circle cx="100" cy="18" r="3.5" fill="white" stroke="#1A1A1A" strokeWidth="1.8"/>
      <circle cx="100" cy="122" r="3.5" fill="white" stroke="#1A1A1A" strokeWidth="1.8"/>
    </svg>
  );
}

export function TriangleIllustration() {
  return (
    <svg viewBox="0 0 200 140" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <path d="M100 18 L170 118 L30 118 Z" stroke="#1A1A1A" strokeWidth="2" fill="rgba(255,255,255,0.6)" strokeLinecap="round" strokeLinejoin="round"/>
      <line x1="100" y1="18"  x2="100" y2="118" stroke="#1A1A1A" strokeWidth="1.4" strokeDasharray="4 3"/>
      <rect x="96" y="110" width="8" height="8" stroke="#1A1A1A" strokeWidth="1.3" fill="none"/>
      <circle cx="100" cy="18"  r="4" fill="#1A1A1A"/>
      <circle cx="170" cy="118" r="3.5" fill="white" stroke="#1A1A1A" strokeWidth="1.8"/>
      <circle cx="30"  cy="118" r="3.5" fill="white" stroke="#1A1A1A" strokeWidth="1.8"/>
    </svg>
  );
}
