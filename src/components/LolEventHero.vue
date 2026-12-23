<template>
  <header class="lol-event-hero" :class="{ 'is-demacia': demacia, 'is-worlds': activeId === 'worlds-2026', 'is-blg-champion': isWorldsChampion, 'has-focus': !!$slots.focus }">
    <div class="lol-event-hero__backdrop" aria-hidden="true">
      <picture v-if="isWorldsChampion" class="lol-event-hero__art is-blg-champion-art">
        <source media="(max-width:767px)" srcset="/assets/worlds-2026/blg-championship-hero-mobile.webp 1104w, /assets/worlds-2026/blg-championship-hero.webp 1920w" sizes="100vw" />
        <img src="/assets/worlds-2026/blg-championship-hero-desktop.webp" alt="" decoding="async" fetchpriority="high" />
      </picture>
      <picture v-else class="lol-event-hero__art">
        <source media="(max-width:600px)" :srcset="'/assets/lol-series/lol-champions-portrait-v1-640.webp 640w, /assets/lol-series/lol-champions-portrait-v1-960.webp 960w'" sizes="100vw" />
        <source media="(max-width:1024px)" srcset="/assets/lol-series/lol-champions-compact-v1-640.webp 640w, /assets/lol-series/lol-champions-compact-v1-1280.webp 1280w" sizes="100vw" />
        <img src="/assets/lol-series/lol-champions-hero-v2-1920.webp" alt="" decoding="async" fetchpriority="high" />
      </picture>
      <span class="lol-event-hero__wash"></span>
      <canvas v-if="isWorldsChampion" ref="confettiCanvas" class="lol-event-hero__confetti" />
    </div>
    <div class="lol-event-hero__topbar">
      <LolSeriesNavigation :active-id="activeId" :locale="locale" />
      <div class="lol-event-hero__tools">
        <span v-if="isWorldsChampion" class="lol-event-hero__champion-pill"><img class="lol-event-hero__blg-pill-logo" src="/assets/worlds-2026/blg-logo.png" alt="BLG" width="18" height="18" decoding="async" /> 🏆 {{ championCopy.pill }}</span>
        <button v-if="isWorldsChampion" type="button" class="lol-event-hero__confetti-btn" :aria-pressed="confettiEnabled" @click="triggerCelebrationSalute">🎉 {{ championCopy.salute }}</button>
        <span v-if="statusLabel" class="lol-event-hero__status" :class="'is-' + status">{{ isWorldsChampion ? championCopy.completedStatus : statusLabel }}</span>
        <slot name="tools" />
      </div>
    </div>
    <div class="lol-event-hero__body">
      <div class="lol-event-hero__identity">
        <div class="lol-event-hero__identity-art" aria-hidden="true">
          <img v-if="logo && !logoFailed" class="lol-event-hero__watermark" :src="logo" alt="" width="200" height="200" decoding="async" @error="logoFailed = true" />
          <span v-else class="lol-event-hero__edition">{{ edition }}</span>
        </div>
        <p v-if="eyebrow" class="lol-event-hero__eyebrow">{{ eyebrow }}</p>
        <h1>{{ title }}</h1>
        <ul class="lol-event-hero__meta"><li v-for="item in meta.filter(Boolean)" :key="item">{{ item }}</li></ul>
        <p v-if="description" class="lol-event-hero__description">{{ description }}</p>
      </div>
      <div v-if="$slots.focus" class="lol-event-hero__focus"><slot name="focus" /></div>
    </div>
    <nav v-if="links.length || $slots.watch" class="lol-event-hero__services" :aria-label="servicesLabel">
      <template v-for="link in links" :key="link.url">
        <div v-if="link.children?.length" class="lol-event-hero__source-group" @mouseenter="hoveredSource = link.url" @mouseleave="hoveredSource = ''" @keydown.esc.stop="pinnedSource = ''; hoveredSource = ''">
          <button type="button" class="lol-event-hero__source-trigger" :aria-expanded="sourceMenuOpen(link.url)" @click="pinnedSource = pinnedSource === link.url ? '' : link.url"><img v-if="link.logo || eventResourceLogo(link.url)" :src="link.logo || eventResourceLogo(link.url)" alt="" width="16" height="16" /><span>{{ link.label }}</span><DisclosureChevron :expanded="sourceMenuOpen(link.url)" /></button>
          <div v-show="sourceMenuOpen(link.url)" class="lol-event-hero__source-menu">
            <a v-for="child in link.children" :key="child.url" :href="child.url" target="_blank" rel="nofollow noopener noreferrer">{{ child.label }}<span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <a v-else :href="link.url" target="_blank" rel="nofollow noopener noreferrer"><img v-if="link.logo || eventResourceLogo(link.url)" :src="link.logo || eventResourceLogo(link.url)" alt="" width="16" height="16" />{{ link.label }}<span aria-hidden="true">↗</span></a>
      </template>
      <slot name="watch" />
    </nav>
  </header>
</template>
<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from "vue";
import DisclosureChevron from "./ui/DisclosureChevron.vue";
import LolSeriesNavigation from "./LolSeriesNavigation.vue";
import { eventResourceLogo } from "@/utils/eventResourceLinks";
const props = defineProps({
  activeId:{type:String,required:true}, locale:{type:String,default:"zh-CN"},
  title:{type:String,required:true}, eyebrow:{type:String,default:""},
  status:{type:String,default:"upcoming"}, statusLabel:{type:String,default:""},
  logo:{type:String,default:""}, edition:{type:String,default:""}, demacia:Boolean,
  meta:{type:Array,default:()=>[]}, description:{type:String,default:""},
  links:{type:Array,default:()=>[]}, servicesLabel:{type:String,required:true},
});
const isWorldsChampion = computed(() => props.activeId === "worlds-2026");
const CHAMPION_MESSAGES = {
  "zh-CN": {
    pill: "BLG S16 全球总冠军",
    salute: "夺冠礼花",
    completedStatus: "圆满落幕 · BLG 夺冠",
  },
  "zh-TW": {
    pill: "BLG S16 全球總冠軍",
    salute: "奪冠禮花",
    completedStatus: "圓滿落幕 · BLG 奪冠",
  },
  en: {
    pill: "BLG · Worlds 2026 Champions",
    salute: "Confetti",
    completedStatus: "Completed · BLG Champions",
  },
  ja: {
    pill: "BLG · S16 世界王者",
    salute: "祝賀花火",
    completedStatus: "閉幕 · BLG 優勝",
  },
  ko: {
    pill: "BLG · 월즈 2026 챔피언",
    salute: "축하 폭죽",
    completedStatus: "종료 · BLG 우승",
  },
};
const championCopy = computed(() => CHAMPION_MESSAGES[props.locale] || CHAMPION_MESSAGES.en);
const logoFailed = ref(false);
const hoveredSource = ref("");
const pinnedSource = ref("");
const sourceMenuOpen = (url) => hoveredSource.value === url || pinnedSource.value === url;
const closeOnOutside = (event) => {
  if (!event.target.closest?.(".lol-event-hero__source-group")) { pinnedSource.value = ""; hoveredSource.value = ""; }
};

const confettiCanvas = ref(null);
const confettiEnabled = ref(true);
let confettiFrame = 0;
let particles = [];
const CONFETTI_COLORS = ["#FA7299", "#34D0F4", "#F5CD79", "#FFFFFF", "#7CE7FF", "#FF9BB8"];

const spawnSaluteParticles = (width, height, burst = false) => {
  const count = burst ? 72 : 36;
  const next = [];
  for (let i = 0; i < count; i += 1) {
    const fromLeft = i % 2 === 0;
    const speed = burst ? 5 + Math.random() * 6 : 1.2 + Math.random() * 2.2;
    const angle = fromLeft
      ? (-Math.PI / 3.4) + (Math.random() - 0.5) * 0.48
      : (-Math.PI + Math.PI / 3.4) + (Math.random() - 0.5) * 0.48;
    next.push({
      x: burst ? (fromLeft ? width * 0.04 : width * 0.96) : Math.random() * width,
      y: burst ? height * (0.68 + Math.random() * 0.2) : Math.random() * height * 0.5,
      vx: burst ? Math.cos(angle) * speed : (Math.random() - 0.5) * 0.9,
      vy: burst ? Math.sin(angle) * speed : 0.65 + Math.random() * 1.15,
      w: 5 + Math.random() * 5,
      h: 3 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.14,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      alpha: 0.72 + Math.random() * 0.26,
      burst,
    });
  }
  return next;
};

const stopConfetti = () => {
  if (confettiFrame) {
    cancelAnimationFrame(confettiFrame);
    confettiFrame = 0;
  }
};

const runConfettiLoop = (initialBurst = false) => {
  stopConfetti();
  if (typeof window === "undefined" || !isWorldsChampion.value || !confettiEnabled.value) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
  const canvas = confettiCanvas.value;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(320, Math.floor(rect.width || 1200));
  const height = Math.max(220, Math.floor(rect.height || 360));
  canvas.width = width;
  canvas.height = height;
  particles = [
    ...spawnSaluteParticles(width, height, false),
    ...(initialBurst ? spawnSaluteParticles(width, height, true) : []),
  ];

  const tick = () => {
    ctx.clearRect(0, 0, width, height);
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      if (p.burst) {
        p.vy += 0.14;
        p.vx *= 0.988;
        p.alpha *= 0.988;
      } else {
        p.x += Math.sin(p.y * 0.025) * 0.35;
      }
      if (p.y > height + 16 || p.x < -24 || p.x > width + 24 || p.alpha < 0.08) {
        if (p.burst) {
          particles.splice(i, 1);
          continue;
        }
        p.y = -10;
        p.x = Math.random() * width;
      }
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    confettiFrame = requestAnimationFrame(tick);
  };
  confettiFrame = requestAnimationFrame(tick);
};

const triggerCelebrationSalute = () => {
  confettiEnabled.value = true;
  runConfettiLoop(true);
};

onMounted(() => {
  document.addEventListener("pointerdown", closeOnOutside);
  if (isWorldsChampion.value) runConfettiLoop(true);
});
onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", closeOnOutside);
  stopConfetti();
});
watch(() => props.logo, () => { logoFailed.value = false; });
watch(isWorldsChampion, (active) => {
  if (active) runConfettiLoop(true);
  else stopConfetti();
});
</script>
<style scoped>
.lol-event-hero {
  --hero-ink:#010a13; --hero-text:#f2ffff; --hero-muted:#c5d8e0; --hero-accent:#0ac8b9;
  --hero-border:#517c894d; --hero-pad:24px; --hero-gap:24px; --hero-radius:12px;
  --hero-watermark-opacity:.065; --hero-focus-size:310px;
  position:relative; isolation:isolate; overflow:visible; border:1px solid var(--hero-border);
  border-top:3px solid var(--hero-accent); border-radius:var(--hero-radius);
  background:var(--hero-ink); color:var(--hero-text); color-scheme:dark;
  padding:16px var(--hero-pad) 0; min-width:0; box-sizing:border-box;
}
.lol-event-hero.is-demacia { --hero-accent:#29329e; --hero-border:#6370b366; }
.lol-event-hero.is-worlds { z-index:4; }
.lol-event-hero.is-blg-champion {
  --hero-accent:#fa7299;
  --hero-border:#79b8ff59;
  --blg-pink:#fa7299;
  --blg-cyan:#34d0f4;
  --blg-gold:#f5cd79;
  --blg-hero-underlay:
    radial-gradient(62% 85% at 52% 96%, rgba(186, 194, 230, 0.42) 0%, rgba(84, 110, 240, 0) 72%),
    linear-gradient(180deg, #0933fd 0%, #2445f2 46%, #3451ee 74%, #546ef0 100%),
    linear-gradient(90deg, #304eeb 0%, #1c3ff7 50%, #3753ee 100%);
  border-top:3px solid var(--blg-pink);
  background:#12257a;
}
.lol-event-hero__backdrop { position:absolute; inset:0; z-index:0; pointer-events:none; overflow:hidden; border-radius:inherit; }
.lol-event-hero.is-blg-champion .lol-event-hero__backdrop { background:var(--blg-hero-underlay); }
.lol-event-hero__art,.lol-event-hero__wash { position:absolute; inset:0; }
.lol-event-hero__art img { display:block; width:100%; height:100%; object-fit:cover; object-position:center; opacity:.78; }
.lol-event-hero.is-blg-champion .lol-event-hero__art.is-blg-champion-art img {
  object-fit:contain;
  object-position:right center;
  opacity:.95;
  -webkit-mask-image:
    linear-gradient(to right, transparent 0%, #000 3.5%, #000 96.5%, transparent 100%),
    linear-gradient(to bottom, transparent 0%, #000 3%, #000 97%, transparent 100%);
  -webkit-mask-composite:source-in;
  mask-image:
    linear-gradient(to right, transparent 0%, #000 3.5%, #000 96.5%, transparent 100%),
    linear-gradient(to bottom, transparent 0%, #000 3%, #000 97%, transparent 100%);
  mask-composite:intersect;
}
.lol-event-hero__wash { background:linear-gradient(90deg,#010a13f7 0%,#010a13d9 36%,#010a1380 68%,#010a1399 100%); }
.lol-event-hero.is-blg-champion .lol-event-hero__wash {
  background:
    linear-gradient(90deg, rgba(4, 12, 42, 0.90) 0%, rgba(7, 20, 68, 0.74) 36%, rgba(18, 44, 148, 0.26) 66%, rgba(16, 38, 128, 0.34) 100%),
    linear-gradient(180deg, rgba(4, 11, 36, 0.42) 0%, rgba(8, 22, 78, 0.08) 48%, rgba(4, 11, 36, 0.68) 100%);
}
.lol-event-hero__confetti { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2; }
.lol-event-hero__champion-pill {
  display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:999px;
  background:linear-gradient(135deg, rgba(250, 114, 153, 0.26), rgba(52, 208, 244, 0.24));
  border:1px solid rgba(245, 205, 121, 0.65); color:#fff6db; font-size:11px; font-weight:750; white-space:nowrap;
}
.lol-event-hero__confetti-btn {
  display:inline-flex; align-items:center; gap:4px; height:26px; padding:0 10px; border-radius:999px;
  border:1px solid rgba(250, 114, 153, 0.6); background:rgba(10, 24, 58, 0.72); color:#ffeef4;
  font:650 11px/1 inherit; cursor:pointer; white-space:nowrap;
}
.lol-event-hero__confetti-btn:hover { border-color:var(--blg-gold); background:rgba(250, 114, 153, 0.28); }
.lol-event-hero__blg-pill-logo { object-fit:contain; display:block; }
 .lol-event-hero__identity-art { position:absolute; inset:-24px 0; overflow:visible; pointer-events:none; z-index:-1; }
.lol-event-hero__watermark { position:absolute; left:4%; top:50%; transform:translateY(-50%); width:clamp(350px,36vw,480px); height:clamp(350px,36vw,480px); max-height:none; object-fit:contain; opacity:var(--hero-watermark-opacity); }
.lol-event-hero__edition { position:absolute; left:6%; top:50%; transform:translateY(-50%); font:900 clamp(180px,28vw,320px)/1 Impact,sans-serif; opacity:var(--hero-watermark-opacity); }
.lol-event-hero__topbar { position:relative; z-index:3; display:flex; align-items:center; justify-content:space-between; gap:12px; min-width:0; padding-bottom:12px; border-bottom:1px solid var(--hero-border); }
.lol-event-hero__tools { display:flex; align-items:center; gap:10px; flex:none; }
.lol-event-hero__status { color:var(--hero-muted); font-size:12px; white-space:nowrap; }
.lol-event-hero__status.is-active { color:var(--hero-text); }
.lol-event-hero__body { position:relative; z-index:1; display:grid; grid-template-columns:minmax(0,1fr); align-items:center; gap:var(--hero-gap); min-height:210px; padding:24px 0; box-sizing:border-box; }
.has-focus .lol-event-hero__body { grid-template-columns:minmax(0,1fr) var(--hero-focus-size); }
.lol-event-hero__identity { min-width:0; position:relative; isolation:isolate; }
.lol-event-hero__eyebrow { font-size:11px; line-height:1.5; letter-spacing:.1em; color:var(--hero-muted); margin:0 0 10px; overflow-wrap:anywhere; }
.lol-event-hero h1 { margin:0; color:var(--hero-text); font-size:clamp(24px,2.5vw,36px); line-height:1.3; font-weight:750; overflow-wrap:anywhere; }
.lol-event-hero__meta { display:flex; flex-wrap:wrap; align-items:center; gap:6px 18px; margin:14px 0 0; padding:0; list-style:none; color:var(--hero-muted); font-size:13px; line-height:1.6; }
.lol-event-hero__description { max-width:720px; margin:12px 0 0; font-size:13px; line-height:1.7; color:var(--hero-muted); }
.lol-event-hero__focus { min-width:0; padding-left:24px; border-left:1px solid var(--hero-border); }
.lol-event-hero__services { position:relative; z-index:1; display:flex; align-items:center; flex-wrap:wrap; gap:0 20px; padding:10px 0; border-top:1px solid var(--hero-border); font-size:12px; color:var(--hero-text); }
.lol-event-hero__services>a { display:inline-flex; align-items:center; gap:5px; min-height:32px; color:inherit; text-decoration:none; border-radius:4px; }
.lol-event-hero.is-worlds .lol-event-hero__services { gap:8px; padding:12px 0; }
.lol-event-hero.is-worlds .lol-event-hero__services>a { min-height:38px; padding:0 10px; border:1px solid var(--hero-border); border-radius:8px; background:#0a1825a6; font-size:12px; font-weight:650; }
.lol-event-hero.is-worlds .lol-event-hero__services>a:hover { border-color:#bda064; background:#36434b; text-decoration:none; }
.lol-event-hero__services img { display:block; object-fit:contain; }
.lol-event-hero__services>a:hover { text-decoration:underline; text-underline-offset:3px; }
.lol-event-hero__services>a:focus-visible { outline:2px solid var(--hero-accent); outline-offset:3px; }
.lol-event-hero__source-group { position:relative; flex:none; z-index:20; }
.lol-event-hero__source-group>.lol-event-hero__source-trigger { font-family:inherit; display:inline-flex; align-items:center; gap:6px; min-height:38px; padding:0 10px; border:1px solid var(--hero-border); border-radius:8px; background:#0a1825a6; color:var(--hero-text); font-size:12px; font-weight:650; cursor:pointer; list-style:none; }

.lol-event-hero__source-group>.lol-event-hero__source-trigger:hover,.lol-event-hero__source-trigger[aria-expanded="true"] { border-color:#bda064; background:#36434b; }
.lol-event-hero__source-trigger:focus-visible,.lol-event-hero__source-menu a:focus-visible { outline:2px solid var(--hero-accent); outline-offset:3px; }
.lol-event-hero__source-menu { display:grid; position:absolute; top:100%; left:0; z-index:30; width:max-content; min-width:212px; max-width:min(320px,90vw); padding:7px; border:1px solid #52616d; border-radius:10px; background:#101b28; }
.lol-event-hero__source-menu { gap:3px; }
.lol-event-hero__source-menu a { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:9px 10px; border-radius:6px; color:#eaf3f5; text-decoration:none; font-size:12px; }
.lol-event-hero__source-menu a:hover { background:#52616d55; }

@media(max-width:1024px) { .lol-event-hero__art img { object-position:70% center; }.lol-event-hero { --hero-focus-size:270px; } }
@media(max-width:820px) {
 .lol-event-hero { --hero-pad:18px; --hero-gap:18px; --hero-watermark-opacity:.055; }
 .lol-event-hero__topbar { align-items:flex-start; flex-wrap:wrap; }.lol-event-hero__tools { margin-left:auto; }
 .has-focus .lol-event-hero__body { grid-template-columns:minmax(0,1fr); }
 .lol-event-hero__body { min-height:0; padding:20px 0; }
 .lol-event-hero__focus { padding:14px 0 0; border-left:0; border-top:1px solid var(--hero-border); }
 .lol-event-hero__watermark { width:clamp(280px,40vw,390px); height:clamp(280px,40vw,390px); }
}
@media(max-width:767px) {
 .lol-event-hero.is-blg-champion .lol-event-hero__art.is-blg-champion-art {
   top:48px; bottom:auto; height:320px;
 }
 .lol-event-hero.is-blg-champion .lol-event-hero__art.is-blg-champion-art img {
   object-fit:cover;
   object-position:50% 18%;
   opacity:.92;
   -webkit-mask-image:none;
   mask-image:none;
 }
 .lol-event-hero.is-blg-champion .lol-event-hero__wash {
   background:linear-gradient(180deg, rgba(6, 17, 62, 0.88) 0%, rgba(13, 35, 118, 0.26) 36%, rgba(8, 22, 74, 0.86) 72%, rgba(4, 12, 40, 0.97) 100%);
 }
}
@media(max-width:600px) {
 .lol-event-hero { --hero-pad:16px; }
 .lol-event-hero:not(.is-blg-champion) .lol-event-hero__art { top:100px; bottom:auto; height:450px; }
 .lol-event-hero:not(.is-blg-champion) .lol-event-hero__art img { object-position:center 58%; opacity:.9; }
 .lol-event-hero:not(.is-blg-champion) .lol-event-hero__wash { background:linear-gradient(180deg,#010a13 0%,#010a13ed 18%,#010a13b8 38%,#010a131f 62%,#010a13a6 78%,#010a13 95%); }
 .lol-event-hero:not(.is-blg-champion) .lol-event-hero__identity { padding-bottom:136px; }
 .lol-event-hero:not(.is-blg-champion) .lol-event-hero__identity-art { inset:-20px 0 136px; }
 .lol-event-hero.is-blg-champion .lol-event-hero__identity { padding-top:156px; padding-bottom:8px; }
 .lol-event-hero__focus { position:relative; background:#010a13bd; }
 .lol-event-hero.is-blg-champion .lol-event-hero__focus { background:rgba(6, 16, 52, 0.72); border-radius:10px; padding:12px; }
 .lol-event-hero__services { background:#010a13e8; }
 .lol-event-hero__eyebrow { font-size:10px; letter-spacing:.07em; }
 .lol-event-hero__meta { gap:4px 12px; font-size:12px; }.lol-event-hero__status { font-size:11px; }
 .lol-event-hero__services { gap:0 14px; }.lol-event-hero__services>a { min-height:44px; }
}
</style>
