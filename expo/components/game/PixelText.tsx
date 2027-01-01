import { Text, type TextProps } from "react-native";

import { useLanguage } from "@/lib/i18n";
import { pixelFont, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Props = TextProps & { size?: number; outline?: boolean };

/** Bitmap lettering with the hard dark drop every cartridge HUD has. */
export function PixelText({ size = 10, outline = true, className, style, ...props }: Props) {
  const colors = useThemeColors();
  // The cartridge face has no Arabic letters; Arabic is set in a dotted face, a size up.
  const arabic = useLanguage() === "ar";
  const px = arabic ? Math.round(size * 1.45) : size;
  return (
    <Text
      allowFontScaling={false}
      className={cn("text-foreground", className)}
      style={[
        { fontFamily: arabic ? "Handjet_700Bold" : pixelFont, fontSize: px, lineHeight: Math.round(px * (arabic ? 1.4 : 1.5)) },
        outline ? { textShadowColor: colors.ink, textShadowOffset: { width: 0, height: Math.max(1, Math.round(size / 6)) }, textShadowRadius: 0 } : null,
        style,
      ]}
      {...props}
    />
  );
}
