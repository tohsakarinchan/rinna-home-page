import strap from './japan-passport-strap.json'
import { japanLandmarks } from '../../travel/domain/japan-landmarks.js'

export const passportDuration = 391 / 30
export const passportAssets = '/archer/japan/'
export const beats = { gate: 2.1, first: 4.13, second: 7.2, book: 9.93, bookRoute: 10.30, open: 11.63 }

export function selectLandmarks(random = Math.random) {
  const pool = [...japanLandmarks]
  const [first] = pool.splice(Math.floor(random() * pool.length), 1)
  return [first, pool[Math.floor(random() * pool.length)]]
}

export const unit = value => Math.min(1, Math.max(0, value))
export const range = (value, from, to) => unit((value - from) / (to - from))
export const mix = (from, to, progress) => from + (to - from) * progress
export function smooth(value, from, to) {
  const t = range(value, from, to)
  return t * t * (3 - 2 * t)
}

export function japanGlobeFrame(frame, width, height, time, clickedClock, clock) {
  const turn = smooth(time, .26, 1.96)
  const zoom = smooth(time, .24, beats.gate)
  const initialLongitude = 128 + 3.6 * clickedClock
  const delta = ((138.37 - initialLongitude) % 360 + 540) % 360 - 180
  const center = width <= 700 ? [.53, .48] : [.56, .57]
  return {
    ...frame,
    earth: [
      mix(frame.earth[0], width * center[0], turn),
      mix(frame.earth[1], height * center[1], turn),
      frame.earth[2] * Math.pow(Math.max(width, height * 1.35) / (.379 * frame.earth[2]), zoom),
    ],
    longitude: initialLongitude + turn * delta + (clock - clickedClock) * 3.6 * (1 - turn),
    latitude: mix(25, 36.11, turn),
    tilt: mix(5, 0, turn),
    gold: frame.gold * (1 - zoom),
    detail: .90 * smooth(time, 1.17, 2.03),
  }
}

const contact = 23 / 30
const release = 33 / 30
const scale = 240 / 1099
const shoulderOffset = [(810 - 738.5) * scale, (278 - 598.5) * scale]
function gripBody(point, angle) {
  const radians = angle * Math.PI / 180
  const x = (432 - 810) * scale
  const y = (468 - 278) * scale
  return [
    point[0] - shoulderOffset[0] - x * Math.cos(radians) + y * Math.sin(radians),
    point[1] - shoulderOffset[1] - x * Math.sin(radians) - y * Math.cos(radians),
  ]
}
function hermite(start, end, startVelocity, endVelocity, t) {
  return (2 * t ** 3 - 3 * t ** 2 + 1) * start + (t ** 3 - 2 * t ** 2 + t) * startVelocity
    + (-2 * t ** 3 + 3 * t ** 2) * end + (t ** 3 - t ** 2) * endVelocity
}

export function passportRider(time) {
  const angle = 15 * smooth(time, .51, contact) + 8 * smooth(time, contact, release)
    - 16 * smooth(time, release, 1.27) - 7 * smooth(time, 1.27, 1.43)
  let body
  if (time < contact) {
    const first = gripBody(strap[0], 15)
    const t = unit(time / contact)
    body = [hermite(1510, first[0], -1050 * contact, -219 * contact, t),
      hermite(421, first[1], 0, -5 * contact, t)]
  } else if (time <= release) {
    const frame = time * 30 - 23
    const index = Math.min(strap.length - 2, Math.floor(frame))
    const point = strap[index].map((value, axis) => mix(value, strap[index + 1][axis], frame - index))
    body = gripBody(point, angle)
  } else {
    const last = gripBody(strap.at(-1), 23)
    const t = time - release
    body = [last[0] - 296 * t - 940 * t * t, last[1] + 12 * t]
  }
  return { body, arm: body.map((value, axis) => value + shoulderOffset[axis]), angle }
}
