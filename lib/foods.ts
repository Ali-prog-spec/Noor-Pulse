export type Food = {
  id: string;
  name: string;
  urdu: string;
  unit: string; // serving unit
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  sodium: "low" | "medium" | "high";
  tags: string[]; // dairy gluten nuts egg nonveg
  aliases: string[];
  note: string;
};

// Curated demo catalogue. Values are rough estimates per serving (recipe, oil and portion vary).
// Source note: approximate values from common South Asian food composition references; review with a nutrition professional before real use.
export const FOODS: Food[] = [
  { id: "roti", name: "Roti (chapati)", urdu: "روٹی", unit: "piece", kcal: 100, protein: 3, carbs: 18, fat: 2.5, sodium: "low", tags: ["gluten"], aliases: ["roti", "rotis", "chapati", "phulka", "chapatti"], note: "medium roti" },
  { id: "paratha", name: "Paratha", urdu: "پراٹھا", unit: "piece", kcal: 260, protein: 5, carbs: 32, fat: 12, sodium: "medium", tags: ["gluten"], aliases: ["paratha", "parathas", "parantha"], note: "plain, pan-fried" },
  { id: "naan", name: "Naan", urdu: "نان", unit: "piece", kcal: 260, protein: 8, carbs: 48, fat: 4, sodium: "medium", tags: ["gluten", "dairy"], aliases: ["naan", "nan"], note: "tandoori" },
  { id: "rice", name: "Plain rice", urdu: "چاول", unit: "cup", kcal: 200, protein: 4, carbs: 44, fat: 0.4, sodium: "low", tags: [], aliases: ["rice", "chawal", "boiled rice", "plain rice"], note: "cooked" },
  { id: "biryani", name: "Chicken biryani", urdu: "بریانی", unit: "cup", kcal: 300, protein: 12, carbs: 38, fat: 11, sodium: "high", tags: ["nonveg"], aliases: ["biryani", "biriyani", "pulao"], note: "varies a lot with oil" },
  { id: "daal", name: "Daal (lentils)", urdu: "دال", unit: "bowl", kcal: 180, protein: 10, carbs: 26, fat: 4, sodium: "medium", tags: [], aliases: ["daal", "dal", "lentil", "lentils", "masoor", "moong", "mash"], note: "home-style" },
  { id: "chana_chaat", name: "Chana chaat", urdu: "چنا چاٹ", unit: "bowl", kcal: 200, protein: 9, carbs: 30, fat: 5, sodium: "medium", tags: [], aliases: ["chana chaat", "chaat", "chana", "chickpea", "chickpeas", "channa"], note: "" },
  { id: "chicken_karahi", name: "Chicken karahi", urdu: "چکن کڑاہی", unit: "serving", kcal: 250, protein: 22, carbs: 6, fat: 15, sodium: "high", tags: ["nonveg"], aliases: ["karahi", "chicken karahi", "chicken curry", "chicken salan", "chicken"], note: "1 serving ~ 1 cup" },
  { id: "chicken_tikka", name: "Chicken tikka", urdu: "چکن تکہ", unit: "piece", kcal: 100, protein: 12, carbs: 2, fat: 5, sodium: "medium", tags: ["nonveg"], aliases: ["tikka", "chicken tikka", "bbq", "boti"], note: "" },
  { id: "seekh_kebab", name: "Seekh kebab", urdu: "سیخ کباب", unit: "piece", kcal: 120, protein: 9, carbs: 2, fat: 8, sodium: "high", tags: ["nonveg"], aliases: ["kebab", "kabab", "seekh", "seekh kebab", "shami"], note: "" },
  { id: "haleem", name: "Haleem", urdu: "حلیم", unit: "bowl", kcal: 300, protein: 18, carbs: 30, fat: 11, sodium: "high", tags: ["nonveg", "gluten"], aliases: ["haleem", "daleem"], note: "" },
  { id: "khichdi", name: "Khichdi", urdu: "کھچڑی", unit: "bowl", kcal: 250, protein: 9, carbs: 40, fat: 6, sodium: "low", tags: [], aliases: ["khichdi", "khichri", "kitchri"], note: "" },
  { id: "sabzi", name: "Mixed vegetable sabzi", urdu: "سبزی", unit: "bowl", kcal: 110, protein: 3, carbs: 12, fat: 6, sodium: "low", tags: [], aliases: ["sabzi", "sabji", "vegetable", "vegetables", "bhindi", "aloo", "gobi", "tinda", "palak"], note: "home-style" },
  { id: "salad", name: "Salad (cucumber, tomato, onion)", urdu: "سلاد", unit: "bowl", kcal: 30, protein: 1, carbs: 6, fat: 0.3, sodium: "low", tags: [], aliases: ["salad", "kachumber"], note: "" },
  { id: "egg_boiled", name: "Boiled egg", urdu: "ابلا انڈا", unit: "piece", kcal: 75, protein: 6, carbs: 0.6, fat: 5, sodium: "low", tags: ["egg"], aliases: ["boiled egg", "egg", "eggs", "anda", "anday"], note: "" },
  { id: "omelette", name: "Omelette", urdu: "آملیٹ", unit: "piece", kcal: 140, protein: 9, carbs: 1, fat: 11, sodium: "medium", tags: ["egg"], aliases: ["omelette", "omelet", "fried egg", "anda fry"], note: "1 egg + oil" },
  { id: "dahi", name: "Dahi (yoghurt)", urdu: "دہی", unit: "bowl", kcal: 100, protein: 6, carbs: 8, fat: 4, sodium: "low", tags: ["dairy"], aliases: ["dahi", "yogurt", "yoghurt", "curd"], note: "" },
  { id: "raita", name: "Raita", urdu: "رائتہ", unit: "bowl", kcal: 70, protein: 4, carbs: 6, fat: 3, sodium: "medium", tags: ["dairy"], aliases: ["raita"], note: "" },
  { id: "lassi", name: "Lassi (sweet)", urdu: "لسی", unit: "glass", kcal: 180, protein: 5, carbs: 28, fat: 5, sodium: "low", tags: ["dairy"], aliases: ["lassi"], note: "" },
  { id: "milk", name: "Milk", urdu: "دودھ", unit: "glass", kcal: 120, protein: 6, carbs: 9, fat: 6, sodium: "low", tags: ["dairy"], aliases: ["milk", "doodh"], note: "" },
  { id: "chai", name: "Doodh patti chai", urdu: "چائے", unit: "cup", kcal: 70, protein: 2, carbs: 9, fat: 3, sodium: "low", tags: ["dairy"], aliases: ["chai", "tea", "doodh patti"], note: "with sugar" },
  { id: "dates", name: "Dates (khajoor)", urdu: "کھجور", unit: "piece", kcal: 23, protein: 0.2, carbs: 6, fat: 0, sodium: "low", tags: [], aliases: ["date", "dates", "khajoor", "khajur"], note: "" },
  { id: "banana", name: "Banana", urdu: "کیلا", unit: "piece", kcal: 105, protein: 1.3, carbs: 27, fat: 0.4, sodium: "low", tags: [], aliases: ["banana", "kela"], note: "" },
  { id: "apple", name: "Apple", urdu: "سیب", unit: "piece", kcal: 95, protein: 0.5, carbs: 25, fat: 0.3, sodium: "low", tags: [], aliases: ["apple", "saib"], note: "" },
  { id: "fruit_chaat", name: "Fruit chaat", urdu: "فروٹ چاٹ", unit: "bowl", kcal: 150, protein: 1.5, carbs: 36, fat: 0.5, sodium: "low", tags: [], aliases: ["fruit chaat", "fruit salad", "fruits"], note: "" },
  { id: "sharbat", name: "Rooh Afza / sharbat", urdu: "شربت", unit: "glass", kcal: 120, protein: 0, carbs: 30, fat: 0, sodium: "low", tags: [], aliases: ["rooh afza", "sharbat", "roohafza", "sherbet", "juice"], note: "sweetened" },
  { id: "lemon_water", name: "Lemon water (lightly sweet)", urdu: "لیموں پانی", unit: "glass", kcal: 40, protein: 0, carbs: 10, fat: 0, sodium: "low", tags: [], aliases: ["lemon water", "nimbu pani", "shikanji", "lemonade"], note: "" },
  { id: "water", name: "Water", urdu: "پانی", unit: "glass", kcal: 0, protein: 0, carbs: 0, fat: 0, sodium: "low", tags: [], aliases: ["water", "pani"], note: "" },
  { id: "samosa", name: "Samosa", urdu: "سموسہ", unit: "piece", kcal: 260, protein: 5, carbs: 24, fat: 17, sodium: "high", tags: ["gluten"], aliases: ["samosa", "samosas", "samosay"], note: "fried" },
  { id: "pakora", name: "Pakora", urdu: "پکوڑے", unit: "4 pieces", kcal: 200, protein: 5, carbs: 18, fat: 12, sodium: "high", tags: [], aliases: ["pakora", "pakoray", "pakoras", "pakoda"], note: "fried" },
  { id: "jalebi", name: "Jalebi", urdu: "جلیبی", unit: "piece", kcal: 150, protein: 1, carbs: 28, fat: 4, sodium: "low", tags: ["gluten"], aliases: ["jalebi", "jalebis"], note: "" },
  { id: "kheer", name: "Kheer", urdu: "کھیر", unit: "bowl", kcal: 250, protein: 6, carbs: 38, fat: 8, sodium: "low", tags: ["dairy"], aliases: ["kheer", "firni"], note: "" },
  { id: "oats", name: "Oats porridge", urdu: "جئی", unit: "bowl", kcal: 150, protein: 5, carbs: 27, fat: 3, sodium: "low", tags: ["gluten"], aliases: ["oats", "oatmeal", "porridge"], note: "cooked in water" },
  { id: "daliya", name: "Daliya (broken wheat)", urdu: "دلیہ", unit: "bowl", kcal: 180, protein: 6, carbs: 34, fat: 3, sodium: "low", tags: ["gluten"], aliases: ["daliya", "dalia"], note: "" },
  { id: "almonds", name: "Almonds (handful)", urdu: "بادام", unit: "handful (~10)", kcal: 70, protein: 2.5, carbs: 2.5, fat: 6, sodium: "low", tags: ["nuts"], aliases: ["almond", "almonds", "badam", "nuts"], note: "" },
];

export const foodById = (id: string) => FOODS.find((f) => f.id === id);
