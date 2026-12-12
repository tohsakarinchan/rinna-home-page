import { nextTick, onScopeDispose, shallowRef, watch } from 'vue'
import { selectLandmarks } from '../domain/japan-passport.js'

export const japanPassportKey = Symbol('japan-passport')
const japanCountry = { name: 'country', params: { country: 'jp' } }

export function useJapanPassportJourney({ route, router, motionEnabled, main }) {
  const journey = shallowRef(null)
  let navigation

  function clear() {
    journey.value = null
    navigation = undefined
  }

  function startJapan(ticket, trips) {
    if (journey.value) return
    journey.value = { elapsed: 0, ticket, trips: [...trips], landmarks: selectLandmarks() }
    // Warm the destination while the source page is still animating.
    Promise.all([
      import('../../travel/layouts/TravelLayout.vue'),
      import('../../travel/pages/CountryPage.vue'),
    ]).catch(() => {})
  }

  function landJapan() {
    if (journey.value && !navigation && route.name === 'archer') {
      navigation = router.push(japanCountry).catch(() => null)
    }
    return navigation
  }

  async function finishJapan() {
    const run = journey.value
    if (!run) return
    await landJapan()
    if (journey.value !== run) return
    const path = route.path
    clear()
    await nextTick()
    if (route.path !== path || journey.value) return
    const target = route.name === 'archer' && run.ticket.isConnected ? run.ticket : main.value
    target?.focus({ preventScroll: true })
  }

  watch(() => route.path, () => {
    const landing = navigation && route.name === japanCountry.name && route.params.country === japanCountry.params.country
    if (journey.value && !landing) clear()
  })
  watch(motionEnabled, enabled => { if (!enabled) finishJapan() })
  onScopeDispose(clear)

  return { journey, startJapan, landJapan, finishJapan }
}
