import { Cctv, Wifi, Monitor, Server, PhoneCall, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

const nodes = [
  { x: 90, y: 78, label: 'CCTV', icon: Cctv, path: 'M90 78V122L200 180', search: 'CCTV' },
  { x: 410, y: 78, label: 'Wi-Fi', icon: Wifi, path: 'M410 78V122L300 180', search: 'wifi' },
  { x: 90, y: 340, label: 'Displays', icon: Monitor, path: 'M90 340V292L185 244', search: 'HDMI' },
  { x: 410, y: 340, label: 'Power', icon: Server, path: 'M410 340V292L315 244', search: '12V' },
]

export default function NetworkGraphic() {
  return (
    <div className="network-art">
      <div className="flex items-center justify-between px-6 pt-6 text-xs font-bold tracking-widest text-sky-200">
        <span>EXPLORE HARDWARE</span><ArrowUpRight size={18} />
      </div>
      <svg viewBox="0 0 500 420" className="w-full" role="group" aria-label="Shop hardware by connection">
        <defs>
          <linearGradient id="switch-top" x2="1" y2="1">
            <stop stopColor="#f8fafc"/><stop offset="1" stopColor="#809abe"/>
          </linearGradient>
          <linearGradient id="switch-edge" x2="0" y2="1">
            <stop stopColor="#476083"/><stop offset="1" stopColor="#17243d"/>
          </linearGradient>
          <pattern id="hardware-grid" width="60" height="32" patternUnits="userSpaceOnUse">
            <path d="M0 16L30 0 60 16 30 32Z" stroke="#89baff" strokeOpacity=".12" fill="none"/>
          </pattern>
        </defs>
        <rect width="500" height="420" fill="url(#hardware-grid)"/>
        {[135,167,200].map(rx => <ellipse key={rx} cx="250" cy="214" rx={rx} ry={rx * .62} fill="none" stroke="#83cfff" strokeOpacity=".18" strokeDasharray="3 7"/>)}
        {nodes.map(({x,y,label,icon:Icon,path,search},i) => (
          <g key={label}>
            <path d={path} stroke="#3269aa" strokeWidth="3" fill="none"/>
            <path className="signal-line" style={{animationDelay: -i * .57 + 's'}} d={path} stroke="#76ecff" strokeWidth="3" strokeLinecap="round" fill="none"/>
            <Link to={'/shop?search=' + search} aria-label={'Shop ' + label} className="network-node">
              <g transform={`translate(${x} ${y})`}>
                <rect x="-41" y="-39" width="82" height="78" rx="18" fill="#0e2545" stroke="#4172a6"/>
                <Icon x="-15" y="-26" width="30" height="30" color="#88eaff" strokeWidth="1.8"/>
                <text textAnchor="middle" y="24" fill="white" fontSize="14" fontWeight="700">{label}</text>
              </g>
            </Link>
          </g>
        ))}
        <ellipse cx="250" cy="257" rx="120" ry="23" fill="#050c1d" opacity=".5"/>
        <Link to="/shop?search=switch" aria-label="Shop network switches">
          <g className="hardware-switch">
            <path d="M119 204H381V247Q381 252 376 252H124Q119 252 119 247Z" fill="url(#switch-edge)" stroke="#7b9cc1"/>
            <path d="M119 204L174 143H326L381 204Z" fill="url(#switch-top)" stroke="#dbeafe"/>
            <g transform="translate(250 183) scale(1 .74)">
              <text textAnchor="middle" fontSize="20" fontWeight="900" fill="#20324b">IT <tspan fill="#c8102e">SAATHI</tspan></text>
            </g>
            {Array.from({ length: 8 }, (_, i) => (
              <g key={i} transform={`translate(${134 + 27 * i} 217)`}>
                <rect width="22" height="19" rx="2" fill="#071226" stroke="#a1b8d1"/>
                <path d="M3 4H19V13H15V16H7V13H3Z" fill="#182944"/>
                <path d="M5 5H17" stroke="#eeb95d" strokeWidth="3" strokeDasharray="1 1"/>
                <rect className="port-light" style={{animationDelay: -i * .33 + 's'}} y="22" width="6" height="3" rx="1" fill="#6affbe"/>
              </g>
            ))}
            <circle cx="361" cy="226" r="4" fill="#75ffbd"/>
          </g>
        </Link>
      </svg>
      <a className="flex items-center gap-3 border-t border-white/15 px-5 py-5 text-sm font-bold text-white hover:bg-white/10" href="tel:8006033345">
        <PhoneCall size={17} className="text-sky-300" /> Call sales <span className="ml-auto">+91 80060 33345</span>
      </a>
    </div>
  )
}
