const { withGradleProperties } = require("expo/config-plugins");

// The ads library and Play both want a reasonably recent Android: build for API 26 and up.
const MIN_SDK_VERSION = 26;
const KEY = "android.minSdkVersion";

/**
 * Raises the Android minSdkVersion to 26, keeping a higher level another plugin set.
 *
 * Expo runs the Gradle property changes of plugins listed earlier in app.json later, so listed first, this runs last.
 */
module.exports = function withAndroidMinSdk(config) {
  return withGradleProperties(config, (config) => {
    const current = config.modResults.find(
      (item) => item.type === "property" && item.key === KEY,
    );
    if (current) {
      current.value = String(
        Math.max(parseInt(current.value, 10) || 0, MIN_SDK_VERSION),
      );
    } else {
      config.modResults.push({
        type: "property",
        key: KEY,
        value: String(MIN_SDK_VERSION),
      });
    }
    return config;
  });
};
