import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { remote } from 'webdriverio';
import type { IosDriver } from '@mobile/ios/ios.session';

const run = promisify(execFile);

/**
 * Session handling for the iOS Select Language suite ONLY (tests-ios/select-language.spec.ts).
 * Deliberately separate from src/mobile/ios/ios.session.ts and ios.config.ts: those enforce the
 * full device/simulator safety matrix (APPROVED_IOS_BUILDS, IOS_NETWORK_GUARD_READY, the
 * -MazadUITestProxy request guard), which this suite's own narrow approval
 * (src/mobile/ios/ios-preflight.ts, selectLanguageBlocked) deliberately does not extend to.
 * Reusing readIosConfig/startIosSession here would silently widen that approval; see
 * ios-preflight.ts for the reasoning. Never used by, or exposed to, any other iOS suite.
 */

/** Capabilities for the Select Language suite's own XCUITest session on the booted simulator. */
export function selectLanguageCapabilities(
  udid: string,
  bundleId: string,
  platformVersion: string,
): Record<string, unknown> {
  return {
    platformName: 'iOS',
    'appium:automationName': 'XCUITest',
    'appium:udid': udid,
    'appium:platformVersion': platformVersion,
    'appium:bundleId': bundleId,
    // Use the app as installed: this suite only ever resets data via resetAppData below, in its
    // own explicit, logged step, never as a side effect of starting a session.
    'appium:noReset': true,
    'appium:fullReset': false,
    'appium:newCommandTimeout': 180,
    'appium:wdaLaunchTimeout': 120_000,
    // The app shows a native "You have changed the icon for ..." system alert on launch
    // (observed 2026-12-29, outside the app's own accessibility tree): without this, WDA cannot
    // find the app again and every command times out. See docs note in the test report.
    'appium:autoAcceptAlerts': true,
  };
}

export async function startSelectLanguageSession(
  appiumURL: string,
  udid: string,
  bundleId: string,
  platformVersion: string,
): Promise<IosDriver> {
  const url = new URL(appiumURL);
  return remote({
    protocol: url.protocol.replace(':', ''),
    hostname: url.hostname,
    port: Number(url.port || 4723),
    path: url.pathname === '/' ? '/' : url.pathname,
    logLevel: 'error',
    capabilities: selectLanguageCapabilities(udid, bundleId, platformVersion),
  });
}

/** Terminates and relaunches the app, WITHOUT resetting its data (tests "reopening the app"). */
export async function restartSelectLanguageApp(driver: IosDriver, bundleId: string): Promise<void> {
  await driver.execute('mobile: terminateApp', { bundleId });
  await driver.execute('mobile: launchApp', { bundleId });
}

/**
 * Resets ONLY this one app's data on the simulator, by copying out its already-installed .app
 * bundle, uninstalling, then reinstalling that exact same copy. Needed because the Select
 * Language screen is shown once ever and never reappears on a plain relaunch (observed
 * 2026-12-29); this is the only way to see it again for a second test. Reinstalling the SAME
 * bundle (never a path the caller supplies) means the build under test never changes. No other
 * app or simulator state is touched. Must be called before any session is started: a running
 * Appium session is not touched or closed here.
 */
export async function resetAppData(udid: string, bundleId: string): Promise<void> {
  const { stdout } = await run('xcrun', ['simctl', 'get_app_container', udid, bundleId, 'app']);
  const installedAppPath = stdout.trim();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ios-select-language-'));
  const copy = path.join(dir, path.basename(installedAppPath));
  try {
    await run('cp', ['-R', installedAppPath, copy]);
    await run('xcrun', ['simctl', 'uninstall', udid, bundleId]);
    await run('xcrun', ['simctl', 'install', udid, copy]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
