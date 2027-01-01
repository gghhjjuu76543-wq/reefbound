const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

// inlineRem 16 keeps Tailwind on the 4 pt grid on device (NativeWind defaults to 14) and matches web.
module.exports = withNativeWind(getDefaultConfig(__dirname), { input: "./global.css", inlineRem: 16 });
