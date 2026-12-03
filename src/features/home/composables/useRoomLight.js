import { computed, ref, watch } from 'vue'
import { automaticLight, lightOptions } from '../domain/room.js'

const storageKey = 'rinna-room-light'
const supported = value => lightOptions.some(option => option.value === value)

export function useRoomLight(active) {
  const preference = ref('auto')
  try {
    const saved = localStorage.getItem(storageKey)
    if (supported(saved)) preference.value = saved
  } catch {}
  const localLight = ref(automaticLight(new Date().getHours()))
  const roomLight = computed(() => preference.value === 'auto' ? localLight.value : preference.value)

  watch([active, preference], ([enabled, selected], _, onCleanup) => {
    if (!enabled || selected !== 'auto') return
    const update = () => { localLight.value = automaticLight(new Date().getHours()) }
    const refreshOnReturn = () => { if (!document.hidden) update() }
    update()
    const timer = setInterval(update, 15000)
    document.addEventListener('visibilitychange', refreshOnReturn)
    onCleanup(() => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshOnReturn)
    })
  }, { immediate: true })

  function setRoomLight(value) {
    if (!supported(value)) return
    preference.value = value
    try { localStorage.setItem(storageKey, value) } catch {}
  }

  return { preference, roomLight, setRoomLight }
}
