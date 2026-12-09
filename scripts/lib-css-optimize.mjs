/**
 * Build-time Blink CSS selector bucket optimizer & lossless minifier (`scripts/lib-css-optimize.mjs`)
 *
 * Moved out of `core/daemon.mjs` so `core/theme.css` is pre-compiled once at build time
 * instead of re-parsing 150 KB of CSS in daemon startup heap on every restart/config edit.
 */

function splitCssTopLevel(str, sepChar) {
  const out = [];
  let cur = "";
  let p = 0;
  let b = 0;
  let q = "";
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (q) {
      cur += c;
      if (c === "\\" && i + 1 < str.length) cur += str[++i];
      else if (c === q) q = "";
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      cur += c;
      continue;
    }
    if (c === "(") p++;
    else if (c === ")") p = Math.max(0, p - 1);
    else if (c === "[") b++;
    else if (c === "]") b = Math.max(0, b - 1);
    if (c === sepChar && p === 0 && b === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
      continue;
    }
    cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function consumeCssEscapedIdent(sel, startIdx, allowSlash = false) {
  let i = startIdx;
  const n = sel.length;
  while (i < n) {
    const ch = sel[i];
    if (ch === "\\") {
      i++;
      if (i < n && /[0-9a-fA-F]/.test(sel[i])) {
        let hexCount = 0;
        while (i < n && hexCount < 6 && /[0-9a-fA-F]/.test(sel[i])) {
          i++;
          hexCount++;
        }
        if (i < n && /\s/.test(sel[i])) i++;
      } else if (i < n) {
        i++;
      }
      continue;
    }
    const code = sel.charCodeAt(i);
    if (code >= 128 || /[a-zA-Z0-9_-]/.test(ch) || (allowSlash && ch === "/")) {
      i++;
      continue;
    }
    break;
  }
  return i;
}

function maxSpecificityOfSelectorList(listText) {
  const subs = splitCssTopLevel(listText, ",");
  let maxS = [0, 0, 0];
  for (const sub of subs) {
    const sp = calcCssSpecificity(sub);
    if (
      sp[0] > maxS[0] ||
      (sp[0] === maxS[0] && sp[1] > maxS[1]) ||
      (sp[0] === maxS[0] && sp[1] === maxS[1] && sp[2] > maxS[2])
    ) {
      maxS = sp;
    }
  }
  return maxS;
}

function calcCssSpecificity(sel) {
  let a = 0;
  let b = 0;
  let c = 0;
  let i = 0;
  const n = sel.length;
  while (i < n) {
    const ch = sel[i];
    if (/\s|>|\+|~|\*/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "#") {
      a++;
      i = consumeCssEscapedIdent(sel, i + 1, false);
      continue;
    }
    if (ch === ".") {
      b++;
      i = consumeCssEscapedIdent(sel, i + 1, true);
      continue;
    }
    if (ch === "[") {
      b++;
      i++;
      let q = "";
      while (i < n) {
        if (q) {
          if (sel[i] === "\\") i += 2;
          else {
            if (sel[i] === q) q = "";
            i++;
          }
          continue;
        }
        if (sel[i] === '"' || sel[i] === "'") {
          q = sel[i];
          i++;
          continue;
        }
        if (sel[i] === "]") {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === ":" && sel[i + 1] === ":") {
      c++;
      i += 2;
      let peName = "";
      while (i < n && /[a-zA-Z0-9_-]/.test(sel[i])) peName += sel[i++];
      if (sel[i] === "(") {
        let depth = 1;
        i++;
        let inner = "";
        let q = "";
        while (i < n && depth > 0) {
          const cc = sel[i];
          if (q) {
            inner += cc;
            if (cc === "\\" && i + 1 < n) inner += sel[++i];
            else if (cc === q) q = "";
            i++;
            continue;
          }
          if (cc === '"' || cc === "'") {
            q = cc;
            inner += cc;
            i++;
            continue;
          }
          if (cc === "(") depth++;
          else if (cc === ")") {
            depth--;
            if (depth === 0) {
              i++;
              break;
            }
          }
          inner += cc;
          i++;
        }
        if (peName.toLowerCase() === "slotted") {
          const sp = calcCssSpecificity(inner);
          a += sp[0];
          b += sp[1];
          c += sp[2];
        }
      }
      continue;
    }
    if (ch === ":") {
      i++;
      let name = "";
      while (i < n && /[a-zA-Z0-9_-]/.test(sel[i])) name += sel[i++];
      const lname = name.toLowerCase();
      if (sel[i] === "(") {
        let depth = 1;
        i++;
        let inner = "";
        let q = "";
        while (i < n && depth > 0) {
          const cc = sel[i];
          if (q) {
            inner += cc;
            if (cc === "\\" && i + 1 < n) inner += sel[++i];
            else if (cc === q) q = "";
            i++;
            continue;
          }
          if (cc === '"' || cc === "'") {
            q = cc;
            inner += cc;
            i++;
            continue;
          }
          if (cc === "(") depth++;
          else if (cc === ")") {
            depth--;
            if (depth === 0) {
              i++;
              break;
            }
          }
          inner += cc;
          i++;
        }
        if (lname === "where") {
          // 0 specificity
        } else if (lname === "is" || lname === "not" || lname === "has") {
          const maxS = maxSpecificityOfSelectorList(inner);
          a += maxS[0];
          b += maxS[1];
          c += maxS[2];
        } else if (lname === "nth-child" || lname === "nth-last-child") {
          b++;
          const ofMatch = inner.match(/^[\s\S]*?\bof\s+([\s\S]+)$/i);
          if (ofMatch && ofMatch[1]) {
            const maxS = maxSpecificityOfSelectorList(ofMatch[1]);
            a += maxS[0];
            b += maxS[1];
            c += maxS[2];
          }
        } else {
          b++;
        }
      } else if (
        lname === "before" ||
        lname === "after" ||
        lname === "first-line" ||
        lname === "first-letter"
      ) {
        c++;
      } else {
        b++;
      }
      continue;
    }
    if (/[a-zA-Z]/.test(ch) || sel.charCodeAt(i) >= 128 || ch === "\\") {
      c++;
      i = consumeCssEscapedIdent(sel, i, false);
      continue;
    }
    i++;
  }
  return [a, b, c];
}

function cmpCssSpecificity(s1, s2) {
  return s1[0] - s2[0] || s1[1] - s2[1] || s1[2] - s2[2];
}

function splitRightmostCompound(sel) {
  let lastBreak = -1;
  let p = 0;
  let b = 0;
  let q = "";
  for (let i = 0; i < sel.length; i++) {
    const c = sel[i];
    if (q) {
      if (c === "\\") i++;
      else if (c === q) q = "";
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      continue;
    }
    if (c === "(") p++;
    else if (c === ")") p = Math.max(0, p - 1);
    else if (c === "[") b++;
    else if (c === "]") b = Math.max(0, b - 1);
    else if (p === 0 && b === 0 && (/\s/.test(c) || c === ">" || c === "+" || c === "~")) lastBreak = i;
  }
  if (lastBreak < 0) return { prefix: "", rightmost: sel.trim() };
  return { prefix: sel.slice(0, lastBreak + 1), rightmost: sel.slice(lastBreak + 1).trim() };
}

function hasOuterBlinkBucketAnchor(rm) {
  let stripped = "";
  let p = 0;
  let q = "";
  for (let i = 0; i < rm.length; i++) {
    const c = rm[i];
    if (q) {
      if (p === 0) stripped += c;
      if (c === "\\" && i + 1 < rm.length) {
        const nx = rm[++i];
        if (p === 0) stripped += nx;
      } else if (c === q) q = "";
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      if (p === 0) stripped += c;
      continue;
    }
    if (c === "(") {
      p++;
      continue;
    }
    if (c === ")") {
      p = Math.max(0, p - 1);
      continue;
    }
    if (p === 0) stripped += c;
  }
  const base = stripped.replace(/::?[a-zA-Z0-9_-]+/g, "").trim();
  if (!base || base === "*") return false;
  if (/#[a-zA-Z0-9_\\-]+/.test(base)) return true;
  if (/\.[a-zA-Z0-9_\\/-]+/.test(base)) return true;
  if (/^[a-zA-Z][a-zA-Z0-9-]*/.test(base)) return true;
  const attrs = base.match(/\[[^\]]+\]/g) || [];
  if (attrs.some((attr) => !/^\[class\*=/.test(attr))) return true;
  return false;
}

function hasTopLevelCssCombinator(sel) {
  const s = sel.trim();
  let p = 0;
  let b = 0;
  let q = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === "\\") i++;
      else if (c === q) q = "";
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      continue;
    }
    if (c === "(") p++;
    else if (c === ")") p = Math.max(0, p - 1);
    else if (c === "[") b++;
    else if (c === "]") b = Math.max(0, b - 1);
    else if (p === 0 && b === 0 && (/\s/.test(c) || c === ">" || c === "+" || c === "~")) return true;
  }
  return false;
}

function makeCssSpecificityPad(da, db, dc) {
  if (da === 0 && db === 0 && dc === 0) return "";
  const tagPad = dc > 0 ? Array(dc).fill("ag-s").join(" ") : "";
  const attrPad = "#__ag_s".repeat(da) + ".__ag_s".repeat(db);
  return `:is(*, ${tagPad + attrPad})`;
}

function unwrapRightmostIsSelector(sel) {
  const { prefix, rightmost } = splitRightmostCompound(sel);
  if (hasOuterBlinkBucketAnchor(rightmost)) return [sel];
  if (!rightmost.startsWith(":is(")) return [sel];
  let depth = 0;
  let q = "";
  let closeIdx = -1;
  for (let i = 3; i < rightmost.length; i++) {
    const c = rightmost[i];
    if (q) {
      if (c === "\\") i++;
      else if (c === q) q = "";
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      continue;
    }
    if (c === "(") depth++;
    else if (c === ")") {
      depth--;
      if (depth === 0) {
        closeIdx = i;
        break;
      }
    }
  }
  if (closeIdx < 0) return [sel];
  const inner = rightmost.slice(4, closeIdx);
  const suffix = rightmost.slice(closeIdx + 1);
  const branches = splitCssTopLevel(inner, ",");
  const origInnerSpec = calcCssSpecificity(`:is(${inner})`);
  const fullOrigSpec = calcCssSpecificity(sel);
  const trimmedPrefix = prefix.trim();
  const prefixSplitMatch = trimmedPrefix ? prefix.match(/^([\s\S]*?)(\s*[>+~]\s*|\s+)$/) : null;

  const expanded = [];
  const leftoverMixed = [];
  for (const br of branches) {
    if (
      (trimmedPrefix && hasTopLevelCssCombinator(br)) ||
      /::|(?:^|:)(?:before|after|first-line|first-letter)\b/i.test(br)
    ) {
      leftoverMixed.push(br);
      continue;
    }
    const directBase = `${prefix}${br}${suffix}`;
    const directSpec = calcCssSpecificity(directBase);
    const da1 = fullOrigSpec[0] - directSpec[0];
    const db1 = fullOrigSpec[1] - directSpec[1];
    const dc1 = fullOrigSpec[2] - directSpec[2];
    if (da1 >= 0 && db1 >= 0 && dc1 >= 0) {
      const candidate = `${prefix}${br}${makeCssSpecificityPad(da1, db1, dc1)}${suffix}`;
      if (cmpCssSpecificity(calcCssSpecificity(candidate), fullOrigSpec) === 0) {
        for (const sub of unwrapRightmostIsSelector(candidate)) expanded.push(sub);
        continue;
      }
    }
    if (prefixSplitMatch && prefixSplitMatch[1] && prefixSplitMatch[1].trim()) {
      const borrowedPrefix = `:where(${prefixSplitMatch[1].trim()})${prefixSplitMatch[2]}`;
      const borrowedBase = `${borrowedPrefix}${br}${suffix}`;
      const borrowedSpec = calcCssSpecificity(borrowedBase);
      const da2 = fullOrigSpec[0] - borrowedSpec[0];
      const db2 = fullOrigSpec[1] - borrowedSpec[1];
      const dc2 = fullOrigSpec[2] - borrowedSpec[2];
      if (da2 >= 0 && db2 >= 0 && dc2 >= 0) {
        const candidate = `${borrowedPrefix}${br}${makeCssSpecificityPad(da2, db2, dc2)}${suffix}`;
        if (cmpCssSpecificity(calcCssSpecificity(candidate), fullOrigSpec) === 0) {
          for (const sub of unwrapRightmostIsSelector(candidate)) expanded.push(sub);
          continue;
        }
      }
    }
    leftoverMixed.push(br);
  }
  if (leftoverMixed.length > 0) {
    const tagPad = origInnerSpec[2] > 0 ? Array(origInnerSpec[2]).fill("ag-s").join(" ") : "";
    const attrPad = "#__ag_s".repeat(origInnerSpec[0]) + ".__ag_s".repeat(origInnerSpec[1]);
    const dummy = tagPad + attrPad;
    const groupInner = dummy ? [...leftoverMixed, dummy].join(", ") : leftoverMixed.join(", ");
    expanded.push(`${prefix}:is(${groupInner})${suffix}`);
  }
  return expanded;
}

export function optimizeCssForBlinkBuckets(src) {
  if (!src) return "";
  let out = "";
  let i = 0;
  const n = src.length;
  while (i < n) {
    if (/\s/.test(src[i])) {
      out += src[i++];
      continue;
    }
    if (src[i] === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      if (end < 0) {
        out += src.slice(i);
        break;
      }
      out += src.slice(i, end + 2);
      i = end + 2;
      continue;
    }
    let p = 0;
    let b = 0;
    let q = "";
    const start = i;
    while (i < n) {
      const ch = src[i];
      if (q) {
        if (ch === "\\") i += 2;
        else {
          if (ch === q) q = "";
          i++;
        }
        continue;
      }
      if (ch === '"' || ch === "'") {
        q = ch;
        i++;
        continue;
      }
      if (ch === "/" && src[i + 1] === "*") {
        const end = src.indexOf("*/", i + 2);
        i = end < 0 ? n : end + 2;
        continue;
      }
      if (ch === "(") p++;
      else if (ch === ")") p = Math.max(0, p - 1);
      else if (ch === "[") b++;
      else if (ch === "]") b = Math.max(0, b - 1);
      else if (p === 0 && b === 0 && (ch === "{" || ch === ";")) break;
      i++;
    }
    const header = src.slice(start, i).trim();
    if (i >= n) {
      out += src.slice(start);
      break;
    }
    if (src[i] === ";") {
      out += src.slice(start, i + 1);
      i++;
      continue;
    }
    const bodyStart = i;
    let cDepth = 0;
    while (i < n) {
      const ch = src[i];
      if (q) {
        if (ch === "\\") i += 2;
        else {
          if (ch === q) q = "";
          i++;
        }
        continue;
      }
      if (ch === '"' || ch === "'") {
        q = ch;
        i++;
        continue;
      }
      if (ch === "/" && src[i + 1] === "*") {
        const end = src.indexOf("*/", i + 2);
        i = end < 0 ? n : end + 2;
        continue;
      }
      if (ch === "{") cDepth++;
      else if (ch === "}") {
        cDepth--;
        if (cDepth === 0) {
          i++;
          break;
        }
      }
      i++;
    }
    const body = src.slice(bodyStart, i);
    if (header.startsWith("@media") || header.startsWith("@supports")) {
      const innerBody = body.slice(1, -1);
      out += `${header} {${optimizeCssForBlinkBuckets(innerBody)}}`;
    } else if (header.startsWith("@") || header === ":root") {
      out += `${header} ${body}`;
    } else {
      const cleanHeader = header.replace(/\/\*[\s\S]*?\*\//g, "");
      const subs = splitCssTopLevel(cleanHeader, ",");
      if (subs.length === 0) continue;
      const nextSubs = [];
      for (const sub of subs) {
        for (const u of unwrapRightmostIsSelector(sub)) nextSubs.push(u);
      }
      out += `${nextSubs.join(",\n")} ${body}`;
    }
  }
  return out;
}

const SENTINEL_COMMENT_RE = /^\/\*\s*__AG_[A-Z0-9_]+__\s*\*\/$/;

/**
 * Lossless CSS minifier:
 * - Preserves every `/* __AG_* *\/` sentinel comment on its own line
 * - Strips all non-sentinel comments
 * - Collapses redundant whitespace/newlines outside strings and `url(...)`
 * - Preserves spaces inside selectors, `calc(...)`, `color-mix(...)`, `var(--x, )`, and attribute selectors
 */
export function minifyCompiledCss(src) {
  if (!src) return "";
  let out = "";
  let i = 0;
  const n = src.length;
  let q = "";
  let pendingSpace = false;

  const flushSpaceIfNeeded = (nextCh) => {
    if (!pendingSpace) return;
    pendingSpace = false;
    if (!out) return;
    const prevCh = out[out.length - 1];
    if (prevCh === "\n" || prevCh === "{" || prevCh === "}" || prevCh === ";") return;
    if (nextCh === "{" || nextCh === "}" || nextCh === ";") return;
    out += " ";
  };

  while (i < n) {
    const ch = src[i];
    if (q) {
      out += ch;
      if (ch === "\\" && i + 1 < n) out += src[++i];
      else if (ch === q) q = "";
      i++;
      continue;
    }

    // Preserve url(...) verbatim to protect data URIs and unquoted URLs
    if (
      (ch === "u" || ch === "U") &&
      src.slice(i, i + 4).toLowerCase() === "url("
    ) {
      flushSpaceIfNeeded("u");
      let j = i + 4;
      let uq = "";
      while (j < n) {
        const uc = src[j];
        if (uq) {
          if (uc === "\\") {
            j += 2;
            continue;
          }
          if (uc === uq) uq = "";
          j++;
          continue;
        }
        if (uc === '"' || uc === "'") {
          uq = uc;
          j++;
          continue;
        }
        if (uc === ")") {
          j++;
          break;
        }
        j++;
      }
      out += src.slice(i, j);
      i = j;
      continue;
    }

    if (ch === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      const rawComment = end < 0 ? src.slice(i) : src.slice(i, end + 2);
      i = end < 0 ? n : end + 2;
      if (SENTINEL_COMMENT_RE.test(rawComment.trim())) {
        pendingSpace = false;
        if (out && !out.endsWith("\n")) out += "\n";
        out += rawComment.trim() + "\n";
      } else if (!pendingSpace && out && i < n) {
        const prevCh = out[out.length - 1];
        const nextCh = src[i];
        if (/[A-Za-z0-9_%-]/.test(prevCh) && /[A-Za-z0-9_%-]/.test(nextCh)) {
          pendingSpace = true;
        }
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      flushSpaceIfNeeded(ch);
      q = ch;
      out += ch;
      i++;
      continue;
    }

    if (/\s/.test(ch)) {
      pendingSpace = true;
      i++;
      continue;
    }

    if (ch === "{" || ch === ";" || ch === "}") {
      pendingSpace = false;
      out += ch;
      if (ch === "}") out += "\n";
      i++;
      continue;
    }

    flushSpaceIfNeeded(ch);
    out += ch;
    i++;
  }

  return out.replace(/\n{2,}/g, "\n").trim() + "\n";
}
