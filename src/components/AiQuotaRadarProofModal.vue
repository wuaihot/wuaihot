<template>
  <Teleport to="body">
    <div
      v-if="open && activeItem"
      class="qr-proof-backdrop"
      :class="{ 'is-dark': isDark }"
      role="dialog"
      aria-modal="true"
      :aria-label="activeItem.title || activeItem.authorName"
      @click.self="$emit('close')"
    >
      <section class="qr-proof-modal">
        <header class="qr-proof-modal__head">
          <div class="qr-proof-modal__head-left">
            <span class="qr-proof-modal__vendor" :class="`is-vendor-${activeItem.vendorId}`">
              {{ activeItem.brandTitle }}
            </span>
            <span class="qr-proof-modal__role-pill">
              {{
                activeItem.verifyBadge === "org"
                  ? copy.proofCard?.verifiedOrg
                  : copy.proofCard?.verifiedTeam
              }}
            </span>
            <span v-if="items.length > 1" class="qr-proof-modal__counter">
              {{ activeIndex + 1 }} / {{ items.length }}
            </span>
          </div>
          <button
            type="button"
            class="qr-proof-modal__close"
            :aria-label="copy.proofCard?.close || 'Close'"
            @click="$emit('close')"
          >
            ×
          </button>
        </header>

        <!-- Simulated X Official Post Frame -->
        <article class="qr-proof-tweet">
          <div class="qr-proof-tweet__top">
            <div class="qr-proof-tweet__author">
              <span
                class="qr-proof-tweet__avatar"
                :class="`is-vendor-${activeItem.vendorId}`"
                aria-hidden="true"
              >
                <img
                  v-if="activeItem.avatarUrl && !avatarFailed"
                  :src="activeItem.avatarUrl"
                  :alt="activeItem.authorName"
                  class="qr-proof-tweet__avatar-img"
                  decoding="async"
                  @error="avatarFailed = true"
                />
                <span v-else>{{ activeItem.avatarInitial }}</span>
              </span>
              <div>
                <div class="qr-proof-tweet__name-line">
                  <strong>{{ activeItem.authorName }}</strong>
                  <svg
                    class="qr-proof-tweet__badge"
                    :class="`is-${activeItem.verifyBadge}`"
                    viewBox="0 0 22 22"
                    width="16"
                    height="16"
                    aria-hidden="true"
                  >
                    <path
                      fill="currentColor"
                      d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z"
                    />
                  </svg>
                </div>
                <span class="qr-proof-tweet__handle">
                  {{ activeItem.handle || activeItem.organization }} · {{ activeItem.organization }}
                </span>
              </div>
            </div>
            <span class="qr-proof-tweet__kind">
              {{ kindLabel }}
            </span>
          </div>

          <div class="qr-proof-tweet__content">
            <h3>{{ activeItem.title }}</h3>
            <blockquote v-if="activeItem.originalFull" class="qr-proof-tweet__original">
              <small>{{ copy.proofCard?.originalTextLabel }}</small>
              <p>{{ activeItem.originalFull }}</p>
            </blockquote>
            <div v-if="activeTranslated" class="qr-proof-tweet__brief">
              <small>{{ hasAutoTranslated ? copy.proofCard?.autoTranslatedLabel : copy.proofCard?.chineseBriefLabel }}</small>
              <p>{{ activeTranslated }}</p>
            </div>
          </div>

          <div class="qr-proof-tweet__meta">
            <span>{{ formatDate(activeItem.publishedAt) }}</span>
            <span v-if="utcLabel">{{ utcLabel }}</span>
            <span v-if="activeItem.scope" class="qr-proof-tweet__pill">{{ activeItem.scope }}</span>
            <code v-if="activeItem.claimPath" class="qr-proof-tweet__code">{{ activeItem.claimPath }}</code>
          </div>
        </article>

        <footer class="qr-proof-modal__foot">
          <div v-if="items.length > 1" class="qr-proof-modal__nav">
            <button type="button" class="qr-proof-btn" @click="$emit('step', -1)">
              ← {{ copy.proofCard?.prevProof }}
            </button>
            <button type="button" class="qr-proof-btn" @click="$emit('step', 1)">
              {{ copy.proofCard?.nextProof }} →
            </button>
          </div>
          <div class="qr-proof-modal__actions">
            <button type="button" class="qr-proof-btn" @click="copyEvidenceSummary">
              {{ copied ? copy.proofCard?.copiedProof : copy.proofCard?.copyProof }}
            </button>
            <a
              v-if="activeItem.url"
              :href="activeItem.url"
              target="_blank"
              rel="noopener noreferrer"
              class="qr-proof-btn is-primary"
            >
              {{ copy.proofCard?.openOriginalX }} ↗
            </a>
          </div>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";

const props = defineProps({
  open: { type: Boolean, default: false },
  items: { type: Array, default: () => [] },
  activeIndex: { type: Number, default: 0 },
  copy: { type: Object, required: true },
  isDark: { type: Boolean, default: false },
  translations: { type: Object, default: () => ({}) },
  formatDate: {
    type: Function,
    default: (iso) => String(iso || "").slice(0, 16),
  },
});

const emit = defineEmits(["close", "step"]);
const copied = ref(false);
const avatarFailed = ref(false);
let copyTimer = 0;

const activeItem = computed(() => props.items[props.activeIndex] || props.items[0] || null);

watch(
  () => activeItem.value?.avatarUrl,
  () => {
    avatarFailed.value = false;
  },
);

const hasAutoTranslated = computed(() => {
  const orig = String(activeItem.value?.originalFull || "").trim();
  const tr = orig ? String(props.translations?.[orig] || "").trim() : "";
  return Boolean(tr && tr !== orig);
});

const activeTranslated = computed(() => {
  const orig = String(activeItem.value?.originalFull || "").trim();
  const auto = orig ? String(props.translations?.[orig] || "").trim() : "";
  if (auto && auto !== orig) return auto;
  const brief = String(activeItem.value?.chineseSummary || "").trim();
  return brief && brief !== orig ? brief : "";
});

const kindLabel = computed(() => {
  const k = activeItem.value?.kind || "";
  return props.copy?.kindLabels?.[k] || props.copy?.latestOfficialHeading || "Official";
});

const utcLabel = computed(() => {
  const ms = Date.parse(String(activeItem.value?.publishedAt || ""));
  if (!Number.isFinite(ms)) return "";
  return `${new Date(ms).toISOString().slice(0, 16).replace("T", " ")} UTC`;
});

async function copyEvidenceSummary() {
  const item = activeItem.value;
  if (!item || typeof navigator === "undefined" || !navigator.clipboard) return;
  const lines = [
    `[${item.brandTitle}] ${item.title}`,
    item.authorName ? `${item.authorName} (${item.handle || item.organization})` : "",
    item.originalFull ? `"${item.originalFull}"` : "",
    activeTranslated.value ? `译文: ${activeTranslated.value}` : "",
    item.url || "",
  ].filter(Boolean);
  try {
    await navigator.clipboard.writeText(lines.join("\n"));
    copied.value = true;
    if (copyTimer) window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copied.value = false;
    }, 1800);
  } catch {
    copied.value = false;
  }
}

function handleKeydown(event) {
  if (!props.open) return;
  if (event.key === "Escape") {
    emit("close");
  } else if (event.key === "ArrowLeft" && props.items.length > 1) {
    emit("step", -1);
  } else if (event.key === "ArrowRight" && props.items.length > 1) {
    emit("step", 1);
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (typeof window === "undefined") return;
    if (isOpen) {
      window.addEventListener("keydown", handleKeydown);
    } else {
      window.removeEventListener("keydown", handleKeydown);
      copied.value = false;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (typeof window !== "undefined") window.removeEventListener("keydown", handleKeydown);
  if (copyTimer) window.clearTimeout(copyTimer);
});
</script>

<style scoped>
.qr-proof-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2100;
  background: rgba(15, 23, 42, 0.62);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
}

.qr-proof-modal {
  width: min(560px, 100%);
  max-height: min(88vh, 720px);
  overflow-y: auto;
  border-radius: 16px;
  border: 1px solid rgba(226, 232, 240, 0.9);
  background: #ffffff;
  color: #18181b;
  box-shadow: 0 24px 64px rgba(15, 23, 42, 0.34);
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 18px;
}

.qr-proof-backdrop.is-dark .qr-proof-modal {
  background: #16181e;
  color: rgba(255, 255, 255, 0.92);
  border-color: rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.68);
}

.qr-proof-modal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.qr-proof-modal__head-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.qr-proof-modal__vendor {
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 800;
  color: #fff;
  background: #334155;
}
.qr-proof-modal__vendor.is-vendor-antigravity { background: linear-gradient(120deg, #2b6ef2, #1f9d55); }
.qr-proof-modal__vendor.is-vendor-openai { background: #10a37f; }
.qr-proof-modal__vendor.is-vendor-claude { background: #d97757; }
.qr-proof-modal__vendor.is-vendor-grok { background: #18181b; }

.qr-proof-modal__role-pill,
.qr-proof-modal__counter {
  font-size: 11.5px;
  font-weight: 600;
  color: #64748b;
}
.qr-proof-backdrop.is-dark .qr-proof-modal__role-pill,
.qr-proof-backdrop.is-dark .qr-proof-modal__counter {
  color: #94a3b8;
}

.qr-proof-modal__close {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.35);
  background: transparent;
  color: inherit;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.qr-proof-tweet {
  border-radius: 14px;
  border: 1px solid rgba(203, 213, 225, 0.8);
  background: #f8fafc;
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.qr-proof-backdrop.is-dark .qr-proof-tweet {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.12);
}

.qr-proof-tweet__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.qr-proof-tweet__author {
  display: flex;
  align-items: center;
  gap: 10px;
}

.qr-proof-tweet__avatar {
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  border-radius: 50%;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 800;
  color: #fff;
  background: #334155;
  border: 1px solid rgba(148, 163, 184, 0.3);
}
.qr-proof-tweet__avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.qr-proof-tweet__avatar.is-vendor-antigravity { background: linear-gradient(135deg, #2b6ef2, #1f9d55); }
.qr-proof-tweet__avatar.is-vendor-openai { background: #10a37f; }
.qr-proof-tweet__avatar.is-vendor-claude { background: #d97757; }
.qr-proof-tweet__avatar.is-vendor-grok { background: #18181b; }

.qr-proof-tweet__name-line {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14.5px;
}

.qr-proof-tweet__badge.is-org { color: #eab308; }
.qr-proof-tweet__badge.is-team { color: #1d9bf0; }

.qr-proof-tweet__handle {
  display: block;
  font-size: 12px;
  color: #64748b;
}
.qr-proof-backdrop.is-dark .qr-proof-tweet__handle { color: #94a3b8; }

.qr-proof-tweet__kind {
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(234, 68, 77, 0.12);
  color: #d93842;
}
.qr-proof-backdrop.is-dark .qr-proof-tweet__kind {
  background: rgba(234, 68, 77, 0.22);
  color: #ff8b92;
}

.qr-proof-tweet__content h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  line-height: 1.45;
}

.qr-proof-tweet__brief,
.qr-proof-tweet__original {
  margin: 10px 0 0;
  padding: 9px 11px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.9);
}
.qr-proof-tweet__original {
  border-left: 3px solid #1d9bf0;
}
.qr-proof-backdrop.is-dark .qr-proof-tweet__brief,
.qr-proof-backdrop.is-dark .qr-proof-tweet__original {
  background: rgba(15, 23, 42, 0.52);
  border-color: rgba(255, 255, 255, 0.1);
}
.qr-proof-tweet__brief small,
.qr-proof-tweet__original small {
  display: block;
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: #64748b;
  margin-bottom: 4px;
}
.qr-proof-tweet__brief p,
.qr-proof-tweet__original p {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}

.qr-proof-tweet__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px dashed rgba(148, 163, 184, 0.35);
  font-size: 11.5px;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}
.qr-proof-backdrop.is-dark .qr-proof-tweet__meta { color: #94a3b8; }

.qr-proof-tweet__pill {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.16);
  color: inherit;
}

.qr-proof-tweet__code {
  padding: 1px 6px;
  border-radius: 5px;
  background: rgba(148, 163, 184, 0.16);
  font-size: 11px;
}

.qr-proof-modal__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.qr-proof-modal__nav,
.qr-proof-modal__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.qr-proof-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.38);
  background: transparent;
  color: inherit;
  font-size: 12px;
  font-weight: 650;
  text-decoration: none;
  cursor: pointer;
}
.qr-proof-btn.is-primary {
  background: #ea444d;
  border-color: #ea444d;
  color: #fff;
}
</style>
