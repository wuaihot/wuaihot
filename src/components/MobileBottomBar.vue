<template>
  <nav class="mobile-bottom-bar" :aria-label="navLabel">
    <router-link
      v-for="tab in tabs"
      :key="tab.id"
      :to="tab.to"
      class="mobile-tab"
      :class="{ 'is-active': tab.active }"
      :aria-current="tab.active ? 'page' : undefined"
    >
      <svg v-if="tab.icon === 'home'" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5Z" />
      </svg>
      <svg v-else-if="tab.icon === 'ai'" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1" />
        <circle cx="12" cy="12" r="3.5" />
      </svg>
      <svg v-else-if="tab.icon === 'finance'" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 19h16M5 15l4.5-4.5 3.5 3L19 7" />
        <path d="M15 7h4v4" />
      </svg>
      <svg v-else-if="tab.icon === 'dev'" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m8 8-4 4 4 4m8-8 4 4-4 4m-5.5 2 3-12" />
      </svg>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 10.5v5.5m0-8.2h.01" />
      </svg>
      <span>{{ tab.label }}</span>
    </router-link>
  </nav>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { buildFixedLocalePath, buildHomePath, getLocaleFromRoute, normalizeLocale } from "@/utils/locale";

const route = useRoute();
const locale = computed(() => normalizeLocale(getLocaleFromRoute(route)));

const COPY = {
  "zh-CN": { nav: "移动端底部导航", home: "首页", ai: "AI 聚合", finance: "财经", dev: "开发", about: "关于" },
  "zh-TW": { nav: "行動端底部導覽", home: "首頁", ai: "AI 聚合", finance: "財經", dev: "開發", about: "關於" },
  en: { nav: "Mobile navigation", home: "Home", ai: "AI Hub", finance: "Markets", dev: "Dev", about: "About" },
  ja: { nav: "モバイルナビ", home: "ホーム", ai: "AI", finance: "金融", dev: "開発", about: "概要" },
  ko: { nav: "모바일 내비게이션", home: "홈", ai: "AI", finance: "금융", dev: "개발", about: "소개" },
};
const labels = computed(() => COPY[locale.value] || COPY["zh-CN"]);
const navLabel = computed(() => labels.value.nav);

const tabs = computed(() => {
  const loc = locale.value;
  const name = String(route.name || "");
  const path = route.path || "/";
  return [
    {
      id: "home",
      icon: "home",
      label: labels.value.home,
      to: buildHomePath(loc),
      active: ["home", "home-locale"].includes(name),
    },
    {
      id: "ai",
      icon: "ai",
      label: labels.value.ai,
      to: buildFixedLocalePath(loc, "/topic/ai"),
      active: name.startsWith("ai-topic") || name.startsWith("ai-quota-radar") || path.includes("/category/ai"),
    },
    {
      id: "finance",
      icon: "finance",
      label: labels.value.finance,
      to: buildFixedLocalePath(loc, "/topic/finance-pulse"),
      active: name.startsWith("finance-pulse") || path.includes("/category/finance"),
    },
    {
      id: "dev",
      icon: "dev",
      label: labels.value.dev,
      to: buildFixedLocalePath(loc, "/topic/dev-radar"),
      active: name.startsWith("dev-radar") || name.startsWith("security-radar") || path.includes("/category/tech"),
    },
    {
      id: "about",
      icon: "about",
      label: labels.value.about,
      to: buildFixedLocalePath(loc, "/about"),
      active: name.startsWith("about"),
    },
  ];
});
</script>

<style scoped>
.mobile-bottom-bar {
  display: none;
}
@media (max-width: 768px) {
  .mobile-bottom-bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 2300;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    align-items: center;
    padding: 4px 6px calc(4px + env(safe-area-inset-bottom, 0px));
    background: var(--n-color, #ffffff);
    border-top: 1px solid var(--n-border-color, rgba(128, 128, 128, 0.18));
    box-shadow: none;
  }
  .mobile-tab {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-height: 48px;
    padding: 4px 2px;
    border-radius: 8px;
    color: var(--n-text-color-3, #6b7280);
    text-decoration: none;
    font-size: 11px;
    font-weight: 500;
    line-height: 1.15;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: color 0.14s ease, background-color 0.14s ease;
  }
  .mobile-tab svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .mobile-tab.is-active {
    color: var(--n-primary-color, #ea444d);
    font-weight: 700;
  }
  .mobile-tab:active {
    background: var(--n-hover-color, rgba(128, 128, 128, 0.08));
  }
}
</style>
