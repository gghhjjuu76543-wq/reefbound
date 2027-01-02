import { Image, type ImageSource } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ART } from "@/components/game/art";
import { PixelButton } from "@/components/game/PixelButton";
import { PixelText } from "@/components/game/PixelText";
import { SHOP_ART } from "@/components/game/shopArt";
import { sfx, setSfxVolume } from "@/lib/game/audio";
import { BOMBS, HEROES, PERKS, UPGRADES } from "@/lib/game/gear";
import { useT } from "@/lib/i18n";
import { buyUpgrade, takeDaily, useProgress } from "@/lib/game/progress";
import { dayKey } from "@/lib/game/wallet";
import { tick } from "@/lib/haptics";
import { cn } from "@/lib/utils";

type Item = { id: string; name: string; about?: string; art?: ImageSource | number };

function Shelf({ title, items, chosen, onPick }: { title: string; items: Item[]; chosen: string; onPick: (id: string) => void }) {
  const t = useT();
  return (
    <View className="gap-stack">
      <PixelText size={9} className="text-gold">
        {t(title)}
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
                {t(item.name).toUpperCase()}
              </PixelText>
              {item.about ? (
                <PixelText size={6} outline={false} className="text-center text-muted-foreground">
                  {t(item.about).toUpperCase()}
                </PixelText>
              ) : undefined}
              <PixelText size={6} outline={false} className={on ? "text-gold" : "text-muted-foreground"}>
                {t(on ? "IN USE" : "FREE")}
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
  const t = useT();
  const insets = useSafeAreaInsets();
  const [progress, update] = useProgress();
  const gear = progress.loadout;
  const wear = (change: Partial<typeof gear>) => update({ loadout: { ...gear, ...change } });
  useEffect(() => setSfxVolume(progress.sfx), [progress.sfx]);
  const claimed = progress.daily.day >= dayKey(new Date());

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={{ gap: 24, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24, paddingLeft: Math.max(insets.left, 20), paddingRight: Math.max(insets.right, 20) }}
      >
        <PixelText size={22} className="text-gold" accessibilityRole="header">
          {t("REEF SHOP")}
        </PixelText>
        <View className="flex-row flex-wrap items-center justify-between gap-stack">
          <View className="flex-row items-center gap-stack">
            <Image source={ART.coin} style={{ width: 22, height: 22 }} contentFit="contain" />
            <PixelText size={16}>{String(progress.bank)}</PixelText>
          </View>
          <PixelButton
            label={claimed ? `${t("COME BACK TOMORROW")}` : `${t("DAILY GIFT")}`}
            tone={claimed ? "quiet" : "gold"}
            size={9}
            onPress={() => {
              const gift = takeDaily(progress);
              if (!gift) return;
              sfx("star");
              update(gift.change);
            }}
          />
        </View>
        <View className="gap-stack">
          <PixelText size={9} className="text-gold">
            {t("COIN UPGRADES")}
          </PixelText>
          <View className="flex-row flex-wrap gap-stack">
            {UPGRADES.map((u) => {
              const level = progress.upgrades[u.id];
              const price = u.prices[level];
              const can = price !== undefined && progress.bank >= price;
              return (
                <Pressable
                  key={u.id}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !can }}
                  accessibilityLabel={`${u.name}, level ${level} of ${u.prices.length}`}
                  onPress={() => {
                    const change = buyUpgrade(progress, u.id);
                    if (!change) return;
                    sfx("buy");
                    update(change);
                  }}
                  style={{ width: 132 }}
                  className={cn("items-center gap-inline rounded-card border-2 bg-card p-stack active:opacity-80", can ? "border-gold" : "border-ink")}
                >
                  <PixelText size={7} outline={false} className="text-center">
                    {t(u.name).toUpperCase()}
                  </PixelText>
                  <PixelText size={6} outline={false} className="text-center text-muted-foreground">
                    {t(u.about).toUpperCase()}
                  </PixelText>
                  <View className="flex-row gap-[3px]">
                    {u.prices.map((_, i) => (
                      <View key={i} style={{ width: 10, height: 10 }} className={i < level ? "bg-gold" : "border-2 border-muted-foreground"} />
                    ))}
                  </View>
                  <PixelText size={7} outline={false} className={can ? "text-gold" : "text-muted-foreground"}>
                    {price === undefined ? t("MAX") : `${price} ${t("COINS")}`}
                  </PixelText>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Shelf
          title="FISH"
          chosen={gear.hero}
          onPick={(id) => wear({ hero: id as typeof gear.hero })}
          items={HEROES.map((h) => ({ ...h, art: h.id === "clown" ? ART.fish : SHOP_ART[`hero_${h.id}`] }))}
        />
        <Shelf
          title="BOMB"
          chosen={gear.bomb}
          onPick={(id) => wear({ bomb: id as typeof gear.bomb })}
          items={BOMBS.map((b) => ({ id: b.id, name: b.name, about: b.about, art: SHOP_ART[`bomb_${b.id}`] }))}
        />
        <Shelf
          title="UPGRADE"
          chosen={gear.perk}
          onPick={(id) => wear({ perk: id as typeof gear.perk })}
          items={PERKS.map((p) => ({ id: p.id, name: p.name, about: p.about, art: p.id === "none" ? undefined : SHOP_ART[`perk_${p.id}`] }))}
        />
        <PixelButton label="BACK" tone="quiet" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
      </ScrollView>
    </View>
  );
}
