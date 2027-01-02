import { useEffect, useState } from 'react'
import { PartyPopper } from 'lucide-react'
import confetti from 'canvas-confetti'
import './NewYear.css'

const midnight = Date.parse('2027-01-01T00:00:00+05:30')
const start = midnight - 7 * 86400000
const end = midnight + 7 * 86400000

function Firework({ x, y, size, color }) {
  return <g className="ny-burst" transform={`translate(${x} ${y}) scale(${size})`} fill={color} stroke={color}>
    {Array.from({ length: 24 }, (_, i) => (
      <g key={i} transform={`rotate(${i * 15})`}>
        <path d={i % 2 ? 'M0 11 V28' : 'M0 17 V42'} strokeWidth="1.6" strokeLinecap="round" />
        <circle cy={i % 2 ? 35 : 50} r="1.4" />
      </g>
    ))}
  </g>
}

function Greeting() {
  const [now, setNow] = useState(Date.now)
  const [cheer, setCheer] = useState(false)
  const seconds = Math.max(0, Math.ceil((midnight - now) / 1000))
  const counting = seconds > 0
  useEffect(() => {
    if (!counting) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [counting])
  useEffect(() => {
    if (!cheer) return
    const id = setTimeout(() => setCheer(false), 2800)
    return () => clearTimeout(id)
  }, [cheer])
  function celebrate() {
    setCheer(true)
    for (const x of [0.1, 0.9]) {
      confetti({ origin: { x, y: 0.56 }, angle: x < 0.5 ? 58 : 122, spread: 70,
        particleCount: innerWidth < 600 ? 36 : 75, ticks: 160, startVelocity: 49,
        colors: ['#ffd878', '#fff3cb', '#ff475e', '#67e8f9', '#a78bfa'],
        disableForReducedMotion: true })
    }
  }
  return <section className="ny-banner" aria-label="New Year 2027">
    <svg className="ny-sky" viewBox="0 0 1400 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g className="ny-mobile-art"><Firework x={548} y={37} size={0.52} color="#ffe392" /><Firework x={850} y={92} size={0.52} color="#ff9da8" /></g>
      <Firework x={111} y={58} size={1.12} color="#ffce70" />
      <Firework x={195} y={92} size={0.62} color="#fa718c" />
      <Firework x={1260} y={40} size={1.3} color="#ff9da8" />
      <Firework x={1345} y={88} size={0.74} color="#ffd675" />
      {Array.from({length: 100}, (_, i) => <circle key={i} fill="#ffeaac" cx={i * 137 % 1400} cy={i * i * 31 % 119} r={i % 5 ? 0.7 : 1.7} />)}
    </svg>
    <div className="ny-content">
      <strong className="ny-year">2027</strong>
      <div className="ny-title">
        <small>IT SAATHI</small>
        <b>{counting ? 'New Year Countdown' : 'Happy New Year!'}</b>
      </div>
      {counting && <div className="ny-clock" role="timer" aria-label="Time until midnight in India">
        {[Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60].map((n, i) =>
          <span key={i}>{String(n).padStart(2, '0')}<small>{['Days','Hrs','Min','Sec'][i]}</small></span>)}
      </div>}
      <button type="button" className="ny-party" onClick={celebrate}>
        <PartyPopper size={17} />{cheer ? 'Cheers!' : 'Celebrate'}
      </button>

    </div>
  </section>
}

export default function NewYear({ snowfallEnabled }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (now >= end) return
    const id = setTimeout(() => setNow(Date.now()), Math.min(86400000, (now < start ? start : end) - now))
    return () => clearTimeout(id)
  }, [now])
  if (now < start || now >= end) return null
  return <>
    <Greeting />
    {snowfallEnabled && <div className="ny-snow" aria-hidden="true">
      {Array.from({length: 42}, (_, i) => <i key={i} style={{
        left: (i * 37 % 100) + '%', animationDelay: (i * 17 % 53) / 10 + 's',
        '--drift': ((i % 7) - 3) * 17 + 'px', '--size': 7 + i % 6 + 'px',
      }}>{i % 4 === 0 ? '❄' : ''}</i>)}
    </div>}
  </>
}
