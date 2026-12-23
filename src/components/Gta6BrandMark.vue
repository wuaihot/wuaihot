<template>
  <img
    v-if="assetSpec"
    :src="getPublicAssetUrl(assetSpec.src)"
    alt=""
    aria-hidden="true"
    class="g6-brand-img"
    :class="[`is-${brand}`, { 'is-mono': assetSpec.mono }]"
    :style="imgStyle"
    loading="lazy"
    @error="applySourceLogoFallbackOnce"
  />

  <!-- Cyberleek / Leak warning -->
  <svg
    v-else-if="brand === 'cyberleek'"
    class="g6-brand-mark"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <rect width="24" height="24" rx="6" fill="#be123c" />
    <path d="M12 5.2 18.2 8v4c0 3.7-2.6 6.4-6.2 7.4C8.4 18.4 5.8 15.7 5.8 12V8L12 5.2Z" stroke="#fff" stroke-width="1.5" />
    <path d="M12 9.2v3.8M12 15.6v.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round" />
  </svg>

  <!-- Rutor / Repack archive -->
  <svg
    v-else-if="brand === 'rutor'"
    class="g6-brand-mark"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <rect width="24" height="24" rx="6" fill="#d97706" />
    <path d="M6.5 8.5 12 5.5l5.5 3v7L12 18.5l-5.5-3v-7Z" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" />
    <path d="M6.5 8.5 12 11.5l5.5-3M12 11.5v7" stroke="#fff" stroke-width="1.4" />
  </svg>

  <!-- Launcher -->
  <svg
    v-else-if="brand === 'launcher'"
    class="g6-brand-mark"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <rect width="24" height="24" rx="6" fill="#7c3aed" />
    <rect x="4.5" y="5.5" width="15" height="13" rx="2.5" stroke="#fff" stroke-width="1.4" />
    <path d="m10 9.5 5 2.5-5 2.5v-5Z" fill="#fff" />
  </svg>

  <!-- PC / Monitor / Runtime -->
  <svg
    v-else-if="brand === 'pc'"
    class="g6-brand-mark"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <rect width="24" height="24" rx="6" fill="#0891b2" />
    <rect x="4.8" y="6" width="14.4" height="9.5" rx="1.8" stroke="#fff" stroke-width="1.5" />
    <path d="M9 18h6M12 15.5V18" stroke="#fff" stroke-width="1.5" stroke-linecap="round" />
  </svg>

  <!-- Tracker Leaderboard -->
  <svg
    v-else-if="brand === 'tracker'"
    class="g6-brand-mark"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <rect width="24" height="24" rx="6" fill="#2563eb" />
    <path d="M5.5 14.5 9.8 10l3.2 3 5.5-5.5" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M15 7.5h3.5V11" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
  </svg>

  <!-- Wiki / Guide / Maps -->
  <svg
    v-else
    class="g6-brand-mark"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <rect width="24" height="24" rx="6" fill="#0f766e" />
    <path d="M5.5 7.5 10 6l4 1.5L18.5 6v10.5L14 18l-4-1.5-4.5 1.5V7.5Z" stroke="#fff" stroke-width="1.4" stroke-linejoin="round" />
    <path d="M10 6v10.5M14 7.5V18" stroke="#fff" stroke-width="1.2" />
  </svg>
</template>

<script setup>
import { computed } from "vue";
import { getPublicAssetUrl } from "@/utils/publicAssets";
import { applySourceLogoFallbackOnce } from "@/utils/sourceLogos";

const OFFICIAL_BRAND_ASSETS = {
  gta6: { src: "/logo/game/gta6-logo.svg", mono: false, wide: 1.28 },
  rockstar: { src: "/logo/game/rockstar.svg", mono: false },
  playstation: { src: "/logo/game/playstation.svg", mono: true },
  xbox: { src: "/logo/game/xbox.svg", mono: false },
  github: { src: "/logo/github.png", mono: true },
  reddit: { src: "/logo/ai/reddit.png", mono: false },
  mapgenie: { src: "/logo/game/mapgenie.ico", mono: false },
  gtabase: { src: "/logo/game/gtabase.ico", mono: false },
  powerpyx: { src: "/logo/game/powerpyx.ico", mono: false },
  gamersky: { src: "/logo/game/gamersky.ico", mono: false },
  "3dmgame": { src: "/logo/game/3dmgame.ico", mono: false },
  gtapcport: { src: "/logo/game/gtapcport.svg", mono: false },
  portwatch: { src: "/logo/game/portwatch.svg", mono: false },
  leonidapc: { src: "/logo/game/leonidapc.svg", mono: false },
  gta6pcrace: { src: "/logo/game/gta6pcrace.svg", mono: false },
  fextralife: { src: "/logo/game/fextralife.png", mono: false },
  gta6map: { src: "/logo/game/gta6map.png", mono: false },
  shacknews: { src: "/logo/game/shacknews.png", mono: false },
  fandom: { src: "/logo/game/fandom.png", mono: false },
  gta6bible: { src: "/logo/game/gta6bible.png", mono: false },
  gtaforums: { src: "/logo/game/gtaforums.png", mono: false },
  rockstarintel: { src: "/logo/game/rockstarintel.webp", mono: false },
  pcgamingwiki: { src: "/logo/game/pcgamingwiki.png", mono: false },
  howlongtobeat: { src: "/logo/game/howlongtobeat.png", mono: false },
  psnprofiles: { src: "/logo/game/psnprofiles.png", mono: false },
  trueachievements: { src: "/logo/game/trueachievements.png", mono: false },
  digitalfoundry: { src: "/logo/game/digitalfoundry.jpg", mono: false },
  ali213: { src: "/logo/game/ali213.png", mono: false },
  a9vg: { src: "/logo/game/a9vg.ico", mono: false },
};

const props = defineProps({
  brand: { type: String, default: "gta6" },
  size: { type: Number, default: 20 },
});

const assetSpec = computed(() => OFFICIAL_BRAND_ASSETS[props.brand] || null);
const imgStyle = computed(() => {
  const s = Number(props.size) || 20;
  const w = assetSpec.value?.wide ? Math.round(s * assetSpec.value.wide) : s;
  return {
    width: `${w}px`,
    height: `${s}px`,
  };
});
</script>

<style scoped>
.g6-brand-mark,
.g6-brand-img {
  display: block;
  flex: 0 0 auto;
  object-fit: contain;
}

.g6-brand-img {
  border-radius: 4px;
}

.g6-brand-img.is-gta6 {
  border-radius: 0;
  filter: drop-shadow(0 3px 10px rgba(0, 0, 0, 0.16));
}

.g6-brand-img.is-mono {
  filter: var(--g6-mono-filter, none);
}

.g6-brand-mark {
  border-radius: 6px;
}
</style>
