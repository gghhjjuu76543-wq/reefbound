# Reefbound - العالم الرابع: المدينة الغارقة (Drowned City)

## الجديد
- مرحلتان: 4-1 Silent Avenue ، و 4-2 Iron Jaw's Tower (الزعيم Iron Jaw)
- أعداء: أنقليس أصفر (eel) ، سلطعون يمشي على الرمل ويقذف (crab) ، قنديل وردي (medusa)
- حوت يعبر كل 30 ثانية خلف الأبنية القريبة
- أسراب أسماك وقرش للزينة (لا تؤذي)
- أبنية متحركة وغواصتان غارقتان
- من أنهى 3-2 سابقاً تُفتح له 4-1 تلقائياً

## أين تعدّل
| ما تريد تغييره | الملف |
|---|---|
| توزيع الأعداء والعملات في المراحل | expo/lib/game/levels.ts |
| قوة الأعداء والزعيم وسلوكهم | expo/lib/game/sim.ts |
| توقيت الحوت وأماكن الأبنية والأسماك | expo/lib/game/scenery.ts |
| ترتيب الرسم | expo/components/game/GameView.tsx |
| الصور | expo/assets/game/ (bg3, bg3_menu, floor3, boss3, city, atlas) |

مثال: لتغيير ظهور الحوت عدّل WHALE_PERIOD في scenery.ts.

## الاختبار
    cd expo && bun test ./lib/game/sim.test.ts

## بناء APK
على GitHub: Actions ثم Build APK ثم Run workflow.

## الأعداء الجدد (الإصدار 1.2)

- الصور في `expo/assets/game/foes.png`، ومقاساتها في `expo/lib/game/foes.ts`.
- سلوك كل عدو في `updateEnemy` داخل `expo/lib/game/sim.ts`، والدالة `hunt` تحدد: تجوال ثم استعداد ثم هجوم.
- قوة العدو (`hp`) في `KINDS` بالملف نفسه.
- ظهور الأعداء في 4-1 و4-2 داخل `expo/lib/game/levels.ts`.
- جميع المراحل مفتوحة من `expo/lib/game/progress.ts`.
