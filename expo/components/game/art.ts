// Every picture the game draws, by world.
export const ART = {
  /** The sprite atlas at double resolution. */
  atlas2: require("../../assets/game/atlas2.png"),
  bg: [require("../../assets/game/bg0.png"), require("../../assets/game/bg1.png"), require("../../assets/game/bg2.png"), require("../../assets/game/back3.png"), require("../../assets/game/back4.png")],
  floor: [
    require("../../assets/game/floor0.png"),
    require("../../assets/game/floor1.png"),
    require("../../assets/game/floor2.png"),
    require("../../assets/game/floor3.png"),
    require("../../assets/game/floor4.png"),
  ],
  scene: [
    require("../../assets/game/bg0_menu.png"),
    require("../../assets/game/bg1_menu.png"),
    require("../../assets/game/bg2_menu.png"),
    require("../../assets/game/bg3_menu.png"),
    require("../../assets/game/bg4_menu.png"),
  ],
  boss: [require("../../assets/game/boss0.png"), require("../../assets/game/boss1.png"), require("../../assets/game/boss2.png"), require("../../assets/game/boss3.png"), require("../../assets/game/boss4.png")],
  city: require("../../assets/game/city.png"),
  foes: require("../../assets/game/foes.png"),
  gear: require("../../assets/game/gear.png"),
  junk: require("../../assets/game/junk.png"),
  junkLayers: {
    near: require("../../assets/game/junk_near.png"),
    surface: require("../../assets/game/surface4.png"),
    beam: require("../../assets/game/beam4.png"),
  },
  /** Where the light of the last two worlds goes out as it fades. */
  light: [require("../../assets/game/light3.png"), require("../../assets/game/light4.png")],
  jaw: require("../../assets/game/jaw.png"),
  king: require("../../assets/game/king.png"),
  chest: require("../../assets/game/chest.png"),
  skyline: require("../../assets/game/skyline3.png"),
  heroes: require("../../assets/game/heroes.png"),
  ruins: require("../../assets/game/ruins3.png"),
  gloom: require("../../assets/game/gloom.png"),
  fine: require("../../assets/game/junkfine.png"),
  fish: require("../../assets/game/fish.png"),
  coin: require("../../assets/game/coin.png"),
  heart: require("../../assets/game/heart.png"),
} as const;
