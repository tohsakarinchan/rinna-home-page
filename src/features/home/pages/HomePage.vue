<template>
  <section class="home-hero" :aria-labelledby="ambient ? undefined : 'home-title'"
    :aria-label="ambient ? '远坂邸客厅' : undefined">
    <HomeRoom />
    <h1 v-show="!ambient" id="home-title" class="home-greeting">
      <span class="home-title-text">Welcome Rinna</span>
      <img :src="welcome" class="home-welcome" alt="" />
      <svg class="home-name" viewBox="66 41 428 150" aria-hidden="true">
        <g v-for="stroke in signatureStrokes" :key="stroke.start">
          <path :d="stroke.d" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
          <path :d="stroke.pressure" fill="currentColor" />
        </g>
        <circle cx="246" cy="111" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8" />
      </svg>
    </h1>
  </section>
</template>
<script setup>
import { useExperience } from '../../experience/composables/useExperience.js'
import { signatureStrokes } from '../../experience/domain/signature-art.js'
import welcome from '../assets/welcome.svg'
import HomeRoom from '../components/HomeRoom.vue'

const { ambient } = useExperience()
</script>

<style scoped>
.home-hero {
  position:relative;
  isolation:isolate;
  min-height:100vh;
  min-height:100dvh;
  overflow:hidden;
  color:#fff3df;
  background:#281b1e;
}
.home-greeting { position:absolute; top:35%; left:6.5%; margin:0; width:min(29vw,510px); }
.home-welcome { display:block; width:100%; height:auto; }
.home-name { display:block; margin-left:16%; width:91%; height:auto; }
.home-title-text { position:absolute; width:1px; height:1px; overflow:hidden; white-space:nowrap; clip-path:inset(50%); }
@media (max-aspect-ratio:1/1) {
  .home-greeting { top:18%; left:8%; width:min(57vw,390px); }
}
</style>
