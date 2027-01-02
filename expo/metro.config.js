const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
// The game's sounds are ogg files.
if (!config.resolver.assetExts.includes("ogg")) config.resolver.assetExts.push("ogg");

// inlineRem 16 keeps Tailwind on the 4 pt grid on device (NativeWind defaults to 14) and matches web.
module.exports = withNativeWind(config, { input: "./global.css", inlineRem: 16 });
