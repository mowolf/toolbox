const { createApp, ref, computed, watch, onMounted, onUnmounted, nextTick } = Vue;

const FAVORITES_KEY = "tools:favorites";

function loadFavorites() {
  try {
    return new Set(JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]"));
  } catch (e) {
    return new Set();
  }
}

// Remembers each tool's data (input + settings) in localStorage, keyed by tool id.
// Saved values are merged into data() itself (not applied later), so watchers
// like the unit converter's category reset don't fire on restore.
// Plain-object fields (e.g. label maps) are treated as constants and skipped,
// as are fields a tool lists in `persistExclude`.
function persistState(tool) {
  const key = `tools:state:${tool.id}`;
  const comp = tool.component;
  const exclude = new Set(comp.persistExclude || []);
  const isPlainObject = (v) => v && typeof v === "object" && !Array.isArray(v);
  const typeOf = (v) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);
  const origData = comp.data;
  let timer = null;

  comp.data = function () {
    const data = origData.call(this);
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "{}");
      Object.keys(data).forEach((k) => {
        if (exclude.has(k) || isPlainObject(data[k])) return;
        if (k in saved && typeOf(saved[k]) === typeOf(data[k])) data[k] = saved[k];
      });
    } catch (e) { /* ignore */ }
    return data;
  };

  comp.mixins = [...(comp.mixins || []), {
    created() {
      const keys = Object.keys(this.$data).filter((k) => !exclude.has(k) && !isPlainObject(this.$data[k]));
      const save = () => {
        const state = {};
        keys.forEach((k) => { state[k] = this[k]; });
        try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) { /* ignore */ }
      };
      this.$watch(() => keys.map((k) => this[k]), () => {
        clearTimeout(timer);
        timer = setTimeout(save, 250);
      }, { deep: true });
    },
  }];
}

TOOLS.forEach(persistState);

function fuzzyMatch(query, tool) {
  if (!query) return true;
  const q = query.toLowerCase();
  return tool.name.toLowerCase().includes(q) || tool.desc.toLowerCase().includes(q) || tool.id.includes(q);
}

const App = {
  setup() {
    const tools = TOOLS;
    const currentId = ref(null);
    const paletteOpen = ref(false);
    const paletteQuery = ref("");
    const activeIndex = ref(0);
    const paletteInput = ref(null);
    const paletteHoverEnabled = ref(false);
    const homeSearch = ref("");
    const favorites = ref(loadFavorites());

    const currentTool = computed(() => tools.find((t) => t.id === currentId.value) || null);

    function isFavorite(id) {
      return favorites.value.has(id);
    }

    function toggleFavorite(id) {
      const next = new Set(favorites.value);
      next.has(id) ? next.delete(id) : next.add(id);
      favorites.value = next;
    }

    watch(favorites, (v) => {
      try { localStorage.setItem(FAVORITES_KEY, JSON.stringify([...v])); } catch (e) { /* ignore */ }
    });

    const homeFavorites = computed(() => tools.filter((t) => favorites.value.has(t.id) && fuzzyMatch(homeSearch.value, t)));
    const homeOthers = computed(() => tools.filter((t) => !favorites.value.has(t.id) && fuzzyMatch(homeSearch.value, t)));
    const homeResults = computed(() => [...homeFavorites.value, ...homeOthers.value]);
    const homeGroups = computed(() => {
      return CATEGORY_ORDER
        .map((cat) => ({ name: cat, tools: homeOthers.value.filter((t) => t.category === cat) }))
        .filter((g) => g.tools.length);
    });

    const paletteFavorites = computed(() => tools.filter((t) => favorites.value.has(t.id) && fuzzyMatch(paletteQuery.value, t)));
    const paletteOthers = computed(() => tools.filter((t) => !favorites.value.has(t.id) && fuzzyMatch(paletteQuery.value, t)));
    const paletteResults = computed(() => [...paletteFavorites.value, ...paletteOthers.value]);

    function openTool(id) {
      currentId.value = id;
      location.hash = id;
      closePalette();
    }

    function goHome() {
      currentId.value = null;
      location.hash = "";
    }

    function openPalette() {
      paletteOpen.value = true;
      paletteQuery.value = "";
      activeIndex.value = 0;
      paletteHoverEnabled.value = false;
      nextTick(() => paletteInput.value && paletteInput.value.focus());
    }

    function setActiveFromHover(i) {
      if (paletteHoverEnabled.value) activeIndex.value = i;
    }

    function closePalette() {
      paletteOpen.value = false;
    }

    function onPaletteKeydown(e) {
      if (e.key === "Escape") { closePalette(); return; }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeIndex.value = Math.min(activeIndex.value + 1, paletteResults.value.length - 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeIndex.value = Math.max(activeIndex.value - 1, 0);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const t = paletteResults.value[activeIndex.value];
        if (t) openTool(t.id);
      }
    }

    watch(paletteQuery, () => { activeIndex.value = 0; });

    function onGlobalKeydown(e) {
      const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      if (isCmdK) {
        e.preventDefault();
        paletteOpen.value ? closePalette() : openPalette();
      } else if (e.key === "Escape" && paletteOpen.value) {
        closePalette();
      }
    }

    function onHashChange() {
      const id = location.hash.replace("#", "");
      currentId.value = tools.some((t) => t.id === id) ? id : null;
    }

    onMounted(() => {
      window.addEventListener("keydown", onGlobalKeydown);
      window.addEventListener("hashchange", onHashChange);
      onHashChange();
    });
    onUnmounted(() => {
      window.removeEventListener("keydown", onGlobalKeydown);
      window.removeEventListener("hashchange", onHashChange);
    });

    return {
      tools, currentId, currentTool,
      paletteOpen, paletteQuery, paletteResults, paletteFavorites, paletteOthers, activeIndex, paletteInput,
      homeSearch, homeFavorites, homeOthers, homeResults, homeGroups,
      favorites, isFavorite, toggleFavorite,
      openTool, goHome, openPalette, closePalette, onPaletteKeydown,
      paletteHoverEnabled, setActiveFromHover,
    };
  },
  template: `
    <div class="container">
      <button class="global-search-btn" @click="openPalette" title="Search tools">🔍 Search</button>
      <template v-if="!currentTool">
        <div class="hero">
          <h1>Tools</h1>
          <p>A small collection of browser-only utilities. Nothing leaves your machine.</p>
          <div class="search-bar">
            <input
              type="text"
              v-model="homeSearch"
              placeholder="Search tools…"
              @keydown.enter="homeResults.length && openTool(homeResults[0].id)"
            />
            <div class="kbd-hint"><kbd>⌘</kbd><kbd>K</kbd></div>
          </div>
        </div>

        <template v-if="homeFavorites.length">
          <div class="section-heading">★ Favorites</div>
          <div class="grid">
            <div class="card" v-for="t in homeFavorites" :key="t.id" tabindex="0" role="button"
                 @click="openTool(t.id)" @keydown.enter="openTool(t.id)">
              <button class="card-star active" @click.stop="toggleFavorite(t.id)" title="Unstar">★</button>
              <div class="icon">{{ t.icon }}</div>
              <h3>{{ t.name }}</h3>
              <p>{{ t.desc }}</p>
            </div>
          </div>
        </template>

        <template v-for="group in homeGroups" :key="group.name">
          <div class="section-heading">{{ group.name }}</div>
          <div class="grid">
            <div class="card" v-for="t in group.tools" :key="t.id" tabindex="0" role="button"
                 @click="openTool(t.id)" @keydown.enter="openTool(t.id)">
              <button class="card-star" @click.stop="toggleFavorite(t.id)" title="Star">☆</button>
              <div class="icon">{{ t.icon }}</div>
              <h3>{{ t.name }}</h3>
              <p>{{ t.desc }}</p>
            </div>
          </div>
        </template>
        <div v-if="!homeFavorites.length && !homeOthers.length" class="palette-empty">No tools match “{{ homeSearch }}”</div>
      </template>

      <template v-else>
        <div class="tool-header">
          <button class="back-btn" @click="goHome">← All tools</button>
          <h2>{{ currentTool.icon }} {{ currentTool.name }}</h2>
          <button class="header-star-btn" :class="{ active: isFavorite(currentTool.id) }" @click="toggleFavorite(currentTool.id)">
            {{ isFavorite(currentTool.id) ? '★ Starred' : '☆ Star' }}
          </button>
        </div>
        <component :is="currentTool.component"></component>
      </template>

      <div v-if="paletteOpen" class="palette-overlay" @click.self="closePalette">
        <div class="palette">
          <input
            ref="paletteInput"
            type="text"
            v-model="paletteQuery"
            placeholder="Type a tool name…"
            @keydown="onPaletteKeydown"
          />
          <div class="palette-results" @mousemove="paletteHoverEnabled = true">
            <div v-if="!paletteResults.length" class="palette-empty">No tools match “{{ paletteQuery }}”</div>
            <div v-if="paletteFavorites.length" class="palette-section-label">Favorites</div>
            <div
              v-for="(t, i) in paletteFavorites"
              :key="t.id"
              class="palette-item"
              :class="{ active: i === activeIndex }"
              @mouseenter="setActiveFromHover(i)"
              @click="openTool(t.id)"
            >
              <span class="icon">{{ t.icon }}</span>
              <div>
                <div class="name">★ {{ t.name }}</div>
                <div class="desc">{{ t.desc }}</div>
              </div>
            </div>
            <div v-if="paletteFavorites.length && paletteOthers.length" class="palette-section-label">All tools</div>
            <div
              v-for="(t, j) in paletteOthers"
              :key="t.id"
              class="palette-item"
              :class="{ active: (paletteFavorites.length + j) === activeIndex }"
              @mouseenter="setActiveFromHover(paletteFavorites.length + j)"
              @click="openTool(t.id)"
            >
              <span class="icon">{{ t.icon }}</span>
              <div>
                <div class="name">{{ t.name }}</div>
                <div class="desc">{{ t.desc }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <footer>
      <span class="footer-desktop">Press ⌘K / Ctrl K anywhere to search</span>
      <span class="footer-mobile">Tap Search to browse tools</span>
    </footer>
  `,
};

createApp(App).mount("#app");
