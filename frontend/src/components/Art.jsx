// Original, locally drawn SVG scenes used as placeholders for photography.
// Swap for licensed photos by replacing these components with <img> tags.
const svgProps = { preserveAspectRatio: "xMidYMid slice", width: "100%", height: "100%", role: "img" };

function Bokeh({ n = 14, seed = 1, color = "#d9a34a", w = 800, h = 700 }) {
  let s = seed;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return <g filter="url(#blur6)" opacity=".5">{Array.from({ length: n }, (_, i) => <circle key={i} cx={r() * w} cy={r() * h * 0.7} r={10 + r() * 30} fill={color} opacity={0.15 + r() * 0.35} />)}</g>;
}
function Shelves({ w = 800, h = 700, seed = 3 }) {
  let s = seed; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const rows = [];
  for (let y = 40; y < h * 0.8; y += 120) {
    rows.push(<rect key={`s${y}`} x="0" y={y + 100} width={w} height="8" fill="#1a1006" />);
    let x = 0, i = 0;
    while (x < w) { const bw = 14 + r() * 22, bh = 60 + r() * 38; const c = ["#2b1a0c", "#3a2412", "#1e1a2a", "#3b1f1a", "#2a2412", "#14202c"][Math.floor(r() * 6)];
      rows.push(<rect key={`${y}-${i++}`} x={x} y={y + 100 - bh} width={bw} height={bh} fill={c} />); x += bw + 1; }
  }
  return <g filter="url(#blur3)" opacity=".75">{rows}</g>;
}
const Defs = () => (
  <defs>
    <filter id="blur6"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="blur3"><feGaussianBlur stdDeviation="2.5" /></filter>
    <linearGradient id="bronze" x1="0" x2="1"><stop offset="0" stopColor="#3a2610" /><stop offset=".45" stopColor="#c8975a" /><stop offset=".6" stopColor="#e8c488" /><stop offset="1" stopColor="#2b1b0c" /></linearGradient>
    <linearGradient id="bronze2" x1="0" x2="1"><stop offset="0" stopColor="#25170a" /><stop offset=".5" stopColor="#a67a40" /><stop offset="1" stopColor="#1c1208" /></linearGradient>
    <radialGradient id="glow" cx=".55" cy=".35" r=".6"><stop offset="0" stopColor="#7a5424" stopOpacity=".55" /><stop offset="1" stopColor="#080f16" stopOpacity="0" /></radialGradient>
    <linearGradient id="vignette" x1="0" x2="1"><stop offset="0" stopColor="#080f16" /><stop offset=".45" stopColor="#080f16" stopOpacity=".2" /><stop offset="1" stopColor="#080f16" stopOpacity=".55" /></linearGradient>
  </defs>
);

export function HeroArt({ label = "Lady Justice statue in a dark law library" }) {
  return (
    <svg viewBox="0 0 800 700" {...svgProps} aria-label={label}>
      <Defs />
      <rect width="800" height="700" fill="#0b121a" />
      <Shelves seed={5} />
      <rect width="800" height="700" fill="url(#glow)" />
      <Bokeh seed={4} />
      <g>
        {/* pedestal */}
        <path d="M330 640h260v40H330z" fill="#17110a" /><path d="M350 620h220v24H350z" fill="url(#bronze2)" />
        {/* dress */}
        <path d="M390 300c-40 60-70 190-62 330h240c8-120-10-240-50-320z" fill="url(#bronze)" />
        {[400, 430, 460, 490, 520, 545].map((x, i) => <path key={x} d={`M${x} ${330 + i * 6}c-${14 - i * 2} 90 ${i % 2 ? 10 : -10} 200 ${i % 2 ? 6 : -4} 300`} stroke="#2a1a0a" strokeWidth="3" fill="none" opacity=".55" />)}
        {/* torso & drapery */}
        <path d="M395 215c-18 6-34 20-34 44 0 28 12 48 30 66l70 4c22-20 36-44 32-80-2-22-20-38-42-38z" fill="url(#bronze)" />
        <path d="M372 270c30 30 70 38 118 30" stroke="#2a1a0a" strokeWidth="4" fill="none" opacity=".6" />
        {/* neck + head */}
        <rect x="425" y="190" width="26" height="34" fill="url(#bronze)" />
        <ellipse cx="438" cy="160" rx="30" ry="38" fill="url(#bronze)" />
        <path d="M406 150c2-34 26-48 46-40 22 8 30 32 22 52-4-18-14-28-28-30-16-2-30 6-40 18z" fill="#4a3014" />
        <circle cx="440" cy="106" r="16" fill="#4a3014" />
        <path d="M408 160h62l-2 16h-58z" fill="#1d1208" />
        {/* right arm (sword) */}
        <path d="M395 250c-24 26-34 60-30 92" stroke="url(#bronze)" strokeWidth="26" fill="none" strokeLinecap="round" />
        <path d="M358 345v230" stroke="#c8975a" strokeWidth="6" /><path d="M342 345h32" stroke="#c8975a" strokeWidth="7" />
        {/* left arm raised with scales */}
        <path d="M480 250c40 6 66-12 78-54" stroke="url(#bronze)" strokeWidth="24" fill="none" strokeLinecap="round" />
        <path d="M560 192V150" stroke="#c8975a" strokeWidth="6" />
        <path d="M480 150h160" stroke="#e8c488" strokeWidth="5" />
        <circle cx="560" cy="150" r="7" fill="#e8c488" />
        {[[490, 0], [630, 0]].map(([x]) => (
          <g key={x}>
            <path d={`M${x} 152L${x - 34} 262M${x} 152L${x + 34} 262M${x} 152v110`} stroke="#c8975a" strokeWidth="1.6" fill="none" />
            <path d={`M${x - 42} 262h84c-2 22-20 34-42 34s-40-12-42-34z`} fill="url(#bronze)" stroke="#e8c488" strokeWidth="1.5" />
          </g>
        ))}
      </g>
      <rect width="800" height="700" fill="url(#vignette)" />
    </svg>
  );
}

export function Portrait({ variant = "a", label = "Portrait placeholder" }) {
  const cfg = { a: { skin: "#c79a7c", hair: "#c9ccd0", bg1: "#2a2f36", tie: "#1d2b45", beard: "#cfd2d6", long: false }, b: { skin: "#d6a98c", hair: "#1a0f0c", bg1: "#25282d", tie: null, beard: null, long: true }, c: { skin: "#b98563", hair: "#14100d", bg1: "#23303f", tie: "#2a3e66", beard: "#17110d", long: false } }[variant];
  return (
    <svg viewBox="0 0 300 330" {...svgProps} aria-label={label}>
      <defs>
        <radialGradient id={`pbg${variant}`} cx=".5" cy=".35" r=".8"><stop offset="0" stopColor={cfg.bg1} /><stop offset="1" stopColor="#0b1016" /></radialGradient>
        <linearGradient id={`skin${variant}`} x1="0" x2="1"><stop offset="0" stopColor={cfg.skin} /><stop offset="1" stopColor="#000" stopOpacity=".35" /></linearGradient>
      </defs>
      <rect width="300" height="330" fill={`url(#pbg${variant})`} />
      {cfg.long && <path d="M92 120c-10 80-16 140 10 190h96c26-50 20-110 10-190-10-60-110-60-116 0z" fill={cfg.hair} />}
      <path d="M20 330c4-60 50-84 90-92h80c40 8 86 32 90 92z" fill="#0e131a" />
      <path d="M120 238l30 52 30-52-12-6h-36z" fill="#eef0f2" />
      {cfg.tie && <path d="M143 262h14l6 62h-26z" fill={cfg.tie} />}
      {cfg.tie && <path d="M140 244l10 14 10-14z" fill={cfg.tie} />}
      {!cfg.tie && <path d="M126 240l24 40 24-40z" fill={cfg.skin} />}
      <path d="M150 288l-32-52-22 14 36 70zM150 288l32-52 22 14-36 70z" fill="#141b24" />
      <rect x="132" y="196" width="36" height="46" fill={`url(#skin${variant})`} />
      <ellipse cx="150" cy="150" rx="50" ry="62" fill={`url(#skin${variant})`} />
      {cfg.long ? <path d="M98 140c0-44 24-66 54-66s52 22 50 66c-10-24-30-36-52-36s-42 12-52 36z" fill={cfg.hair} /> : <path d="M100 138c-4-46 20-70 52-68 34 2 52 28 46 70-8-26-24-40-50-40-24 0-40 14-48 38z" fill={cfg.hair} />}
      {cfg.beard && <path d="M104 156c4 46 24 66 46 66s42-20 46-66c-6 20-20 30-46 30s-40-10-46-30z" fill={cfg.beard} opacity={variant === "c" ? 0.9 : 0.95} />}
      <g fill="#1a1410"><ellipse cx="130" cy="148" rx="5" ry="3" /><ellipse cx="170" cy="148" rx="5" ry="3" /></g>
      <path d="M150 150v22" stroke="#00000033" strokeWidth="3" /><path d="M138 192q12 6 24 0" stroke={cfg.beard ? "#00000044" : "#8b3b35"} strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function GavelArt({ label = "Judge's gavel on a sound block" }) {
  return (
    <svg viewBox="0 0 800 520" {...svgProps} aria-label={label}>
      <Defs />
      <rect width="800" height="520" fill="#150f0a" />
      <rect width="800" height="520" fill="url(#glow)" /><Bokeh w={800} h={520} seed={9} n={10} />
      <rect y="400" width="800" height="120" fill="#241508" />
      <ellipse cx="480" cy="412" rx="200" ry="26" fill="#3a2410" />
      <rect x="360" y="380" width="240" height="38" rx="6" fill="#4a2e14" /><rect x="360" y="380" width="240" height="8" rx="4" fill="#7a5124" />
      <g transform="rotate(-24 440 250)">
        <rect x="420" y="250" width="26" height="190" rx="6" fill="#6b4420" />
        <rect x="330" y="180" width="200" height="82" rx="12" fill="#5a3818" />
        <rect x="330" y="180" width="200" height="14" rx="7" fill="#8a5c2c" />
        <rect x="360" y="180" width="14" height="82" fill="#d4ad65" /><rect x="486" y="180" width="14" height="82" fill="#d4ad65" />
      </g>
    </svg>
  );
}
export function HouseArt({ label = "Miniature house on a wooden table" }) {
  return (
    <svg viewBox="0 0 600 400" {...svgProps} aria-label={label}>
      <Defs /><rect width="600" height="400" fill="#17202a" /><Bokeh w={600} h={400} seed={2} n={9} color="#c9a05a" />
      <rect y="300" width="600" height="100" fill="#4a3220" /><rect y="300" width="600" height="6" fill="#6a4a2e" />
      <rect x="200" y="190" width="200" height="115" fill="#d7c4a3" />
      <path d="M180 195l120-80 120 80z" fill="#6a3a2a" /><path d="M180 195l120-80 120 80" stroke="#8b5a42" strokeWidth="4" fill="none" />
      <rect x="226" y="224" width="40" height="44" fill="#f0c36a" /><rect x="334" y="224" width="40" height="44" fill="#f0c36a" />
      <rect x="283" y="244" width="34" height="61" fill="#3a2314" />
      <rect x="350" y="130" width="22" height="46" fill="#7a4a38" />
    </svg>
  );
}
export function HandshakeArt({ label = "Business handshake" }) {
  return (
    <svg viewBox="0 0 600 400" {...svgProps} aria-label={label}>
      <Defs /><rect width="600" height="400" fill="#27323e" /><rect width="600" height="400" fill="url(#glow)" opacity=".5" />
      <g filter="url(#blur6)" opacity=".5"><circle cx="90" cy="70" r="46" fill="#7e93a8" /><circle cx="520" cy="60" r="60" fill="#5d7388" /></g>
      <path d="M0 230l190-40 40 86L0 330z" fill="#0f141b" /><path d="M600 230L410 190l-40 86 230 54z" fill="#161c24" />
      <rect x="170" y="206" width="46" height="62" rx="6" fill="#e9ecef" transform="rotate(-12 190 236)" /><rect x="384" y="206" width="46" height="62" rx="6" fill="#e9ecef" transform="rotate(12 410 236)" />
      <path d="M214 214c40-20 130-26 172 0l10 42c-20 34-50 52-96 54-40-2-72-20-96-54z" fill="#c99877" />
      <path d="M230 238c30 18 100 22 140 0M240 262c40 18 90 18 124 0" stroke="#9c6f52" strokeWidth="3" fill="none" />
      <path d="M300 210c10 28 40 40 70 30" stroke="#b58564" strokeWidth="3" fill="none" />
    </svg>
  );
}
export function ColumnsArt({ label = "Classical courthouse columns" }) {
  return (
    <svg viewBox="0 0 500 700" {...svgProps} aria-label={label}>
      <Defs />
      <rect width="500" height="700" fill="#0c1218" /><rect width="500" height="700" fill="url(#glow)" />
      <linearGradient id="col" x1="0" x2="1"><stop offset="0" stopColor="#1b222a" /><stop offset=".5" stopColor="#c9c0b0" /><stop offset=".72" stopColor="#8d8678" /><stop offset="1" stopColor="#12171d" /></linearGradient>
      <rect x="40" y="0" width="300" height="60" fill="#c3baa9" opacity=".85" /><rect x="20" y="60" width="340" height="30" fill="#a69d8c" /><rect x="40" y="90" width="300" height="14" fill="#756d60" />
      <rect x="70" y="104" width="240" height="560" fill="url(#col)" />
      {Array.from({ length: 11 }, (_, i) => <rect key={i} x={86 + i * 21} y="104" width="2.5" height="560" fill="#00000040" />)}
      <rect x="50" y="664" width="280" height="36" fill="#756d60" />
      <rect x="380" y="100" width="90" height="600" fill="url(#col)" opacity=".55" />
      <rect width="500" height="700" fill="url(#vignette)" opacity=".7" />
    </svg>
  );
}
