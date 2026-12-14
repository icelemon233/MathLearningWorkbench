import type { CSSProperties } from 'react';
const palettes = [
  ['#f7d3d5', '#ffd7b3', '#392d3b', '#f2778f'],
  ['#c7ece1', '#e7ad7d', '#25253a', '#589a9e'],
  ['#e2dbff', '#fad4b7', '#694838', '#8274d0'],
  ['#ffe3c4', '#ffc3a6', '#442d29', '#efaa42'],
  ['#d6e8ff', '#dba885', '#242738', '#5785c9'],
  ['#f4dbd8', '#ffdac2', '#593a2e', '#de7960'],
] as const;
const haircuts = [
  'M24 49C16 12 78 4 76 51C62 45 58 33 56 30Q48 43 24 49',
  'M23 43Q15 28 31 24Q42 6 67 20Q79 16 77 32L73 46L61 30L52 40L51 33L40 43L40 36L24 49Z',
  'M26 46Q15 24 32 23Q37 10 44 18Q63 6 66 22Q84 20 74 49Q62 30 45 39Q36 33 26 46Z',
  'M24 53C5 17 65 0 74 31L77 51L67 42L60 31L58 45L49 41L46 31L43 42L31 41Z',
  'M23 48Q12 22 31 23Q43 6 59 17Q84 18 75 48L68 35Q46 25 34 34Z',
  'M23 48Q12 29 26 20Q41 6 57 16Q82 16 76 46L69 36L66 45L58 33L52 43L39 35L31 45Z',
] as const;

function portraitSeed(id: string) {
  let value = 0;
  for (const char of id) value = (Math.imul(value, 31) + char.charCodeAt(0)) >>> 0;
  return value;
}

// Only the opaque identifier affects the illustration. Never send names,
// school information or photos to a third-party avatar service.
export function StudentAvatar({
  id,
  size,
  className = '',
}: {
  id: string;
  size?: number;
  className?: string;
}) {
  const seed = portraitSeed(id);
  const [bg, skin, hair, shirt] = palettes[seed % palettes.length] ?? palettes[0];
  const cut = haircuts[(seed + Math.floor(seed / 16)) % haircuts.length];
  const glasses = seed % 4 === 1 || seed % 4 === 2;
  const long = seed % 3 === 0 || seed % 7 === 0;
  const style: CSSProperties = { backgroundColor: bg, width: size, height: size };
  return (
    <svg
      viewBox="0 0 100 100"
      className={'student-avatar ' + className}
      aria-hidden="true"
      focusable="false"
      style={style}
    >
      <g transform={`rotate(${(seed % 13) - 6} 50 50)`}>
        {long && (
          <>
            <path fill={hair} d="M20 39Q21 15 50 14Q77 15 78 37L85 82Q53 91 14 79Z" />
            {seed % 2 === 0 && <circle fill={hair} cx="28" cy="19" r="13" />}
          </>
        )}
        <path d="M12 110Q14 73 50 74T88 110" fill={shirt} />
        <path d="M35 76L50 92L66 76" fill="white" />
        <path fill={skin} d="M43 65V78Q49 87 57 78V65Z" />
        <circle cx="25" cy="52" r="7" fill={skin} />
        <circle cx="75" cy="52" r="7" fill={skin} />
        <rect x="24" y="21" width="52" height="53" rx="24" fill={skin} />
        <path d={cut} fill={hair} />
        <g stroke="#392c35" strokeLinecap="round" fill="none" strokeWidth="2">
          <path d="M38 49v3m23-3v3M45 62q5 5 10 0" />
          <path d="M34 43l6-1m18 0 6 1" opacity=".74" />
          {glasses && (
            <>
              <circle cx="38" cy="51" r="9" />
              <circle cx="62" cy="51" r="9" />
              <path d="M47 51h6" />
            </>
          )}
        </g>
        <path d="M31 58h5M64 58h5" stroke="#e78176" opacity=".6" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
}
