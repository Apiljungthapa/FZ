import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import useOnScreen from './useOnScreen.js'
import { services, pipeline, logoMark } from '../data/content.js'

// Services page hero animation: one pipeline that feeds every service.
// "Your business" flows into the hub (the company logo), and the hub fans out to the six services
// along dashed wires. A bright dot runs down each wire in turn and the service at its end lights up.
// Drawn with code, no image.
//
// How it is built: the wires are an SVG drawing. The boxes are ordinary HTML placed on top of it
// at the same coordinates, so their text stays sharp.
//
// Two layouts, picked from the space the pipeline actually has (not the screen width), so it fits
// on every device:
//   wide     520 x 440  business -> hub -> a column of services on the right, joined by S-curves
//   stacked  360 x 530  business and hub side by side on top, then the services in one column
//                       below, fed by a trunk wire running down the right-hand side
//
// Performance: the travelling dots are separate little elements moved with `transform`, which the
// browser can animate on the graphics card without repainting the drawing. Everything pauses while
// the pipeline is scrolled off screen.

const STACK_BELOW = 440 // px of width below which the stacked layout is used

const STEP = 1.3 // seconds between one service lighting up and the next
const LOOP = 9 // seconds for the whole sequence; must match the 9s animations in index.css
const RUN = 0.9 // seconds a dot takes to run down its wire

// The geometry of each layout, in drawing units.
const LAYOUTS = {
  wide: {
    width: 520,
    height: 440,
    source: [78, 220],
    hub: [232, 220],
    sourceWire: 'M146,220 H210',
    // A row per service; the wire is a smooth S-curve from the right of the hub to its left edge.
    stop: (i) => {
      const y = 40 + i * 72
      return { x: 412, y, wire: `M254,220 C310,220 268,${y} 312,${y}` }
    },
  },
  stacked: {
    width: 360,
    height: 530,
    source: [126, 44],
    hub: [316, 44],
    sourceWire: 'M238,44 H290',
    // The trunk drops from the hub, then each wire turns left into the right edge of its service.
    stop: (i) => {
      const y = 140 + i * 70
      return { x: 152, y, wire: `M316,70 V${y - 20} Q316,${y} 296,${y} H288` }
    },
  },
}

// Place a box so that its centre sits on the point (x, y) of the drawing.
const at = ({ width, height }, x, y) => ({ left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%` })

// Work out the path a dot follows along a wire, as a list of animation steps.
// Positions are in drawing units, turned into real pixels by the --unit custom property (kept in
// step with the drawing's actual size by the ResizeObserver below) — plain calc(), not container
// query units, so this still works on older browsers.
function dotSteps(wire) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', wire)
  const length = path.getTotalLength()
  const share = RUN / LOOP // the part of the loop spent travelling
  const SAMPLES = 24
  const steps = []
  for (let i = 0; i <= SAMPLES; i++) {
    const point = path.getPointAtLength((length * i) / SAMPLES)
    steps.push({
      offset: (i / SAMPLES) * share,
      transform: `translate(calc(${point.x.toFixed(2)} * var(--unit, 1px)), calc(${point.y.toFixed(2)} * var(--unit, 1px)))`,
      opacity: i === 0 ? 0 : 1, // fades in as it leaves the hub
    })
  }
  const end = steps.at(-1).transform
  // After arriving, the dot disappears and waits at the end for the rest of the loop.
  steps.push({ offset: share + 0.012, transform: end, opacity: 0 }, { offset: 1, transform: end, opacity: 0 })
  return steps
}

export default function ServicePipeline() {
  const box = useRef(null)
  const dots = useRef([])
  const moves = useRef([]) // the running dot animations
  const onScreen = useOnScreen(box)
  const awake = useRef(onScreen)
  awake.current = onScreen
  const [mode, setMode] = useState('wide')
  const layout = LAYOUTS[mode]

  const stops = pipeline.map((title, i) => ({
    title,
    ...layout.stop(i),
    icon: services.find((service) => service[1] === title)?.[0],
    lit: i * STEP, // when this service lights up
    // The dot sets off early enough to arrive exactly as the service lights up.
    packet: (i * STEP - RUN + LOOP) % LOOP,
  }))

  // Pick the layout for the space available and keep --unit (pixels per drawing-unit) in step with
  // the drawing's actual size. Runs before the first paint, so there is no jump on phones.
  useLayoutEffect(() => {
    const el = box.current
    const measure = () => {
      const w = el.clientWidth
      if (!w) return
      const next = w < STACK_BELOW ? 'stacked' : 'wide'
      el.style.setProperty('--unit', `${w / LAYOUTS[next].width}px`)
      setMode(next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Start one looping animation per dot (unless the visitor asked for reduced motion).
  // Restarted whenever the layout changes, because the wires change shape.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    moves.current = stops.map((stop, i) =>
      dots.current[i].animate(dotSteps(stop.wire), { duration: LOOP * 1000, delay: stop.packet * 1000, iterations: Infinity }),
    )
    if (!awake.current) moves.current.forEach((move) => move.pause())
    return () => moves.current.forEach((move) => move.cancel())
  }, [mode])

  // Pause the dots while the pipeline is off screen, and carry on when it comes back.
  useEffect(() => {
    moves.current.forEach((move) => (onScreen ? move.play() : move.pause()))
  }, [onScreen])

  return (
    <div className={onScreen ? 'pipeline-panel' : 'pipeline-panel asleep'} ref={box} aria-hidden="true">
      <div className={`pipeline is-${mode}`} style={{ aspectRatio: `${layout.width} / ${layout.height}` }}>
        <svg className="pipe-wires" viewBox={`0 0 ${layout.width} ${layout.height}`}>
          <path className="pipe-wire" d={layout.sourceWire} />
          <path className="pipe-flow" d={layout.sourceWire} pathLength="1" />
          {stops.map(({ title, wire }) => (
            <g key={title}>
              <path className="pipe-wire" d={wire} />
              <path className="pipe-flow" d={wire} pathLength="1" />
            </g>
          ))}
        </svg>

        {/* One travelling dot per wire. */}
        {stops.map(({ title }, i) => (
          <span key={title} className="pipe-dot" ref={(el) => { dots.current[i] = el }} />
        ))}

        <div className="pipe-source" style={at(layout, ...layout.source)}>
          <span className="icon-box"><Icon name="spark" /></span>
          <small>It starts with</small>
          Your business
        </div>

        {/* The hub shows the company symbol. */}
        <div className="pipe-hub" style={at(layout, ...layout.hub)}>
          <img src={logoMark} alt="" />
        </div>

        <ol>
          {stops.map(({ title, x, y, icon, lit }) => (
            <li key={title} style={{ ...at(layout, x, y), '--at': `${lit.toFixed(2)}s` }}>
              <span className="icon-box"><Icon name={icon} /></span>
              {title}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
