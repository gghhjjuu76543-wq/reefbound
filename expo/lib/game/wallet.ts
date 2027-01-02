// What coming back each day earns. Pure rules, no React Native imports.
export type Daily = { day: string; streak: number };

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The gift grows with the streak: 60 coins on day one, 20 more each day, up to 180 on day seven. */
export const dailyReward = (streak: number) => 40 + 20 * Math.min(7, Math.max(1, streak));

/** Today's gift, once a day. Coming back the very next day grows the streak; a missed day starts it again. */
export function claimDaily(daily: Daily, now: Date): { daily: Daily; reward: number } | null {
  const today = dayKey(now);
  // A phone clock set back earns nothing.
  if (daily.day >= today) return null;
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const streak = daily.day === dayKey(y) ? daily.streak + 1 : 1;
  return { daily: { day: today, streak }, reward: dailyReward(streak) };
}
