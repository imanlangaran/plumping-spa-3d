/** Static SVG shown (via CSS .nogl) when WebGL is unavailable */
export default function FallbackArt() {
  return (
    <div id="fb" aria-hidden="true">
      <svg viewBox="0 0 400 220" fill="none">
        <rect x="20" y="20" width="360" height="40" fill="#1b3a52" />
        <rect x="110" y="25" width="180" height="30" fill="#22d3ee" opacity=".5" />
        <rect x="20" y="60" width="360" height="140" fill="#10283c" stroke="#1e3a52" />
        <rect x="60" y="120" width="280" height="64" stroke="#8fa6ba" strokeDasharray="4 4" />
        <path d="M150 55V120h50M200 150h60M290 150V70h-20" stroke="#22d3ee" strokeWidth="4" />
        <path d="M290 150V75" stroke="#ff8a3d" strokeWidth="4" />
      </svg>
    </div>
  );
}
