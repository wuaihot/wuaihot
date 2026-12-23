import { createRouter, createWebHistory } from "vue-router";
import routes from "@/router/routes";
import { createDeferredSeoScheduler } from "@/utils/deferredSeo.mjs";
import { mainStore } from "@/store";
import {
  buildCategoryPath,
  buildHomePath,
  buildRankPath,
  getCanonicalCategorySlug,
  getCategoryNameBySlug,
  getLocaleFromRoute,
  getSourceNameBySlug,
  savePreferredLocale,
  setDocumentLanguage,
} from "@/utils/locale";
import {
  getDefaultSourceSubtype,
  resolveLegacySourceProjection,
  shouldCanonicalizeDefaultSubtype,
} from "@/utils/sourceSubtypes";
import { trackEvent } from "@/utils/track";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

// The route-specific SEO catalogue is not needed to mount the application.
// HTML route shells already carry stable initial SEO; defer only the SPA update.
const updateSeoAfterMount = createDeferredSeoScheduler(
  () => import("@/utils/seo"),
  () => router.currentRoute.value.fullPath,
  () => console.warn("Route SEO chunk is temporarily unavailable"),
);

// 路由守卫
router.beforeEach((to) => {
  const locale = getLocaleFromRoute(to);
  setDocumentLanguage(locale);
  savePreferredLocale(locale);
  if (typeof window !== "undefined" && window.$loadingBar) {
    window.$loadingBar.start();
  }
});

router.beforeEach((to) => {
  const locale = getLocaleFromRoute(to);
  const legacyType = to.query?.type;
  const legacySubtype = to.query?.subtype;
  if (to.name === "list-legacy" && legacyType) {
    const sourceSlug = getSourceNameBySlug(
      Array.isArray(legacyType) ? legacyType[0] : legacyType
    );
    const subtypeSlug = Array.isArray(legacySubtype)
      ? legacySubtype[0]
      : legacySubtype;
    const legacyProjection = resolveLegacySourceProjection(
      sourceSlug,
      subtypeSlug || "",
    );
    return legacyProjection
      ? buildRankPath(
          locale,
          legacyProjection.sourceName,
          legacyProjection.variant,
        )
      : buildRankPath(locale, sourceSlug, subtypeSlug || "");
  }
  if (to.name === "list" || to.name === "list-locale") {
    const rawSourceSlug = Array.isArray(to.params?.sourceSlug)
      ? to.params.sourceSlug[0]
      : to.params?.sourceSlug;
    const sourceSlug = getSourceNameBySlug(rawSourceSlug);
    const subtypeSlug = Array.isArray(to.params?.subtypeSlug)
      ? to.params.subtypeSlug[0]
      : to.params?.subtypeSlug;
    const legacyProjection = resolveLegacySourceProjection(
      sourceSlug,
      subtypeSlug || "",
    );
    if (legacyProjection) {
      return {
        path: buildRankPath(
          locale,
          legacyProjection.sourceName,
          legacyProjection.variant,
        ),
        query: to.query,
        hash: to.hash,
        replace: true,
      };
    }
    if (rawSourceSlug && sourceSlug && rawSourceSlug !== sourceSlug) {
      return buildRankPath(locale, sourceSlug, subtypeSlug || "");
    }
    if (!subtypeSlug && shouldCanonicalizeDefaultSubtype(sourceSlug)) {
      return {
        path: buildRankPath(
          locale,
          sourceSlug,
          getDefaultSourceSubtype(sourceSlug)
        ),
        query: to.query,
        hash: to.hash,
      };
    }
  }
  if (to.query?.scope === "entertainment-pop") {
    return { path: to.path, query: { ...to.query, scope: "entertainment" }, hash: to.hash, replace: true };
  }
  const rawCategorySlug = Array.isArray(to.params?.categorySlug)
    ? to.params.categorySlug[0]
    : to.params?.categorySlug;
  if (rawCategorySlug === "general") {
    return { path: buildHomePath(locale), query: to.query, hash: to.hash, replace: true };
  }
  const canonicalCategorySlug = getCanonicalCategorySlug(rawCategorySlug || "");
  if (rawCategorySlug && canonicalCategorySlug !== rawCategorySlug) {
    return {
      path: buildCategoryPath(locale, canonicalCategorySlug),
      query: to.query,
      hash: to.hash,
      replace: true,
    };
  }
  const store = mainStore();
  const categoryName = getCategoryNameBySlug(canonicalCategorySlug, store.categories);
  if (
    store?.setActiveCategory &&
    ["home", "home-locale", "category", "category-locale"].includes(
      String(to.name || ""),
    )
  ) {
    store.setActiveCategory(categoryName || "全部");
  }
});

router.afterEach((to, from, failure) => {
  const locale = getLocaleFromRoute(to);
  setDocumentLanguage(locale);
  savePreferredLocale(locale);
  if (typeof window !== "undefined" && window.$loadingBar) {
    window.$loadingBar.finish();
  }
  if (!failure) void updateSeoAfterMount(to);
  trackEvent({
    event: "page_view",
    source: to.query.type || to.name,
    subtype: to.query.subtype,
    category: to.name === "home" ? "home" : "list",
    meta: {
      routeName: to.name,
      path: to.path,
    },
  });
});

export default router;
