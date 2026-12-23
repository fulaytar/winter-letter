// Намальовані значки замість смайлів: скрізь виглядають однаково й у кольорах листівки.
// Розмір — в em, тож ростуть разом із текстом.

export function Heart({ className = '' }: { className?: string }) {
  return (
    <svg className={`ico ico-heart ${className}`} viewBox="0 0 64 60" aria-hidden>
      <defs>
        <radialGradient id="ih" cx="32%" cy="24%" r="88%">
          <stop offset="0" stopColor="#f0647c" />
          <stop offset=".42" stopColor="#c0243f" />
          <stop offset="1" stopColor="#6a1028" />
        </radialGradient>
        <linearGradient id="ig" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9b0" />
          <stop offset=".5" stopColor="#d9a544" />
          <stop offset="1" stopColor="#f5d27a" />
        </linearGradient>
      </defs>
      <path d="M32 56C18 45 4 34 4 19.500C4 10.500 10.800 4 18.800 4C24.300 4 29.200 7 32 12C34.800 7 39.700 4 45.200 4C53.200 4 60 10.500 60 19.500C60 34 46 45 32 56Z" fill="url(#ih)" stroke="url(#ig)" strokeWidth="2.200" strokeLinejoin="round" />
      <path d="M11 19.500C11 14.500 14.400 11 18.800 11" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="3.200" strokeLinecap="round" />
      <circle cx="24.500" cy="12.800" r="1.600" fill="#fff" fillOpacity=".7" />
    </svg>
  );
}

const STAR = 'M0 -10C1 -3 3 -1 10 0C3 1 1 3 0 10C-1 3 -3 1 -10 0C-3 -1 -1 -3 0 -10Z';

export function Sparks({ className = '' }: { className?: string }) {
  return (
    <svg className={`ico ico-sparks ${className}`} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="is" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset=".5" stopColor="#f0c04f" />
          <stop offset="1" stopColor="#c98a24" />
        </linearGradient>
      </defs>
      {[[27, 36, 2.3], [51, 17, 1.15], [53, 50, 0.8]].map(([x, y, k], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
          <path d={STAR} fill="url(#is)" className="spark" style={{ animationDelay: `${i * 0.45}s` }} />
        </g>
      ))}
    </svg>
  );
}

export function Tree({ className = '' }: { className?: string }) {
  const balls: [number, number, string][] = [[32, 27, '#c0243f'], [24, 41, '#f0c04f'], [39, 44, '#c0243f'], [18, 58, '#c0243f'], [32, 57, '#f0c04f'], [47, 60, '#e8899a']];
  return (
    <svg className={`ico ico-tree ${className}`} viewBox="0 0 64 80" aria-hidden>
      <defs>
        <linearGradient id="it" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3f9468" />
          <stop offset="1" stopColor="#0f4a31" />
        </linearGradient>
        <linearGradient id="itg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset=".5" stopColor="#f0c04f" />
          <stop offset="1" stopColor="#c98a24" />
        </linearGradient>
      </defs>
      <rect x="27.500" y="66" width="9" height="11" rx="1.500" fill="#7a4a26" />
      <path d="M32 32C27 45 17 56 6 64C15 70 24 67 32 69C40 67 49 70 58 64C47 56 37 45 32 32Z" fill="url(#it)" />
      <path d="M32 20C28 32 20 41 12 48C19 53 26 50 32 52C38 50 45 53 52 48C44 41 36 32 32 20Z" fill="url(#it)" stroke="#0c3d28" strokeOpacity=".35" />
      <path d="M32 8C29 18 24 26 18 32C23 36 28 34 32 35.500C36 34 41 36 46 32C40 26 35 18 32 8Z" fill="url(#it)" stroke="#0c3d28" strokeOpacity=".35" />
      <path d="M22 30C30 32 36 29 41 26M16 46C27 49 39 45 47 41M11 62C26 66 42 61 52 55" fill="none" stroke="url(#itg)" strokeWidth="1.900" strokeLinecap="round" />
      {balls.map(([x, y, c], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="3" fill={c} />
          <circle cx={x - 1} cy={y - 1} r=".9" fill="#fff" fillOpacity=".8" />
        </g>
      ))}
      <path d="M32 0L34.400 5.600L40.500 6.100L35.900 10.100L37.300 16L32 12.800L26.700 16L28.100 10.100L23.500 6.100L29.600 5.600Z" fill="url(#itg)" />
    </svg>
  );
}

/** Подарунок із кришкою, що ледь підстрибує */
export function Gift() {
  return (
    <svg className="ico ico-gift" viewBox="0 0 64 64" aria-hidden>
      <rect x="9" y="29" width="46" height="30" rx="3.500" fill="#7a1730" />
      <rect x="9" y="29" width="46" height="7" fill="#4e0d1e" fillOpacity=".45" />
      <rect x="27.500" y="29" width="9" height="30" fill="#fff1cc" />
      <g className="lid">
        <path d="M32 18C26 6 14 6 14 12.500C14 18 24 19 32 18ZM32 18C38 6 50 6 50 12.500C50 18 40 19 32 18Z" fill="none" stroke="#a3223f" strokeWidth="4" strokeLinejoin="round" />
        <rect x="5" y="18" width="54" height="12.500" rx="3.500" fill="#a3223f" />
        <rect x="27.500" y="18" width="9" height="12.500" fill="#fff1cc" />
      </g>
    </svg>
  );
}
