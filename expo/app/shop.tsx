import { Image, type ImageSource } from "expo-image";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ART } from "@/components/game/art";
import { PixelButton } from "@/components/game/PixelButton";
import { PixelText } from "@/components/game/PixelText";
import { SHOP_ART } from "@/components/game/shopArt";
import { BOMBS, HELPERS, HEROES, WEAPONS } from "@/lib/game/gear";
import { useProgress } from "@/lib/game/progress";
import { tick } from "@/lib/haptics";
import { cn } from "@/lib/utils";

type Item = { id: string; name: string; about?: string; art?: ImageSource | number };

function Shelf({ title, items, chosen, onPick }: { title: string; items: Item[]; chosen: string; onPick: (id: string) => void }) {
  return (
    <View className="gap-stack">
      <PixelText size={9} className="text-gold">
        {title}
      </PixelText>
      <View className="flex-row flex-wrap gap-stack">
        {items.map((item) => {
          const on = item.id === chosen;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={item.name}
              onPress={() => {
                tick();
                onPick(item.id);
              }}
              style={{ width: 104 }}
              className={cn("items-center gap-inline rounded-card border-2 bg-card p-stack active:opacity-80", on ? "border-gold" : "border-ink")}
            >
              <View style={{ height: 48 }} className="w-full items-center justify-center">
                {item.art ? <Image source={item.art} style={{ width: 72, height: 46 }} contentFit="contain" /> : undefined}
              </View>
              <PixelText size={7} outline={false} className="text-center">
                {item.name.toUpperCase()}
              </PixelText>
              {item.about ? (
                <PixelText size={6} outline={false} className="text-center text-muted-foreground">
                  {item.about.toUpperCase()}
                </PixelText>
              ) : undefined}
              <PixelText size={6} outline={false} className={on ? "text-gold" : "text-muted-foreground"}>
                {on ? "IN USE" : "FREE"}
              </PixelText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function ShopScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [progress, update] = useProgress();
  const gear = progress.loadout;
  const wear = (change: Partial<typeof gear>) => update({ loadout: { ...gear, ...change } });

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={{ gap: 24, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24, paddingLeft: Math.max(insets.left, 20), paddingRight: Math.max(insets.right, 20) }}
      >
        <PixelText size={22} className="text-gold" accessibilityRole="header">
          REEF SHOP
        </PixelText>
        <Shelf
          title="FISH"
          chosen={gear.hero}
          onPick={(id) => wear({ hero: id as typeof gear.hero })}
          items={HEROES.map((h) => ({ ...h, art: h.id === "clown" ? ART.fish : SHOP_ART[`hero_${h.id}`] }))}
        />
        <Shelf
          title="WEAPON"
          chosen={gear.weapon}
          onPick={(id) => wear({ weapon: id as typeof gear.weapon })}
          items={WEAPONS.map((w) => ({ id: w.id, name: w.name, about: w.about, art: SHOP_ART[`shot_${w.id}`] }))}
        />
        <Shelf
          title="BOMB"
          chosen={gear.bomb}
          onPick={(id) => wear({ bomb: id as typeof gear.bomb })}
          items={BOMBS.map((b) => ({ id: b.id, name: b.name, about: b.about, art: SHOP_ART[`bomb_${b.id}`] }))}
        />
        <Shelf
          title="COMPANION"
          chosen={gear.helper}
          onPick={(id) => wear({ helper: id as typeof gear.helper })}
          items={HELPERS.map((h) => ({ id: h.id, name: h.name, about: h.about, art: h.id === "none" ? undefined : SHOP_ART[`helper_${h.id}`] }))}
        />
        <PixelButton label="BACK" tone="quiet" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
      </ScrollView>
    </View>
  );
}
