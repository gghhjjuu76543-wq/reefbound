import mobileAds, { AdEventType, AdsConsent, InterstitialAd, MaxAdContentRating, TestIds } from "react-native-google-mobile-ads";

import { ADS } from "./adsConfig";

const unit = !__DEV__ && ADS.interstitial ? ADS.interstitial : TestIds.INTERSTITIAL;

let ad: InterstitialAd | null = null;
let ready = false;
let runs = 0;
let lastShown = 0;
let after: (() => void) | null = null;
let started = false;

function done() {
  const next = after;
  after = null;
  next?.();
}

function load() {
  ready = false;
  const next = InterstitialAd.createForAdRequest(unit);
  next.addAdEventListener(AdEventType.LOADED, () => {
    ready = true;
  });
  next.addAdEventListener(AdEventType.CLOSED, () => {
    done();
    load();
  });
  next.addAdEventListener(AdEventType.ERROR, () => {
    ready = false;
    done();
  });
  next.load();
  ad = next;
}

/** Asks for consent where the law wants it, then readies the first advert. The game never waits for this. */
export async function startAds() {
  if (started) return;
  started = true;
  try {
    await AdsConsent.gatherConsent();
  } catch {
    // Offline, or no consent form set up: the last answer, if any, still counts.
  }
  try {
    if (!(await AdsConsent.getConsentInfo()).canRequestAds) return;
    await mobileAds().setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.G });
    await mobileAds().initialize();
    load();
  } catch {
    // No adverts this time.
  }
}

/** Call when leaving a finished dive: now and then an advert comes first, and `next` runs when it closes. */
export function betweenRuns(next: () => void) {
  runs += 1;
  if (after) return;
  const now = Date.now();
  if (ad && ready && runs >= ADS.everyRuns && now - lastShown >= ADS.minGap * 1000) {
    runs = 0;
    lastShown = now;
    ready = false;
    after = next;
    ad.show().catch(() => {
      done();
      load();
    });
    return;
  }
  if (ad && !ready) load();
  next();
}

/** Some regions must be able to change their advert choice later. */
export async function privacyRequired(): Promise<boolean> {
  try {
    return (await AdsConsent.getConsentInfo()).privacyOptionsRequirementStatus === "REQUIRED";
  } catch {
    return false;
  }
}

export function privacyOptions() {
  AdsConsent.showPrivacyOptionsForm().catch(() => {});
}
