// Each tool is a Vue component paired with metadata for the card grid / palette.
// Registry entries: { id, name, icon, desc, component }

function copyToClipboard(text) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
}

// mode: "numbers" keeps only digits, "text" removes digits.
// keepWhitespace only matters for "numbers" (removing digits never touches whitespace).
function stripChars(text, mode, keepWhitespace) {
  if (mode === "text") return text.replace(/[0-9]/g, "");
  return text.replace(keepWhitespace ? /[^0-9\s]/g : /[^0-9]/g, "");
}

const ExtractNumbers = {
  data() {
    return { input: "", keepWhitespace: true };
  },
  computed: {
    output() {
      return stripChars(this.input, "numbers", this.keepWhitespace);
    },
    digitCount() {
      return this.output.replace(/\s/g, "").length;
    },
  },
  methods: { copyToClipboard },
  template: `
    <div class="tool-panel">
      <label class="field-label">Paste text</label>
      <textarea v-model="input" rows="8" placeholder="Paste any text here…"></textarea>
      <div class="row">
        <label class="checkbox-label"><input type="checkbox" v-model="keepWhitespace" /> Keep line breaks &amp; spaces</label>
      </div>
      <div class="row">
        <label class="field-label" style="margin:0">Digits only</label>
        <button class="copy-btn" @click="copyToClipboard(output)">Copy</button>
      </div>
      <div class="mono-output">{{ output || '—' }}</div>
      <div class="stat-grid">
        <div class="stat"><div class="num">{{ digitCount }}</div><div class="label">Digits</div></div>
        <div class="stat"><div class="num">{{ input.length }}</div><div class="label">Input chars</div></div>
      </div>
    </div>
  `,
};

const JsonFormatter = {
  data() {
    return { input: "" };
  },
  computed: {
    result() {
      if (!this.input.trim()) return { error: "", formatted: "" };
      try {
        return { error: "", formatted: JSON.stringify(JSON.parse(this.input), null, 2) };
      } catch (e) {
        return { error: e.message, formatted: "" };
      }
    },
    error() { return this.result.error; },
    formatted() { return this.result.formatted; },
  },
  methods: {
    copyToClipboard,
    minify() {
      try {
        this.input = JSON.stringify(JSON.parse(this.input));
      } catch (e) { /* leave as is */ }
    },
  },
  template: `
    <div class="tool-panel">
      <label class="field-label">JSON input</label>
      <textarea v-model="input" rows="10" placeholder='{"hello":"world"}'></textarea>
      <div class="row">
        <button class="btn secondary" @click="minify">Minify in place</button>
        <button class="copy-btn" @click="copyToClipboard(formatted)">Copy formatted</button>
      </div>
      <div v-if="error" class="error-text">{{ error }}</div>
      <div v-else class="mono-output">{{ formatted || '—' }}</div>
    </div>
  `,
};

const Base64Tool = {
  data() {
    return { input: "", mode: "encode" };
  },
  computed: {
    output() {
      if (!this.input) return "";
      try {
        return this.mode === "encode"
          ? btoa(unescape(encodeURIComponent(this.input)))
          : decodeURIComponent(escape(atob(this.input)));
      } catch (e) {
        return "Invalid input for " + this.mode;
      }
    },
  },
  methods: { copyToClipboard },
  template: `
    <div class="tool-panel">
      <div class="row">
        <label class="field-label" style="margin:0">Mode</label>
        <select v-model="mode" style="width:auto">
          <option value="encode">Encode</option>
          <option value="decode">Decode</option>
        </select>
      </div>
      <label class="field-label">Input</label>
      <textarea v-model="input" rows="6"></textarea>
      <div class="row">
        <label class="field-label" style="margin:0">Output</label>
        <button class="copy-btn" @click="copyToClipboard(output)">Copy</button>
      </div>
      <div class="mono-output">{{ output || '—' }}</div>
    </div>
  `,
};

const UrlEncodeTool = {
  data() {
    return { input: "", mode: "encode" };
  },
  computed: {
    output() {
      if (!this.input) return "";
      try {
        return this.mode === "encode" ? encodeURIComponent(this.input) : decodeURIComponent(this.input);
      } catch (e) {
        return "Invalid input for " + this.mode;
      }
    },
  },
  methods: { copyToClipboard },
  template: `
    <div class="tool-panel">
      <div class="row">
        <label class="field-label" style="margin:0">Mode</label>
        <select v-model="mode" style="width:auto">
          <option value="encode">Encode</option>
          <option value="decode">Decode</option>
        </select>
      </div>
      <label class="field-label">Input</label>
      <textarea v-model="input" rows="6"></textarea>
      <div class="row">
        <label class="field-label" style="margin:0">Output</label>
        <button class="copy-btn" @click="copyToClipboard(output)">Copy</button>
      </div>
      <div class="mono-output">{{ output || '—' }}</div>
    </div>
  `,
};

const UuidGenerator = {
  persistExclude: ["list"],
  data() {
    return { count: 5, list: [] };
  },
  mounted() { this.generate(); },
  methods: {
    copyToClipboard,
    generate() {
      const n = Math.max(1, Math.min(50, Number(this.count) || 1));
      this.list = Array.from({ length: n }, () => crypto.randomUUID());
    },
  },
  template: `
    <div class="tool-panel">
      <div class="row">
        <label class="field-label" style="margin:0">Count</label>
        <input type="text" v-model="count" style="width:70px" />
        <button class="btn" @click="generate">Generate</button>
        <button class="copy-btn" @click="copyToClipboard(list.join('\\n'))">Copy all</button>
      </div>
      <div class="uuid-list">
        <div class="uuid-item" v-for="id in list" :key="id">
          <span>{{ id }}</span>
          <button class="copy-btn" @click="copyToClipboard(id)">Copy</button>
        </div>
      </div>
    </div>
  `,
};

const TimestampConverter = {
  data() {
    return {
      unix: Math.floor(Date.now() / 1000).toString(),
      iso: new Date().toISOString(),
    };
  },
  methods: {
    fromUnix() {
      const n = Number(this.unix);
      if (!Number.isFinite(n)) return;
      const ms = this.unix.toString().length > 10 ? n : n * 1000;
      this.iso = new Date(ms).toISOString();
    },
    fromIso() {
      const t = Date.parse(this.iso);
      if (Number.isNaN(t)) return;
      this.unix = Math.floor(t / 1000).toString();
    },
    now() {
      this.unix = Math.floor(Date.now() / 1000).toString();
      this.iso = new Date().toISOString();
    },
  },
  computed: {
    local() {
      const t = Date.parse(this.iso);
      return Number.isNaN(t) ? "—" : new Date(t).toString();
    },
  },
  template: `
    <div class="tool-panel">
      <div class="row"><button class="btn secondary" @click="now">Now</button></div>
      <div class="two-col">
        <div>
          <label class="field-label">Unix timestamp</label>
          <input type="text" v-model="unix" @input="fromUnix" />
        </div>
        <div>
          <label class="field-label">ISO 8601</label>
          <input type="text" v-model="iso" @input="fromIso" />
        </div>
      </div>
      <label class="field-label" style="margin-top:14px">Local time</label>
      <div class="mono-output">{{ local }}</div>
    </div>
  `,
};

const WordCounter = {
  data() {
    return { input: "" };
  },
  computed: {
    words() {
      const t = this.input.trim();
      return t ? t.split(/\s+/).length : 0;
    },
    chars() { return this.input.length; },
    charsNoSpace() { return this.input.replace(/\s/g, "").length; },
    lines() { return this.input ? this.input.split(/\n/).length : 0; },
    sentences() {
      const m = this.input.match(/[^.!?]+[.!?]+/g);
      return m ? m.length : (this.input.trim() ? 1 : 0);
    },
  },
  template: `
    <div class="tool-panel">
      <label class="field-label">Text</label>
      <textarea v-model="input" rows="10" placeholder="Start typing or paste text…"></textarea>
      <div class="stat-grid">
        <div class="stat"><div class="num">{{ words }}</div><div class="label">Words</div></div>
        <div class="stat"><div class="num">{{ chars }}</div><div class="label">Characters</div></div>
        <div class="stat"><div class="num">{{ charsNoSpace }}</div><div class="label">No spaces</div></div>
        <div class="stat"><div class="num">{{ lines }}</div><div class="label">Lines</div></div>
        <div class="stat"><div class="num">{{ sentences }}</div><div class="label">Sentences</div></div>
      </div>
    </div>
  `,
};

const CHAR_LIMITS = [
  { label: "No limit", max: 0 },
  { label: "X / Twitter post (280)", max: 280 },
  { label: "SMS (160)", max: 160 },
  { label: "SEO title (60)", max: 60 },
  { label: "Meta description (160)", max: 160 },
  { label: "Instagram caption (2200)", max: 2200 },
  { label: "Custom", max: -1 },
];

const charSegmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

// Graphemes count user-perceived characters, so "👍🏽" or "é" (e + combining accent) counts as 1.
function graphemes(text) {
  return charSegmenter ? Array.from(charSegmenter.segment(text), (s) => s.segment) : Array.from(text);
}

const CharCounter = {
  data() {
    return { input: "", limitIndex: 0, customMax: 100, limits: CHAR_LIMITS };
  },
  computed: {
    chars() { return graphemes(this.input); },
    count() { return this.chars.length; },
    codeUnits() { return this.input.length; },
    bytes() { return new TextEncoder().encode(this.input).length; },
    noSpace() { return this.chars.filter((c) => !/^\s+$/.test(c)).length; },
    max() {
      const m = CHAR_LIMITS[this.limitIndex].max;
      return m === -1 ? Math.max(0, Number(this.customMax) || 0) : m;
    },
    remaining() { return this.max - this.count; },
    pct() { return this.max ? Math.min(100, (this.count / this.max) * 100) : 0; },
    frequency() {
      const counts = new Map();
      for (const c of this.chars) counts.set(c, (counts.get(c) || 0) + 1);
      return [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    },
  },
  methods: {
    display(c) {
      return { " ": "␠ space", "\n": "↵ newline", "\t": "⇥ tab", "\r": "␍ return" }[c] || c;
    },
  },
  template: `
    <div class="tool-panel">
      <label class="field-label">Text</label>
      <textarea v-model="input" rows="8" placeholder="Start typing or paste text…"></textarea>
      <div class="row">
        <label class="field-label" style="margin:0">Limit</label>
        <select v-model.number="limitIndex" style="width:auto">
          <option v-for="(l, i) in limits" :key="i" :value="i">{{ l.label }}</option>
        </select>
        <input v-if="limits[limitIndex].max === -1" v-model.number="customMax" type="number" min="1" style="width:110px" />
      </div>
      <div v-if="max" style="margin-bottom:12px">
        <div style="height:8px;border-radius:4px;background:var(--border);overflow:hidden">
          <div :style="{ width: pct + '%', height: '100%', background: remaining < 0 ? '#e0554a' : 'var(--accent)', transition: 'width .15s' }"></div>
        </div>
        <div :class="remaining < 0 ? 'error-text' : ''" :style="remaining < 0 ? '' : 'font-size:13px;margin-top:8px;color:var(--text-dim)'">
          {{ remaining < 0 ? Math.abs(remaining) + ' over the limit' : remaining + ' remaining of ' + max }}
        </div>
      </div>
      <div class="stat-grid">
        <div class="stat"><div class="num">{{ count }}</div><div class="label">Characters</div></div>
        <div class="stat"><div class="num">{{ noSpace }}</div><div class="label">No whitespace</div></div>
        <div class="stat"><div class="num">{{ frequency.length }}</div><div class="label">Unique</div></div>
        <div class="stat"><div class="num">{{ bytes }}</div><div class="label">UTF-8 bytes</div></div>
        <div class="stat"><div class="num">{{ codeUnits }}</div><div class="label">UTF-16 units</div></div>
      </div>
      <template v-if="frequency.length">
        <label class="field-label" style="margin-top:16px">Frequency</label>
        <div style="max-height:320px;overflow:auto">
          <table class="preview-table">
            <thead><tr><th>Char</th><th>Count</th><th>%</th></tr></thead>
            <tbody>
              <tr v-for="[c, n] in frequency" :key="c">
                <td>{{ display(c) }}</td><td>{{ n }}</td><td>{{ (n / count * 100).toFixed(1) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>
  `,
};

const CaseConverter = {
  data() { return { input: "" }; },
  methods: {
    copyToClipboard,
    upper() { return this.input.toUpperCase(); },
    lower() { return this.input.toLowerCase(); },
    title() {
      return this.input.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
    },
    camel() {
      return this.input
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase());
    },
    snake() {
      return this.input
        .trim()
        .replace(/([a-z])([A-Z])/g, "$1_$2")
        .replace(/[^a-zA-Z0-9]+/g, "_")
        .toLowerCase();
    },
    kebab() {
      return this.input
        .trim()
        .replace(/([a-z])([A-Z])/g, "$1-$2")
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .toLowerCase();
    },
  },
  computed: {
    variants() {
      return [
        { label: "UPPERCASE", value: this.upper() },
        { label: "lowercase", value: this.lower() },
        { label: "Title Case", value: this.title() },
        { label: "camelCase", value: this.camel() },
        { label: "snake_case", value: this.snake() },
        { label: "kebab-case", value: this.kebab() },
      ];
    },
  },
  template: `
    <div class="tool-panel">
      <label class="field-label">Input</label>
      <textarea v-model="input" rows="4"></textarea>
      <div class="uuid-list" style="margin-top:14px">
        <div class="uuid-item" v-for="v in variants" :key="v.label">
          <span><strong style="opacity:.6;margin-right:8px">{{ v.label }}</strong>{{ v.value || '—' }}</span>
          <button class="copy-btn" @click="copyToClipboard(v.value)">Copy</button>
        </div>
      </div>
    </div>
  `,
};

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  const num = parseInt(full, 16);
  if (Number.isNaN(num) || full.length !== 6) return null;
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) { h = s = 0; }
  else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const ColorConverter = {
  data() { return { hex: "#3b6cf6" }; },
  computed: {
    rgb() { return hexToRgb(this.hex); },
    hsl() {
      const rgb = this.rgb;
      return rgb ? rgbToHsl(rgb.r, rgb.g, rgb.b) : null;
    },
    rgbStr() { return this.rgb ? `rgb(${this.rgb.r}, ${this.rgb.g}, ${this.rgb.b})` : "invalid"; },
    hslStr() { return this.hsl ? `hsl(${this.hsl.h}, ${this.hsl.s}%, ${this.hsl.l}%)` : "invalid"; },
  },
  methods: { copyToClipboard },
  template: `
    <div class="tool-panel">
      <div class="row">
        <input type="color" v-model="hex" style="width:60px;height:40px;padding:2px" />
        <input type="text" v-model="hex" style="width:140px" />
      </div>
      <div class="color-swatch" :style="{ background: hex }"></div>
      <div class="uuid-list" style="margin-top:14px">
        <div class="uuid-item"><span>{{ hex }}</span><button class="copy-btn" @click="copyToClipboard(hex)">Copy</button></div>
        <div class="uuid-item"><span>{{ rgbStr }}</span><button class="copy-btn" @click="copyToClipboard(rgbStr)">Copy</button></div>
        <div class="uuid-item"><span>{{ hslStr }}</span><button class="copy-btn" @click="copyToClipboard(hslStr)">Copy</button></div>
      </div>
    </div>
  `,
};

const LOREM_WORDS = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat".split(" ");

const LoremIpsum = {
  data() { return { paragraphs: 3, wordsPerSentence: 10 }; },
  methods: {
    copyToClipboard,
    genSentence() {
      const n = this.wordsPerSentence;
      const words = Array.from({ length: n }, () => LOREM_WORDS[Math.floor(Math.random() * LOREM_WORDS.length)]);
      const s = words.join(" ");
      return s.charAt(0).toUpperCase() + s.slice(1) + ".";
    },
    genParagraph() {
      const sentences = Math.floor(Math.random() * 3) + 3;
      return Array.from({ length: sentences }, () => this.genSentence()).join(" ");
    },
  },
  computed: {
    output() {
      const n = Math.max(1, Math.min(20, Number(this.paragraphs) || 1));
      return Array.from({ length: n }, () => this.genParagraph()).join("\n\n");
    },
  },
  template: `
    <div class="tool-panel">
      <div class="row">
        <label class="field-label" style="margin:0">Paragraphs</label>
        <input type="text" v-model="paragraphs" style="width:60px" />
      </div>
      <div class="row">
        <label class="field-label" style="margin:0">Output</label>
        <button class="copy-btn" @click="copyToClipboard(output)">Copy</button>
      </div>
      <div class="mono-output">{{ output }}</div>
    </div>
  `,
};

const HashGenerator = {
  persistExclude: ["output"],
  data() { return { input: "", algo: "SHA-256", output: "" }; },
  watch: {
    input: "compute",
    algo: "compute",
  },
  mounted() { this.compute(); },
  methods: {
    copyToClipboard,
    async compute() {
      if (!this.input) { this.output = ""; return; }
      const enc = new TextEncoder().encode(this.input);
      const buf = await crypto.subtle.digest(this.algo, enc);
      const arr = Array.from(new Uint8Array(buf));
      this.output = arr.map((b) => b.toString(16).padStart(2, "0")).join("");
    },
  },
  template: `
    <div class="tool-panel">
      <div class="row">
        <label class="field-label" style="margin:0">Algorithm</label>
        <select v-model="algo" style="width:auto">
          <option>SHA-1</option>
          <option>SHA-256</option>
          <option>SHA-384</option>
          <option>SHA-512</option>
        </select>
      </div>
      <label class="field-label">Input</label>
      <textarea v-model="input" rows="6"></textarea>
      <div class="row">
        <label class="field-label" style="margin:0">Hash</label>
        <button class="copy-btn" @click="copyToClipboard(output)">Copy</button>
      </div>
      <div class="mono-output">{{ output || '—' }}</div>
    </div>
  `,
};

const JwtDecoder = {
  data() { return { input: "" }; },
  computed: {
    parts() {
      if (!this.input.trim()) return null;
      const segs = this.input.trim().split(".");
      if (segs.length < 2) return { error: "Not a valid JWT (expected 3 dot-separated parts)" };
      try {
        const decode = (s) => JSON.stringify(JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))))), null, 2);
        return { header: decode(segs[0]), payload: decode(segs[1]), signature: segs[2] || "" };
      } catch (e) {
        return { error: "Could not decode: " + e.message };
      }
    },
  },
  methods: { copyToClipboard },
  template: `
    <div class="tool-panel">
      <label class="field-label">JWT</label>
      <textarea v-model="input" rows="4" placeholder="eyJhbGciOi..."></textarea>
      <template v-if="parts && !parts.error">
        <label class="field-label" style="margin-top:14px">Header</label>
        <div class="mono-output">{{ parts.header }}</div>
        <label class="field-label" style="margin-top:14px">Payload</label>
        <div class="mono-output">{{ parts.payload }}</div>
      </template>
      <div v-else-if="parts && parts.error" class="error-text">{{ parts.error }}</div>
    </div>
  `,
};

const RegexTester = {
  data() { return { pattern: "", flags: "g", text: "" }; },
  computed: {
    matches() {
      if (!this.pattern) return { error: "", list: [] };
      try {
        const re = new RegExp(this.pattern, this.flags);
        const list = [...this.text.matchAll(re.global ? re : new RegExp(this.pattern, this.flags + "g"))];
        return { error: "", list: list.map((m) => m[0]) };
      } catch (e) {
        return { error: e.message, list: [] };
      }
    },
  },
  template: `
    <div class="tool-panel">
      <div class="two-col">
        <div>
          <label class="field-label">Pattern</label>
          <input type="text" v-model="pattern" placeholder="\\\\d+" />
        </div>
        <div>
          <label class="field-label">Flags</label>
          <input type="text" v-model="flags" placeholder="g, i, m…" />
        </div>
      </div>
      <label class="field-label" style="margin-top:14px">Test text</label>
      <textarea v-model="text" rows="6"></textarea>
      <div v-if="matches.error" class="error-text">{{ matches.error }}</div>
      <template v-else>
        <label class="field-label" style="margin-top:14px">Matches ({{ matches.list.length }})</label>
        <div class="mono-output">{{ matches.list.join('\\n') || '—' }}</div>
      </template>
    </div>
  `,
};

const DiffChecker = {
  data() { return { left: "", right: "" }; },
  computed: {
    diffLines() {
      const a = this.left.split("\n");
      const b = this.right.split("\n");
      const max = Math.max(a.length, b.length);
      const rows = [];
      for (let i = 0; i < max; i++) {
        const la = a[i], lb = b[i];
        if (la === lb) rows.push({ type: "same", text: la ?? "" });
        else {
          if (la !== undefined) rows.push({ type: "del", text: la });
          if (lb !== undefined) rows.push({ type: "add", text: lb });
        }
      }
      return rows;
    },
  },
  template: `
    <div class="tool-panel">
      <div class="two-col">
        <div>
          <label class="field-label">Original</label>
          <textarea v-model="left" rows="8"></textarea>
        </div>
        <div>
          <label class="field-label">Changed</label>
          <textarea v-model="right" rows="8"></textarea>
        </div>
      </div>
      <label class="field-label" style="margin-top:14px">Diff</label>
      <div class="diff-view">
        <div v-for="(row, i) in diffLines" :key="i"
             class="diff-line"
             :class="{ 'diff-add': row.type === 'add', 'diff-del': row.type === 'del' }">
          {{ row.type === 'add' ? '+ ' : row.type === 'del' ? '- ' : '  ' }}{{ row.text }}
        </div>
      </div>
    </div>
  `,
};

const MarkdownPreview = {
  data() { return { input: "# Hello\n\nType some **markdown** here." }; },
  computed: {
    html() { return markdownToHtml(this.input); },
  },
  template: `
    <div class="tool-panel">
      <div class="two-col">
        <div>
          <label class="field-label">Markdown</label>
          <textarea v-model="input" rows="14"></textarea>
        </div>
        <div>
          <label class="field-label">Preview</label>
          <div class="markdown-preview" v-html="html"></div>
        </div>
      </div>
    </div>
  `,
};

const FORMAT_LABELS = {
  markdown: "Markdown",
  html: "HTML",
  textile: "Textile",
  plain: "Plain text",
};

const TextFormatConverter = {
  data() {
    return {
      input: "h1. Heading\n\nSome *bold* and _italic_ text with a \"link\":https://example.com.",
      source: "textile",
      target: "html",
      formatLabels: FORMAT_LABELS,
    };
  },
  computed: {
    output() {
      try {
        return convertText(this.input, this.source, this.target);
      } catch (e) {
        return "Conversion error: " + e.message;
      }
    },
  },
  methods: {
    copyToClipboard,
    swap() {
      const newInput = this.output;
      const s = this.source;
      this.source = this.target;
      this.target = s;
      this.input = newInput;
    },
  },
  template: `
    <div class="tool-panel">
      <div class="row">
        <div>
          <label class="field-label">From</label>
          <select v-model="source" style="width:auto">
            <option v-for="(label, key) in formatLabels" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
        <button class="btn secondary" @click="swap" title="Swap and use output as new input">⇄ Swap</button>
        <div>
          <label class="field-label">To</label>
          <select v-model="target" style="width:auto">
            <option v-for="(label, key) in formatLabels" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
      </div>
      <label class="field-label">Input ({{ formatLabels[source] }})</label>
      <textarea v-model="input" rows="10"></textarea>
      <div class="row">
        <label class="field-label" style="margin:0">Output ({{ formatLabels[target] }})</label>
        <button class="copy-btn" @click="copyToClipboard(output)">Copy</button>
      </div>
      <div class="mono-output">{{ output || '—' }}</div>
    </div>
  `,
};

const ARRAY_FORMAT_LABELS = {
  plaintext: "Plain text (lines)",
  csv: "CSV / comma-separated",
  json: "JSON array",
  php: "PHP array",
  python: "Python list",
  mysql: "MySQL list (IN)",
};

const ArrayTransformer = {
  data() {
    return {
      input: "apple\nbanana\ncherry",
      source: "plaintext",
      target: "json",
      formatLabels: ARRAY_FORMAT_LABELS,
      strip: "none",
      keepWhitespace: true,
    };
  },
  computed: {
    result() {
      try {
        if (!this.input.trim()) return { error: "", output: "" };
        let values = parseList(this.input, this.source);
        if (this.strip !== "none") {
          values = values
            .map((v) => (v === null ? "" : String(v)))
            .map((v) => stripChars(v, this.strip, this.keepWhitespace).trim())
            .filter((v) => v !== "")
            // Pure digit strings become real numbers, unless that would lose leading zeros / precision
            .map((v) => (this.strip === "numbers" && String(Number(v)) === v ? Number(v) : v));
        }
        return { error: "", output: serializeList(values, this.target) };
      } catch (e) {
        return { error: e.message, output: "" };
      }
    },
    error() { return this.result.error; },
    output() { return this.result.output; },
  },
  methods: {
    copyToClipboard,
    swap() {
      const newInput = this.output;
      const s = this.source;
      this.source = this.target;
      this.target = s;
      this.input = newInput;
    },
  },
  template: `
    <div class="tool-panel">
      <div class="row">
        <div>
          <label class="field-label">From</label>
          <select v-model="source" style="width:auto">
            <option v-for="(label, key) in formatLabels" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
        <button class="btn secondary" @click="swap" title="Swap and use output as new input">⇄ Swap</button>
        <div>
          <label class="field-label">To</label>
          <select v-model="target" style="width:auto">
            <option v-for="(label, key) in formatLabels" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
      </div>
      <div class="row">
        <div>
          <label class="field-label">Extract</label>
          <select v-model="strip" style="width:auto">
            <option value="none">Keep everything</option>
            <option value="text">Remove all numbers</option>
            <option value="numbers">Remove all text (numbers only)</option>
          </select>
        </div>
        <label v-if="strip === 'numbers'" class="checkbox-label"><input type="checkbox" v-model="keepWhitespace" /> Keep line breaks &amp; spaces</label>
      </div>
      <label class="field-label">Input ({{ formatLabels[source] }})</label>
      <textarea v-model="input" rows="8"></textarea>
      <div class="row">
        <label class="field-label" style="margin:0">Output ({{ formatLabels[target] }})</label>
        <button class="copy-btn" @click="copyToClipboard(output)">Copy</button>
      </div>
      <div v-if="error" class="error-text">{{ error }}</div>
      <div v-else class="mono-output">{{ output || '—' }}</div>
    </div>
  `,
};

const Slugify = {
  data() { return { input: "" }; },
  computed: {
    slug() {
      return this.input
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    },
  },
  methods: { copyToClipboard },
  template: `
    <div class="tool-panel">
      <label class="field-label">Input</label>
      <textarea v-model="input" rows="4" placeholder="Some Article Title!"></textarea>
      <div class="row">
        <label class="field-label" style="margin:0">Slug</label>
        <button class="copy-btn" @click="copyToClipboard(slug)">Copy</button>
      </div>
      <div class="mono-output">{{ slug || '—' }}</div>
    </div>
  `,
};

const PasswordGenerator = {
  persistExclude: ["password"],
  data() {
    return {
      length: 20,
      upper: true,
      lower: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: true,
      password: "",
    };
  },
  mounted() { this.generate(); },
  computed: {
    charset() {
      const AMBIGUOUS = "Il1O0";
      const sets = [];
      if (this.upper) sets.push("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
      if (this.lower) sets.push("abcdefghijklmnopqrstuvwxyz");
      if (this.numbers) sets.push("0123456789");
      if (this.symbols) sets.push("!@#$%^&*()-_=+[]{};:,.<>?");
      let chars = sets.join("");
      if (this.excludeAmbiguous) chars = chars.split("").filter((c) => !AMBIGUOUS.includes(c)).join("");
      return chars;
    },
    entropyBits() {
      const n = this.charset.length;
      return n ? Math.round(this.length * Math.log2(n)) : 0;
    },
    strengthLabel() {
      const b = this.entropyBits;
      if (b < 40) return "Weak";
      if (b < 60) return "Fair";
      if (b < 80) return "Strong";
      return "Very strong";
    },
  },
  methods: {
    copyToClipboard,
    generate() {
      const chars = this.charset;
      if (!chars.length) { this.password = ""; return; }
      const n = Math.max(4, Math.min(128, Number(this.length) || 20));
      const bytes = new Uint32Array(n);
      crypto.getRandomValues(bytes);
      this.password = Array.from(bytes, (b) => chars[b % chars.length]).join("");
    },
  },
  template: `
    <div class="tool-panel">
      <div class="row">
        <label class="field-label" style="margin:0">Length</label>
        <input type="text" v-model="length" @input="generate" style="width:70px" />
      </div>
      <div class="row">
        <label class="checkbox-label"><input type="checkbox" v-model="upper" @change="generate" /> A-Z</label>
        <label class="checkbox-label"><input type="checkbox" v-model="lower" @change="generate" /> a-z</label>
        <label class="checkbox-label"><input type="checkbox" v-model="numbers" @change="generate" /> 0-9</label>
        <label class="checkbox-label"><input type="checkbox" v-model="symbols" @change="generate" /> !@#</label>
        <label class="checkbox-label"><input type="checkbox" v-model="excludeAmbiguous" @change="generate" /> No ambiguous chars</label>
      </div>
      <div class="row">
        <button class="btn" @click="generate">Generate</button>
        <button class="copy-btn" @click="copyToClipboard(password)">Copy</button>
      </div>
      <div class="mono-output">{{ password || '—' }}</div>
      <div class="stat-grid">
        <div class="stat"><div class="num">{{ entropyBits }}</div><div class="label">Bits entropy</div></div>
        <div class="stat"><div class="num">{{ strengthLabel }}</div><div class="label">Strength</div></div>
      </div>
    </div>
  `,
};

const NumberBaseConverter = {
  data() { return { value: 255 }; },
  computed: {
    bin() { return this.value.toString(2); },
    oct() { return this.value.toString(8); },
    dec() { return String(this.value); },
    hex() { return this.value.toString(16).toUpperCase(); },
  },
  methods: {
    setFromBase(str, base) {
      const cleaned = str.trim();
      if (!cleaned) { this.value = 0; return; }
      const n = parseInt(cleaned, base);
      if (!Number.isNaN(n)) this.value = n;
    },
  },
  template: `
    <div class="tool-panel">
      <div class="two-col">
        <div>
          <label class="field-label">Decimal</label>
          <input type="text" :value="dec" @input="setFromBase($event.target.value, 10)" />
        </div>
        <div>
          <label class="field-label">Hexadecimal</label>
          <input type="text" :value="hex" @input="setFromBase($event.target.value, 16)" />
        </div>
        <div>
          <label class="field-label">Binary</label>
          <input type="text" :value="bin" @input="setFromBase($event.target.value, 2)" />
        </div>
        <div>
          <label class="field-label">Octal</label>
          <input type="text" :value="oct" @input="setFromBase($event.target.value, 8)" />
        </div>
      </div>
    </div>
  `,
};

const HtmlFormatter = {
  data() { return { input: '<div class="card"><h1>Hello</h1><p>World</p></div>' }; },
  computed: {
    pretty() { try { return prettyPrintMarkup(this.input); } catch (e) { return "Error: " + e.message; } },
    minified() { try { return minifyMarkup(this.input); } catch (e) { return "Error: " + e.message; } },
  },
  methods: { copyToClipboard },
  template: `
    <div class="tool-panel">
      <label class="field-label">Input (HTML / XML)</label>
      <textarea v-model="input" rows="8"></textarea>
      <div class="row">
        <label class="field-label" style="margin:0">Formatted</label>
        <button class="copy-btn" @click="copyToClipboard(pretty)">Copy</button>
      </div>
      <div class="mono-output">{{ pretty || '—' }}</div>
      <div class="row">
        <label class="field-label" style="margin:0">Minified</label>
        <button class="copy-btn" @click="copyToClipboard(minified)">Copy</button>
      </div>
      <div class="mono-output">{{ minified || '—' }}</div>
    </div>
  `,
};

const CsvJsonConverter = {
  data() {
    return {
      input: "name,age\nAlice,30\nBob,25",
      source: "csv",
      target: "json",
    };
  },
  computed: {
    result() {
      try {
        if (this.source === this.target) return { error: "", output: this.input };
        if (this.source === "csv" && this.target === "json") return { error: "", output: JSON.stringify(csvToJson(this.input), null, 2) };
        if (this.source === "json" && this.target === "csv") return { error: "", output: jsonToCsv(this.input) };
        return { error: "", output: "" };
      } catch (e) {
        return { error: e.message, output: "" };
      }
    },
    error() { return this.result.error; },
    output() { return this.result.output; },
    previewRows() {
      try {
        if (this.source === "csv") return parseCsvRows(this.input);
        const data = JSON.parse(this.input);
        if (!Array.isArray(data)) return [];
        const isPlainObject = (v) => v && typeof v === "object" && !Array.isArray(v);
        if (!data.some(isPlainObject)) return [["value"], ...data.map((v) => [v === undefined ? "" : v])];
        const headerSet = new Set();
        data.forEach((r) => isPlainObject(r) && Object.keys(r).forEach((k) => headerSet.add(k)));
        const headers = [...headerSet];
        return [headers, ...data.map((r) => headers.map((h) => (isPlainObject(r) ? r[h] ?? "" : "")))];
      } catch (e) {
        return [];
      }
    },
  },
  methods: {
    copyToClipboard,
    swap() {
      const newInput = this.output;
      const s = this.source;
      this.source = this.target;
      this.target = s;
      this.input = newInput;
    },
  },
  template: `
    <div class="tool-panel">
      <div class="row">
        <div>
          <label class="field-label">From</label>
          <select v-model="source" style="width:auto">
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </select>
        </div>
        <button class="btn secondary" @click="swap" title="Swap and use output as new input">⇄ Swap</button>
        <div>
          <label class="field-label">To</label>
          <select v-model="target" style="width:auto">
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </select>
        </div>
      </div>
      <label class="field-label">Input</label>
      <textarea v-model="input" rows="8"></textarea>
      <template v-if="previewRows.length">
        <label class="field-label" style="margin-top:14px">Preview</label>
        <div style="overflow-x:auto">
          <table class="preview-table">
            <thead><tr><th v-for="(h, i) in previewRows[0]" :key="i">{{ h }}</th></tr></thead>
            <tbody>
              <tr v-for="(row, ri) in previewRows.slice(1, 21)" :key="ri">
                <td v-for="(cell, ci) in row" :key="ci">{{ cell }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <div class="row">
        <label class="field-label" style="margin:0">Output ({{ target === 'csv' ? 'CSV' : 'JSON' }})</label>
        <button class="copy-btn" @click="copyToClipboard(output)">Copy</button>
      </div>
      <div v-if="error" class="error-text">{{ error }}</div>
      <div v-else class="mono-output">{{ output || '—' }}</div>
    </div>
  `,
};

const QrCodeGenerator = {
  data() {
    return { text: "https://example.com", errorLevel: "M", size: 240, error: "" };
  },
  persistExclude: ["error"],
  mounted() { this.waitForLibraryThenRender(); },
  watch: { text: "renderQr", errorLevel: "renderQr", size: "renderQr" },
  methods: {
    waitForLibraryThenRender(tries = 0) {
      if (typeof QRCode !== "undefined") { this.renderQr(); return; }
      if (tries > 50) { this.error = "QR library failed to load."; return; }
      setTimeout(() => this.waitForLibraryThenRender(tries + 1), 100);
    },
    renderQr() {
      this.error = "";
      const container = this.$refs.qrContainer;
      if (!container) return;
      container.innerHTML = "";
      if (!this.text.trim()) return;
      if (typeof QRCode === "undefined") { this.error = "QR library failed to load."; return; }
      try {
        const size = Math.max(64, Math.min(1000, Number(this.size) || 240));
        new QRCode(container, {
          text: this.text,
          width: size,
          height: size,
          correctLevel: QRCode.CorrectLevel[this.errorLevel],
        });
      } catch (e) {
        this.error = e.message;
      }
    },
    download() {
      const canvas = this.$refs.qrContainer.querySelector("canvas");
      if (!canvas) return;
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = "qrcode.png";
      a.click();
    },
  },
  template: `
    <div class="tool-panel">
      <label class="field-label">Text or URL</label>
      <textarea v-model="text" rows="3"></textarea>
      <div class="row">
        <label class="field-label" style="margin:0">Size</label>
        <input type="text" v-model="size" style="width:70px" />
        <label class="field-label" style="margin:0">Error correction</label>
        <select v-model="errorLevel" style="width:auto">
          <option value="L">L (7%)</option>
          <option value="M">M (15%)</option>
          <option value="Q">Q (25%)</option>
          <option value="H">H (30%)</option>
        </select>
        <button class="btn secondary" @click="download">Download PNG</button>
      </div>
      <div v-if="error" class="error-text">{{ error }}</div>
      <div class="qr-canvas-wrap" ref="qrContainer"></div>
    </div>
  `,
};

const JsonYamlConverter = {
  data() {
    return {
      input: '{\n  "name": "Ada",\n  "skills": ["math", "code"]\n}',
      source: "json",
      target: "yaml",
    };
  },
  computed: {
    result() {
      if (!this.input.trim()) return { error: "", output: "" };
      if (this.source === this.target) return { error: "", output: this.input };
      if (typeof jsyaml === "undefined") return { error: "YAML library failed to load.", output: "" };
      try {
        if (this.source === "json" && this.target === "yaml") {
          return { error: "", output: jsyaml.dump(JSON.parse(this.input)) };
        }
        if (this.source === "yaml" && this.target === "json") {
          return { error: "", output: JSON.stringify(jsyaml.load(this.input), null, 2) };
        }
        return { error: "", output: "" };
      } catch (e) {
        return { error: e.message, output: "" };
      }
    },
    error() { return this.result.error; },
    output() { return this.result.output; },
  },
  methods: {
    copyToClipboard,
    swap() {
      const newInput = this.output;
      const s = this.source;
      this.source = this.target;
      this.target = s;
      this.input = newInput;
    },
  },
  template: `
    <div class="tool-panel">
      <div class="row">
        <div>
          <label class="field-label">From</label>
          <select v-model="source" style="width:auto">
            <option value="json">JSON</option>
            <option value="yaml">YAML</option>
          </select>
        </div>
        <button class="btn secondary" @click="swap" title="Swap and use output as new input">⇄ Swap</button>
        <div>
          <label class="field-label">To</label>
          <select v-model="target" style="width:auto">
            <option value="json">JSON</option>
            <option value="yaml">YAML</option>
          </select>
        </div>
      </div>
      <label class="field-label">Input ({{ source === 'json' ? 'JSON' : 'YAML' }})</label>
      <textarea v-model="input" rows="12"></textarea>
      <div class="row">
        <label class="field-label" style="margin:0">Output ({{ target === 'json' ? 'JSON' : 'YAML' }})</label>
        <button class="copy-btn" @click="copyToClipboard(output)">Copy</button>
      </div>
      <div v-if="error" class="error-text">{{ error }}</div>
      <div v-else class="mono-output">{{ output || '—' }}</div>
    </div>
  `,
};

const UNIT_CATEGORIES = {
  length: { label: "Length", units: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 } },
  weight: { label: "Weight", units: { mg: 0.001, g: 1, kg: 1000, oz: 28.3495231, lb: 453.59237, st: 6350.29318, t: 1000000 } },
  data: { label: "Data size", units: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 } },
  temperature: { label: "Temperature", units: { C: 1, F: 1, K: 1 } },
};

function tempToCelsius(v, unit) {
  if (unit === "C") return v;
  if (unit === "F") return (v - 32) * 5 / 9;
  return v - 273.15; // K
}

function tempFromCelsius(c, unit) {
  if (unit === "C") return c;
  if (unit === "F") return c * 9 / 5 + 32;
  return c + 273.15; // K
}

function formatUnitNumber(n) {
  if (!Number.isFinite(n)) return "—";
  if (n !== 0 && Math.abs(n) < 1e-9) return "0";
  return String(Math.round(n * 1e6) / 1e6);
}

const UnitConverter = {
  data() {
    return { category: "length", fromUnit: "m", toUnit: "ft", value: "1", categories: UNIT_CATEGORIES };
  },
  computed: {
    categoryDef() { return UNIT_CATEGORIES[this.category]; },
    unitKeys() { return Object.keys(this.categoryDef.units); },
    numericValue() {
      const n = Number(this.value);
      return Number.isFinite(n) ? n : null;
    },
    resultDisplay() {
      const v = this.convertTo(this.toUnit);
      return v === null ? "—" : formatUnitNumber(v);
    },
  },
  watch: {
    category(newCat) {
      const keys = Object.keys(UNIT_CATEGORIES[newCat].units);
      this.fromUnit = keys[0];
      this.toUnit = keys[1] || keys[0];
    },
  },
  methods: {
    copyToClipboard,
    convertTo(unit) {
      const n = this.numericValue;
      if (n === null) return null;
      if (this.category === "temperature") {
        return tempFromCelsius(tempToCelsius(n, this.fromUnit), unit);
      }
      const units = this.categoryDef.units;
      return (n * units[this.fromUnit]) / units[unit];
    },
    tableValue(unit) {
      const v = this.convertTo(unit);
      return v === null ? "—" : formatUnitNumber(v);
    },
    swap() {
      const f = this.fromUnit;
      this.fromUnit = this.toUnit;
      this.toUnit = f;
    },
  },
  template: `
    <div class="tool-panel">
      <div class="row">
        <label class="field-label" style="margin:0">Category</label>
        <select v-model="category" style="width:auto">
          <option v-for="(def, key) in categories" :key="key" :value="key">{{ def.label }}</option>
        </select>
      </div>
      <div class="two-col">
        <div>
          <label class="field-label">Value</label>
          <input type="text" v-model="value" />
          <label class="field-label" style="margin-top:10px">From</label>
          <select v-model="fromUnit" style="width:auto">
            <option v-for="u in unitKeys" :key="u" :value="u">{{ u }}</option>
          </select>
        </div>
        <div>
          <label class="field-label">Result</label>
          <div class="mono-output">{{ resultDisplay }}</div>
          <label class="field-label" style="margin-top:10px">To</label>
          <select v-model="toUnit" style="width:auto">
            <option v-for="u in unitKeys" :key="u" :value="u">{{ u }}</option>
          </select>
        </div>
      </div>
      <div class="row">
        <button class="btn secondary" @click="swap">⇄ Swap units</button>
        <button class="copy-btn" @click="copyToClipboard(resultDisplay)">Copy result</button>
      </div>
      <label class="field-label" style="margin-top:14px">All units (from {{ value }} {{ fromUnit }})</label>
      <div class="uuid-list">
        <div class="uuid-item" v-for="u in unitKeys" :key="u">
          <span><strong style="opacity:.6;margin-right:8px">{{ u }}</strong>{{ tableValue(u) }}</span>
          <button class="copy-btn" @click="copyToClipboard(tableValue(u))">Copy</button>
        </div>
      </div>
    </div>
  `,
};

const CATEGORY_ORDER = ["Text", "Data & Formats", "Converters", "Generators"];

const TOOLS = [
  { id: "extract-numbers", name: "Extract Numbers", icon: "🔢", desc: "Strip everything except digits from pasted text.", category: "Text", component: ExtractNumbers },
  { id: "word-counter", name: "Word Counter", icon: "📝", desc: "Count words, characters, lines, sentences.", category: "Text", component: WordCounter },
  { id: "char-counter", name: "Character Counter", icon: "🔡", desc: "Count characters against limits, with bytes and a frequency table.", category: "Text", component: CharCounter },
  { id: "case-converter", name: "Case Converter", icon: "🔠", desc: "Convert text between common case styles.", category: "Text", component: CaseConverter },
  { id: "slugify", name: "Slugify", icon: "🔖", desc: "Turn text into a URL-friendly slug.", category: "Text", component: Slugify },
  { id: "lorem-ipsum", name: "Lorem Ipsum", icon: "📄", desc: "Generate placeholder text.", category: "Text", component: LoremIpsum },
  { id: "markdown-preview", name: "Markdown Preview", icon: "📖", desc: "Live-preview Markdown as HTML.", category: "Text", component: MarkdownPreview },
  { id: "format-converter", name: "Text Format Converter", icon: "🔀", desc: "Convert between Markdown, HTML, Textile, and plain text.", category: "Text", component: TextFormatConverter },
  { id: "diff-checker", name: "Diff Checker", icon: "🆚", desc: "Compare two blocks of text line by line.", category: "Text", component: DiffChecker },
  { id: "regex-tester", name: "Regex Tester", icon: "🧪", desc: "Test a regular expression against text.", category: "Text", component: RegexTester },

  { id: "json-formatter", name: "JSON Formatter", icon: "🧾", desc: "Validate, format, and minify JSON.", category: "Data & Formats", component: JsonFormatter },
  { id: "base64", name: "Base64", icon: "🔤", desc: "Encode or decode Base64 text.", category: "Data & Formats", component: Base64Tool },
  { id: "url-encode", name: "URL Encode/Decode", icon: "🔗", desc: "Percent-encode or decode URL strings.", category: "Data & Formats", component: UrlEncodeTool },
  { id: "jwt-decoder", name: "JWT Decoder", icon: "🔓", desc: "Decode a JWT's header and payload.", category: "Data & Formats", component: JwtDecoder },
  { id: "array-transformer", name: "Array Transformer", icon: "📚", desc: "Convert lists between plain text, CSV, JSON, PHP, Python, and MySQL lists.", category: "Data & Formats", component: ArrayTransformer },
  { id: "csv-json", name: "CSV ↔ JSON", icon: "📊", desc: "Convert between CSV and JSON, with a table preview.", category: "Data & Formats", component: CsvJsonConverter },
  { id: "json-yaml", name: "JSON ↔ YAML", icon: "🗂️", desc: "Convert between JSON and YAML.", category: "Data & Formats", component: JsonYamlConverter },
  { id: "html-formatter", name: "HTML/XML Formatter", icon: "🧹", desc: "Pretty-print or minify HTML and XML markup.", category: "Data & Formats", component: HtmlFormatter },

  { id: "number-base-converter", name: "Number Base Converter", icon: "🧮", desc: "Convert between binary, octal, decimal, and hex.", category: "Converters", component: NumberBaseConverter },
  { id: "unit-converter", name: "Unit Converter", icon: "📐", desc: "Convert length, weight, data size, and temperature.", category: "Converters", component: UnitConverter },
  { id: "color-converter", name: "Color Converter", icon: "🎨", desc: "Convert colors between HEX, RGB, HSL.", category: "Converters", component: ColorConverter },
  { id: "timestamp", name: "Timestamp Converter", icon: "⏱️", desc: "Convert between Unix time and ISO 8601.", category: "Converters", component: TimestampConverter },

  { id: "uuid", name: "UUID Generator", icon: "🆔", desc: "Generate random v4 UUIDs.", category: "Generators", component: UuidGenerator },
  { id: "password-generator", name: "Password Generator", icon: "🔑", desc: "Generate strong random passwords with an entropy estimate.", category: "Generators", component: PasswordGenerator },
  { id: "qr-code", name: "QR Code Generator", icon: "🔳", desc: "Generate a downloadable QR code from text or a URL.", category: "Generators", component: QrCodeGenerator },
  { id: "hash-generator", name: "Hash Generator", icon: "#️⃣", desc: "SHA-1/256/384/512 hash of text.", category: "Generators", component: HashGenerator },
];
