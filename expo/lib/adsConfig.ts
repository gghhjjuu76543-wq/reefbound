/**
 * Your AdMob ad unit ids. While they are empty the game shows Google's test adverts, which earn nothing.
 * The AdMob *app* id (with a ~ in it) goes in app.json, under the react-native-google-mobile-ads plugin.
 */
export const ADS = {
  /** A full-screen advert, shown between dives. Looks like "ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY". */
  interstitial: "",
  /** One advert for every this many finished dives. */
  everyRuns: 3,
  /** Never two adverts closer together than this, in seconds. */
  minGap: 120,
};
