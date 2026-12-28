import { useId, type ReactNode } from "react";

type Finishes = { satin: string; chrome: string; graphite: string; rim: string };

// Keep each illustration self-contained, including when several previews share a page.
function OverviewIcon({ children }: { children: (finishes: Finishes) => ReactNode }) {
  const id = useId();
  return (
    <svg className="stat-illustration" viewBox="0 0 80 80" width="80" height="80"
      aria-hidden="true" focusable="false" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${id}-satin`} x2=".65" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".35" stopColor="#e5e8ed" />
          <stop offset=".74" stopColor="#a3abb7" />
          <stop offset="1" stopColor="#69717e" />
        </linearGradient>
        <linearGradient id={`${id}-chrome`}>
          <stop stopColor="#767f8c" />
          <stop offset=".19" stopColor="#e3e7ee" />
          <stop offset=".38" stopColor="#a0a9b6" />
          <stop offset=".68" stopColor="#49515d" />
          <stop offset=".88" stopColor="#88919c" />
          <stop offset="1" stopColor="#434b55" />
        </linearGradient>
        <linearGradient id={`${id}-graphite`} x2=".25" y2="1">
          <stop stopColor="#6a727e" />
          <stop offset=".5" stopColor="#323843" />
          <stop offset="1" stopColor="#15191e" />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x2=".4" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".46" stopColor="#d9dfe9" />
          <stop offset="1" stopColor="#747c88" />
        </linearGradient>
      </defs>
      {children({
        satin: `url(#${id}-satin)`, chrome: `url(#${id}-chrome)`,
        graphite: `url(#${id}-graphite)`, rim: `url(#${id}-rim)`,
      })}
    </svg>
  );
}

export function StudentsIcon() {
  return (
    <OverviewIcon>{({ satin, chrome, graphite, rim }) => (
      <g transform="rotate(-7 40 40)">
        <path d="M16 30h46v21c0 6-10 11-23 11S16 57 16 51Z" fill={chrome} stroke={rim} />
        <path d="M16 34h46v10L42 54q-3 1.4-6 0L16 44Z" fill="#0b0d10" opacity=".52" />
        <path d="M3 28h72v3.5q0 1.4-2 2.3L42 48q-3 1.4-6 0L5 33.8q-2-.9-2-2.3Z" fill={chrome} />
        <path d="M5 26 36 12q3-1.4 6 0l31 14q4 1.8 0 3.6L42 44q-3 1.4-6 0L5 29.6Q1 27.8 5 26Z" fill={satin} stroke={rim} strokeWidth="1.4" />
        <path d="m39 28 26 7q3 .8 2.6 4l-2.2 14" stroke="#1c2027" strokeWidth="3.4" />
        <path d="m39 27 26 7q3.8 1 3.4 4.8L66 53" stroke="#edf1f6" strokeWidth="1.8" />
        <ellipse cx="39" cy="27" rx="4.3" ry="2.5" fill={graphite} stroke={rim} />
        <path d="M63 52q3-2 5.5.5L69 65q-5 3-11-.8Z" fill={chrome} stroke={rim} />
        <circle cx="66" cy="51" r="3.6" fill={satin} stroke="#565d68" />
      </g>
    )}</OverviewIcon>
  );
}

export function ResultsIcon({ progress }: { progress: number }) {
  return (
    <OverviewIcon>{({ satin, chrome, graphite, rim }) => (
      <g transform="rotate(9 40 40)">
        <rect x="15" y="12" width="50" height="60" rx="7" fill={chrome} />
        <rect x="15" y="10" width="50" height="59" rx="7" fill={graphite} stroke={rim} strokeWidth="1.5" />
        <rect x="20" y="15" width="40" height="49" rx="3" fill={satin} stroke={rim} />
        <path d="M28 19v-7q0-3 3-3h3a6 6 0 0 1 12 0h3q3 0 3 3v7q0 2-2 2H30q-2 0-2-2Z" fill={chrome} stroke={rim} />
        <circle cx="40" cy="9" r="2.4" fill="#1b2028" />
        <rect x="28" y="15" width="24" height="5" rx="2" fill={satin} />
        <g stroke="#303640" strokeWidth="3">
          {[1 / 3, 2 / 3, 1].map((threshold, index) => (
            <path key={threshold} d={progress >= threshold ? "m26 30 3 3 5-6" : "M27 30h5"}
              transform={`translate(0 ${index * 11})`} />
          ))}
          <path d="M40 30h13M40 41h13M40 52h9" opacity=".76" />
        </g>
      </g>
    )}</OverviewIcon>
  );
}

export function PassRateIcon({ rate }: { rate: number | null }) {
  // The scale spans 210 degrees, from the left stop to the right stop.
  const arc = "M10.06 55.02A31 31 0 1 1 69.94 55.02";
  return (
    <OverviewIcon>{({ satin, chrome, graphite, rim }) => (
      <>
        <path d={`${arc}L40 47Z`} fill={graphite} />
        <path d={arc} stroke={chrome} strokeWidth="9" transform="translate(0 2)" />
        <path d={arc} stroke="#3d434d" strokeWidth="8" />
        {rate !== null && rate > 0 && <path d={arc} pathLength="100" stroke={satin} strokeWidth="8" strokeDasharray={`${rate} 100`} />}
        <g stroke="#d3d9e1" strokeWidth="1.8">
          {Array.from({ length: 15 }, (_, i) => (
            <path key={i} d={i % 2 ? "M40 24v2" : "M40 24v5"} transform={`rotate(${i * 15 - 105} 40 47)`} />
          ))}
        </g>
        {rate !== null && (
          <g transform={`rotate(${rate * 2.1 - 105} 40 47)`}>
            <path d="m40 20 4.5 27h-9Z" fill="#f5f7fa" stroke="#14181e" strokeWidth="1.5" />
            <path d="m40 24 3 22h-3Z" fill="#949ca8" />
          </g>
        )}
        <circle cx="40" cy="47" r="7" fill={graphite} stroke="#0e1014" strokeWidth="2" />
        <circle cx="40" cy="47" r="5.5" fill={satin} stroke={rim} />
      </>
    )}</OverviewIcon>
  );
}

export function BackupIcon() {
  return (
    <OverviewIcon>{({ satin, chrome, graphite, rim }) => (
      <>
        <path d="M9 55 16 43q1-2 5-2h38q4 0 5 2l7 12Z" fill={chrome} stroke={rim} />
        <rect x="9" y="53" width="62" height="15" rx="5" fill={graphite} stroke={rim} strokeWidth="1.5" />
        <path d="M17 60.5h24" stroke="#0d1015" strokeWidth="3.5" />
        <path d="M57 60.5h6" stroke="#94e7b8" strokeWidth="3" />
        <path d="M24 50a12 12 0 1 1 0-24 17 17 0 0 1 33 3 10.5 10.5 0 1 1 0 21Z" fill={chrome} />
        <path d="M24 47a12 12 0 1 1 0-24 17 17 0 0 1 33 3 10.5 10.5 0 1 1 0 21Z" fill={satin} stroke={rim} strokeWidth="1.4" />
        <path d="m32 31 6 6 11-12" stroke="#f4f6fa" strokeWidth="4.8" opacity=".55" />
        <path d="m32 30 6 6 11-12" stroke={graphite} strokeWidth="5" />
      </>
    )}</OverviewIcon>
  );
}
