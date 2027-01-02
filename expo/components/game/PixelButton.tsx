import { Pressable, View } from "react-native";

import { sfx } from "@/lib/game/audio";
import { tick } from "@/lib/haptics";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { PixelText } from "./PixelText";

type Props = {
  label: string;
  onPress: () => void;
  tone?: "primary" | "quiet" | "gold";
  size?: number;
  className?: string;
  disabled?: boolean;
};

const tones = {
  primary: { face: "bg-primary", text: "text-primary-foreground" },
  gold: { face: "bg-gold", text: "text-primary-foreground" },
  quiet: { face: "bg-secondary", text: "text-secondary-foreground" },
};

/** A chunky cartridge button: a face sitting on a dark lip. */
export function PixelButton({ label, onPress, tone = "primary", size = 12, className, disabled }: Props) {
  const t = tones[tone];
  const tr = useT();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr(label)}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        tick();
        sfx("tap");
        onPress();
      }}
      className={cn("min-h-[48px] rounded-control bg-ink pb-[5px] active:pb-[1px] active:pt-[4px]", disabled && "opacity-50", className)}
    >
      <View className={cn("min-h-[43px] flex-1 items-center justify-center rounded-control border-2 border-ink px-inset", t.face)}>
        <PixelText size={size} outline={false} className={t.text} numberOfLines={1}>
          {tr(label)}
        </PixelText>
      </View>
    </Pressable>
  );
}
