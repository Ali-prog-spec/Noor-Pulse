// @ts-nocheck
// Short, poetic one-liners for the dashboard (6–9 words each). One per day, so it feels fresh without any AI call.
export const VERSES: { en: string; ur: string }[] = [
  { en: "Fast by day, feast on light by dusk.", ur: "دن بھر صبر، شام کو نور کی دعوت۔" },
  { en: "Sweet is the hush before the dawn.", ur: "سحر سے پہلے کی خاموشی کتنی میٹھی ہے۔" },
  { en: "Hunger teaches; patience feeds the soul.", ur: "بھوک سکھاتی ہے، صبر روح کو سیراب کرتا ہے۔" },
  { en: "Dusk brings dates, and gratitude overflows.", ur: "شام کھجوریں لاتی ہے، شکر چھلک اٹھتا ہے۔" },
  { en: "Thy table humble, thy heart abundant.", ur: "دسترخوان سادہ، دل کشادہ۔" },
  { en: "Each sunset a small, golden mercy.", ur: "ہر غروب ایک چھوٹی سی سنہری رحمت۔" },
  { en: "Nourish the body; the spirit follows.", ur: "جسم کو سنوارو، روح خود سنور جائے گی۔" },
  { en: "Moonlit nights, and tender, steady strength.", ur: "چاندنی راتیں، اور نرم، مستقل طاقت۔" },
  { en: "Eat with grace, rise with light.", ur: "شکر سے کھاؤ، نور کے ساتھ اٹھو۔" },
  { en: "All the world waits for the crescent.", ur: "سارا جہاں ہلال کا منتظر ہے۔" },
  { en: "Slow the heart, and sip the dawn.", ur: "دل کو ٹھہراؤ، اور سحر کو گھونٹ گھونٹ پیو۔" },
  { en: "Small bites, great peace, longer blessings.", ur: "چھوٹے نوالے، بڑا سکون، لمبی برکتیں۔" },
];
export const verseFor = (day: number) => VERSES[(Math.max(1, day) - 1) % VERSES.length];
