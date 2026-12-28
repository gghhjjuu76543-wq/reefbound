import { Text, type TextProps } from "react-native";

import { pixelFont, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Props = TextProps & { size?: number; outline?: boolean };

/** Bitmap lettering with the hard dark drop every cartridge HUD has. */
export function PixelText({ size = 10, outline = true, className, style, ...props }: Props) {
  const colors = useThemeColors();
  return (
    <Text
      allowFontScaling={false}
      className={cn("text-foreground", className)}
      style={[
        { fontFamily: pixelFont, fontSize: size, lineHeight: Math.round(size * 1.5) },
        outline ? { textShadowColor: colors.ink, textShadowOffset: { width: 0, height: Math.max(1, Math.round(size / 6)) }, textShadowRadius: 0 } : null,
        style,
      ]}
      {...props}
    />
  );
}
