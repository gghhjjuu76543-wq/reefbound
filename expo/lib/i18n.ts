import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

export type Lang = "en" | "ar";

const KEY = "reeffrenzy.lang";
let lang: Lang = "en";
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const read = () => lang;

function set(next: Lang) {
  lang = next;
  listeners.forEach((l) => l());
}

export async function loadLanguage() {
  const saved = await AsyncStorage.getItem(KEY).catch(() => null);
  if (saved === "ar" || saved === "en") set(saved);
}

export function setLanguage(next: Lang) {
  set(next);
  AsyncStorage.setItem(KEY, next).catch(() => {});
}

export const useLanguage = () => useSyncExternalStore(subscribe, read, read);

// English is the key; anything not listed is shown as written.
const AR: Record<string, string> = {
  "REEF FRENZY": "جنون الشعاب",
  LEVELS: "المراحل",
  ENDLESS: "بلا نهاية",
  LOCKED: "مقفلة",
  BOSS: "زعيم",
  NEW: "جديدة",
  DIFFICULTY: "الصعوبة",
  Easy: "سهل",
  Normal: "عادي",
  Hard: "صعب",
  DIVE: "اغطس",
  "DIVE ENDLESS": "غوص بلا نهاية",
  SHOP: "المتجر",
  "BUTTONS: ALL": "كل الأزرار",
  "NO STICK": "دون عصا",
  "NO BUTTONS": "دون أزرار",
  MUSIC: "الموسيقى",
  SOUND: "الأصوات",
  "AD PRIVACY": "خصوصية الإعلانات",
  "DRAG TO SWIM": "اسحب لتسبح",
  "HOLD TO FIRE": "اضغط لتطلق",
  "CONTROLS REVERSED!": "انعكس التحكم!",
  WARNING: "تحذير",
  APPROACHES: "يقترب",
  PAUSED: "إيقاف مؤقت",
  RESUME: "متابعة",
  RESTART: "إعادة",
  "CLEARED!": "اجتزتها!",
  "REEF SAVED!": "أنقذت الشعاب!",
  SWALLOWED: "ابتلعوك",
  "NEW BEST!": "رقم قياسي!",
  BEST: "الأفضل",
  COINS: "عملة",
  M: "م",
  NEXT: "التالي",
  "DIVE AGAIN": "العب مجدداً",
  "TRY AGAIN": "حاول مجدداً",
  "REEF SHOP": "متجر الشعاب",
  FISH: "السمكة",
  BOMB: "القنبلة",
  UPGRADE: "التطوير",
  "IN USE": "مستخدم",
  FREE: "مجاني",
  BACK: "رجوع",
  Clownfish: "المهرج",
  "Blue Tang": "الجراح الأزرق",
  "Yellow Tang": "الجراح الأصفر",
  "Moorish Idol": "صنم المور",
  Garibaldi: "غاريبالدي",
  "Red Damsel": "الآنسة الحمراء",
  "Diver Puffer": "النافخة الغواصة",
  "Powder Bomb": "قنبلة البارود",
  "A big blast": "انفجار كبير",
  "Spike Bomb": "قنبلة الأشواك",
  "Bursts into shot": "تتشظى طلقات",
  "Ink Bomb": "قنبلة الحبر",
  "Stuns for a while": "تشل الأعداء",
  Plain: "عادي",
  "No upgrade": "دون تطوير",
  "Shell Armor": "درع الصدفة",
  "One more heart": "قلب إضافي",
  "Coin Magnet": "مغناطيس العملات",
  "Draws coins from afar": "يجذب العملات",
  "Turbo Fins": "زعانف تيربو",
  "Dash twice as often": "اندفاع أسرع",
  "Quick Fuse": "فتيل سريع",
  "Bombs twice as often": "قنابل أكثر",
  "Lucky Chest": "صندوق الحظ",
  "Longer coin rain": "مطر عملات أطول",
  "SUPER SPEED": "سرعة خارقة",
  "SPREAD SHOT": "رصاص متفرق",
  "COIN MAGNET": "مغناطيس العملات",
  "RAPID FIRE": "إطلاق سريع",
  SHIELD: "درع واق",
  "DAILY GIFT": "هدية اليوم",
  "COME BACK TOMORROW": "عد غداً",
  "COIN UPGRADES": "تطويرات بالعملات",
  "Coins come from further away": "يجذب العملات من أبعد",
  "Quick Fins": "زعانف سريعة",
  "Pearls fire faster": "إطلاق أسرع",
  "Tough Scales": "حراشف صلبة",
  "One more heart on every dive": "قلب إضافي دائم",
  "Twin Pearls": "لؤلؤتان",
  "Start with two pearls": "ابدأ بلؤلؤتين",
  MAX: "مكتمل",
};

/** Level, world and boss names. */
const NAMES: Record<string, string> = {
  "Sunken Temple": "المعبد الغارق",
  "Coral Dusk": "غروب المرجان",
  "The Abyss": "الهاوية",
  "Drowned City": "المدينة الغارقة",
  "Junk Reef": "شعاب النفايات",
  "Mossy Gate": "البوابة الطحلبية",
  "Guardian's Hall": "قاعة الحارس",
  "Sunset Gardens": "حدائق الغروب",
  "Kraken's Nest": "عش الكراكن",
  "Wreck Fields": "حقول الحطام",
  "Leviathan Deep": "أعماق اللوياثان",
  "Silent Avenue": "الشارع الصامت",
  "Leviathan's Tower": "برج اللوياثان",
  "Plastic Tide": "مد البلاستيك",
  "The Junk King": "ملك النفايات",
  "Endless Dive": "غوص بلا نهاية",
  "Stone Guardian": "الحارس الحجري",
  "Coral Kraken": "كراكن المرجان",
  Leviathan: "اللوياثان",
  "Junk King": "ملك النفايات",
  BOSS: "الزعيم",
};

export function translate(language: Lang, text: string): string {
  if (language !== "ar") return text;
  return AR[text] ?? NAMES[text] ?? text;
}

/** The translator for the language in use; the screen redraws when it changes. */
export function useT() {
  const language = useLanguage();
  return (text: string) => translate(language, text);
}
