const fs = require("fs");
const path = require("path");
const { withDangerousMod } = require("expo/config-plugins");

// The ads library brings WorkManager, whose database is created by reflection. Without these rules
// R8 strips that constructor from the release build and the app dies before its first screen.
const RULES = `
# reef-frenzy: Room and WorkManager are created by reflection
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class androidx.work.impl.** { *; }
`;

module.exports = function withRoomKeepRules(config) {
  return withDangerousMod(config, [
    "android",
    (config) => {
      const file = path.join(config.modRequest.platformProjectRoot, "app", "proguard-rules.pro");
      const text = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
      if (!text.includes("# reef-frenzy:")) fs.writeFileSync(file, text + RULES);
      return config;
    },
  ]);
};
