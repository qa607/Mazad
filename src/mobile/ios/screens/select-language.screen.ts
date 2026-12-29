import { IosScreen, type ReadOnlyElement } from '@mobile/ios/screens/ios.screen';
import { SELECT_LANGUAGE_TEXT } from '@test-data/ios-select-language.data';
import type { Language } from '@typings';

/**
 * Mazad iOS: the Select Language screen (the app's one-time first-launch language picker).
 * Observed directly on a freshly booted iOS Simulator (iPhone 17, iOS 27.0), build
 * com.motory.dealer 8.4 (1209), 2026-12-29: both languages' welcome text and both
 * "Continue in <language>" Buttons are shown together, each with an exact, unique, non-empty
 * label (no accessibility id yet). It appears ONLY on a fresh install; it never reappears on a
 * plain relaunch once a language has been chosen (see src/mobile/ios/select-language.session.ts
 * for how a test gets back to a fresh install).
 *
 * Every control is the ONE element of its type with its exact label (never by position or order).
 */
export class IosSelectLanguageScreen extends IosScreen {
  /** The "Continue in English" / "استمرار باللغة العربية" Button (read-only; tap via selectLanguage). */
  private continueButton(language: Language) {
    const label =
      language === 'en'
        ? SELECT_LANGUAGE_TEXT.continueEnglish
        : SELECT_LANGUAGE_TEXT.continueArabic;
    return this.button(label);
  }

  /** The ONE Button for `language`, for inspection only (never tapped here). */
  async onlyContinueButton(language: Language): Promise<ReadOnlyElement> {
    const label =
      language === 'en'
        ? SELECT_LANGUAGE_TEXT.continueEnglish
        : SELECT_LANGUAGE_TEXT.continueArabic;
    return this.readOnly(
      await this.only(this.buttonSelector(label), `Select Language: the "${label}" button`),
    );
  }

  /** True once both language options are on screen (presence check only). */
  async isDisplayed(): Promise<boolean> {
    return (
      (await this.continueButton('en').isDisplayed()) &&
      (await this.continueButton('ar').isDisplayed())
    );
  }

  /** The ONE welcome StaticText for `language` (both are visible together on this screen). */
  async onlyWelcomeText(language: Language): Promise<ReadOnlyElement> {
    const label =
      language === 'en' ? SELECT_LANGUAGE_TEXT.welcomeTitleEn : SELECT_LANGUAGE_TEXT.welcomeTitleAr;
    return this.readOnly(
      await this.only(
        this.staticTextSelector(label),
        `Select Language: the "${label}" welcome text`,
      ),
    );
  }

  /** Taps the ONE "Continue in <language>" Button. Navigation to the onboarding carousel. */
  async selectLanguage(language: Language): Promise<void> {
    const label =
      language === 'en'
        ? SELECT_LANGUAGE_TEXT.continueEnglish
        : SELECT_LANGUAGE_TEXT.continueArabic;
    const button = await this.only(
      this.buttonSelector(label),
      `Select Language: the "${label}" button`,
    );
    await button.click();
  }

  /**
   * Dismisses the onboarding carousel shown right after a language is chosen, with its Skip
   * Button (observed in both languages, 2026-12-29). A no-op if it is not shown (already passed).
   */
  async skipOnboardingIfShown(language: Language, timeout = 10_000): Promise<void> {
    const skip = this.button(SELECT_LANGUAGE_TEXT.onboardingSkip[language]);
    const shown = await skip.waitForDisplayed({ timeout }).then(
      () => true,
      () => false,
    );
    if (!shown) return;
    const button = await this.only(
      this.buttonSelector(SELECT_LANGUAGE_TEXT.onboardingSkip[language]),
      `Select Language: the onboarding "${SELECT_LANGUAGE_TEXT.onboardingSkip[language]}" button`,
    );
    await button.click();
  }
}
