#!/usr/bin/env node
/**
 * Chuanban Antigravity Theme — Unified v6.2.0 Build Pipeline (`scripts/build.mjs`)
 *
 * Usage:
 *   node scripts/build.mjs [--check] [--target all|tokens|styles|runtime|i18n] [--edition zh|en] [--out-core <dir>]
 *
 * Targets:
 *   - tokens:  `tokens/` -> `plugins/chuanban-antigravity-themes/` + `src/generated/chuanban-themes-bundle.json`
 *   - i18n:    `src/i18n/base-zh-CN.json` + `insiders-237-delta.json` -> `core/i18n.json` (or `{}` for `--edition en`)
 *   - styles:  `src/styles/*.css` -> `core/theme.css` (zero static palettes, validated sentinels & balanced braces)
 *   - runtime: `src/runtime/*.js` + generated bundle & wallpaper Data URIs -> `core/runtime.js` (`vm.Script` verified)
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { ASSETS_SRC_DIR, OUT_BUNDLE_PATH, REPO_ROOT, compileTokens } from "./build-official-theme-plugin.mjs";
import { minifyCompiledCss, optimizeCssForBlinkBuckets } from "./lib-css-optimize.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseFlag(name, fallback) {
  const idx = process.argv.indexOf(name);
  if (idx >= 0 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  const eq = process.argv.find((a) => a.startsWith(`${name}=`));
  if (eq) return eq.slice(name.length + 1);
  return fallback;
}

const checkOnly = process.argv.includes("--check");
const target = parseFlag("--target", "all");
const edition = parseFlag("--edition", "zh");
const outCoreDir = path.resolve(REPO_ROOT, parseFlag("--out-core", "core"));

const VALID_TARGETS = new Set(["all", "tokens", "styles", "runtime", "i18n", "sidecar"]);
if (!VALID_TARGETS.has(target)) {
  console.error(`Unknown --target "${target}" (supported: ${[...VALID_TARGETS].join(", ")})`);
  process.exit(1);
}
if (!["zh", "en"].includes(edition)) {
  console.error(`Unknown --edition "${edition}" (supported: zh, en)`);
  process.exit(1);
}

const REQUIRED_CSS_SENTINELS = [
  "/* __AG_THEME_RULES_START__ */",
  "/* __AG_PERF_SHIELD_CSS_START__ */",
  "/* __AG_PERF_SHIELD_CONTAIN_START__ */",
  "/* __AG_PERF_SHIELD_CONTAIN_END__ */",
  "/* __AG_PERF_SHIELD_CSS_END__ */",
  "/* __AG_WIDGETS_CSS_START__ */",
  "/* __AG_CORE_WIDGETS_CSS_START__ */",
  "/* __AG_TOKEN_ANALYTICS_CSS_START__ */",
  "/* __AG_TOKEN_ANALYTICS_CSS_END__ */",
  "/* __AG_CONTEXT_MENU_CSS_START__ */",
  "/* __AG_CONTEXT_MENU_CSS_END__ */",
  "/* __AG_QUOTA_BAR_CSS_START__ */",
  "/* __AG_QUOTA_BAR_CSS_END__ */",
];

const REQUIRED_RUNTIME_SENTINELS = [
  "/* __AG_SETTINGS_UI_JS_START__ */",
  "/* __AG_SETTINGS_UI_JS_END__ */",
  "/* __AG_METRICS_JS_START__ */",
  "/* __AG_METRICS_JS_END__ */",
  "/* __AG_TOKEN_ANALYTICS_JS_START__ */",
  "/* __AG_TOKEN_ANALYTICS_JS_END__ */",
  "/* __AG_CONTEXT_MENU_JS_START__ */",
  "/* __AG_CONTEXT_MENU_JS_END__ */",
  "/* __AG_QUOTA_BAR_JS_START__ */",
  "/* __AG_QUOTA_BAR_JS_END__ */",
  "})(__AG_BOOT_PAYLOAD__);",
];

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function validateCompiledCss(css) {
  for (const marker of REQUIRED_CSS_SENTINELS) {
    if (!css.includes(marker)) {
      throw new Error(`Compiled CSS missing required sentinel: ${marker}`);
    }
  }

  // Check balanced `{` / `}` outside comments and strings
  const clean = stripCssComments(css);
  let depth = 0;
  let inQuote = null;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuote) {
      if (ch === "\\") {
        i++;
        continue;
      }
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      continue;
    }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth < 0) {
        throw new Error(`Unmatched closing "}" in compiled CSS near offset ${i}`);
      }
    }
  }
  if (depth !== 0) {
    throw new Error(`Unbalanced braces in compiled CSS (final depth=${depth})`);
  }

  // Guard against accidental right-most universal `*` selector regression
  const selectorBlocks = clean.split("}");
  for (const rawBlock of selectorBlocks) {
    const openIdx = rawBlock.indexOf("{");
    if (openIdx < 0) continue;
    const selGroup = rawBlock.slice(0, openIdx).trim();
    if (!selGroup || selGroup.startsWith("@")) continue;
    for (const sel of selGroup.split(",")) {
      const s = sel.trim();
      if (/(?:^|[\s>+~])\*$/.test(s)) {
        throw new Error(`Forbidden right-most universal "*" selector detected: "${s}"`);
      }
    }
  }

  // Guard against Blink document-wide `:has()` style invalidation regression (Issue #61 / #84)
  if (/:has\s*\(/i.test(clean)) {
    const idx = clean.search(/:has\s*\(/i);
    const snippet = clean.slice(Math.max(0, idx - 60), idx + 80).replace(/\s+/g, " ");
    throw new Error(`Forbidden ":has(" selector detected in compiled CSS (Issue #84 zero-:has() gate): "...${snippet}..."`);
  }

  // Guard against THEME_ONLY_CSS `:nth-*(` & `:empty` positional/empty cascade invalidation during PDF scroll (Issue #86)
  const themeStartIdx = css.indexOf("/* __AG_THEME_RULES_START__ */");
  const widgetsStartIdx = css.indexOf("/* __AG_WIDGETS_CSS_START__ */");
  if (themeStartIdx >= 0 && widgetsStartIdx > themeStartIdx) {
    const cleanThemeOnly = stripCssComments(css.slice(themeStartIdx, widgetsStartIdx));
    if (/:nth-(?:last-)?(?:child|of-type)\s*\(/i.test(cleanThemeOnly)) {
      const idx = cleanThemeOnly.search(/:nth-(?:last-)?(?:child|of-type)\s*\(/i);
      const snippet = cleanThemeOnly.slice(Math.max(0, idx - 60), idx + 80).replace(/\s+/g, " ");
      throw new Error(`Forbidden ":nth-*(" selector in THEME_ONLY_CSS (Issue #86 PDF scroll invalidation gate): "...${snippet}..."`);
    }
    if (/:empty\b/i.test(cleanThemeOnly)) {
      const idx = cleanThemeOnly.search(/:empty\b/i);
      const snippet = cleanThemeOnly.slice(Math.max(0, idx - 60), idx + 80).replace(/\s+/g, " ");
      throw new Error(`Forbidden ":empty" selector in THEME_ONLY_CSS (Issue #86 PDF scroll invalidation gate): "...${snippet}..."`);
    }
  }
}

function buildStyles({ checkOnly = false } = {}) {
  const stylesDir = path.join(REPO_ROOT, "src", "styles");
  const files = fs
    .readdirSync(stylesDir)
    .filter((f) => f.endsWith(".css"))
    .sort();
  if (files.length === 0) {
    throw new Error("No CSS source modules found in src/styles/");
  }

  const rawCombined =
    files
      .map((f) => fs.readFileSync(path.join(stylesDir, f), "utf8").trim())
      .join("\n\n") +
    "\n";

  validateCompiledCss(rawCombined);

  const compiled = minifyCompiledCss(optimizeCssForBlinkBuckets(rawCombined));
  validateCompiledCss(compiled);

  const outPath = path.join(outCoreDir, "theme.css");
  if (!checkOnly) {
    fs.mkdirSync(outCoreDir, { recursive: true });
    fs.writeFileSync(outPath, compiled, "utf8");
  }
  const rawBytes = Buffer.byteLength(rawCombined, "utf8");
  const bytes = Buffer.byteLength(compiled, "utf8");
  console.log(
    `✓ Styles ${checkOnly ? "checked" : "built"}: ${files.length} modules -> ${path.relative(REPO_ROOT, outPath)} (${bytes} B, pre-compiled from ${rawBytes} B)`
  );
  return { bytes, moduleCount: files.length };
}

function buildI18n({ checkOnly = false, edition = "zh" } = {}) {
  const basePath = path.join(REPO_ROOT, "src", "i18n", "base-zh-CN.json");
  const deltaPath = path.join(REPO_ROOT, "src", "i18n", "insiders-237-delta.json");

  let merged = {};
  if (edition === "zh") {
    const base = JSON.parse(fs.readFileSync(basePath, "utf8"));
    const deltaRaw = fs.existsSync(deltaPath) ? JSON.parse(fs.readFileSync(deltaPath, "utf8")) : {};
    const deltaClean = {};
    for (const [k, v] of Object.entries(deltaRaw)) {
      if (k.startsWith("_") && k === "_comment") continue;
      if (typeof v === "string") deltaClean[k] = v;
    }
    // Preserve calibrated production translations in `base` while backfilling missing 2.37.0 keys from `deltaClean`
    merged = { ...deltaClean, ...base };

    // Guard against case-insensitive key collisions in JSON dictionaries
    const seenLower = new Map();
    const collisions = [];
    for (const k of Object.keys(merged)) {
      const lk = k.toLowerCase();
      if (seenLower.has(lk)) {
        collisions.push(`${JSON.stringify(seenLower.get(lk))} vs ${JSON.stringify(k)}`);
      } else {
        seenLower.set(lk, k);
      }
    }
    if (collisions.length > 0) {
      throw new Error(
        `Case-insensitive i18n key collision(s) detected: ${collisions.join(", ")}`
      );
    }
  }

  const jsonText = JSON.stringify(merged) + "\n";
  const outPath = path.join(outCoreDir, "i18n.json");
  if (!checkOnly) {
    fs.mkdirSync(outCoreDir, { recursive: true });
    fs.writeFileSync(outPath, jsonText, "utf8");
  }
  const bytes = Buffer.byteLength(jsonText, "utf8");
  console.log(
    `✓ i18n ${checkOnly ? "checked" : "built"} [edition=${edition}]: ${Object.keys(merged).length} entries -> ${path.relative(REPO_ROOT, outPath)} (${bytes} B)`
  );
  return { bytes, entryCount: Object.keys(merged).length };
}

function collectWallpaperDataUris(bundle) {
  const mimeByExt = {
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
  };
  const out = {};
  for (const theme of bundle.themes || []) {
    if (!theme.wallpapers) continue;
    for (const wp of Object.values(theme.wallpapers)) {
      if (!wp?.src || out[wp.src]) continue;
      const fileName = path.basename(wp.src);
      const absPath = path.join(ASSETS_SRC_DIR, fileName);
      if (!fs.existsSync(absPath)) {
        throw new Error(`Missing wallpaper asset for runtime inline: ${absPath}`);
      }
      const ext = path.extname(fileName).toLowerCase();
      const mime = mimeByExt[ext] || "application/octet-stream";
      const b64 = fs.readFileSync(absPath).toString("base64");
      out[wp.src] = `data:${mime};base64,${b64}`;
    }
  }
  return out;
}

const REGEX_PRECEDING_KEYWORDS = new Set([
  "return",
  "case",
  "throw",
  "else",
  "do",
  "typeof",
  "void",
  "delete",
  "in",
  "instanceof",
  "new",
  "yield",
  "await",
  "of",
]);

const SENTINEL_JS_COMMENT_RE = /^\/\*\s*__AG_[A-Z0-9_]+__\s*\*\/$/;

/**
 * Template-literal-safe & regex-literal-safe JS compactor:
 * - Strips leading indentation, blank lines, pure `//` comment lines, and standalone non-sentinel `/* ... *\/` lines
 * - Never alters content inside template literals, quoted strings, or regex literals
 * - Preserves every `/* __AG_* *\/` module-stripping sentinel verbatim
 */
function compactRuntimeJs(src) {
  const lines = src.split("\n");
  const out = [];
  let inBlockComment = false;
  let inLineContQuote = "";
  const tplStack = [];

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const rawLine = lines[lineIdx];
    const inTemplateText = tplStack.length > 0 && tplStack[tplStack.length - 1].exprDepth < 0;
    const startsInCode = !inBlockComment && !inLineContQuote && !inTemplateText;

    if (startsInCode) {
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed.startsWith("//")) continue;
      if (
        trimmed.startsWith("/*") &&
        trimmed.endsWith("*/") &&
        trimmed.indexOf("*/") === trimmed.length - 2 &&
        !SENTINEL_JS_COMMENT_RE.test(trimmed)
      ) {
        continue;
      }
    }

    const emitLine = startsInCode ? rawLine.trimStart() : rawLine;
    let i = 0;
    const n = rawLine.length;
    let quote = inLineContQuote;
    inLineContQuote = "";
    let canStartRegex = true;

    while (i < n) {
      const ch = rawLine[i];

      if (inBlockComment) {
        const endIdx = rawLine.indexOf("*/", i);
        if (endIdx < 0) {
          i = n;
        } else {
          inBlockComment = false;
          i = endIdx + 2;
        }
        continue;
      }

      if (quote) {
        if (ch === "\\") {
          if (i + 1 >= n) {
            inLineContQuote = quote;
            break;
          }
          i += 2;
          continue;
        }
        if (ch === quote) {
          quote = "";
          canStartRegex = false;
        }
        i++;
        continue;
      }

      if (tplStack.length > 0 && tplStack[tplStack.length - 1].exprDepth < 0) {
        if (ch === "\\") {
          i += 2;
          continue;
        }
        if (ch === "`") {
          tplStack.pop();
          canStartRegex = false;
          i++;
          continue;
        }
        if (ch === "$" && rawLine[i + 1] === "{") {
          tplStack[tplStack.length - 1].exprDepth = 0;
          canStartRegex = true;
          i += 2;
          continue;
        }
        i++;
        continue;
      }

      if (/\s/.test(ch)) {
        i++;
        continue;
      }

      if (ch === "/" && rawLine[i + 1] === "/") {
        break;
      }
      if (ch === "/" && rawLine[i + 1] === "*") {
        const endIdx = rawLine.indexOf("*/", i + 2);
        if (endIdx < 0) {
          inBlockComment = true;
          break;
        }
        i = endIdx + 2;
        continue;
      }
      if (ch === "'" || ch === '"') {
        quote = ch;
        i++;
        continue;
      }
      if (ch === "`") {
        tplStack.push({ exprDepth: -1 });
        i++;
        continue;
      }
      if (ch === "/" && canStartRegex) {
        // Consume regex literal to avoid misreading backticks/quotes inside /.../
        i++;
        let inCharClass = false;
        while (i < n) {
          const rc = rawLine[i];
          if (rc === "\\") {
            i += 2;
            continue;
          }
          if (rc === "[") inCharClass = true;
          else if (rc === "]") inCharClass = false;
          else if (rc === "/" && !inCharClass) {
            i++;
            while (i < n && /[a-z]/i.test(rawLine[i])) i++;
            break;
          }
          i++;
        }
        canStartRegex = false;
        continue;
      }

      if (ch === "{" && tplStack.length > 0 && tplStack[tplStack.length - 1].exprDepth >= 0) {
        tplStack[tplStack.length - 1].exprDepth++;
        canStartRegex = true;
        i++;
        continue;
      }
      if (ch === "}" && tplStack.length > 0 && tplStack[tplStack.length - 1].exprDepth >= 0) {
        if (tplStack[tplStack.length - 1].exprDepth === 0) {
          tplStack[tplStack.length - 1].exprDepth = -1;
        } else {
          tplStack[tplStack.length - 1].exprDepth--;
        }
        canStartRegex = true;
        i++;
        continue;
      }

      if (/[A-Za-z_$]/.test(ch)) {
        let j = i + 1;
        while (j < n && /[A-Za-z0-9_$]/.test(rawLine[j])) j++;
        const word = rawLine.slice(i, j);
        canStartRegex = REGEX_PRECEDING_KEYWORDS.has(word);
        i = j;
        continue;
      }
      if (/[0-9]/.test(ch)) {
        let j = i + 1;
        while (j < n && /[0-9a-fA-FxXoObBn._]/.test(rawLine[j])) j++;
        canStartRegex = false;
        i = j;
        continue;
      }

      if (ch === ")" || ch === "]") {
        canStartRegex = false;
      } else {
        canStartRegex = true;
      }
      i++;
    }

    out.push(emitLine);
  }

  if (tplStack.length !== 0 || inBlockComment || inLineContQuote) {
    throw new Error(
      `compactRuntimeJs scanner ended unbalanced (tplStack=${tplStack.length}, inBlockComment=${inBlockComment}, quote=${inLineContQuote})`
    );
  }
  return out.join("\n") + "\n";
}

const EN_I18N_STUB = [
  "  // ============================================================================",
  "  // 4. International English Edition — Zero DOM Translation Overhead Stub",
  "  // ============================================================================",
  "  const DICT = Object.create(null);",
  "  if (document.documentElement) {",
  "    document.documentElement.setAttribute('data-ag-lang', 'en');",
  "  }",
  "",
].join("\n");

function buildRuntime({ checkOnly = false, edition = "zh" } = {}) {
  if (!fs.existsSync(OUT_BUNDLE_PATH)) {
    compileTokens({ checkOnly: false, quiet: true });
  }
  const bundle = JSON.parse(fs.readFileSync(OUT_BUNDLE_PATH, "utf8"));
  const wallpaperDataUris = collectWallpaperDataUris(bundle);

  const runtimeDir = path.join(REPO_ROOT, "src", "runtime");
  const files = fs
    .readdirSync(runtimeDir)
    .filter((f) => f.endsWith(".js"))
    .sort();
  if (files.length === 0) {
    throw new Error("No runtime source modules found in src/runtime/");
  }

  const chunks = files.map((f) => {
    if (edition === "en" && f === "07-i18n-engine.js") {
      return EN_I18N_STUB;
    }
    return fs.readFileSync(path.join(runtimeDir, f), "utf8");
  });

  let assembled = chunks.join("\n");
  if (!assembled.includes("__AG_THEMES_BUNDLE__")) {
    throw new Error("Runtime source missing __AG_THEMES_BUNDLE__ placeholder");
  }
  if (!assembled.includes("__AG_WALLPAPER_DATA_URIS__")) {
    throw new Error("Runtime source missing __AG_WALLPAPER_DATA_URIS__ placeholder");
  }

  assembled = assembled
    .replace("__AG_THEMES_BUNDLE__", () => JSON.stringify(bundle))
    .replace("__AG_WALLPAPER_DATA_URIS__", () => JSON.stringify(wallpaperDataUris));

  const rawBytes = Buffer.byteLength(assembled, "utf8");
  assembled = compactRuntimeJs(assembled);

  for (const sentinel of REQUIRED_RUNTIME_SENTINELS) {
    if (!assembled.includes(sentinel)) {
      throw new Error(`Compiled runtime missing required sentinel: ${sentinel}`);
    }
  }
  if (!assembled.trimEnd().endsWith("})(__AG_BOOT_PAYLOAD__);")) {
    throw new Error("Compiled runtime must end with `})(__AG_BOOT_PAYLOAD__);`");
  }

  // Verify JavaScript syntax with real V8 parser (both template & hydrated boot payload)
  new vm.Script(assembled, { filename: "core/runtime.js" });
  const hydratedTest = assembled.replace(
    "})(__AG_BOOT_PAYLOAD__);",
    () => `})(${JSON.stringify({ version: "v6.3.10-test", enabled: true, preset: "morandi", darkPreset: "onyx" })});`
  );
  new vm.Script(hydratedTest, { filename: "core/runtime.hydrated.js" });

  const outPath = path.join(outCoreDir, "runtime.js");
  if (!checkOnly) {
    fs.mkdirSync(outCoreDir, { recursive: true });
    fs.writeFileSync(outPath, assembled, "utf8");
  }
  const bytes = Buffer.byteLength(assembled, "utf8");
  console.log(
    `✓ Runtime ${checkOnly ? "checked" : "built"} [edition=${edition}]: ${files.length} modules + ${bundle.themes.length} SSoT themes -> ${path.relative(REPO_ROOT, outPath)} (${bytes} B, compacted from ${rawBytes} B)`
  );
  return { bytes, moduleCount: files.length };
}

function syncExternalPluginsForEdition({ checkOnly = false, edition = "zh" } = {}) {
  const defaultCoreDir = path.resolve(REPO_ROOT, "core");
  if (checkOnly || path.resolve(outCoreDir) === defaultCoreDir) return;
  const targetPluginsDir = path.resolve(outCoreDir, "..", "plugins");
  const srcPluginsDir = path.join(REPO_ROOT, "plugins");
  if (!fs.existsSync(srcPluginsDir)) return;

  fs.mkdirSync(targetPluginsDir, { recursive: true });
  for (const name of ["chuanban-antigravity-themes", "chuanban-token-analytics"]) {
    const src = path.join(srcPluginsDir, name);
    const dst = path.join(targetPluginsDir, name);
    if (!fs.existsSync(src)) continue;
    fs.rmSync(dst, { recursive: true, force: true });
    fs.cpSync(src, dst, { recursive: true });
  }

  if (edition === "en") {
    const scDir = path.join(targetPluginsDir, "chuanban-token-analytics", "sidecars", "token_analytics");
    const scJsonPath = path.join(scDir, "sidecar.json");
    if (fs.existsSync(scJsonPath)) {
      const sc = JSON.parse(fs.readFileSync(scJsonPath, "utf8"));
      sc.display_name = "Token Analytics";
      sc.description =
        "Read-only local SQLite Token Analytics dashboard (26-week heatmap, equiv. cost, models & quota pools, scenarios, projects, subagents & offline API cost estimation).";
      if (sc.ui_config) {
        sc.ui_config.display_name = "Token Analytics";
        if (Array.isArray(sc.ui_config.views)) {
          for (const v of sc.ui_config.views) {
            if (v && typeof v === "object") v.title = "Token Analytics";
          }
        }
      }
      fs.writeFileSync(scJsonPath, JSON.stringify(sc, null, 2) + "\n", "utf8");
    }
    const indexHtmlPath = path.join(scDir, "index.html");
    if (fs.existsSync(indexHtmlPath)) {
      let html = fs.readFileSync(indexHtmlPath, "utf8");
      html = html
        .replace('<html lang="zh-CN">', '<html lang="en">')
        .replace("<title>Token 统计</title>", "<title>Token Analytics</title>")
        .replace('<h1 id="brand-title" class="brand-title">Token 统计</h1>', '<h1 id="brand-title" class="brand-title">Token Analytics</h1>')
        .replace(
          'title="数据源：只读扫描本机 ~/.gemini/antigravity（正式版）与 antigravity-insiders（预览版）App 会话库、antigravity-cli（CLI）的 conversations/*.db 与 conversation_summaries.db；默认零网络请求，仅在点击「实时配额」时执行一次官方 agy usage --json">默认纯本地离线解析会话数据库；实时配额仅在手动点击时按需调用官方 CLI（绝不后台轮询）</p>',
          'title="Read-only scan of local ~/.gemini/antigravity (Stable) &amp; antigravity-insiders (Insiders) App conversation stores plus antigravity-cli (CLI) conversations/*.db and conversation_summaries.db; offline by default, runs official agy usage --json only when you click Live Quota">Offline local database analytics by default; live quota only queries official CLI on manual click (zero polling)</p>'
        )
        .replace('<span id="quota-toggle-label">实时配额</span>', '<span id="quota-toggle-label">Live Quota</span>');
      fs.writeFileSync(indexHtmlPath, html, "utf8");
    }
  }
  console.log(
    `✓ Synced plugins [edition=${edition}] -> ${path.relative(REPO_ROOT, targetPluginsDir)} (sidecar title: ${edition === "en" ? "Token Analytics" : "Token 统计"})`
  );
}

function verifySidecarPlugin({ checkOnly = false, edition = "zh" } = {}) {
  const sidecarDir = path.join(REPO_ROOT, "plugins", "chuanban-token-analytics");
  const pluginMeta = JSON.parse(fs.readFileSync(path.join(sidecarDir, "plugin.json"), "utf8"));
  const scMeta = JSON.parse(
    fs.readFileSync(path.join(sidecarDir, "sidecars", "token_analytics", "sidecar.json"), "utf8")
  );
  if (pluginMeta.name !== "chuanban-token-analytics") {
    throw new Error(`Unexpected sidecar plugin name: ${pluginMeta.name}`);
  }
  if (!scMeta.has_web_ui || scMeta.ui_config?.views?.[0]?.entrypoint !== "SIDECAR_UI_ENTRYPOINT_AUX_PANE") {
    throw new Error("Sidecar sidecar.json must declare SIDECAR_UI_ENTRYPOINT_AUX_PANE");
  }
  const appJs = fs.readFileSync(path.join(sidecarDir, "sidecars", "token_analytics", "app.js"), "utf8");
  new vm.Script(appJs, { filename: "plugins/chuanban-token-analytics/sidecars/token_analytics/app.js" });
  console.log(
    `✓ Sidecar verified: ${pluginMeta.name}@${pluginMeta.version} (title="${scMeta.display_name}", SIDECAR_UI_ENTRYPOINT_AUX_PANE)`
  );
  syncExternalPluginsForEdition({ checkOnly, edition });
}

console.log(`=== Chuanban v6.2.0 Build Pipeline [target=${target}, edition=${edition}, mode=${checkOnly ? "check" : "emit"}] ===`);
if (target === "all" || target === "tokens") {
  compileTokens({ checkOnly });
}
if (target === "all" || target === "sidecar") {
  verifySidecarPlugin({ checkOnly, edition });
}
if (target === "all" || target === "i18n") {
  buildI18n({ checkOnly, edition });
}
if (target === "all" || target === "styles") {
  buildStyles({ checkOnly });
}
if (target === "all" || target === "runtime") {
  buildRuntime({ checkOnly, edition });
}
console.log("=== Build Pipeline Succeeded ===");
