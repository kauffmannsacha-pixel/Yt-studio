/** Logo ClipStudio OS : clapet stylisé dans un carré arrondi rouge → violet. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="cs-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff3b4a" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="8" fill="url(#cs-g)" />
      <path d="M7 11.5 L24.5 8 L25 10.5 L7.5 14 Z" fill="#fff" opacity=".9" />
      <rect x="7.5" y="15" width="17.5" height="10" rx="2" fill="#fff" />
      <path d="M14 17.6 L19.5 20 L14 22.4 Z" fill="#e0213a" />
    </svg>
  )
}
