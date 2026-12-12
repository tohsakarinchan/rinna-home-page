const clamp = value => Math.min(1, Math.max(0, value))
const ease = value => value * value * (3 - 2 * value)
const ramp = (time, start, end) => ease(clamp((time - start) / (end - start)))
const mix = (from, to, value) => from + (to - from) * value

export const pushDuration = 3
export const returnDuration = 1.45
export const artSize = [1920, 1080]

export function archerFrame(width, height, time, returning = false) {
  const mobile = width <= 700 || width * 20 <= height * 21
  const [artWidth, artHeight] = artSize
  const scale = mobile ? Math.min(width / 1120, height / 1420) : height / artHeight
  const left = width - artWidth * scale
  const top = height - artHeight * scale
  const push = ramp(time, .61, 2.67)
  const hand = ramp(time, 0, .61) * (1 - ramp(time, .72, 1.62))
  // Match the destination panel width so the globe leaves room for the ticket.
  const panelWidth = Math.min(450, Math.max(310, width * 450 / 1920))
  const landingRadius = mobile
    ? Math.max(width * .56, height * .31)
    : height * 7 / 12
  const landingX = mobile ? width * .54 : Math.max(width * .6875, landingRadius + width * .116 + panelWidth)
  const landingY = mobile ? height * .254 : height * (553 / 1080)
  return {
    art: [left, top, artWidth * scale, artHeight * scale],
    earth: [
      mix(left + 1174 * scale, landingX, push),
      mix(top + 564 * scale, landingY, push),
      mix(153 * scale, landingRadius, push),
    ],
    handAngle: returning ? 0 : hand * Math.PI / 30,
    portrait: 1 - ramp(time, .76, 1.92),
    welcome: 1 - ramp(time, 0, .48),
    tickets: ramp(time, 1.85, 2.8),
    arrivalShade: push,
    clouds: mix(.61, .19, push),
    gold: push * .58 + (returning ? 0 : .68 * Math.exp(-Math.pow((time - 1.71) / .14, 2))),
  }
}
