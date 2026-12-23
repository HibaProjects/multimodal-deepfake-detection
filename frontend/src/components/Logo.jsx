// The app logo: a shield (protection) holding a face that is half real, half pixels (the deepfake),
// crossed by a voice waveform like a scan line (the voice is checked too).
const PIX_DARK = [[51, 28], [51, 40], [51, 52], [51, 64], [57, 34], [57, 46], [57, 58], [57, 70], [63, 40], [63, 52], [63, 64], [69, 46]]
const PIX_LIGHT = [[51, 34], [51, 46], [51, 58], [57, 28], [57, 40], [57, 52], [57, 64], [63, 36], [63, 46], [63, 58], [69, 52]]
const WAVE = [[22, 56, 60], [26, 54, 62], [30, 51, 65], [34, 54, 62], [38, 49, 67], [42, 53, 63], [46, 55, 61]]

export default function Logo({ size = 32, className = '', title = 'Deepfake Detector' }) {
  return (
    <svg className={`logo ${className}`} width={size} height={size} viewBox="10 4 80 94" role="img" aria-label={title}>
      <path d="M50 6 L86 19 V48 C86 71 71 87 50 96 C29 87 14 71 14 48 V19 Z" fill="#ee7a2f" />
      <path d="M50 26 A24 24 0 0 0 50 74 Z" fill="#2e1a0e" />
      <circle cx="41" cy="42" r="3.2" fill="#fdf7f0" />
      {PIX_DARK.map(([x, y]) => <rect key={`d${x}-${y}`} x={x} y={y} width="5" height="5" fill="#2e1a0e" />)}
      {PIX_LIGHT.map(([x, y]) => <rect key={`l${x}-${y}`} x={x} y={y} width="5" height="5" fill="#fdf7f0" />)}
      <g className="logo-wave" stroke="#fdf7f0" strokeWidth="2.6" strokeLinecap="round">
        {WAVE.map(([x, y1, y2]) => <line key={x} x1={x} y1={y1} x2={x} y2={y2} />)}
      </g>
      <g stroke="#2e1a0e" strokeWidth="2.6" strokeLinecap="round">
        <line x1="78" y1="56" x2="78" y2="60" />
        <line x1="82" y1="57" x2="82" y2="59" />
      </g>
    </svg>
  )
}
