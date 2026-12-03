export const lightOptions = [
  { value: 'auto', label: '自动' },
  { value: 'day', label: '白天' },
  { value: 'night', label: '夜晚' },
]

export function automaticLight(hour) {
  return hour >= 6 && hour < 18 ? 'day' : 'night'
}

// Map the shared first-frame glint through the cover crop in home-room.css.
export function roomFlash(width, height) {
  const scale = Math.max(width / 2560, height / 1440)
  const horizontalPosition = width * 3 <= height * 4 ? .74 : .5
  return {
    x: 1820 * scale - (2560 * scale - width) * horizontalPosition,
    y: 1161 * scale - (1440 * scale - height),
  }
}
