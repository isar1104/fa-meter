const DUR = '22s' // one full visit: friends ride in, dinner, everyone heads off
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const loop = { dur: DUR, repeatCount: 'indefinite' }
const shirts = ['#e5604a', '#f2c14e', '#6fb3d2', '#8fd3a5', '#c58be0', '#f08fb0', '#eef0e8']

// the three who live here (floor 0 is the top row, bays count from the left); the other four visit by bike
const residents = [{ floor: 1, bay: 1 }, { floor: 0, bay: 2 }, { floor: 0, bay: 3 }]

function Bike({ i }: { i: number }) {
  const park = 790 - i * 80, go = 0.01 + i * 0.026, stop = go + 0.2, leave = 0.73 + i * 0.02, gone = leave + 0.13
  const keyTimes = `0;${go};${stop};${leave};${gone};1`
  const y = 384 + (i % 2) * 6
  return <g transform={`translate(${park} ${y})`}>
    {!still && <animateTransform attributeName="transform" type="translate" keyTimes={keyTimes} {...loop}
      values={`-500 ${y};-500 ${y};${park} ${y};${park} ${y};1700 ${y};1700 ${y}`} />}
    {[-18, 18].map(cx => <g key={cx} transform={`translate(${cx} 0)`} stroke="#11181b" fill="none">
      <circle r="12" strokeWidth="3" />
      <path d="M-11 0H11M0-11V11">
        {!still && <animateTransform attributeName="transform" type="rotate" values="0;0;1440;1440;2880;2880" keyTimes={keyTimes} {...loop} />}
      </path>
    </g>)}
    <path d="M-18 0L-7-17H11L0 0ZM-7-17L0 0M18 0L10-23h7M-11-20h9" stroke={shirts[i]} strokeWidth="3" fill="none" strokeLinejoin="round" />
    <g opacity={still ? 0 : 1}>
      {/* the rider goes inside while the bike is parked */}
      {!still && <animate attributeName="opacity" calcMode="discrete" values="1;0;1;1" keyTimes={`0;${stop};${leave};1`} {...loop} />}
      <path d="M-6-22L5-41L15-24M-6-22L5-10L0 0" stroke={shirts[i]} strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="9" cy="-50" r="7" fill="#e8b996" />
    </g>
  </g>
}

// a visitor at the dining table, visible only while their bike is parked
function Diner({ i }: { i: number }) {
  const x = 602 + i * 44, stop = 0.21 + i * 0.026, leave = 0.73 + i * 0.02
  return <g transform="translate(0 12)" opacity={still ? 1 : 0}>
    {!still && <animate attributeName="opacity" calcMode="discrete" values="0;1;0;0" keyTimes={`0;${stop};${leave};1`} {...loop} />}
    <path d={`M${x - 15} 306v-10q0-14 15-14t15 14v10z`} fill={shirts[i]} />
    <circle cx={x} cy="273" r="9" fill="#e8b996" />
    <path d={`M${x - 9} 272q1-12 11-11t8 10q-9-7-19 1`} fill="#3a2a20" />
  </g>
}

// a resident: in their own room, then at the table, then back in their room when the visitors leave
function Resident({ floor, bay, i }: { floor: number; bay: number; i: number }) {
  const x = 406 + bay * 144, seat = `${470 + i * 44} 297`
  const room = `${x} ${floor ? 194 : 98}`
  return <g transform={`translate(${still ? seat : room})`}>
    {!still && <>
      <animateTransform attributeName="transform" type="translate" calcMode="discrete" {...loop}
        values={`${room};${seat};${room};${room}`} keyTimes="0;0.2;0.76;1" />
      <animate attributeName="opacity" calcMode="discrete" values="1;0;0" keyTimes="0;0.97;1" {...loop} />
    </>}
    <path d="M-15 33v-10q0-14 15-14t15 14v10z" fill={shirts[i + 4]} />
    <circle r="9" fill="#e8b996" />
    <path d="M-9-1q1-12 11-11t8 10q-9-7-19 1" fill="#3a2a20" />
  </g>
}

// one bay: a narrow opening window beside a wide pane, with maroon curtains
const Window = ({ x, y, home }: { x: number; y: number; home: boolean }) => <>
  <rect x={x} y={y} width="142" height="70" fill="#33211f" />
  <rect x={x + 4} y={y + 4} width="134" height="62" fill="#6b8da6" />
  {home
    // a resident's light is on only while they are in their room
    ? <rect x={x + 4} y={y + 4} width="134" height="62" fill="#ffd27a" opacity={still ? 0 : 1}>
      {!still && <animate attributeName="opacity" values="1;1;0;0;1;1;0;0" keyTimes="0;0.2;0.21;0.75;0.76;0.96;0.98;1" {...loop} />}
    </rect>
    : null}
  <path d={`M${x + 46} ${y + 4}h26q-2 30-14 40q6 9 7 22H${x + 46}zM${x + 138} ${y + 4}h-26q2 30 14 40q-6 9-7 22h19zM${x + 4} ${y + 24}h16q-2 20-9 26q4 6 4 16H${x + 4}z`} fill="#74202f" />
  <path d={`M${x + 43} ${y}v70M${x + 20} ${y}v70M${x + 20} ${y + 20}h23`} stroke="#33211f" strokeWidth="5" />
</>

export default function House() {
  return <svg className="house" viewBox="0 0 1200 420" role="img" aria-label="Cartoon of house number 32: cyclists arrive, the lights come on and they sit down to dinner">
    <path d="M150 342V180m0 60l-44-52m44 24l40-58m-40 20l-26-60m-18 72l-30-14m130-10l26-6M1050 342V190m0 56l46-54m-46 20l-36-60m36 24l22-52m24 76l34-10" stroke="#2b2521" strokeWidth="6" fill="none" strokeLinecap="round" />
    {/* grey concrete front, white roof edge and stone pillars */}
    <path d="M292 36l18-14h612l-18 14z" fill="#d5d6d3" />
    <path d="M904 36l18-14v306l-18 14z" fill="#6d706f" />
    <rect x="292" y="36" width="612" height="306" fill="#a9a9a6" />
    <rect x="312" y="36" width="578" height="20" fill="#eceeec" />
    <path d="M312 140h578M312 236h578M456 134v24M600 134v24M744 134v24" stroke="#959592" strokeWidth="2" />
    {[64, 160].map((y, f) => [0, 1, 2, 3].map(k => <Window key={`${f}-${k}`} x={314 + k * 144} y={y} home={residents.some(r => r.floor === f && r.bay === k)} />))}
    {/* open passage with the house number above it */}
    <rect x="800" y="266" width="90" height="76" fill="#25282a" />
    <rect x="800" y="266" width="12" height="76" fill="#2f4f86" />
    <text x="845" y="257" textAnchor="middle" fontSize="24" fontWeight="600" fill="#3d5878">32</text>
    {/* living area: kitchen on the left, dining table beside it */}
    <rect x="312" y="266" width="488" height="72" fill="#2b3236" />
    <rect x="312" y="266" width="488" height="72" fill="#f6d89a" opacity={still ? 1 : 0}>
      {!still && <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.19;0.2;0.8;0.82;1" {...loop} />}
    </rect>
    <rect x="316" y="276" width="30" height="62" rx="3" fill="#dfe5e6" />
    <path d="M346 310h88v28h-88z" fill="#8a5a3b" />
    <path d="M346 306h88v6h-88zM352 271h70v18h-70z" fill="#e7e2d6" />
    <path d="M376 312v26m30-26v26M387 271v18" stroke="#5c3a26" strokeWidth="2" />
    <path d="M394 306v-9h22v9M401 292q-3-5 2-9" stroke="#40484c" strokeWidth="4" fill="none" />
    {[510, 602, 694].map(x => <path key={x} d={`M${x} 266v6m-10 8q10-14 20 0z`} stroke="#3a2a20" strokeWidth="2" fill="#74202f" />)}
    {residents.map((r, i) => <Resident key={i} i={i} {...r} />)}
    {[0, 1, 2, 3].map(i => <Diner key={i} i={i} />)}
    <path d="M448 318h312M462 320v18M746 320v18" stroke="#6b4329" strokeWidth="6" />
    <path d="M312 266h578M344 266v72M560 266v72" stroke="#e4e2da" strokeWidth="4" />
    {[312, 442, 650, 798].map(x => <rect key={x} x={x - 5} y="266" width="10" height="76" rx="4" fill="#f1f1ec" />)}
    {/* brick edge of the terrace and the bush */}
    <rect x="-900" y="342" width="3000" height="78" fill="#3f6f45" />
    <rect x="286" y="338" width="500" height="16" fill="#77695d" />
    <path d="M286 346h500M300 338v8m34-8v8m34-8v8m34-8v8m34-8v8m34-8v8m34-8v8m34-8v8m34-8v8m34-8v8m34-8v8m34-8v8m34-8v8m34-8v8m34-8v8" stroke="#544a42" strokeWidth="2" />
    <path d="M-900 372H2100v32H-900zM810 342h66l34 30h-90z" fill="#a9a493" />
    <ellipse cx="784" cy="346" rx="30" ry="22" fill="#46603a" /><ellipse cx="806" cy="355" rx="22" ry="14" fill="#587548" />
    {[0, 1, 2, 3].map(i => <Bike key={i} i={i} />)}
  </svg>
}
