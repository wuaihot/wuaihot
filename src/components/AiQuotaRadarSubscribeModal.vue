<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="qr-sub-backdrop"
      :class="{ 'is-dark': isDark }"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-sub-modal-title"
      @click.self="$emit('close')"
    >
      <section class="qr-sub-modal">
        <header class="qr-sub-modal__head">
          <div class="qr-sub-modal__title-wrap">
            <div class="qr-sub-modal__title-row">
              <span class="qr-sub-modal__icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" width="16" height="16">
                  <path
                    fill="currentColor"
                    d="M10 2a5.5 5.5 0 0 0-5.5 5.5v3.26l-1.15 2.3A1 1 0 0 0 4.25 14.5h11.5a1 1 0 0 0 .9-1.44l-1.15-2.3V7.5A5.5 5.5 0 0 0 10 2Zm0 16a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 10 18Z"
                  />
                </svg>
              </span>
              <h2 id="qr-sub-modal-title">{{ copy.subscribeModalTitle }}</h2>
            </div>
            <p class="qr-sub-modal__sub">{{ copy.subscribeModalSub }}</p>
          </div>
          <button
            ref="closeBtnRef"
            type="button"
            class="qr-sub-modal__close"
            :aria-label="copy.proofCard?.close || 'Close'"
            @click="$emit('close')"
          >
            ×
          </button>
        </header>

        <div class="qr-sub-modal__body">
          <AiQuotaRadarDevTab
            :copy="copy"
            :locale="locale"
            :vendor-cards="vendorCards"
            :focused-vendor="focusedVendor"
            :notify-supported="notifySupported"
            :notify-prefs="notifyPrefs"
            :notify-permission="notifyPermission"
            :origin-url="originUrl"
            :is-dark="isDark"
            @toggle-notify="$emit('toggle-notify')"
            @toggle-notify-vendor="(vendor, enabled) => $emit('toggle-notify-vendor', vendor, enabled)"
            @test-notify="$emit('test-notify')"
          />
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from "vue";
import AiQuotaRadarDevTab from "@/components/AiQuotaRadarDevTab.vue";

const props = defineProps({
  open: { type: Boolean, default: false },
  copy: { type: Object, required: true },
  locale: { type: String, required: true },
  vendorCards: { type: Array, required: true },
  focusedVendor: { type: String, default: "" },
  isDark: { type: Boolean, default: false },
  notifySupported: { type: Boolean, default: false },
  notifyPrefs: { type: Object, required: true },
  notifyPermission: { type: String, default: "default" },
  originUrl: { type: String, required: true },
});

const emit = defineEmits(["close", "toggle-notify", "toggle-notify-vendor", "test-notify"]);
const closeBtnRef = ref(null);
let lastFocusedEl = null;

function handleKeydown(event) {
  if (!props.open) return;
  if (event.key === "Escape") {
    emit("close");
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (typeof window === "undefined") return;
    if (isOpen) {
      lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      window.addEventListener("keydown", handleKeydown);
      await nextTick();
      closeBtnRef.value?.focus?.();
    } else {
      window.removeEventListener("keydown", handleKeydown);
      if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
        lastFocusedEl.focus();
      }
      lastFocusedEl = null;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (typeof window !== "undefined") window.removeEventListener("keydown", handleKeydown);
});
</script>

<style scoped>
.qr-sub-backdrop {
  --qr-bg: var(--n-body-color, #f6f7f9);
  --qr-card-bg: var(--n-card-color, #ffffff);
  --qr-border: rgba(226, 232, 240, 0.92);
  --qr-text: #18181b;
  --qr-text-2: #4b5563;
  --qr-text-3: #6b7280;
  --qr-primary: var(--primary-color, #ea444d);
  --qr-primary-ink: #d93842;
  position: fixed;
  inset: 0;
  z-index: 2100;
  background: rgba(15, 23, 42, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.qr-sub-backdrop.is-dark {
  --qr-bg: #101014;
  --qr-card-bg: #18181c;
  --qr-border: rgba(255, 255, 255, 0.13);
  --qr-text: rgba(255, 255, 255, 0.92);
  --qr-text-2: rgba(255, 255, 255, 0.74);
  --qr-text-3: rgba(255, 255, 255, 0.58);
  --qr-primary-ink: #ff787f;
}

.qr-sub-modal {
  width: min(760px, 100%);
  max-height: min(88vh, 840px);
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  border: 1px solid var(--qr-border);
  background: var(--qr-bg);
  color: var(--qr-text);
  box-shadow: 0 24px 64px rgba(15, 23, 42, 0.34);
  overflow: hidden;
}

.qr-sub-backdrop.is-dark .qr-sub-modal {
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.68);
}

.qr-sub-modal__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 15px 18px 13px;
  background: var(--qr-card-bg);
  border-bottom: 1px solid var(--qr-border);
}

.qr-sub-modal__title-wrap {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.qr-sub-modal__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.qr-sub-modal__icon {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: rgba(234, 68, 77, 0.12);
  color: var(--qr-primary-ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.qr-sub-modal__title-row h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: var(--qr-text);
}

.qr-sub-modal__sub {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--qr-text-3);
}

.qr-sub-modal__close {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: 1px solid var(--qr-border);
  background: transparent;
  color: var(--qr-text-2);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  flex: none;
}
.qr-sub-modal__close:hover {
  border-color: var(--qr-primary);
  color: var(--qr-primary-ink);
}

.qr-sub-modal__body {
  padding: 14px 18px 18px;
  overflow-y: auto;
  flex: 1 1 auto;
}

@media (max-width: 640px) {
  .qr-sub-backdrop {
    padding: 10px;
  }
  .qr-sub-modal__head {
    padding: 13px 14px 11px;
  }
  .qr-sub-modal__body {
    padding: 12px 14px 16px;
  }
}
</style>
