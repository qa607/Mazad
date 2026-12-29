/**
 * Mazad iOS: the Select Language screen, the app's one-time first-launch language picker (shown
 * once before anything else; it never reappears once a language is chosen, only on a fresh
 * install). Observed directly on a freshly booted iOS Simulator (iPhone 17,
 * 97280C37-F455-413F-855F-2520B97308AB, iOS 27.0), build com.motory.dealer 8.4 (1209), 2026-12-29.
 *
 * Both languages' welcome text and both "Continue in <language>" buttons are shown TOGETHER on
 * this one screen, regardless of the device's OS language, so the text here is not split per
 * language like the rest of test-data/ios-app.data.ts.
 */
export const SELECT_LANGUAGE_VERIFIED_ON = { date: '2026-12-29', build: '8.4 (1209)' } as const;

export interface IosSelectLanguageText {
  welcomeTitleEn: string;
  welcomeTitleAr: string;
  continueEnglish: string;
  continueArabic: string;
  /** The onboarding carousel's Skip button, shown right after a language is chosen. */
  onboardingSkip: Record<'en' | 'ar', string>;
}

export const SELECT_LANGUAGE_TEXT: IosSelectLanguageText = {
  welcomeTitleEn: 'Welcome to Mazad by Motory',
  welcomeTitleAr: 'أهلاً بك في مزاد من موتري',
  continueEnglish: 'Continue in English',
  continueArabic: 'استمرار باللغة العربية',
  onboardingSkip: { en: 'Skip', ar: 'تخطي' },
};

/** Titles declared in tests-ios/select-language.spec.ts (one place; descriptive keys, not order). */
export const selectLanguageTestTitles = {
  opensWithBothOptions:
    'Select Language opens on first launch with both language options visible and enabled',
  selectEnglish: 'Selecting Continue in English applies English and moves on to onboarding',
  selectArabic:
    'Selecting Continue in Arabic applies Arabic with RTL layout and moves on to onboarding',
  survivesNavigation: 'The selected language is still applied after navigating to another tab',
  survivesReopen:
    'Reopening the app preserves the selected language and does not show Select Language again',
  switchableAfterwards:
    'The language can still be switched afterwards, in both directions, from More',
} as const;
