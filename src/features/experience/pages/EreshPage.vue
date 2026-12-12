<template>
  <div class="eresh-page" :data-form="activeForm.id">
    <div class="eresh-spread">
      <section class="eresh-gallery" aria-label="艾蕾灵基闪卡" @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
        <div
          class="eresh-stage"
          :class="{ 'is-dragging': dragOffset !== 0 }"
          :style="{ '--eresh-rotation': `${turn * 90 + dragOffset}deg` }"
          @pointerdown="beginDrag"
          @pointermove="dragCards"
          @pointerup="endDrag"
          @pointercancel="cancelDrag"
          @lostpointercapture="cancelDrag"
        >
          <div class="eresh-display" aria-hidden="true">
            <i></i><i></i><i></i>
          </div>
          <button
            v-for="(form, index) in ereshForms"
            :key="form.id"
            type="button"
            tabindex="-1"
            class="eresh-card"
            :class="{ 'is-current': index === activeIndex }"
            :data-form="form.id"
            :style="{ '--slot': index }"
            :aria-label="cardNames[index]"
            :aria-hidden="index === (activeIndex + 2) % ereshForms.length || undefined"
            @click="select(index)"
            @pointermove="tiltFoil"
            @pointerleave="resetFoil"
          >
            <span class="eresh-card-frame" aria-hidden="true">
              <span class="eresh-card-art">
                <svg viewBox="0 0 200 304" preserveAspectRatio="xMidYMid slice" fill="none" class="eresh-engraving">
                  <g v-if="index === 0" stroke="currentColor">
                    <circle cx="100" cy="116" r="53" opacity=".52" />
                    <circle cx="100" cy="116" r="58" opacity=".24" stroke-dasharray="1 3" />
                    <path d="M12 272V156Q14 127 40 107Q62 133 65 156V272 M135 272V156Q138 132 160 107Q186 128 188 156V272 M52 272V142Q57 98 100 67Q143 98 148 142V272" opacity=".32" />
                    <path d="M4 281H196M20 275H180M38 268H162M53 261H147M66 254H134M77 247H123M90 240H110" opacity=".42" />
                    <path d="M100 60L109 98L100 138L91 98Z" fill="currentColor" opacity=".86" />
                    <path d="M100 87L121 99L100 111L79 99Z M100 115V204M90 194L100 214L110 194" />
                    <path d="M100 171L106 183L100 193L94 183Z" fill="currentColor" opacity=".7" />
                  </g>
                  <g v-else-if="index === 1" stroke="currentColor">
                    <circle cx="100" cy="119" r="35" opacity=".7" />
                    <path d="M0 135Q42 98 93 135T200 135M0 149Q49 113 97 149T200 149M0 165Q48 127 99 165T200 165M0 184Q52 142 108 184T200 184M0 210Q54 166 112 210T200 210M0 242Q51 184 116 242T200 242M0 273Q49 206 118 273T200 273" opacity=".6" />
                    <path d="M100 69L104 82L117 86L104 90L100 103L96 90L83 86L96 82Z" fill="currentColor" />
                  </g>
                  <g v-else-if="index === 2" stroke="currentColor">
                    <circle cx="100" cy="142" r="54" opacity=".54" />
                    <circle cx="100" cy="142" r="68" opacity=".34" />
                    <ellipse cx="100" cy="142" rx="88" ry="27" transform="rotate(-38 100 142)" opacity=".9" />
                    <ellipse cx="100" cy="142" rx="86" ry="22" transform="rotate(38 100 142)" opacity=".42" />
                    <path d="M100 103L107 133L130 142L107 150L100 181L93 150L70 142L93 133Z" fill="currentColor" opacity=".8" />
                    <path d="M25 208l12-12m115-98l19-19m-28 154l11-11m-122-129l9-9" opacity=".62" />
                  </g>
                  <g v-else stroke="currentColor">
                    <circle cx="100" cy="133" r="46" fill="#241a33" />
                    <path d="M145 124A46 46 0 1 1 53 135A46 46 0 0 0 145 124Z" fill="currentColor" opacity=".77" />
                    <circle cx="100" cy="133" r="58" opacity=".35" />
                    <path d="M100 60V76M100 190V206M27 133H43M157 133H173M49 81L61 93M139 173L151 185M49 185L61 173M139 93L151 81" opacity=".52" />
                    <path d="M0 250L57 210L100 251L143 210L200 250M0 264L57 234L100 267L143 234L200 264M0 280L57 255L100 283L143 255L200 280" opacity=".46" />
                  </g>
                  <path stroke="currentColor" opacity=".65" d="M37 58v6m-3-3h6m119-7v8m-4-4h8M33 195v6m-3-3h6m127 25v8m-4-4h8M62 77v4m-2-2h4m67 112v6m-3-3h6" />
                </svg>
              </span>
              <span class="eresh-card-stars">✦ ✦ ✦ ✦ ✦</span>
              <span class="eresh-card-seal"><i></i></span>
              <span class="eresh-card-foil"></span>
            </span>
          </button>
        </div>
        <div class="eresh-gallery-controls">
          <button type="button" class="eresh-arrow is-previous" aria-label="上一张灵基卡" @click="move(-1)"><span></span></button>
          <div class="eresh-card-caption">
            <p aria-live="polite">{{ cardNames[activeIndex] }}</p>
            <div class="eresh-choices" aria-label="选择灵基">
              <button
                v-for="(name, index) in cardNames"
                :key="name"
                type="button"
                :aria-label="name"
                :aria-pressed="index === activeIndex"
                @click="select(index)"
              ><span></span></button>
            </div>
          </div>
          <button type="button" class="eresh-arrow" aria-label="下一张灵基卡" @click="move(1)"><span></span></button>
        </div>
        <p class="eresh-gesture" aria-hidden="true">左右拖动卡片</p>
      </section>

      <div class="eresh-copy">
        <section aria-labelledby="eresh-about">
          <h1 id="eresh-about" class="eresh-title">
            <span>关于我</span><em lang="en">Rinna</em>
          </h1>
          <p>你好，我是 Rinna。<br>喜欢把走过的风景和喜欢的日常，慢慢收藏起来。</p>
        </section>
        <section class="eresh-site" aria-labelledby="eresh-site">
          <h2 id="eresh-site">关于本站</h2>
          <p>这里收着我的游记和日常。<br>远坂家是入口，艾蕾替我守着这间收藏室。</p>
        </section>
      </div>
    </div>
    <EreshPeek :motion-enabled="motionEnabled" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import EreshPeek from '../components/EreshPeek.vue'
import { ereshForms } from '../domain/scenes.js'
import { useExperience } from '../composables/useExperience.js'

const { ereshForm, motionEnabled } = useExperience()
const cardNames = ['艾蕾 · 最终灵基', '水着艾蕾 · 一阶段', '水着艾蕾 · 二阶段', '水着艾蕾 · 三阶段']
const activeIndex = computed(() => Math.max(0, ereshForms.findIndex(form => form.id === ereshForm.value)))
const activeForm = computed(() => ereshForms[activeIndex.value])
const turn = ref(activeIndex.value)
const dragOffset = ref(0)
let drag = null

function move(direction) {
  turn.value += direction
  const count = ereshForms.length
  ereshForm.value = ereshForms[((turn.value % count) + count) % count].id
}

function select(index) {
  const difference = index - activeIndex.value
  const count = ereshForms.length
  const shortest = Math.abs(difference) > count / 2 ? difference - Math.sign(difference) * count : difference
  move(shortest)
}

function beginDrag(event) {
  if (!event.isPrimary || event.button !== 0) return
  drag = { id: event.pointerId, x: event.clientX, captured: false }
}

function dragCards(event) {
  if (!drag || event.pointerId !== drag.id) return
  const distance = drag.x - event.clientX
  if (!drag.captured && Math.abs(distance) < 9) return
  if (!drag.captured) {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.captured = true
  }
  if (motionEnabled.value) dragOffset.value = Math.max(-105, Math.min(105, distance * 0.44))
}

function endDrag(event) {
  if (!drag || event.pointerId !== drag.id) return
  const distance = drag.x - event.clientX
  if (drag.captured && Math.abs(distance) >= 34) move(Math.sign(distance))
  cancelDrag(event)
}

function cancelDrag(event) {
  if (!drag || event.pointerId !== drag.id) return
  drag = null
  dragOffset.value = 0
}

function tiltFoil(event) {
  if (!motionEnabled.value || drag?.captured || event.pointerType !== 'mouse') return
  const { left, width } = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--foil-position', `${(event.clientX - left) * 100 / width}%`)
}

function resetFoil(event) {
  event.currentTarget.style.removeProperty('--foil-position')
}
</script>

<style src="../styles/eresh.css"></style>
