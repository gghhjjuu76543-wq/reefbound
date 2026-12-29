const { withAndroidManifest } = require("expo/config-plugins");

/** Keeps Android from mirroring the game's layout on phones set to a right-to-left language. */
module.exports = function withNoRtl(config) {
  return withAndroidManifest(config, (config) => {
    config.modResults.manifest.application[0].$["android:supportsRtl"] = "false";
    return config;
  });
};
