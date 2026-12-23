<template>
  <div
    v-if="post"
    class="qr-xcard-wrap"
    :class="{ 'is-dark': isDark, 'is-right': alignRight }"
  >
    <div
      class="qr-xcard"
      :class="[`is-vendor-${vendorId}`, { 'is-compact': compact, 'is-dark': isDark, 'is-positive': highlightReset, 'is-fallback': !post.isRecent }]"
      role="button"
      tabindex="0"
      :aria-label="`${post.authorName} ${post.handle}: ${post.title}`"
      @click="handleCardClick"
      @keydown.enter.prevent="$emit('inspect', post)"
      @keydown.space.prevent="$emit('inspect', post)"
    >
      <div class="qr-xcard__head">
        <div class="qr-xcard__author">
          <span class="qr-xcard__avatar" :class="`is-vendor-${vendorId}`" aria-hidden="true">
            <img
              v-if="post.avatarUrl && !avatarFailed"
              :src="post.avatarUrl"
              :alt="post.authorName"
              class="qr-xcard__avatar-img"
              loading="lazy"
              decoding="async"
              @error="avatarFailed = true"
            />
            <span v-else>{{ post.avatarInitial }}</span>
          </span>
          <div class="qr-xcard__identity">
            <div class="qr-xcard__name-row">
              <strong class="qr-xcard__name">{{ post.authorName }}</strong>
              <svg
                class="qr-xcard__verified"
                :class="`is-${post.verifyBadge}`"
                viewBox="0 0 22 22"
                width="13"
                height="13"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z"
                />
              </svg>
            </div>
            <span class="qr-xcard__handle">{{ post.handle || post.organization }}</span>
          </div>
        </div>

        <div class="qr-xcard__meta-right">
          <span v-if="!post.isRecent" class="qr-xcard__hist-tag">
            {{ copy.recentOfficialRecord }}
          </span>
          <time class="qr-xcard__time" :datetime="post.publishedAt">
            {{ post.noteTime || formatDate(post.publishedAt) }}
          </time>
        </div>
      </div>

      <div class="qr-xcard__body">
        <p
          class="qr-xcard__headline"
          :class="highlightReset ? ['is-reset-title', `is-vendor-${vendorId}`] : null"
        >
          {{ post.title }}
        </p>
        <p v-if="post.originalPreview || post.originalQuote" class="qr-xcard__quote">
          “{{ post.originalPreview || post.originalQuote }}”
        </p>
        <p v-else class="qr-xcard__quote is-scope">
          {{ post.scope || post.organization || post.brandTitle }}
        </p>
      </div>

      <div class="qr-xcard__foot">
        <span class="qr-xcard__hint">
          {{ copy.proofCard?.openProofHint || "点击查验官方动态图卡" }}
        </span>
        <a
          v-if="post.url"
          :href="post.url"
          target="_blank"
          rel="noopener noreferrer"
          class="qr-xcard__ext"
          @click.stop
        >
          X ↗
        </a>
      </div>
    </div>

    <!-- Desktop Hover / Focus Bilingual Tooltip: Full Original + Automated Translation -->
    <aside
      v-if="post.originalFull || resolvedTranslation"
      class="qr-xcard__popover"
      role="tooltip"
    >
      <div class="qr-xcard__popover-head">
        <strong>{{ post.authorName }}</strong>
        <span>{{ post.handle || post.organization }} · {{ formatDate(post.publishedAt) }}</span>
      </div>
      <div v-if="post.originalFull" class="qr-xcard__popover-block">
        <small>{{ copy.proofCard?.originalTextLabel }}</small>
        <p>{{ post.originalFull }}</p>
      </div>
      <div v-if="resolvedTranslation || translating" class="qr-xcard__popover-block is-trans">
        <small>
          {{
            hasAutoTranslated
              ? copy.proofCard?.autoTranslatedLabel
              : copy.proofCard?.chineseBriefLabel
          }}
        </small>
        <p v-if="resolvedTranslation">{{ resolvedTranslation }}</p>
        <p v-else class="is-loading">{{ copy.proofCard?.translatingHint }}</p>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";

const props = defineProps({
  post: { type: Object, default: null },
  copy: { type: Object, required: true },
  vendorId: { type: String, required: true },
  isDark: { type: Boolean, default: false },
  highlightReset: { type: Boolean, default: false },
  compact: { type: Boolean, default: true },
  alignRight: { type: Boolean, default: false },
  translatedText: { type: String, default: "" },
  translating: { type: Boolean, default: false },
  formatDate: {
    type: Function,
    default: (iso) => String(iso || "").slice(0, 10),
  },
});

const emit = defineEmits(["inspect"]);
const avatarFailed = ref(false);

watch(
  () => props.post?.avatarUrl,
  () => {
    avatarFailed.value = false;
  },
);

const hasAutoTranslated = computed(() => {
  const tr = String(props.translatedText || "").trim();
  const orig = String(props.post?.originalFull || "").trim();
  return Boolean(tr && tr !== orig);
});

const resolvedTranslation = computed(() => {
  if (hasAutoTranslated.value) return String(props.translatedText).trim();
  const summary = String(props.post?.chineseSummary || "").trim();
  const orig = String(props.post?.originalFull || "").trim();
  if (summary && summary !== orig) return summary;
  const title = String(props.post?.title || "").trim();
  return title && title !== orig ? title : "";
});

function handleCardClick(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    if (props.post?.url) window.open(props.post.url, "_blank", "noopener,noreferrer");
    return;
  }
  emit("inspect", props.post);
}
</script>

<style scoped>
.qr-xcard {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 9px 10px 8px;
  border-radius: 10px;
  border: 1px solid var(--qr-border, rgba(226, 232, 240, 0.9));
  background: rgba(248, 250, 252, 0.85);
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
  outline: none;
  min-width: 0;
}

.qr-xcard:hover,
.qr-xcard:focus-visible {
  border-color: rgba(29, 155, 240, 0.45);
  background: #ffffff;
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06);
}

.qr-xcard.is-positive {
  border-color: rgba(16, 163, 127, 0.34);
  background: linear-gradient(180deg, rgba(16, 163, 127, 0.04) 0%, rgba(255, 255, 255, 0.92) 100%);
}

.qr-xcard.is-dark {
  background: rgba(255, 255, 255, 0.035);
  border-color: rgba(255, 255, 255, 0.12);
}

.qr-xcard.is-dark:hover,
.qr-xcard.is-dark:focus-visible {
  background: rgba(255, 255, 255, 0.065);
  border-color: rgba(56, 189, 248, 0.45);
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.34);
}

.qr-xcard.is-dark.is-positive {
  border-color: rgba(52, 211, 153, 0.35);
  background: linear-gradient(180deg, rgba(16, 163, 127, 0.12) 0%, rgba(255, 255, 255, 0.03) 100%);
}

.qr-xcard__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}

.qr-xcard__author {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.qr-xcard-wrap {
  position: relative;
  min-width: 0;
}

.qr-xcard__avatar {
  width: 28px;
  height: 28px;
  flex: 0 0 28px;
  border-radius: 50%;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  color: #fff;
  background: #334155;
  border: 1px solid rgba(148, 163, 184, 0.28);
}
.qr-xcard__avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.qr-xcard__avatar.is-vendor-antigravity {
  background: linear-gradient(135deg, #2b6ef2, #1f9d55);
}
.qr-xcard__avatar.is-vendor-openai {
  background: #10a37f;
}
.qr-xcard__avatar.is-vendor-claude {
  background: #d97757;
}
.qr-xcard__avatar.is-vendor-grok {
  background: #18181b;
}
.qr-xcard.is-dark .qr-xcard__avatar.is-vendor-grok {
  background: #f4f4f5;
  color: #18181b;
}

.qr-xcard__identity {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.15;
}

.qr-xcard__name-row {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
}

.qr-xcard__name {
  font-size: 11.5px;
  font-weight: 750;
  color: var(--qr-text, #18181b);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qr-xcard__verified {
  flex: 0 0 auto;
}
.qr-xcard__verified.is-org {
  color: #eab308;
}
.qr-xcard__verified.is-team {
  color: #1d9bf0;
}

.qr-xcard__handle {
  font-size: 10px;
  color: var(--qr-text-3, #6b7280);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qr-xcard__meta-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  flex: 0 0 auto;
  text-align: right;
}

.qr-xcard__hist-tag {
  font-size: 9.5px;
  font-weight: 700;
  padding: 0 5px;
  border-radius: 4px;
  background: rgba(100, 116, 139, 0.12);
  color: var(--qr-text-3, #64748b);
  line-height: 1.45;
  white-space: nowrap;
}

.qr-xcard__time {
  font-size: 10px;
  color: var(--qr-text-3, #6b7280);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.qr-xcard__body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.qr-xcard__headline {
  margin: 0;
  font-size: 12.25px;
  font-weight: 700;
  line-height: 1.38;
  color: var(--qr-text, #18181b);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.76em;
}
.qr-xcard:not(.is-compact) .qr-xcard__headline {
  font-size: 13.5px;
  min-height: auto;
  -webkit-line-clamp: 3;
}
.qr-xcard__headline.is-reset-title.is-vendor-antigravity {
  background-image: var(--ai-vendor-antigravity-text-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}
.qr-xcard__headline.is-reset-title.is-vendor-openai {
  color: var(--ai-vendor-openai-ink, #0d8a6b);
}
.qr-xcard__headline.is-reset-title.is-vendor-claude {
  color: var(--ai-vendor-claude-ink, #c25e3c);
}
.qr-xcard__headline.is-reset-title.is-vendor-grok {
  background-image: var(--ai-vendor-grok-text-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}

.qr-xcard__quote {
  margin: 0;
  padding: 2px 7px;
  border-left: 2px solid rgba(148, 163, 184, 0.45);
  font-size: 11px;
  line-height: 1.42;
  color: var(--qr-text-2, #4b5563);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: normal;
  min-height: 2.84em;
}
.qr-xcard:not(.is-compact) .qr-xcard__quote {
  -webkit-line-clamp: 3;
  min-height: auto;
}
.qr-xcard__quote.is-scope {
  color: var(--qr-text-3, #6b7280);
}

.qr-xcard__popover {
  display: none;
  position: absolute;
  left: 0;
  top: calc(100% + 6px);
  z-index: 80;
  width: min(370px, calc(100vw - 28px));
  padding: 11px 12px;
  border-radius: 12px;
  border: 1px solid rgba(148, 163, 184, 0.35);
  background: #ffffff;
  color: #18181b;
  box-shadow: 0 16px 36px rgba(15, 23, 42, 0.2);
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
  text-align: left;
}
.qr-xcard-wrap.is-right .qr-xcard__popover {
  left: auto;
  right: 0;
}
.qr-xcard-wrap.is-dark .qr-xcard__popover {
  background: #181b22;
  color: rgba(255, 255, 255, 0.94);
  border-color: rgba(255, 255, 255, 0.16);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.65);
}
@media (hover: hover) {
  .qr-xcard-wrap:hover .qr-xcard__popover,
  .qr-xcard-wrap:focus-within .qr-xcard__popover {
    display: flex;
  }
}
.qr-xcard__popover-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 11.5px;
  padding-bottom: 5px;
  border-bottom: 1px dashed rgba(148, 163, 184, 0.3);
}
.qr-xcard__popover-head span {
  font-size: 10.5px;
  color: var(--qr-text-3, #64748b);
}
.qr-xcard__popover-block {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(148, 163, 184, 0.08);
  border-left: 2px solid #1d9bf0;
}
.qr-xcard__popover-block.is-trans {
  border-left-color: #10a37f;
}
.qr-xcard__popover-block small {
  font-size: 10px;
  font-weight: 700;
  color: #64748b;
}
.qr-xcard-wrap.is-dark .qr-xcard__popover-block small {
  color: #94a3b8;
}
.qr-xcard__popover-block p {
  margin: 0;
  font-size: 11.75px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}
.qr-xcard__popover-block p.is-loading {
  opacity: 0.72;
  font-style: italic;
}

.qr-xcard__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 4px;
  border-top: 1px dashed var(--qr-border, rgba(226, 232, 240, 0.8));
  font-size: 10.5px;
}

.qr-xcard__hint {
  color: #0284c7;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.qr-xcard.is-dark .qr-xcard__hint {
  color: #38bdf8;
}

.qr-xcard__ext {
  flex: 0 0 auto;
  padding: 1px 6px;
  border-radius: 999px;
  border: 1px solid var(--qr-border, rgba(148, 163, 184, 0.35));
  color: var(--qr-text-2, #4b5563);
  font-weight: 650;
  text-decoration: none;
  font-size: 10px;
}
.qr-xcard__ext:hover {
  border-color: var(--qr-primary, #ea444d);
  color: var(--qr-primary, #ea444d);
}
</style>
