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

## الإصدار 1.3.0
- أعداء جدد: السلحفاة (تندفع بدرعها)، فرس البحر (ثلاث طلقات)، القرش (يندفع)، السمكة النافخة (ترمي الحجارة). أزيلت الدودة.
- الأخطبوط ينفث سحابة حبر شبه شفافة، وسمكة الأسد تطلق أشواكها.
- أربع طبقات للمدينة: السماء المائية، البعيدة، الوسطى، القريبة (القيم في `LAYERS` داخل `lib/game/scenery.ts`).
- المتجر `app/shop.tsx`: الأسماك والأسلحة والقنابل والرفقاء، وقيمها في `lib/game/gear.ts`. كل شيء مفتوح للتجربة.
- القنبلة: زر ثانٍ في اللعب، أو المفتاح B في المتصفح.

## الإصدار 1.4.0 — العالم الخامس (Junk Reef)
- المرحلتان 5-1 و5-2، والزعيم «ملك الخردة».
- الصور تُجهَّز من ملفاتك إلى `junk.png` و`bg4.png` و`junk_mid.png` و`junk_near.png` و`junk_col.png` و`floor4.png`.
- الأعداء: archer وhagfish وscalefish وsponge وporcupine وstonefish وhermit (السلوك في `lib/game/sim.ts`).
- الأكياس تعكس السباحة لمدة `DIZZY_SECONDS` (ثانيتان).
- إصلاح الهواتف العربية: `plugins/no-rtl.js` يمنع عكس الواجهة.
