<template>
  <span
    class="ai-reset-status-badge"
    :class="resolvedVendor ? `is-vendor-${resolvedVendor}` : 'is-generic'"
    :data-status="kind"
    role="img"
    :aria-label="fullResetText + ' · ' + statusText"
    :title="fullResetText + ' · ' + statusText"
  >
    <svg class="ai-reset-status-badge__orbit" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs>
        <linearGradient :id="`${uid}-ag-a`" x1="2" y1="3" x2="22" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#4285F4" />
          <stop offset="55%" stop-color="#EA4335" />
          <stop offset="100%" stop-color="#FBBC05" />
        </linearGradient>
        <linearGradient :id="`${uid}-ag-b`" x1="2" y1="13" x2="22" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FBBC05" />
          <stop offset="52%" stop-color="#34A853" />
          <stop offset="100%" stop-color="#4285F4" />
        </linearGradient>
        <linearGradient :id="`${uid}-oa`" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#10A37F" />
          <stop offset="50%" stop-color="#059669" />
          <stop offset="100%" stop-color="#34D399" />
        </linearGradient>
        <linearGradient :id="`${uid}-cl`" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#C86445" />
          <stop offset="50%" stop-color="#D97757" />
          <stop offset="100%" stop-color="#EA8C6D" />
        </linearGradient>
        <linearGradient :id="`${uid}-gr`" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style="stop-color: var(--ai-vendor-grok-stop-a, #09090b)" />
          <stop offset="55%" style="stop-color: var(--ai-vendor-grok-stop-b, #3f3f46)" />
          <stop offset="100%" style="stop-color: var(--ai-vendor-grok-stop-b, #71717a)" />
        </linearGradient>
      </defs>
      <path
        d="M21.4 10.6A9.6 9.6 0 0 0 5.1 5.3L3.6 6.8"
        :stroke="orbitTopStroke"
        stroke-width="1.65"
        stroke-linecap="round"
      />
      <path
        d="M3.1 4.2v3h3"
        :stroke="orbitTopStroke"
        stroke-width="1.65"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d="M2.6 13.4a9.6 9.6 0 0 0 16.3 5.3l1.5-1.5"
        :stroke="orbitBottomStroke"
        stroke-width="1.65"
        stroke-linecap="round"
      />
      <path
        d="M20.9 19.8v-3h-3"
        :stroke="orbitBottomStroke"
        stroke-width="1.65"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
    <span class="ai-reset-status-badge__core" aria-hidden="true">
      <AiVendorBrandMark v-if="resolvedVendor" :vendor="resolvedVendor" :size="10.5" />
      <svg v-else class="ai-reset-status-badge__spark" viewBox="0 0 16 16" fill="currentColor">
        <path d="M8 2.2L9.4 6.6L13.8 8L9.4 9.4L8 13.8L6.6 9.4L2.2 8L6.6 6.6Z" />
      </svg>
    </span>
    <span>{{ resetText }}</span>
  </span>
</template>

<script>
let resetBadgeCounter = 0;
</script>

<script setup>
import { computed } from 'vue';
import AiVendorBrandMark from '@/components/AiVendorBrandMark.vue';

const props = defineProps({
  status: { type: String, default: 'declared' },
  vendor: { type: String, default: '' },
  locale: { type: String, default: 'zh-CN' },
});

const uid = `rb-${++resetBadgeCounter}`;

const kind = computed(() =>
  ['confirmed', 'success', 'expected', 'declared', 'preview', 'observed'].includes(props.status)
    ? props.status
    : 'declared',
);
const resolvedVendor = computed(() => {
  const raw = String(props.vendor || '').trim().toLowerCase();
  return ['openai', 'antigravity', 'claude', 'grok'].includes(raw) ? raw : '';
});
const orbitTopStroke = computed(() => {
  if (resolvedVendor.value === 'antigravity') return `url(#${uid}-ag-a)`;
  if (resolvedVendor.value === 'openai') return `url(#${uid}-oa)`;
  if (resolvedVendor.value === 'claude') return `url(#${uid}-cl)`;
  if (resolvedVendor.value === 'grok') return `url(#${uid}-gr)`;
  return 'currentColor';
});
const orbitBottomStroke = computed(() => {
  if (resolvedVendor.value === 'antigravity') return `url(#${uid}-ag-b)`;
  if (resolvedVendor.value === 'openai') return `url(#${uid}-oa)`;
  if (resolvedVendor.value === 'claude') return `url(#${uid}-cl)`;
  if (resolvedVendor.value === 'grok') return `url(#${uid}-gr)`;
  return 'currentColor';
});
const rawLocale = computed(() => String(props.locale || 'zh-CN').toLowerCase());
const zh = computed(() => rawLocale.value.startsWith('zh'));
const tw = computed(() => rawLocale.value === 'zh-tw');
const ja = computed(() => rawLocale.value.startsWith('ja'));
const ko = computed(() => rawLocale.value.startsWith('ko'));
const resetText=computed(()=>ja.value?'リセット':ko.value?'초기화':tw.value?'重置':zh.value?'重置':'Reset');
const fullResetText=computed(()=>ja.value?'クォータリセット':ko.value?'할당량 초기화':tw.value?'額度重置':zh.value?'额度重置':'Quota reset');
const statusText = computed(() => ({
  observed:tw.value?'實測已觸發重置':zh.value?'实测已触发重置':ja.value?'リセット着弾を確認':ko.value?'실제 초기화 확인':'Verified reset activity',
  confirmed:tw.value?'作者已宣告完成':zh.value?'作者已宣告完成':ja.value?'完了宣言済み':ko.value?'완료 선언':'Declared done',
  success:tw.value?'已確認全網推送':zh.value?'已确认全网推送':ja.value?'全網展開を確認':ko.value?'전체 배포 확인':'Confirmed propagated',
  expected:tw.value?'預計今日落地':zh.value?'預計今日落地':ja.value?'本日反映予定':ko.value?'오늘 반영 예정':'Expected today',
  declared:tw.value?'已發布通知':zh.value?'已发布通知':ja.value?'公式通知済み':ko.value?'공식 공지':'Announced',
  preview:tw.value?'作者預告今日重置':zh.value?'作者预告今日重置':ja.value?'当日予告':ko.value?'당일 예고':'Same-day preview',
}[kind.value]));
</script>

<style scoped>
.ai-reset-status-badge {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 22px;
  height: 22px;
  margin-left: 5px;
  border-radius: 999px;
  vertical-align: middle;
  color: #10a37f;
}

.ai-reset-status-badge::before {
  content: "";
  position: absolute;
  inset: 3px;
  border-radius: 999px;
  background: color-mix(in srgb, #10a37f 10%, var(--n-card-color, #fff));
  pointer-events: none;
}

.ai-reset-status-badge.is-vendor-antigravity::before {
  background: radial-gradient(
    circle at 30% 30%,
    rgba(66, 133, 244, 0.14),
    rgba(52, 168, 83, 0.08) 65%,
    rgba(251, 188, 5, 0.12)
  );
}

.ai-reset-status-badge.is-vendor-openai {
  color: #10a37f;
}

.ai-reset-status-badge.is-vendor-openai::before {
  background: color-mix(in srgb, #10a37f 12%, var(--n-card-color, #fff));
}

.ai-reset-status-badge.is-vendor-claude {
  color: #d97757;
}

.ai-reset-status-badge.is-vendor-claude::before {
  background: color-mix(in srgb, #d97757 12%, var(--n-card-color, #fff));
}

.ai-reset-status-badge.is-vendor-grok {
  color: #18181b;
}

.ai-reset-status-badge.is-vendor-grok::before {
  background: linear-gradient(135deg, rgba(24, 24, 27, 0.08), rgba(113, 113, 122, 0.05));
}

.ai-reset-status-badge.is-vendor-grok .ai-reset-status-badge__core {
  color: #18181b;
}

.ai-reset-status-badge__orbit {
  position: relative;
  z-index: 1;
  width: 22px;
  height: 22px;
  display: block;
  transform-origin: center;
  animation: ai-reset-orbit-spin 8s linear infinite;
}

.ai-reset-status-badge:hover .ai-reset-status-badge__orbit {
  animation-duration: 2.8s;
}

.ai-reset-status-badge__core {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  color: #10a37f;
}

.ai-reset-status-badge.is-vendor-openai .ai-reset-status-badge__core {
  color: #0d8a6b;
}

.ai-reset-status-badge__spark {
  width: 9px;
  height: 9px;
  color: #10a37f;
}

.ai-reset-status-badge > span:not(.ai-reset-status-badge__core) {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

:global(html[data-dailyhot-theme="dark"] .ai-reset-status-badge.is-vendor-openai::before),
:global(body.dark .ai-reset-status-badge.is-vendor-openai::before) {
  background: rgba(16, 163, 127, 0.16);
}

:global(html[data-dailyhot-theme="dark"] .ai-reset-status-badge.is-vendor-openai .ai-reset-status-badge__core),
:global(body.dark .ai-reset-status-badge.is-vendor-openai .ai-reset-status-badge__core) {
  color: #34d399;
}

:global(html[data-dailyhot-theme="dark"] .ai-reset-status-badge.is-vendor-antigravity::before),
:global(body.dark .ai-reset-status-badge.is-vendor-antigravity::before) {
  background: rgba(255, 255, 255, 0.08);
}

:global(html[data-dailyhot-theme="dark"] .ai-reset-status-badge.is-vendor-claude::before),
:global(body.dark .ai-reset-status-badge.is-vendor-claude::before) {
  background: rgba(217, 119, 87, 0.16);
}

:global(html[data-dailyhot-theme="dark"] .ai-reset-status-badge.is-vendor-grok::before),
:global(body.dark .ai-reset-status-badge.is-vendor-grok::before) {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.16), rgba(161, 161, 170, 0.08));
}

:global(html[data-dailyhot-theme="dark"] .ai-reset-status-badge.is-vendor-grok .ai-reset-status-badge__core),
:global(body.dark .ai-reset-status-badge.is-vendor-grok .ai-reset-status-badge__core) {
  color: #f4f4f5;
}

@keyframes ai-reset-orbit-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ai-reset-status-badge__orbit {
    animation: none;
  }
}
</style>
