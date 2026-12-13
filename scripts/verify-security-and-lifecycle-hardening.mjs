#!/usr/bin/env node
/**
 * Regression verification suite for the 9 security & lifecycle hardening fixes:
 *   1. `install` verifies source `core/manifest.json` SHA-256 instead of regenerating it.
 *   2. `rollback` rejects incomplete / SHA-256-mismatched backups (requires all 4 core files + manifest).
 *   3. `install` upgrade preserves user-disabled / `--no-service` LaunchAgent state unless explicitly re-enabled.
 *   4. Corrupt `user/config.json` fails safe (`enabled: false`, `metrics: false`, `cdpAutoRelaunch: false`, `quotaBar: false`, skips SQLite).
 *   5. Read-only `user/` directory is never forced writable (`chmod 0700`) by any `persist*ToUserConfig` or `tightenPermissions`.
 *   6. CDP `isAllowedOrigin` rejects prefix spoofing (`http://localhost.evil.com`, `http://localhost@evil.com`) and `Runtime.bindingCalled` requires strict main-frame `executionContextId`.
 *   7. Disabled patch (`enabled: false`) matches `PATCH_VERSION + '-disabled'` in `checkAndInject` so cleanup script is not re-sent every heartbeat.
 *   8. `tokenIconStyle` unifies canonical `'color'` + backwards-compatible `'original'` alias across `install.mjs`, `daemon.mjs`, and `05-settings-switcher.js`.
 *   9. `uninstall` rolls back patch-created/patched `remote-debugging-port` entries in `argv.json` while preserving user-owned or user-modified entries.
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const installSrc = fs.readFileSync(path.join(REPO_ROOT, 'install.mjs'), 'utf8');
const daemonSrc = fs.readFileSync(path.join(REPO_ROOT, 'core', 'daemon.mjs'), 'utf8');
const runtimeSrc = fs.readFileSync(path.join(REPO_ROOT, 'core', 'runtime.js'), 'utf8');
const settingsSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'runtime', '05-settings-switcher.js'), 'utf8');

function extractSlice(src, startMarker, endMarker, label) {
  const s = src.indexOf(startMarker);
  assert.notEqual(s, -1, `Could not find start marker for ${label}: ${startMarker}`);
  const e = src.indexOf(endMarker, s);
  assert.notEqual(e, -1, `Could not find end marker for ${label}: ${endMarker}`);
  return src.slice(s, e);
}

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-verify-hardening-'));

try {
  // =========================================================================
  // Check 1: install verifies source manifest instead of calling buildManifest
  // =========================================================================
  {
    const runInstallSlice = extractSlice(installSrc, 'async function runInstall() {', 'function stripLegacyMarkedBlocks(', 'runInstall');
    assert.ok(!runInstallSlice.includes('buildManifest('), 'runInstall must NEVER call buildManifest()');
    assert.ok(runInstallSlice.includes('verifyCoreIntegrity(__dirname)'), 'runInstall must verify source manifest integrity');
    assert.ok(runInstallSlice.includes('verifyCoreIntegrity(targetDir)'), 'runInstall must verify target manifest after copy');

    // Execute verifyCoreDirIntegrity against a tampered temp core dir
    const verifySlice = extractSlice(installSrc, 'function verifyCoreDirIntegrity(', '// ============================================================================\n// 2.', 'verifyCoreDirIntegrity');
    const ctx = vm.createContext({ fs, path, crypto, __dirname: REPO_ROOT });
    vm.runInContext(`${verifySlice}\nthis.verifyCoreDirIntegrity = verifyCoreDirIntegrity;\nthis.verifyCoreIntegrity = verifyCoreIntegrity;`, ctx);

    const goodCheck = ctx.verifyCoreIntegrity(REPO_ROOT);
    assert.equal(goodCheck.ok, true, 'Repo core/ must pass verifyCoreIntegrity');

    const tamperedBase = path.join(tmpRoot, 'tampered-repo');
    const tamperedCore = path.join(tamperedBase, 'core');
    fs.mkdirSync(tamperedCore, { recursive: true });
    for (const f of ['manifest.json', 'daemon.mjs', 'runtime.js', 'theme.css', 'i18n.json']) {
      fs.copyFileSync(path.join(REPO_ROOT, 'core', f), path.join(tamperedCore, f));
    }
    fs.appendFileSync(path.join(tamperedCore, 'runtime.js'), '\n// tampered\n');
    const badCheck = ctx.verifyCoreIntegrity(tamperedBase);
    assert.equal(badCheck.ok, false, 'Tampered runtime.js must fail verifyCoreIntegrity');
    assert.equal(badCheck.modified[0].file, 'runtime.js');
    console.log('✓ Check 1 passed: install verifies source/target SHA-256 manifest (never regenerates) and fails closed on tampering.');
  }

  // =========================================================================
  // Check 2: rollback rejects backups missing theme.css / i18n.json / manifest or with SHA-256 mismatch
  // =========================================================================
  {
    const runRollbackSlice = extractSlice(installSrc, 'async function runRollback() {', 'function sha256FileChunked(', 'runRollback');
    assert.ok(
      runRollbackSlice.includes('const isValidCoreBackup = (dir) => verifyCoreDirIntegrity(dir).ok;'),
      'runRollback must validate backups with verifyCoreDirIntegrity(dir).ok'
    );
    assert.ok(runRollbackSlice.includes('verifyCoreIntegrity(targetDir)'), 'runRollback must verify post-restore integrity');

    const verifySlice = extractSlice(installSrc, 'function verifyCoreDirIntegrity(', '// ============================================================================\n// 2.', 'verifyCoreDirIntegrity');
    const ctx = vm.createContext({ fs, path, crypto, __dirname: REPO_ROOT });
    vm.runInContext(`${verifySlice}\nthis.verifyCoreDirIntegrity = verifyCoreDirIntegrity;`, ctx);

    // Backup missing theme.css & i18n.json (previously accepted by weak 2-file check!)
    const partialBackup = path.join(tmpRoot, 'partial-backup');
    fs.mkdirSync(partialBackup, { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, 'core', 'daemon.mjs'), path.join(partialBackup, 'daemon.mjs'));
    fs.copyFileSync(path.join(REPO_ROOT, 'core', 'runtime.js'), path.join(partialBackup, 'runtime.js'));
    assert.equal(ctx.verifyCoreDirIntegrity(partialBackup).ok, false, 'Partial backup without manifest/theme.css/i18n.json must be rejected');

    // Backup with manifest but missing theme.css
    fs.copyFileSync(path.join(REPO_ROOT, 'core', 'manifest.json'), path.join(partialBackup, 'manifest.json'));
    fs.copyFileSync(path.join(REPO_ROOT, 'core', 'i18n.json'), path.join(partialBackup, 'i18n.json'));
    const missingCssRes = ctx.verifyCoreDirIntegrity(partialBackup);
    assert.equal(missingCssRes.ok, false, 'Backup missing theme.css must be rejected');
    assert.ok(missingCssRes.modified.some((m) => m.file === 'theme.css' && m.status === 'missing'));

    // Complete backup passes
    fs.copyFileSync(path.join(REPO_ROOT, 'core', 'theme.css'), path.join(partialBackup, 'theme.css'));
    assert.equal(ctx.verifyCoreDirIntegrity(partialBackup).ok, true, 'Complete valid backup must pass');
    console.log('✓ Check 2 passed: rollback rejects incomplete or corrupted backups and accepts complete SHA-256-verified backups.');
  }

  // =========================================================================
  // Check 3: normal upgrade preserves previously disabled/removed LaunchAgent
  //          WITHOUT breaking fresh in-place clone install or post-uninstall reinstall
  // =========================================================================
  {
    const runInstallSlice = extractSlice(installSrc, 'async function runInstall() {', 'function stripLegacyMarkedBlocks(', 'runInstall');
    const regSlice = extractSlice(installSrc, 'function registerSystemService(', 'async function runInstall() {', 'registerSystemService');
    const rollbackSlice = extractSlice(installSrc, 'async function runRollback() {', 'function sha256FileChunked(', 'runRollback');

    assert.ok(runInstallSlice.includes("const explicitEnableService = hasFlag('--register-service') || hasFlag('--with-service');"));
    assert.ok(!runInstallSlice.includes('const wasAlreadyInstalled = fs.existsSync(targetCore);'), 'must not conflate targetDir/core existence with active install');
    assert.ok(runInstallSlice.includes('const priorInstallState = !isCustomSandboxTarget ? readInstallState(targetDir) : null;'));
    assert.ok(runInstallSlice.includes('const isActiveInstall = Boolean('));
    assert.ok(runInstallSlice.includes('const launchAgentRemovedOnUpgrade = isActiveInstall && !launchAgentPresent;'));
    assert.ok(runInstallSlice.includes("currentCfg.serviceMode = 'manual';"));
    assert.ok(runInstallSlice.includes("currentCfg.serviceMode = 'launchagent';"), 'normal LaunchAgent registration must persist serviceMode=launchagent');
    assert.ok(runInstallSlice.includes('isDarwinLaunchAgentExplicitlyDisabled(launchAgentTarget.label)'));
    assert.ok(runInstallSlice.includes('writeInstallState(targetDir, {'));
    assert.ok(runInstallSlice.includes('else if (preserveNoService) {'));
    assert.ok(runInstallSlice.includes('!preserveNoService &&'), 'autoRelaunch must also be skipped when preserveNoService is true');
    assert.ok(regSlice.includes("spawnSync('launchctl', ['enable', target.domainTarget]"), 'registerSystemService must run launchctl enable on explicit re-enable');
    assert.ok(rollbackSlice.includes("readInstallState(targetDir)?.serviceMode === 'manual'"), 'runRollback must respect manual serviceMode from install-state');
    assert.ok(rollbackSlice.includes('isDarwinLaunchAgentExplicitlyDisabled(target.label)'), 'runRollback must respect launchctl disabled state');

    // Runtime verification of install-state helper lifecycle (install -> active -> uninstall wipes .cache -> fresh)
    const stateHelpersSlice = extractSlice(installSrc, 'function installStatePath(', 'function stripJsoncComments(', 'installState helpers');
    const writePrivSlice = extractSlice(installSrc, 'function writePrivateFileSync(', 'function tightenPermissions(', 'writePrivateFileSync');
    const ctx = vm.createContext({ fs, path });
    vm.runInContext(`${writePrivSlice}\n${stateHelpersSlice}\nthis.readInstallState = readInstallState;\nthis.writeInstallState = writeInstallState;`, ctx);

    const freshCloneDir = path.join(tmpRoot, 'fresh-clone-target');
    fs.mkdirSync(path.join(freshCloneDir, 'core'), { recursive: true });
    assert.equal(ctx.readInstallState(freshCloneDir), null, 'Fresh in-place clone with core/ must have no active install-state');

    assert.equal(ctx.writeInstallState(freshCloneDir, { active: true, serviceMode: 'launchagent' }), true);
    assert.equal(ctx.readInstallState(freshCloneDir)?.active, true, 'Active install must persist install-state');

    fs.rmSync(path.join(freshCloneDir, '.cache'), { recursive: true, force: true });
    assert.equal(ctx.readInstallState(freshCloneDir), null, 'Post-uninstall (.cache removed) must clear active install-state so reinstall registers LaunchAgent');
    console.log('✓ Check 3 passed: active-install vs fresh-clone/post-uninstall distinction, serviceMode persistence & launchctl re-enable verified.');
  }

  // =========================================================================
  // Check 4: corrupt user/config.json fails safe (enabled=false, metrics=false, cdpAutoRelaunch=false, skips SQLite)
  // =========================================================================
  {
    const strictSlice = extractSlice(daemonSrc, 'function readUserConfigStrict(', 'async function ensureSqliteLoaded(', 'readUserConfigStrict');
    const normSlice = extractSlice(daemonSrc, 'function normalizeQuotaSmartRefreshValue(', 'function broadcastQuotaSmartRefreshToTargets(', 'normalizeQuotaSmartRefreshValue');
    const badCfgDir = path.join(tmpRoot, 'bad-cfg-user');
    fs.mkdirSync(badCfgDir, { recursive: true });
    fs.writeFileSync(path.join(badCfgDir, 'config.json'), '{ "enabled": false, "modules": { "metrics": false, ', 'utf8');

    const ctx = vm.createContext({
      fs,
      path,
      USER_DIR: badCfgDir,
      FORCE_CLEANUP: false,
      SAFE_MODE: false
    });
    vm.runInContext(
      `${normSlice}\n${strictSlice}\nthis.readUserConfigStrict = readUserConfigStrict;\nthis.shouldEnableSqliteForCurrentConfig = shouldEnableSqliteForCurrentConfig;`,
      ctx
    );

    const badRes = ctx.readUserConfigStrict(path.join(badCfgDir, 'config.json'));
    assert.equal(badRes.status, 'invalid', 'Corrupt JSON must report status=invalid');
    assert.equal(ctx.shouldEnableSqliteForCurrentConfig(), false, 'Corrupt config must NOT enable SQLite');

    // Non-object root (array) must also fail safe
    fs.writeFileSync(path.join(badCfgDir, 'config.json'), '["not-an-object"]', 'utf8');
    assert.equal(ctx.readUserConfigStrict(path.join(badCfgDir, 'config.json')).status, 'invalid');
    assert.equal(ctx.shouldEnableSqliteForCurrentConfig(), false);

    // Missing file uses default (true)
    fs.unlinkSync(path.join(badCfgDir, 'config.json'));
    assert.equal(ctx.readUserConfigStrict(path.join(badCfgDir, 'config.json')).status, 'missing');
    assert.equal(ctx.shouldEnableSqliteForCurrentConfig(), true);

    // Verify rebuildBundleIfNeeded forces enabled=false, metrics=false, quotaBar=false, cdpAutoRelaunch=false, quotaBarSmartRefresh=false on invalid config or FORCE_CLEANUP
    assert.ok(daemonSrc.includes("const userCfgInvalid = !SAFE_MODE && userCfgState.status === 'invalid';"));
    assert.ok(daemonSrc.includes('const enabled = FORCE_CLEANUP || userCfgInvalid ? false : SAFE_MODE ? true : userCfg.enabled !== false;'));
    assert.ok(
      daemonSrc.includes('if (userCfgInvalid || FORCE_CLEANUP) {\n    modules.metrics = false;\n    modules.quotaBar = false;\n    modules.cdpAutoRelaunch = false;\n  }'),
      'rebuildBundleIfNeeded must force metrics/quotaBar/cdpAutoRelaunch=false when user/config.json is invalid or FORCE_CLEANUP'
    );
    assert.ok(daemonSrc.includes('SAFE_MODE || FORCE_CLEANUP || userCfgInvalid'), 'quotaBarSmartRefresh must be forced false under FORCE_CLEANUP / invalid config');
    const runInstallSlice = extractSlice(installSrc, 'async function runInstall() {', 'function stripLegacyMarkedBlocks(', 'runInstall');
    assert.ok(
      runInstallSlice.includes("argvStatus = canWriteUserCfg\n      ? ensureArgvRemoteDebugging(currentCfg.channel, targetDir)\n      : { skipped: true, reason: 'invalid-user-config' };"),
      'runInstall must skip mutating host argv.json when user/config.json is invalid'
    );
    const doctorI18nSlice = extractSlice(installSrc, 'function buildDoctorI18nSection(', 'async function runDoctor() {', 'buildDoctorI18nSection');
    assert.ok(doctorI18nSlice.includes('} catch {\n    patchEnabled = false;\n  }'), 'doctor i18n section must reflect fail-safe disabled state on corrupt user/config.json');
    console.log('✓ Check 4 passed: corrupt user/config.json & FORCE_CLEANUP fail safe across daemon, install, and doctor.');
  }

  // =========================================================================
  // Check 5: read-only user/ directory is never forced writable AND install/uninstall do not crash or skip teardown
  // =========================================================================
  {
    // Verify ZERO raw `fs.chmodSync(USER_DIR, 0o700)` remain outside the `!fs.existsSync(USER_DIR)` branch
    const daemonLines = daemonSrc.split('\n');
    for (let i = 0; i < daemonLines.length; i++) {
      if (daemonLines[i].includes('fs.chmodSync(USER_DIR, 0o700)')) {
        const prevContext = daemonLines.slice(Math.max(0, i - 4), i).join('\n');
        assert.ok(
          prevContext.includes('!fs.existsSync(USER_DIR)'),
          `Found unconditional fs.chmodSync(USER_DIR, 0o700) at core/daemon.mjs:${i + 1}`
        );
      }
    }

    // Runtime test of ensurePrivateDirRespectingReadOnly, tightenPermissions, and migrateLegacyChuanbanQuotaUserBlocks on a 0o500 read-only dir
    const helperSlice = extractSlice(daemonSrc, 'function ensurePrivateDirRespectingReadOnly(', 'function writePrivateUserConfigAtomicSync(', 'ensurePrivateDirRespectingReadOnly');
    const writePrivSlice = extractSlice(installSrc, 'function writePrivateFileSync(', 'function tightenPermissions(', 'writePrivateFileSync');
    const tightenSlice = extractSlice(installSrc, 'function tightenPermissions(', 'function copyDirRecursive(', 'tightenPermissions');
    const roHelperSlice = extractSlice(installSrc, 'function isReadOnlyFsError(', 'function installStatePath(', 'isReadOnlyFsError');
    const legacyCleanupSlice = extractSlice(installSrc, 'function stripLegacyMarkedBlocks(', 'function hasRecentActiveConversationWal(', 'legacyCleanup');
    const ctx = vm.createContext({ fs, path, process });
    vm.runInContext(
      `${helperSlice}\n${writePrivSlice}\n${tightenSlice}\n${roHelperSlice}\n${legacyCleanupSlice}\n` +
        `this.ensurePrivateDirRespectingReadOnly = ensurePrivateDirRespectingReadOnly;\n` +
        `this.tightenPermissions = tightenPermissions;\n` +
        `this.migrateLegacyChuanbanQuotaUserBlocks = migrateLegacyChuanbanQuotaUserBlocks;`,
      ctx
    );

    const roDir = path.join(tmpRoot, 'ro-user');
    const roBackups = path.join(tmpRoot, 'ro-backups');
    fs.mkdirSync(roDir, { mode: 0o700 });
    fs.writeFileSync(path.join(roDir, 'config.json'), '{}\n', { mode: 0o400 });
    fs.writeFileSync(
      path.join(roDir, 'custom.css'),
      '/* __AG_PLUGIN_QUOTA_BAR_START__ */\n.old { display: none; }\n/* __AG_PLUGIN_QUOTA_BAR_END__ */\n.keep { color: red; }\n',
      { mode: 0o400 }
    );
    fs.chmodSync(roDir, 0o555);
    try {
      ctx.ensurePrivateDirRespectingReadOnly(roDir);
      const modeAfterDaemon = fs.statSync(roDir).mode & 0o777;
      assert.equal(modeAfterDaemon & 0o200, 0, `ensurePrivateDirRespectingReadOnly must not add write bit (got 0o${modeAfterDaemon.toString(8)})`);

      ctx.tightenPermissions(roDir);
      const modeAfterTighten = fs.statSync(roDir).mode & 0o777;
      assert.equal(modeAfterTighten, 0o500, `tightenPermissions must strip group/other without adding write bit (got 0o${modeAfterTighten.toString(8)})`);
      const fileModeAfterTighten = fs.statSync(path.join(roDir, 'config.json')).mode & 0o777;
      assert.equal(fileModeAfterTighten, 0o400, `tightenPermissions must not add write bit to read-only file (got 0o${fileModeAfterTighten.toString(8)})`);

      // Running legacy quota block cleanup on a 0o500 read-only user/ dir must gracefully skip instead of throwing EACCES
      const legacyRes = ctx.migrateLegacyChuanbanQuotaUserBlocks(roDir, roBackups);
      assert.equal(legacyRes.cleaned, false, 'Read-only custom.css migration must not falsely report cleaned=true');
      assert.equal(legacyRes.skippedReadOnly, true, 'Read-only custom.css migration must report skippedReadOnly=true');
      assert.equal(fs.statSync(roDir).mode & 0o777, 0o500, 'Read-only user/ mode must remain 0o500');
    } finally {
      fs.chmodSync(roDir, 0o700);
      fs.chmodSync(path.join(roDir, 'config.json'), 0o600);
      fs.chmodSync(path.join(roDir, 'custom.css'), 0o600);
    }

    // Verify runInstall guards user/config.json writes against EACCES/EPERM/EROFS and skips unchanged writes
    const runInstallSlice = extractSlice(installSrc, 'async function runInstall() {', 'function stripLegacyMarkedBlocks(', 'runInstall');
    assert.ok(runInstallSlice.includes('if (!fs.existsSync(userConfigPath) || origUserCfgRaw !== nextCfgRaw)'), 'runInstall must skip rewriting unchanged user/config.json');
    assert.ok(runInstallSlice.includes('if (isReadOnlyFsError(err)) {'), 'runInstall must gracefully handle EACCES/EPERM/EROFS on read-only user/ dir');

    // Verify runUninstall uses --cleanup-only BEFORE rollbackArgvRemoteDebugging and NEVER mutates user/config.json
    const runUninstallSlice = extractSlice(installSrc, 'async function runUninstall() {', 'function assertMacOS(', 'runUninstall');
    const cleanupIdx = runUninstallSlice.indexOf("'--cleanup-only'");
    const argvRbIdx = runUninstallSlice.indexOf('rollbackArgvRemoteDebugging(targetDir)');
    assert.ok(cleanupIdx !== -1, 'runUninstall must invoke daemon.mjs --cleanup-only');
    assert.ok(argvRbIdx !== -1 && cleanupIdx < argvRbIdx, 'runUninstall must run --cleanup-only BEFORE rollbackArgvRemoteDebugging');
    assert.ok(!runUninstallSlice.includes('writePrivateFileSync(userConfigPath'), 'runUninstall must NEVER mutate or chmod user/config.json');
    console.log('✓ Check 5 passed: read-only user/ dirs are preserved without crashing install or skipping uninstall live teardown.');
  }

  // =========================================================================
  // Check 6: strict CDP origin boundary check + Runtime.bindingCalled executionContextId & event-ordering resilience
  // =========================================================================
  {
    const daemonOriginSlice = extractSlice(daemonSrc, 'function matchAllowedOriginPrefix(', 'function isEventDiscoveryEnabled(', 'daemon isAllowedOrigin');
    const installOriginSlice = extractSlice(installSrc, 'function matchAllowedOriginPrefix(', 'function fetchTargetsFromPort(', 'install isAllowedOrigin');
    const allowed = [
      'http://127.0.0.1',
      'https://127.0.0.1',
      'http://localhost',
      'https://localhost',
      'http://127.0.0.1:8080/app',
      'vscode-file://',
      'plugin://swarm--'
    ];
    for (const [label, slice, globals] of [
      ['daemon.mjs', daemonOriginSlice, { URL, activeConfig: { allowedOrigins: allowed } }],
      ['install.mjs', installOriginSlice, { URL, ALLOWED_ORIGINS: allowed }]
    ]) {
      const ctx = vm.createContext(globals);
      vm.runInContext(`${slice}\nthis.isAllowedOrigin = isAllowedOrigin;`, ctx);

      // Legitimate origins must pass
      assert.equal(ctx.isAllowedOrigin('http://127.0.0.1:41234/index.html'), true, `${label} should allow loopback IP`);
      assert.equal(ctx.isAllowedOrigin('http://localhost:3000/c/123'), true, `${label} should allow localhost`);
      assert.equal(ctx.isAllowedOrigin('https://localhost:8443/app'), true, `${label} should allow https localhost`);
      assert.equal(ctx.isAllowedOrigin('vscode-file://vscode-app/index.html'), true, `${label} should allow vscode-file`);
      assert.equal(ctx.isAllowedOrigin('plugin://swarm--abc/index.html'), true, `${label} should allow swarm plugin`);

      // Spoofed prefix & authority delimiter origins MUST be rejected!
      assert.equal(ctx.isAllowedOrigin('http://localhost.evil.com/index.html'), false, `${label} must reject localhost.evil.com`);
      assert.equal(ctx.isAllowedOrigin('https://127.0.0.1.evil.com/'), false, `${label} must reject 127.0.0.1.evil.com`);
      assert.equal(ctx.isAllowedOrigin('http://localhost@evil.com/'), false, `${label} must reject userinfo localhost@evil.com`);
      assert.equal(ctx.isAllowedOrigin('http://127.0.0.1:80@evil.com/'), false, `${label} must reject userinfo 127.0.0.1@evil.com`);
      assert.equal(ctx.isAllowedOrigin('vscode-file://user@evil.com/index.html'), false, `${label} must reject @ in scheme authority`);
      assert.equal(ctx.isAllowedOrigin('vscode-file://evil\\host/index.html'), false, `${label} must reject backslash in scheme authority`);
      assert.equal(ctx.isAllowedOrigin('https://evil.com/'), false, `${label} must reject remote origin`);

      // Path-scoped HTTP origin boundary check
      const pathScopedCtx = vm.createContext({ URL });
      vm.runInContext(`${slice}\nthis.match = matchAllowedOriginPrefix;`, pathScopedCtx);
      assert.equal(pathScopedCtx.match('http://127.0.0.1:8080/app/view', 'http://127.0.0.1:8080/app'), true);
      assert.equal(pathScopedCtx.match('http://127.0.0.1:8080/app-evil/view', 'http://127.0.0.1:8080/app'), false);
    }

    // Static verification: Page.getFrameTree is decoupled from `if (!pageEnabled)`, context maps cache events before getFrameTree, and Runtime.bindingCalled is fail-closed
    const promoteSlice = extractSlice(daemonSrc, 'const promoteToHost = async () => {', 'const PENDING_RETRY_DELAYS_MS =', 'promoteToHost');
    assert.ok(
      promoteSlice.includes("if (!pageEnabled) {\n          pageEnabled = true;\n          await send('Page.enable');\n        }\n        if (target.type === 'page' && !frameTreeSynced) {"),
      'Page.getFrameTree must run independently of if (!pageEnabled) so pendingProbe cold-boot path does not skip it'
    );
    assert.ok(daemonSrc.includes('const defaultContextsById = new Map();'));
    assert.ok(daemonSrc.includes('const isolatedContextsById = new Map();'));
    assert.ok(daemonSrc.includes('recomputeMainContexts();'));
    assert.ok(
      daemonSrc.includes("if (msg.method === 'Runtime.bindingCalled') {\n            const ctxId = msg.params?.executionContextId;\n            if (\n              !hostConfirmed ||\n              target.type !== 'page' ||\n              !isAllowedOrigin(currentTargetUrl) ||\n              typeof ctxId !== 'number' ||\n              mainDefaultContextId === null ||\n              ctxId !== mainDefaultContextId\n            ) {\n              return;\n            }\n          }"),
      'Runtime.bindingCalled must enforce fail-closed mainDefaultContextId & allowed origin check'
    );

    // Behavioral VM simulation of CDP event ordering: Runtime.enable BEFORE Page.getFrameTree with rootFrameId !== target.id
    const recomputeSlice = extractSlice(daemonSrc, 'let mainFrameId = target.id;', 'const send = (method, params = {}, timeoutMs = 2500) =>', 'mainContextsTracker');
    const simCtx = vm.createContext({
      target: { id: 'TARGET-ID-OLD' },
      currentTargetUrl: 'http://127.0.0.1:41234/index.html',
      isAllowedOrigin: (u) => u.startsWith('http://127.0.0.1')
    });
    vm.runInContext(
      `${recomputeSlice}\n` +
        `this.onContextCreated = (ctx) => {\n` +
        `  const ctxFrameId = typeof ctx?.auxData?.frameId === 'string' ? ctx.auxData.frameId : '';\n` +
        `  if (ctx.auxData?.isDefault === true && ctxFrameId) defaultContextsById.set(ctx.id, { id: ctx.id, frameId: ctxFrameId, origin: String(ctx.origin || '').trim() });\n` +
        `  if (ctx.name === 'Electron Isolated Context' && ctx.auxData?.isDefault === false) isolatedContextsById.set(ctx.id, { id: ctx.id, frameId: ctxFrameId });\n` +
        `  recomputeMainContexts();\n` +
        `};\n` +
        `this.onFrameTree = (rootId) => { mainFrameId = rootId; frameTreeSynced = true; recomputeMainContexts(); };\n` +
        `this.onDestroyed = (id) => { defaultContextsById.delete(id); isolatedContextsById.delete(id); recomputeMainContexts(); };\n` +
        `this.getState = () => ({ mainFrameId, mainDefaultContextId, preloadIsolatedContextId });`,
      simCtx
    );
    // Step 1: Runtime.enable emits contexts BEFORE Page.getFrameTree, with swapped RenderFrameHost rootFrameId !== target.id
    simCtx.onContextCreated({ id: 10, origin: 'http://127.0.0.1:41234', auxData: { isDefault: true, frameId: 'ROOT-FRAME-SWAPPED' } });
    simCtx.onContextCreated({ id: 11, name: 'Electron Isolated Context', origin: '', auxData: { isDefault: false, frameId: 'ROOT-FRAME-SWAPPED' } });
    simCtx.onContextCreated({ id: 20, origin: 'https://evil.example', auxData: { isDefault: true, frameId: 'CHILD-IFRAME' } });
    assert.equal(simCtx.getState().mainDefaultContextId, null, 'Before Page.getFrameTree, mismatched frameId must remain null');
    // Step 2: promoteToHost calls Page.getFrameTree -> returns swapped rootFrameId -> recompute resolves BOTH default & isolated contexts immediately
    simCtx.onFrameTree('ROOT-FRAME-SWAPPED');
    assert.equal(simCtx.getState().mainDefaultContextId, 10, 'After Page.getFrameTree, cached main-frame default context must resolve immediately');
    assert.equal(simCtx.getState().preloadIsolatedContextId, 11, 'After Page.getFrameTree, cached main-frame isolated context must resolve immediately');
    // Step 3: Destroying child iframe context must NOT affect mainDefaultContextId; destroying main context clears it
    simCtx.onDestroyed(20);
    assert.equal(simCtx.getState().mainDefaultContextId, 10);
    simCtx.onDestroyed(10);
    assert.equal(simCtx.getState().mainDefaultContextId, null);
    console.log('✓ Check 6 passed: CDP origin boundaries, Page.getFrameTree ordering, context caching & fail-closed binding guard verified.');
  }

  // =========================================================================
  // Check 7: disabled patch matches PATCH_VERSION + '-disabled' in checkAndInject
  // =========================================================================
  {
    assert.ok(runtimeSrc.includes("window.__ag_patch_version = PATCH_VERSION + '-disabled'") || runtimeSrc.includes('window.__ag_patch_version=PATCH_VERSION+"-disabled"') || runtimeSrc.includes("window.__ag_patch_version=PATCH_VERSION+'-disabled'"), 'runtime.js must tag disabled state with -disabled suffix');
    assert.ok(
      daemonSrc.includes('const expectedPatchVersion = activeConfig.enabled ? cachedPatchVersion : `${cachedPatchVersion}-disabled`;'),
      'checkAndInject must compute expectedPatchVersion with -disabled suffix when disabled'
    );
    const matches = daemonSrc.match(/JSON\.stringify\(expectedPatchVersion\)/g) || [];
    assert.equal(matches.length, 2, 'Both exempt and standard branches of checkAndInject must compare against expectedPatchVersion');
    console.log('✓ Check 7 passed: disabled patch compares against PATCH_VERSION + "-disabled" (zero repeated cleanup injections).');
  }

  // =========================================================================
  // Check 8: tokenIconStyle accepts both canonical 'color' and legacy alias 'original' consistently
  // =========================================================================
  {
    const daemonNormSlice = extractSlice(daemonSrc, 'function normalizeTokenIconStyleValue(', 'function broadcastTokenIconStyleToTargets(', 'normalizeTokenIconStyleValue');
    const ctxD = vm.createContext({});
    vm.runInContext(`${daemonNormSlice}\nthis.norm = normalizeTokenIconStyleValue;`, ctxD);
    for (const v of ['color', 'COLOR', 'original', 'ORIGINAL', 'colorful', 'colour', '彩色', '原色']) {
      assert.equal(ctxD.norm(v), 'color', `daemon normalizeTokenIconStyleValue(${JSON.stringify(v)}) must return 'color'`);
    }
    assert.equal(ctxD.norm('monochrome'), 'monochrome');
    assert.equal(ctxD.norm(''), 'monochrome');

    const rtNormSlice = extractSlice(settingsSrc, 'const normalizeTokenIconStyle = (v) => {', 'window.__ag_token_icon_style =', 'runtime normalizeTokenIconStyle');
    const ctxR = vm.createContext({});
    vm.runInContext(`${rtNormSlice}\nthis.norm = normalizeTokenIconStyle;`, ctxR);
    for (const v of ['color', 'original', 'colorful', 'colour', '彩色', '原色']) {
      assert.equal(ctxR.norm(v), 'color', `runtime normalizeTokenIconStyle(${JSON.stringify(v)}) must return 'color'`);
    }
    assert.equal(ctxR.norm('monochrome'), 'monochrome');

    const runInstallSlice = extractSlice(installSrc, 'async function runInstall() {', 'function stripLegacyMarkedBlocks(', 'runInstall');
    assert.ok(
      runInstallSlice.includes("rawTokenIcon === 'color'") && runInstallSlice.includes("rawTokenIcon === 'original'") && runInstallSlice.includes("currentCfg.tokenIconStyle = 'color';"),
      'install.mjs must normalize both color and original to canonical color without resetting color to monochrome'
    );
    console.log('✓ Check 8 passed: tokenIconStyle consistently maps canonical "color" and alias "original" across install, daemon, and runtime.');
  }

  // =========================================================================
  // Check 9: uninstall rolls back patch-owned argv.json remote-debugging-port entries cleanly
  // =========================================================================
  {
    const markerHelpersSlice = extractSlice(installSrc, 'function hostConfigMarkerPath(', 'function inspectHostContextUsageIndicatorState(', 'hostConfigMarkerPath');
    const argvRollbackSlice = extractSlice(installSrc, 'function readHostConfigMarker(', 'function rollbackHostContextUsageIndicatorDefault(', 'argvRollback');
    const writePrivSlice = extractSlice(installSrc, 'function writePrivateFileSync(', 'function tightenPermissions(', 'writePrivateFileSync');

    const ctx = vm.createContext({ fs, path, process });
    vm.runInContext(
      `${writePrivSlice}\n${markerHelpersSlice}\n${argvRollbackSlice}\nthis.recordArgvRemoteDebuggingChanges = recordArgvRemoteDebuggingChanges;\nthis.stripRemoteDebuggingPortFromJsonc = stripRemoteDebuggingPortFromJsonc;\nthis.rollbackArgvRemoteDebugging = rollbackArgvRemoteDebugging;`,
      ctx
    );

    const fakeTarget = path.join(tmpRoot, 'uninstall-target');
    const fakeArgvDir = path.join(tmpRoot, 'fake-argv');
    fs.mkdirSync(fakeArgvDir, { recursive: true });

    // Case A: File created by patch with only remote-debugging-port -> deleted on uninstall
    const createdArgv = path.join(fakeArgvDir, 'created-argv.json');
    fs.writeFileSync(createdArgv, '{\n  "remote-debugging-port": 9222\n}\n', 'utf8');

    // Case B: Existing JSONC file with comments patched by install -> property removed, comments & other keys preserved
    const patchedArgv = path.join(fakeArgvDir, 'patched-argv.json');
    fs.writeFileSync(
      patchedArgv,
      '// Antigravity argv\n{\n\t"remote-debugging-port": 9223,\n\t"crash-reporter-id": "keep-me"\n}\n',
      'utf8'
    );

    // Case C: Patched file where user manually changed port to 9444 -> preserved untouched
    const userModifiedArgv = path.join(fakeArgvDir, 'user-mod-argv.json');
    fs.writeFileSync(userModifiedArgv, '{\n\t"remote-debugging-port": 9444,\n\t"foo": true\n}\n', 'utf8');

    // Case D: Pre-existing user argv.json (action='already-present') -> never recorded, untouched
    const preexistingArgv = path.join(fakeArgvDir, 'preexisting-argv.json');
    fs.writeFileSync(preexistingArgv, '{\n\t"remote-debugging-port": 9222\n}\n', 'utf8');

    ctx.recordArgvRemoteDebuggingChanges(fakeTarget, [
      { path: createdArgv, action: 'created', port: 9222 },
      { path: patchedArgv, action: 'patched', port: 9223 },
      { path: userModifiedArgv, action: 'patched', port: 9222 },
      { path: preexistingArgv, action: 'already-present', port: 9222 }
    ]);

    const rbRes = ctx.rollbackArgvRemoteDebugging(fakeTarget);
    assert.equal(rbRes.action, 'processed');
    assert.equal(fs.existsSync(createdArgv), false, 'Patch-created single-key argv.json must be removed on uninstall');

    const patchedAfter = fs.readFileSync(patchedArgv, 'utf8');
    assert.ok(!patchedAfter.includes('remote-debugging-port'), 'Patched remote-debugging-port must be removed');
    assert.ok(patchedAfter.includes('// Antigravity argv'), 'JSONC comment must be preserved');
    assert.ok(patchedAfter.includes('"crash-reporter-id": "keep-me"'), 'Existing user key must be preserved');
    const jsonOnly = patchedAfter.replace(/^\s*\/\/.*$/gm, '');
    assert.deepEqual(JSON.parse(jsonOnly), { 'crash-reporter-id': 'keep-me' });

    const userModAfter = fs.readFileSync(userModifiedArgv, 'utf8');
    assert.ok(userModAfter.includes('9444'), 'User-modified port must not be removed');

    const preAfter = fs.readFileSync(preexistingArgv, 'utf8');
    assert.ok(preAfter.includes('9222'), 'Pre-existing user remote-debugging-port must not be removed');

    // Last-property comma cleanup + trailing line comment, block comment, next-line comment & modified port edge cases
    const lastPropStripped = ctx.stripRemoteDebuggingPortFromJsonc('{\n  "a": 1,\n  "remote-debugging-port": 9222\n}\n', 9222);
    assert.equal(lastPropStripped.changed, true);
    assert.deepEqual(JSON.parse(lastPropStripped.text), { a: 1 });

    const lineCommentLast = ctx.stripRemoteDebuggingPortFromJsonc('{\n  "a": 1,\n  "remote-debugging-port": 9222 // trailing comment\n}\n', 9222);
    assert.equal(lineCommentLast.changed, true, 'Last property with trailing // comment must match port 9222 (not NaN)');
    assert.ok(lineCommentLast.text.includes('// trailing comment'), 'Trailing // comment should be preserved');
    assert.deepEqual(JSON.parse(lineCommentLast.text.replace(/\/\/.*$/gm, '')), { a: 1 });

    const blockCommentLast = ctx.stripRemoteDebuggingPortFromJsonc('{\n  "a": 1,\n  "remote-debugging-port": 9222 /* inline block */\n}\n', 9222);
    assert.equal(blockCommentLast.changed, true, 'Last property with /* block */ comment must match port 9222');
    assert.ok(blockCommentLast.text.includes('/* inline block */'), 'Inline block comment should be preserved');
    assert.deepEqual(JSON.parse(blockCommentLast.text.replace(/\/\*[\s\S]*?\*\//g, '')), { a: 1 });

    const nextLineCommentLast = ctx.stripRemoteDebuggingPortFromJsonc('{\n  "a": 1,\n  "remote-debugging-port": 9222\n  // keep closing note\n}\n', 9222);
    assert.equal(nextLineCommentLast.changed, true);
    assert.ok(nextLineCommentLast.text.includes('// keep closing note'), 'Comment on following line must be preserved');
    assert.deepEqual(JSON.parse(nextLineCommentLast.text.replace(/\/\/.*$/gm, '')), { a: 1 });

    const modWithComment = ctx.stripRemoteDebuggingPortFromJsonc('{\n  "a": 1,\n  "remote-debugging-port": 9333 // custom\n}\n', 9222);
    assert.equal(modWithComment.changed, false);
    assert.equal(modWithComment.reason, 'user-modified-port');

    const emptyStrPort = ctx.stripRemoteDebuggingPortFromJsonc('{\n  "remote-debugging-port": ""\n}\n', 0);
    assert.equal(emptyStrPort.changed, false, 'Empty string must never coerce to port 0');

    assert.ok(installSrc.includes('rollbackArgvRemoteDebugging(targetDir);'), 'runUninstall must invoke rollbackArgvRemoteDebugging');
    console.log('✓ Check 9 passed: uninstall cleanly rolls back patch-owned argv.json remote-debugging-port entries (incl. trailing comments) while preserving user config.');
  }

  console.log('\n=== All 9 Security & Lifecycle Hardening Regression Checks PASSED ===');
} finally {
  try {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  } catch {}
}
