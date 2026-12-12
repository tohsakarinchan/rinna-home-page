<template>
  <v-app class="experience-app" :inert="Boolean(journey)" :data-space="space"
    :class="{ 'experience-motion': motionEnabled, 'travel-palette': travelPalette, 'eresh-palette': eresh }">
    <a class="experience-skip" href="#experience-main">跳到内容</a>
    <header v-if="space" class="main-space-header">
      <nav v-show="!ambient" class="main-space-nav" aria-label="主导航" :style="{ '--space-index': spaceIndex }">
        <RouterLink v-for="item in spaces" :key="item.name" :to="{ name: item.name }" :lang="item.lang">{{ item.label }}</RouterLink>
        <span class="main-space-indicator" aria-hidden="true"></span>
      </nav>
      <RouterLink v-if="archer" to="/" class="archer-brand">Rinna</RouterLink>
      <button v-if="eresh" type="button" class="eresh-control-handle" aria-label="控制中心"
        :aria-expanded="controlOpen" @click="controlOpen = true"><span></span></button>
      <HomeControlCenter v-else :key="space" :archer="archer" />
    </header>
    <template v-else>
      <header class="experience-header">
        <RouterLink to="/" class="experience-brand">Rinna <span>私人收藏室</span></RouterLink>
        <button type="button" class="control-handle" :aria-expanded="controlOpen" @click="controlOpen = true">控制中心 ⌄</button>
      </header>
      <nav class="space-nav" aria-label="三个主空间">
        <RouterLink to="/eresh">← 艾蕾</RouterLink>
        <RouterLink to="/" exact-active-class="space-current">远坂凛</RouterLink>
        <RouterLink to="/archer">弓凛 · 旅行 →</RouterLink>
      </nav>
    </template>
    <main id="experience-main" ref="main" tabindex="-1">
      <RouterView v-slot="{ Component }">
        <Transition :name="transitionName" :css="Boolean(transitionName)"
          :mode="transitionName === 'space-shift' ? 'out-in' : undefined"
          @before-enter="enableEnteringView" @before-leave="disableLeavingView" @after-enter="finishSceneEntry">
          <div :key="route.matched[1]?.path" class="experience-view" :data-scene="space"><component :is="Component" /></div>
        </Transition>
      </RouterView>
    </main>
    <PeekFooter v-if="!home && !eresh && !archer" />
    <ControlCenter v-if="controlOpen" v-model="controlOpen" @appearance="appearanceOpen = true" @about="aboutOpen = true" />
    <AppearanceDialog v-if="appearanceOpen" v-model="appearanceOpen" />
    <AboutDialog v-if="aboutOpen" v-model="aboutOpen" :personal="home" />
    <SceneCue :cue="cue" @skip="skipCue" @cancel="cancelCue" />
    <JapanPassportJourney v-if="journey" :run="journey" @land="landJapan" @finish="finishJapan" @skip="finishJapan" />
  </v-app>
</template>
<script setup>
import { computed, ref, provide, defineAsyncComponent, watch, nextTick, onMounted, onScopeDispose } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { createExperience, experienceKey } from '../composables/useExperience.js'
import ControlCenter from '../components/ControlCenter.vue'
import SceneCue from '../components/SceneCue.vue'
import JapanPassportJourney from '../components/JapanPassportJourney.vue'
import { japanPassportKey, useJapanPassportJourney } from '../composables/useJapanPassportJourney.js'
import PeekFooter from '../components/PeekFooter.vue'
import HomeControlCenter from '../../home/components/HomeControlCenter.vue'
import { useRoomLight } from '../../home/composables/useRoomLight.js'
import config from '../../../shared/config/site.js'
import { setMeta } from '../../../shared/lib/page.js'
const AppearanceDialog = defineAsyncComponent(() => import('../../appearance/components/AppearanceDialog.vue'))
const AboutDialog = defineAsyncComponent(() => import('../../home/components/AboutDialog.vue'))
const route = useRoute(), router = useRouter()
const home = computed(() => route.name === 'home')
const eresh = computed(() => route.name === 'eresh')
const archer = computed(() => route.name === 'archer')
const spaces = [
  { name: 'eresh', label: '关于我' },
  { name: 'home', label: 'HOME', lang: 'en' },
  { name: 'archer', label: '游记文章' },
]
const findSpaceIndex = name => spaces.findIndex(item => item.name === name)
const spaceIndex = computed(() => findSpaceIndex(route.name))
const space = computed(() => spaces[spaceIndex.value]?.name)
const travelPalette = computed(() => route.name === 'journal' || route.matched.some(record => record.path === '/travel'))
const experience = createExperience()
const ambient = ref(false)
const room = useRoomLight(home)
const enteringScene = ref(null)
const direction = ref('')
provide(experienceKey, { ...experience, ...room, ambient, enteringScene })
const { motionEnabled, cue, skipCue, cancelCue } = experience
const controlOpen = ref(false), appearanceOpen = ref(false), aboutOpen = ref(false), main = ref(null)
const passportJourney = useJapanPassportJourney({ route, router, motionEnabled, main })
const { journey, landJapan, finishJapan } = passportJourney
provide(japanPassportKey, passportJourney)

const transitionName = computed(() => {
  if (!motionEnabled.value || journey.value) return ''
  return direction.value || 'space-shift'
})
watch(() => route.name, (to, from) => {
  const next = findSpaceIndex(to), previous = findSpaceIndex(from)
  const shifting = motionEnabled.value && !journey.value && previous >= 0 && next >= 0 && previous !== next
  direction.value = shifting ? (next > previous ? 'scene-right' : 'scene-left') : ''
  enteringScene.value = shifting ? to : null
}, { flush: 'sync' })

function disableLeavingView(element) {
  element.inert = true
}

function enableEnteringView(element) {
  element.inert = false
}

function finishSceneEntry(element) {
  if (element.dataset.scene === enteringScene.value) enteringScene.value = null
}

// Keep the source scene on screen briefly on a cold load while the next stills decode.
const decodedStills = new Map()
function warmScene(name) {
  const sources = name === 'home' ? [`/home-scene/${room.roomLight.value}.webp`]
    : name === 'archer' ? ['/archer/sky.webp', '/archer/still.webp', '/archer/earth-still.webp'] : []
  return Promise.all(sources.map(source => {
    if (!decodedStills.has(source)) {
      const image = new Image()
      image.src = source
      decodedStills.set(source, image.decode().catch(() => decodedStills.delete(source)))
    }
    return decodedStills.get(source)
  }))
}
const removeSceneGuard = router.beforeResolve(async (to, from) => {
  if (!motionEnabled.value || to.name === from.name || findSpaceIndex(from.name) < 0 || findSpaceIndex(to.name) < 0) return
  let timeout
  await Promise.race([warmScene(to.name), new Promise(resolve => { timeout = setTimeout(resolve, 220) })])
  clearTimeout(timeout)
})
onScopeDispose(removeSceneGuard)

watch(motionEnabled, enabled => {
  if (!enabled) enteringScene.value = null
})
watch(() => route.path, async () => {
  const path = route.path
  controlOpen.value = false
  aboutOpen.value = false
  ambient.value = false
  await nextTick()
  if (route.path === path && !journey.value) main.value?.focus({ preventScroll: true })
})
onMounted(() => {
  const m = config.metaData
  setMeta(m.title, m.description, m.keywords, m.icon)
  if (space.value && motionEnabled.value) warmScene(home.value ? 'archer' : 'home')
})
</script>
<style src="../styles/experience.css"></style>
