import './DeliveryLane.css'

function Courier({ bags }) {
  const paint = bags ? '#2563eb' : '#e11d48'
  return (
    <svg viewBox="0 0 98 56" fill="none" stroke="#182944" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="48" cy="52" rx="42" ry="3" fill="#94a3b8" opacity=".25" stroke="none" />
      <path d="M2 28h6M5 34h4" stroke={paint} />
      <g className="delivery-load">
        {bags ? (
          <>
            <path d="M20 24v-5a6 6 0 0 1 12 0v5" />
            <path d="M15 22h22l3 19H13z" fill="#38bdf8" />
            <path d="M34 29v-4a4 4 0 0 1 8 0v4" />
            <path d="M29 28h18l1 13H27z" fill="#fbbf24" />
          </>
        ) : (
          <>
            <rect x="14" y="17" width="33" height="24" rx="2" fill="#f6b565" />
            <path d="M27 18h7v10l-3.5-2-3.5 2z" fill="#fff1cc" stroke="none" />
            <path d="M19 35h7m-7-4h4" />
          </>
        )}
        <rect x="53" y="26" width="24" height="17" rx="7" fill={paint} />
        <path d="M62 12l-3-6" />
        <circle cx="59" cy="5" r="3" fill={paint} />
        <rect x="50" y="10" width="36" height="21" rx="10" fill="white" />
        <rect x="59" y="14" width="25" height="13" rx="6" fill="#182944" />
        <path d="M67 19v3m10-3v3" stroke="#67e8f9" strokeWidth="3" />
        <path d="M61 35l-12-4" strokeWidth="7" />
        <circle cx="49" cy="31" r="4" fill="white" />
      </g>
      <rect x="10" y="39" width="73" height="7" rx="3.5" fill={paint} />
      {[23, 69].map(x => (
        <g key={x} className="delivery-wheel">
          <circle cx={x} cy="46" r="7" fill="#334155" />
          <circle cx={x} cy="46" r="3" fill="white" stroke="none" />
          <path d={`M${x} 41v2`} stroke="white" />
        </g>
      ))}
    </svg>
  )
}

function ScooterCat() {
  return (
    <svg viewBox="0 0 98 56" fill="none" stroke="#182944" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="49" cy="52" rx="41" ry="3" fill="#94a3b8" opacity=".25" stroke="none" />
      {[24, 76].map(x => (
        <g className="delivery-wheel" key={x}>
          <circle cx={x} cy="45" r="8" fill="#334155" />
          <circle cx={x} cy="45" r="4" fill="white" />
          <path d={`M${x} 43v2`} />
        </g>
      ))}
      <path d="M12 42Q14 26 36 29L46 40H61L68 25Q81 27 83 38Q71 33 67 45H12Z" fill="#14b8a6"/>
      <path d="M70 28l-4-7h-7" strokeWidth="3"/>
      <circle cx="73" cy="24" r="4" fill="#fde047"/>
      <g className="delivery-load">
        <rect x="9" y="13" width="23" height="18" rx="3" fill="#fb923c"/>
        <path d="M20 14v7" stroke="#ffedd5" strokeWidth="5"/>
        <path d="M38 32V20H52V32L56 37H47Z" fill="#0d9488"/>
        <path d="M51 26l10-4" strokeWidth="5"/>
        <path d="M37 21L21 24L29 19L20 16L38 17" fill="#fb4863" />
        <path d="M33 13L34 3L42 8Q47 6 52 8L59 3L60 15Q60 24 47 24Q33 24 33 13Z" fill="#ffcb81"/>
        <path d="M42 13v2m12-2v2M46 18q2 3 4 0"/>
      </g>
    </svg>
  )
}

function ParcelDrone() {
  return (
    <svg viewBox="0 0 98 56" fill="none" stroke="#182944" strokeWidth="2" strokeLinecap="round">
      <ellipse cx="49" cy="52" rx="20" ry="2" fill="#94a3b8" opacity=".3" stroke="none"/>
      <g className="parcel-flight">
        <path d="M17 9v10l32 4 32-4V9M39 25l-5 9m25-9 5 9"/>
        {[17,81].map(x => <ellipse className="parcel-rotor" key={x} cx={x} cy="9" rx="15" ry="2" fill="#a78bfa"/>)}
        <rect x="27" y="10" width="44" height="18" rx="9" fill="#8b5cf6"/>
        <rect x="35" y="13" width="28" height="12" rx="6" fill="#182944"/>
        <path d="M40 20q3-6 6 0m6 0q3-6 6 0" stroke="#67e8f9"/>
        <rect x="35" y="30" width="28" height="15" rx="2" fill="#fbbf24"/>
        <path d="M49 31v6" stroke="#fff7ed" strokeWidth="6"/>
      </g>
    </svg>
  )
}

export function DealBuddy() {
  return (
    <svg aria-hidden="true" className="deal-buddy" viewBox="0 0 60 50" stroke="#701a35" strokeWidth="2.5" fill="none" strokeLinecap="round">
      <path d="M21 16C21 2 37 2 37 16M15 29L7 23M44 29L52 21M24 39L19 45M35 39L40 45"/>
      <path d="M15 15H43L46 37Q46 40 42 40H16Q12 40 12 37Z" fill="#fb5068"/>
      <path d="M22 24v3m14-3v3m-10 4q3 4 6 0" stroke="white"/>
      <path className="deal-spark" d="M50 3v10m-5-5h10" stroke="#f59e0b"/>
    </svg>
  )
}

export default function DeliveryLane({ home = false }) {
  return (
    <div className={home ? 'delivery-lane delivery-lane-home' : 'delivery-lane'} aria-hidden="true">
      <Courier />
      <ScooterCat />
      <Courier bags />
      <ParcelDrone />
      {!home && <span className="delivery-shopper"><DealBuddy /></span>}
    </div>
  )
}
