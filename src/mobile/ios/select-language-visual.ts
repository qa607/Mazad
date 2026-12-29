import type { TestInfo } from '@playwright/test';
import type { IosDriver } from '@mobile/ios/ios.session';

/**
 * Attaches a full-screen PNG of the current screen to the Allure report, for a human to compare
 * against the design (e.g. Figma) — evidence only, never a pixel assertion, so it never goes
 * brittle as the app evolves.
 *
 * Safe for the Select Language suite specifically: this screen and the onboarding carousel right
 * after it carry no account or personal data, unlike the rest of the iOS suite, which stays
 * non-visual on purpose (see ios-test-helpers.ts's attachFailureEvidence). Do not reuse this for a
 * signed-in screen without the same masking that the web `maskedFailureScreenshot` fixture applies.
 */
export async function attachVisualEvidence(
  driver: Pick<IosDriver, 'takeScreenshot'>,
  testInfo: Pick<TestInfo, 'attach'>,
  name: string,
): Promise<void> {
  const base64 = await driver.takeScreenshot().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    return { failed: message };
  });
  if (typeof base64 !== 'string') {
    // A missing screenshot must stay visible in the report, not disappear silently: an evidence
    // gap here would otherwise look identical to "nothing to capture".
    await testInfo.attach(`${name} (capture failed)`, {
      body: base64.failed,
      contentType: 'text/plain',
    });
    return;
  }
  await testInfo.attach(name, {
    body: Buffer.from(base64, 'base64'),
    contentType: 'image/png',
  });
}
