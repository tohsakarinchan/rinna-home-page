import { roomFlash } from '../../home/domain/room.js'
import { signatureFrame } from './signature-intro.js'

export const rubyTiming = {
  stampStart: 1950,
  stampEnd: 3500,
  moveStart: 3940,
  revealStart: 4420,
  revealEnd: 5300,
  duration: 5380,
}
const clamp = t => Math.max(0, Math.min(1, t))
const ease = t => t * t * (3 - 2 * t)
const progress = (elapsed, from, to) => clamp((elapsed - from) / (to - from))
const angles = Array.from({ length: 240 }, (_, index) => index * Math.PI / 120)
const embers = [
  { angle: -1.95, start: .23 }, { angle: -2.7, start: .38 },
  { angle: -.8, start: .49 }, { angle: -2.4, start: .61 },
]

export function rubyIntroFrame(elapsed, width, height) {
  const signature = signatureFrame(0, width, height)
  const target = roomFlash(width, height)
  const moving = progress(elapsed, rubyTiming.moveStart, rubyTiming.revealStart)
  const t = ease(moving)
  const x = signature.cx + (target.x - signature.cx) * t
  const y = signature.cy + (target.y - signature.cy) * t - 23 * (4 * t * (1 - t))
  const handoff = ease(clamp((moving - .19) / .58))
  const reveal = progress(elapsed, rubyTiming.revealStart, rubyTiming.revealEnd)
  const maxRadius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 26
  const radius = 13 + (maxRadius - 13) * ease(reveal)
  const open = elapsed >= rubyTiming.revealStart
  const edgeStrength = Math.min(reveal * 12, 1) * Math.min((1 - reveal) * 5, 1)
  const contour = open ? angles.map((angle, index) => {
    const wave = (4.2 * Math.sin(angle * 13 + reveal * 5) +
      2.5 * Math.cos(angle * 27 - reveal * 4) + 1.2 * Math.sin(angle * 51)) * edgeStrength
    return `${index === 0 ? 'M' : 'L'}${(x + (radius + wave) * Math.cos(angle)).toFixed(1)} ${(y + (radius + wave) * Math.sin(angle)).toFixed(1)}`
  }).join(' ') + 'Z' : ''
  const sparks = open ? embers.flatMap(({ angle, start }) => {
    const life = (reveal - start) / .16
    if (life <= 0 || life >= 1) return []
    const origin = 13 + (maxRadius - 13) * ease(start)
    return [{ x: x + origin * Math.cos(angle), y: y + origin * Math.sin(angle) - life * 18, alpha: Math.sin(Math.PI * life) * .65 }]
  }) : []
  return {
    ...signature, x: signature.x, y: signature.y, markX: x, markY: y, radius, open, contour, sparks, edgeStrength,
    ink: 1 - ease(clamp(moving / .86)),
    stamp: 1 - handoff, stampScale: 1 - handoff * .81, glint: open ? 0 : handoff,
    sweep: progress(elapsed, rubyTiming.stampStart, rubyTiming.stampEnd),
  }
}
