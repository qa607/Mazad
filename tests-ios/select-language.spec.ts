import { expect, test } from '@fixtures/ios.fixture';
import { SELECT_LANGUAGE_APPROVED_BUILD } from '@mobile/ios/ios-preflight';
import { attachVisualEvidence } from '@mobile/ios/select-language-visual';
import { restartSelectLanguageApp } from '@mobile/ios/select-language.session';
import type { IosDriver } from '@mobile/ios/ios.session';
import type { IosAdvertisementSheetScreen } from '@mobile/ios/screens/advertisement.screen';
import type { IosAppShellScreen } from '@mobile/ios/screens/app-shell.screen';
import type { IosSelectLanguageScreen } from '@mobile/ios/screens/select-language.screen';
import { iosAppText } from '@test-data/ios-app.data';
import { selectLanguageTestTitles } from '@test-data/ios-select-language.data';
import { allureLabels } from '@utils/allure-labels';
import type { Language } from '@typings';
import {
  attachFailureEvidence,
  HOME_TABS,
  isEnabled,
  LANGUAGE_OPTIONS,
  MORE_TABS,
} from './ios-test-helpers';

/**
 * Chooses `language`, clears onboarding and the launch announcement, and waits for Home.
 *
 * Observed defect (2026-12-29, build 8.4 (1209), reproduced across 3 runs): the launch
 * announcement sheet can (re)appear over Home shortly after it first becomes ready, even though
 * this helper already closed one copy of it. A tap aimed at the tab bar while it is covered either
 * finds no tab bar at all, or lands on the sheet itself (e.g. its "Bid Now" button), which opens an
 * unrelated car auction's detail page instead of switching tabs or language. The settle wait below
 * narrows the window but does not close it; every caller that taps the tab bar after this helper
 * must re-check `closeIfOpen()` immediately before that tap (see `survivesNavigation` and
 * `switchableAfterwards`). See the final report for the defect write-up. `app-shell.screen.ts`'s
 * own openMore retry already uses a similar short pause for first-load settling.
 */
async function reachHome(
  screens: {
    selectLanguageDriver: IosDriver;
    selectLanguageScreen: IosSelectLanguageScreen;
    selectLanguageAdvertisementSheet: IosAdvertisementSheetScreen;
    selectLanguageAppShell: IosAppShellScreen;
  },
  language: Language,
): Promise<void> {
  const {
    selectLanguageDriver,
    selectLanguageScreen,
    selectLanguageAdvertisementSheet,
    selectLanguageAppShell,
  } = screens;
  await selectLanguageScreen.selectLanguage(language);
  await selectLanguageScreen.skipOnboardingIfShown(language);
  await selectLanguageAdvertisementSheet.closeIfOpen();
  await selectLanguageAppShell.waitUntilReady(HOME_TABS);
  await selectLanguageDriver.pause(2_000);
}

/**
 * Mazad iOS: the Select Language screen (the app's one-time first-launch language picker), on a
 * freshly booted iOS Simulator, build com.motory.dealer 8.4 (1209). Own narrow approval (QA owner,
 * 2026-12-29), entirely separate from the rest of the iOS suite (see src/mobile/ios/ios-preflight.ts,
 * selectLanguageBlocked): the screen itself makes no account or backend-mutating call, and this
 * suite does nothing beyond picking a language, reading labels/layout direction and navigating.
 *
 * Every test resets ONLY this app's own data first (src/mobile/ios/select-language.session.ts),
 * so the one-time screen shows again and every test is independent of the others' order, and
 * every test is self-contained: it reaches its own precondition rather than relying on a
 * previous test's end state.
 */
const labels = allureLabels({
  feature: 'Select Language',
  story: 'First-launch language picker',
  severity: 'critical',
  platform: 'ios',
});

test.describe(
  'Select Language - iOS app',
  { tag: [...labels.tag, '@functional', '@ui'], annotation: labels.annotation },
  () => {
    test.describe.configure({ mode: 'default', retries: 0 });

    test.afterEach(async ({ selectLanguageDriver }, testInfo) => {
      await attachFailureEvidence(selectLanguageDriver, testInfo);
    });

    test(
      selectLanguageTestTitles.opensWithBothOptions,
      { tag: '@smoke' },
      async ({ selectLanguageScreen, selectLanguageDriver }, testInfo) => {
        await expect
          .poll(() => selectLanguageScreen.isDisplayed(), { message: 'Select Language is shown' })
          .toBe(true);

        await test.step('Both welcome texts are shown', async () => {
          expect(await (await selectLanguageScreen.onlyWelcomeText('en')).isDisplayed()).toBe(true);
          expect(await (await selectLanguageScreen.onlyWelcomeText('ar')).isDisplayed()).toBe(true);
        });

        let continueEn: Awaited<ReturnType<typeof selectLanguageScreen.onlyContinueButton>>;
        let continueAr: Awaited<ReturnType<typeof selectLanguageScreen.onlyContinueButton>>;

        await test.step('Both Continue buttons are visible and enabled', async () => {
          continueEn = await selectLanguageScreen.onlyContinueButton('en');
          continueAr = await selectLanguageScreen.onlyContinueButton('ar');
          expect(await continueEn.isDisplayed()).toBe(true);
          expect(await isEnabled(continueEn)).toBe(true);
          expect(await continueAr.isDisplayed()).toBe(true);
          expect(await isEnabled(continueAr)).toBe(true);
        });

        await test.step('Both language options carry equal visual weight (size, not colour)', async () => {
          // Structural, not pixel-based: whichever button renders first should not be larger or
          // smaller than the other just because its language changed. Colour/fill is a styling
          // choice this can't see and isn't asserted here; see the visual review report instead.
          const [sizeEn, sizeAr] = await Promise.all([continueEn.getSize(), continueAr.getSize()]);
          expect(sizeEn.width, 'Continue buttons: same width').toBeCloseTo(sizeAr.width, -1);
          expect(sizeEn.height, 'Continue buttons: same height').toBeCloseTo(sizeAr.height, -1);
        });

        await attachVisualEvidence(
          selectLanguageDriver,
          testInfo,
          'Select Language screen (for design review)',
        );
      },
    );

    test(
      selectLanguageTestTitles.selectEnglish,
      { tag: '@smoke' },
      async (
        {
          selectLanguageScreen,
          selectLanguageAdvertisementSheet,
          selectLanguageAppShell,
          selectLanguageDriver,
        },
        testInfo,
      ) => {
        await test.step('Continue in English', async () => {
          await selectLanguageScreen.selectLanguage('en');
        });

        await test.step('Onboarding and the launch announcement are dismissed', async () => {
          await selectLanguageScreen.skipOnboardingIfShown('en');
          await selectLanguageAdvertisementSheet.closeIfOpen();
        });

        await test.step('The app is on the English Home tab', async () => {
          const language = await selectLanguageAppShell.waitUntilReady(HOME_TABS);
          expect(language).toBe('en');
        });

        await attachVisualEvidence(
          selectLanguageDriver,
          testInfo,
          'Home after choosing English (LTR)',
        );
      },
    );

    test(
      selectLanguageTestTitles.selectArabic,
      { tag: '@smoke' },
      async (
        {
          selectLanguageScreen,
          selectLanguageAdvertisementSheet,
          selectLanguageAppShell,
          selectLanguageDriver,
        },
        testInfo,
      ) => {
        await test.step('Continue in Arabic', async () => {
          await selectLanguageScreen.selectLanguage('ar');
        });

        await test.step('Onboarding and the launch announcement are dismissed', async () => {
          await selectLanguageScreen.skipOnboardingIfShown('ar');
          await selectLanguageAdvertisementSheet.closeIfOpen();
        });

        await test.step('The app is on the Arabic Home tab, laid out right-to-left', async () => {
          const language = await selectLanguageAppShell.waitUntilReady(HOME_TABS);
          expect(language).toBe('ar');
          expect(await selectLanguageAppShell.isTabBarRtl(HOME_TABS.ar, MORE_TABS.ar)).toBe(true);
        });

        await attachVisualEvidence(
          selectLanguageDriver,
          testInfo,
          'Home after choosing Arabic (RTL)',
        );
      },
    );

    test(
      selectLanguageTestTitles.survivesNavigation,
      async ({
        selectLanguageDriver,
        selectLanguageScreen,
        selectLanguageAdvertisementSheet,
        selectLanguageAppShell,
      }) => {
        const text = iosAppText('en');
        const screens = {
          selectLanguageDriver,
          selectLanguageScreen,
          selectLanguageAdvertisementSheet,
          selectLanguageAppShell,
        };

        await test.step('Choose English and reach Home', async () => {
          await reachHome(screens, 'en');
        });

        await test.step('Navigate to More: still in English', async () => {
          // The launch announcement can (re)appear after reachHome() already closed it once;
          // left open, it covers the tab bar and the tap below lands on the sheet instead.
          await selectLanguageAdvertisementSheet.closeIfOpen();
          await selectLanguageAppShell.openMore(text.tabs.more, text.tabs.home);
          await expect
            .poll(() => selectLanguageAppShell.text(text.more.moreTitle).isDisplayed())
            .toBe(true);
        });
      },
    );

    test(
      selectLanguageTestTitles.survivesReopen,
      async ({
        selectLanguageScreen,
        selectLanguageAdvertisementSheet,
        selectLanguageAppShell,
        selectLanguageDriver,
      }) => {
        const screens = {
          selectLanguageDriver,
          selectLanguageScreen,
          selectLanguageAdvertisementSheet,
          selectLanguageAppShell,
        };

        await test.step('Choose English and reach Home', async () => {
          await reachHome(screens, 'en');
        });

        await test.step('Terminate and relaunch the app (no data reset)', async () => {
          await restartSelectLanguageApp(
            selectLanguageDriver,
            SELECT_LANGUAGE_APPROVED_BUILD.bundleId,
          );
          // The launch announcement reappears on every launch; Select Language does not.
          await selectLanguageAdvertisementSheet.closeIfOpen();
        });

        await test.step('Select Language is not shown again, and English is still applied', async () => {
          expect(await selectLanguageScreen.isDisplayed()).toBe(false);
          const language = await selectLanguageAppShell.waitUntilReady(HOME_TABS);
          expect(language).toBe('en');
        });
      },
    );

    test(
      selectLanguageTestTitles.switchableAfterwards,
      async ({
        selectLanguageDriver,
        selectLanguageScreen,
        selectLanguageAdvertisementSheet,
        selectLanguageAppShell,
      }) => {
        const screens = {
          selectLanguageDriver,
          selectLanguageScreen,
          selectLanguageAdvertisementSheet,
          selectLanguageAppShell,
        };

        await test.step('Choose English and reach Home', async () => {
          await reachHome(screens, 'en');
        });

        await test.step('Switch to Arabic from More', async () => {
          // Same reappearing-sheet race as the navigation test: re-check immediately before the tap.
          await selectLanguageAdvertisementSheet.closeIfOpen();
          await selectLanguageAppShell.setLanguage('ar', LANGUAGE_OPTIONS, MORE_TABS, HOME_TABS);
          expect(await selectLanguageAppShell.isTabBarRtl(HOME_TABS.ar, MORE_TABS.ar)).toBe(true);
        });

        await test.step('Switch back to English from More', async () => {
          await selectLanguageAdvertisementSheet.closeIfOpen();
          await selectLanguageAppShell.setLanguage('en', LANGUAGE_OPTIONS, MORE_TABS, HOME_TABS);
          expect(await selectLanguageAppShell.isTabBarRtl(HOME_TABS.en, MORE_TABS.en)).toBe(false);
        });
      },
    );
  },
);
