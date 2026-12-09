#!/usr/bin/env node
/**
 * Step 5 Verification Suite: macOS M1/M2 Auto-Takeover & Level-Triggered Robustness
 *
 * Verifies that failure modes causing "one-strike permanent blacklisting"
 * are eliminated while strictly preserving active-conversation, in-agent safety guards,
 * and macOS-only / zero-private-quota-RPC fork invariants.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const daemonSrc = fs.readFileSync(path.join(ROOT, 'core', 'daemon.mjs'), 'utf8');
const installSrc = fs.readFileSync(path.join(ROOT, 'install.mjs'), 'utf8');

function extractSlice(src, startMarker, endMarker) {
  const s = src.indexOf(startMarker);
  assert.ok(s !== -1, `Missing start marker: ${startMarker}`);
  const e = src.indexOf(endMarker, s);
  assert.ok(e !== -1, `Missing end marker: ${endMarker}`);
  return src.slice(s, e);
}

// 1. Extract & unit-test daemon.mjs M2 guard + WAL + dynamic window state machine in an isolated VM
const guardSlice = extractSlice(
  daemonSrc,
  'const CDP_RELAUNCH_GUARD_FILE =',
  'function parsePosixEtimeSeconds'
);
const walSlice = extractSlice(
  daemonSrc,
  'function hasSustainedConversationWalActivity(',
  'function tokenizeRelaunchCmdLine('
);

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-m1m2-verify-'));
const convDir = path.join(tmpRoot, 'conversations');
fs.mkdirSync(convDir, { recursive: true });

let fakeProcessUptime = 120;
let fakeOsUptime = 3600;

const sandbox = {
  path,
  fs,
  os: {
    ...os,
    tmpdir: () => tmpRoot,
    uptime: () => fakeOsUptime
  },
  process: {
    platform: 'darwin',
    uptime: () => fakeProcessUptime
  },
  Date,
  Map,
  Set,
  Math,
  Number,
  String,
  Boolean,
  Array,
  JSON,
  RUN_ONCE: false,
  readJsonSafe(p, fallback) {
    try {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
      return fallback;
    }
  },
  writePrivateFileSync(filePath, data, encoding = 'utf8', mode = 0o600) {
    fs.writeFileSync(filePath, data, typeof data === 'string' ? { encoding, mode } : { mode });
    try {
      fs.chmodSync(filePath, mode);
    } catch {}
  }
};

vm.createContext(sandbox);
vm.runInContext(
  `${guardSlice}\n${walSlice}\nglobalThis.__exports = { evaluateCdpRelaunchGuard, markChannelRelaunchCdpConfirmed, normalizeChannelGuardState, hasSustainedConversationWalActivity, computeColdStartTakeoverWindowSec, walSnapshotByFile, CDP_RELAUNCH_GUARD_FILE };`,
  sandbox
);
const api = sandbox.__exports;

try {
  // Test A: 5 healthy confirmed user restarts within 5 minutes MUST ALL BE ALLOWED (no false 3x burst-limit)
  {
    const now = Date.now();
    const guard = {
      byChannel: {
        stable: {
          lastRelaunchAtMs: now - 6000,
          cdpConfirmedAtMs: now - 3500,
          unconfirmedStreak: 0,
          recentRelaunchTimestamps: [now - 240000, now - 180000, now - 120000, now - 60000, now - 6000]
        }
      }
    };
    const res = api.evaluateCdpRelaunchGuard(guard, 'stable', 42424, now, 30000);
    assert.equal(res.action, 'allow', `5th healthy confirmed restart should be allowed, got ${JSON.stringify(res)}`);
  }

  // Test B: 3 consecutive UNCONFIRMED failed relaunches MUST trip circuit breaker to prevent infinite crash loops
  {
    const now = Date.now();
    const guard = {
      byChannel: {
        stable: {
          lastRelaunchAtMs: now - 25000,
          cdpConfirmedAtMs: 0,
          unconfirmedStreak: 3,
          recentRelaunchTimestamps: [now - 90000, now - 55000, now - 25000]
        }
      }
    };
    const res = api.evaluateCdpRelaunchGuard(guard, 'stable', 42425, now, 30000);
    assert.equal(res.action, 'exempt');
    assert.equal(res.reason, 'unconfirmed-streak-limit');
  }

  // Test C: Unconfirmed relaunch 10s ago (10s remaining cooldown) inside 35s window MUST DEFER, NEVER permanently exempt!
  {
    const now = Date.now();
    const guard = {
      byChannel: {
        stable: {
          lastRelaunchAtMs: now - 10000,
          cdpConfirmedAtMs: 0,
          unconfirmedStreak: 1,
          recentRelaunchTimestamps: [now - 10000]
        }
      }
    };
    const res = api.evaluateCdpRelaunchGuard(guard, 'stable', 42426, now, 28000);
    assert.equal(res.action, 'defer', `Cooldown inside 35s window must defer instead of permanently blacklisting: ${JSON.stringify(res)}`);
  }

  // Test D: markChannelRelaunchCdpConfirmed resets unconfirmedStreak to 0 on disk with 0600 permissions
  {
    const now = Date.now();
    fs.writeFileSync(
      api.CDP_RELAUNCH_GUARD_FILE,
      JSON.stringify({
        lastRelaunchAtMs: now - 2000,
        lastChannel: 'stable',
        byChannel: {
          stable: {
            lastRelaunchAtMs: now - 2000,
            cdpConfirmedAtMs: 0,
            unconfirmedStreak: 2,
            recentRelaunchTimestamps: [now - 30000, now - 2000]
          }
        }
      }),
      'utf8'
    );
    api.markChannelRelaunchCdpConfirmed('stable');
    const saved = JSON.parse(fs.readFileSync(api.CDP_RELAUNCH_GUARD_FILE, 'utf8'));
    assert.equal(saved.byChannel.stable.unconfirmedStreak, 0);
    assert.ok(saved.byChannel.stable.cdpConfirmedAtMs > saved.byChannel.stable.lastRelaunchAtMs);
    assert.equal(fs.statSync(api.CDP_RELAUNCH_GUARD_FILE).mode & 0o077, 0, 'Guard file must stay 0600 private');
  }

  // Test E: Cold-boot .db-wal single restoration touch (< 4.5s after procBirthMs) MUST NOT block cold-start takeover,
  // while multi-tick streaming growth MUST trigger temporary deferral!
  {
    const ep = { channel: 'stable', conversationsDir: convDir, portFile: path.join(tmpRoot, 'DevToolsActivePort') };
    const walFile = path.join(convDir, 'restore-session.db-wal');
    const procBirthMs = Date.now() - 2200;
    fs.writeFileSync(walFile, Buffer.alloc(8192, 1));
    const singleTouchTime = new Date(procBirthMs + 1500);
    fs.utimesSync(walFile, singleTouchTime, singleTouchTime);

    assert.equal(
      api.hasSustainedConversationWalActivity(ep, 12, procBirthMs),
      false,
      'Single cold-boot WAL touch within 4.5s of process start must not block takeover'
    );

    fs.writeFileSync(walFile, Buffer.alloc(16384, 2));
    const streamTime = new Date(Date.now());
    fs.utimesSync(walFile, streamTime, streamTime);
    assert.equal(
      api.hasSustainedConversationWalActivity(ep, 12, procBirthMs),
      true,
      'Growing WAL across ticks must be recognized as active streaming'
    );

    const idlePast = new Date(Date.now() - 13500);
    fs.utimesSync(walFile, idlePast, idlePast);
    assert.equal(
      api.hasSustainedConversationWalActivity(ep, 12, procBirthMs),
      false,
      'Once WAL has been idle >12s, takeover must unblock'
    );

    // Subsequent process restart regression check
    const oldSnap = api.walSnapshotByFile.get(walFile);
    assert.ok(oldSnap, 'Expected prior WAL snapshot from previous process');
    api.walSnapshotByFile.set(walFile, { ...oldSnap, seenAtMs: Date.now() - 8000, growthCount: 2 });
    const nextProcBirthMs = Date.now() - 2000;
    fs.writeFileSync(walFile, Buffer.alloc(17408, 3));
    const nextColdTouch = new Date(nextProcBirthMs + 1200);
    fs.utimesSync(walFile, nextColdTouch, nextColdTouch);
    assert.equal(
      api.hasSustainedConversationWalActivity(ep, 12, nextProcBirthMs),
      false,
      'Single cold-boot WAL touch on a subsequent process restart must reset stale prior-process growthCount'
    );

    fs.writeFileSync(walFile, Buffer.alloc(24576, 4));
    const nextStreamTime = new Date(Date.now());
    fs.utimesSync(walFile, nextStreamTime, nextStreamTime);
    assert.equal(
      api.hasSustainedConversationWalActivity(ep, 12, nextProcBirthMs),
      true,
      'Multi-tick growth within the same restarted process must still be detected as active streaming'
    );
  }

  // Test F: Dynamic takeover windows cover normal (35s), daemon resurrection (65s), update (90s), and OS boot (120s)
  {
    const ep = { channel: 'stable', conversationsDir: convDir, portFile: path.join(tmpRoot, 'DevToolsActivePort') };
    const oldTime = new Date(Date.now() - 60000);
    fs.utimesSync(path.join(convDir, 'restore-session.db-wal'), oldTime, oldTime);

    fakeOsUptime = 3600;
    fakeProcessUptime = 120;
    assert.deepEqual(
      { ...api.computeColdStartTakeoverWindowSec({ hasUpdatedFlag: false, exePath: '' }, ep) },
      { maxWindowSec: 35, windowMode: 'normal-cold-start' }
    );

    fakeProcessUptime = 5;
    assert.deepEqual(
      { ...api.computeColdStartTakeoverWindowSec({ hasUpdatedFlag: false, exePath: '' }, ep) },
      { maxWindowSec: 65, windowMode: 'daemon-resurrection-catchup' }
    );

    fakeOsUptime = 90;
    assert.deepEqual(
      { ...api.computeColdStartTakeoverWindowSec({ hasUpdatedFlag: false, exePath: '' }, ep) },
      { maxWindowSec: 120, windowMode: 'early-os-boot' }
    );

    assert.deepEqual(
      { ...api.computeColdStartTakeoverWindowSec({ hasUpdatedFlag: true, exePath: '' }, ep) },
      { maxWindowSec: 90, windowMode: 'post-client-update' }
    );
  }

  // Test G: Structural & macOS-only fork security invariants in daemon.mjs, install.mjs & runtime.js
  {
    const m2Block = extractSlice(
      daemonSrc,
      'function maybeAutoRelaunchColdStartWithoutCdp(',
      'function trimDaemonLogsIfNeeded('
    );
    const walIfSlice = extractSlice(
      m2Block,
      'if (hasSustainedConversationWalActivity(',
      'const guard = readJsonSafe('
    );
    assert.ok(
      !walIfSlice.includes('exemptedHostPidByChannel.set') && !walIfSlice.includes('ignoredUnflaggedHostPids.add'),
      'WAL activity handler must NEVER permanently blacklist host PID'
    );

    assert.ok(
      daemonSrc.includes('hasUnreachedConfiguredChannel'),
      'sync() must invoke M2 per unreached channel even if another channel is already connected'
    );
    assert.ok(
      installSrc.includes('detectAntigravityHostSessionContext'),
      'install.mjs must guard auto-takeover with host session ancestry detection'
    );
    assert.ok(
      installSrc.includes('executeClientRelaunchCore'),
      'install.mjs must auto-relaunch idle unflagged client during external terminal install'
    );
    assert.ok(
      installSrc.includes('ensureHostContextUsageIndicatorDefault') &&
        installSrc.includes('rollbackHostContextUsageIndicatorDefault'),
      'install.mjs must support safe opt-in and uninstall rollback for native contextUsageIndicatorEnabled'
    );

    const runtimeSrc = fs.readFileSync(path.join(ROOT, 'core', 'runtime.js'), 'utf8');
    assert.ok(!runtimeSrc.includes('__agUpdateAction'), 'runtime.js must not retain removed online self-updater bridge');
    assert.ok(!daemonSrc.includes('__agUpdateAction'), 'daemon.mjs must not retain removed online self-updater bridge');
    assert.ok(runtimeSrc.includes('__AG_QUOTA_BAR_JS_START__'), 'runtime.js must retain quotaBar conditional strip sentinels');
    assert.ok(!runtimeSrc.includes('retrieveUserQuotaSummary'), 'runtime.js must NEVER invoke private quota RPC');
    assert.ok(!daemonSrc.includes('retrieveUserQuotaSummary'), 'daemon.mjs must NEVER invoke private quota RPC');

    // Slimming & hot-reload safety regressions
    assert.ok(
      daemonSrc.includes("if (sqliteLoadState === 'unsupported')") &&
        daemonSrc.includes('ensureSqliteLoaded') &&
        daemonSrc.includes('|sqlite:${sqliteLoadState}'),
      'daemon.mjs must separate lazy-idle sqlite from unsupported sqlite so disabling metrics does not disable tokenAnalytics and hot-re-enabling metrics loads sqlite on demand'
    );
    assert.ok(
      daemonSrc.includes('wantEnabled !== cachedBundleQuotaBar') &&
        daemonSrc.includes('cachedBundleQuotaBar = modules.quotaBar === true') &&
        daemonSrc.includes('if (cachedIframeInjectScript && attachingTargetIds.size === 0)') &&
        daemonSrc.includes('if (!iframeScript)'),
      'daemon.mjs must rebuild quotaBar bundle on state mismatch, guard iframe cache eviction during attach, and fail closed on empty iframe payload'
    );
    assert.ok(
      runtimeSrc.includes('window.__ag_quota_bar_enabled !== true') &&
        runtimeSrc.includes('window.__ag_metrics_official_btn_enabled === false'),
      'settings toggle handlers must read live window flags instead of closure-captured MODULES across hot-reloads'
    );
  }

  console.log('PASS verify-step5-m1m2-robustness: all 7 macOS M1/M2 level-triggered recovery & safety checks passed.');
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
