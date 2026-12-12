// @ts-nocheck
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
  { id: "daal", name: "Daal masoor (red lentils)", urdu: "مسور کی دال", unit: "bowl", kcal: 180, protein: 10, carbs: 26, fat: 4, sodium: "medium", tags: [], aliases: ["daal", "dal", "lentil", "lentils", "masoor"], note: "home-style" },
  { id: "daal_moong", name: "Moong daal (yellow lentils)", urdu: "مونگ کی دال", unit: "bowl", kcal: 170, protein: 11, carbs: 24, fat: 3.5, sodium: "medium", tags: [], aliases: ["moong", "moong daal", "mung", "mung daal", "yellow daal", "dhuli moong"], note: "home-style" },
  { id: "daal_chana", name: "Chana daal (split chickpeas)", urdu: "چنے کی دال", unit: "bowl", kcal: 200, protein: 11, carbs: 28, fat: 5, sodium: "medium", tags: [], aliases: ["chana daal", "channa daal", "chane ki daal", "chana dal"], note: "home-style" },
  { id: "daal_mash", name: "Mash daal (urad)", urdu: "ماش کی دال", unit: "bowl", kcal: 190, protein: 11, carbs: 26, fat: 5, sodium: "medium", tags: [], aliases: ["mash", "mash daal", "mash dal", "urad", "urad daal"], note: "home-style" },
  { id: "kala_chana", name: "Kala chana (black chickpeas)", urdu: "کالے چنے", unit: "bowl", kcal: 240, protein: 12, carbs: 34, fat: 6, sodium: "medium", tags: [], aliases: ["kala chana", "kale chane", "kalay chanay", "kalay channay", "kala channa", "kale channe", "black chana", "black chickpeas", "desi chana"], note: "cooked curry" },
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
  { id: "fruit_chaat", name: "Fruit chaat", urdu: "فروٹ چاٹ", unit: "bowl", kcal: 150, protein: 1.5, carbs: 36, fat: 0.5, sodium: "low", tags: [], aliases: ["fruit chaat", "fruit salad"], note: "" },
  { id: "sharbat", name: "Rooh Afza / sharbat", urdu: "شربت", unit: "glass", kcal: 120, protein: 0, carbs: 30, fat: 0, sodium: "low", tags: [], aliases: ["rooh afza", "sharbat", "roohafza", "sherbet"], note: "sweetened" },
  { id: "lemon_water", name: "Lemon water (lightly sweet)", urdu: "لیموں پانی", unit: "glass", kcal: 40, protein: 0, carbs: 10, fat: 0, sodium: "low", tags: [], aliases: ["lemon water", "nimbu pani", "shikanji", "lemonade"], note: "" },
  { id: "water", name: "Water", urdu: "پانی", unit: "glass", kcal: 0, protein: 0, carbs: 0, fat: 0, sodium: "low", tags: [], aliases: ["water", "pani"], note: "" },
  { id: "samosa", name: "Samosa", urdu: "سموسہ", unit: "piece", kcal: 260, protein: 5, carbs: 24, fat: 17, sodium: "high", tags: ["gluten"], aliases: ["samosa", "samosas", "samosay"], note: "fried" },
  { id: "pakora", name: "Pakora", urdu: "پکوڑے", unit: "4 pieces", kcal: 200, protein: 5, carbs: 18, fat: 12, sodium: "high", tags: [], aliases: ["pakora", "pakoray", "pakoras", "pakoda"], note: "fried" },
  { id: "jalebi", name: "Jalebi", urdu: "جلیبی", unit: "piece", kcal: 150, protein: 1, carbs: 28, fat: 4, sodium: "low", tags: ["gluten"], aliases: ["jalebi", "jalebis"], note: "" },
  { id: "kheer", name: "Kheer", urdu: "کھیر", unit: "bowl", kcal: 250, protein: 6, carbs: 38, fat: 8, sodium: "low", tags: ["dairy"], aliases: ["kheer", "firni"], note: "" },
  { id: "oats", name: "Oats porridge", urdu: "جئی", unit: "bowl", kcal: 150, protein: 5, carbs: 27, fat: 3, sodium: "low", tags: ["gluten"], aliases: ["oats", "oatmeal", "porridge"], note: "cooked in water" },
  { id: "daliya", name: "Daliya (broken wheat)", urdu: "دلیہ", unit: "bowl", kcal: 180, protein: 6, carbs: 34, fat: 3, sodium: "low", tags: ["gluten"], aliases: ["daliya", "dalia"], note: "" },
  { id: "almonds", name: "Almonds (handful)", urdu: "بادام", unit: "handful (~10)", kcal: 70, protein: 2.5, carbs: 2.5, fat: 6, sodium: "low", tags: ["nuts"], aliases: ["almond", "almonds", "badam", "nuts", "nut", "dry fruit", "dry fruits", "dryfruit", "dryfruits", "dried fruit", "dried fruits", "mewa", "meva", "mix nuts", "mixed nuts"], note: "" },
  { id: "pizza_slice", name: "Pizza slice", urdu: "پیزا سلائس", unit: "slice", kcal: 285, protein: 12, carbs: 36, fat: 10, sodium: "high", tags: ["gluten", "dairy"], aliases: ["pizza", "pizzas", "pizza slice", "slice of pizza"], note: "regular slice; varies by brand" },
  { id: "burger_beef", name: "Beef burger", urdu: "بیف برگر", unit: "piece", kcal: 450, protein: 25, carbs: 38, fat: 22, sodium: "high", tags: ["gluten", "dairy", "nonveg"], aliases: ["burger", "burgers", "beef burger", "patty burger", "cheese burger", "cheeseburger", "hamburger"], note: "varies by size" },
  { id: "burger_chicken", name: "Chicken burger (zinger)", urdu: "زنگر برگر", unit: "piece", kcal: 520, protein: 26, carbs: 46, fat: 26, sodium: "high", tags: ["gluten", "egg", "nonveg"], aliases: ["zinger", "zinger burger", "chicken burger", "crispy burger"], note: "fried fillet" },
  { id: "fries", name: "French fries", urdu: "فرنچ فرائز", unit: "serving", kcal: 365, protein: 4, carbs: 48, fat: 17, sodium: "medium", tags: [], aliases: ["fries", "french fries", "finger chips", "potato fries"], note: "medium serving" },
  { id: "chicken_breast", name: "Grilled chicken breast", urdu: "گرِل چکن بریسٹ", unit: "piece", kcal: 165, protein: 31, carbs: 0, fat: 3.6, sodium: "low", tags: ["nonveg"], aliases: ["chicken breast", "chest piece", "chicken chest", "chest", "chicken chest piece", "grilled chicken", "boneless chicken", "chicken fillet", "chicken steak"], note: "about 100 g cooked" },
  { id: "fried_chicken", name: "Fried chicken piece", urdu: "فرائیڈ چکن", unit: "piece", kcal: 320, protein: 25, carbs: 10, fat: 19, sodium: "high", tags: ["gluten", "nonveg"], aliases: ["fried chicken", "broast", "crispy chicken", "chicken piece", "kfc", "chicken leg", "drumstick"], note: "battered and fried" },
  { id: "nuggets", name: "Chicken nuggets", urdu: "چکن نگٹس", unit: "4 pieces", kcal: 190, protein: 11, carbs: 12, fat: 11, sodium: "high", tags: ["gluten", "nonveg"], aliases: ["nuggets", "chicken nuggets", "nugget"], note: "" },
  { id: "shawarma", name: "Chicken shawarma", urdu: "چکن شوارما", unit: "piece", kcal: 450, protein: 28, carbs: 40, fat: 18, sodium: "high", tags: ["gluten", "dairy", "nonveg"], aliases: ["shawarma", "shawerma", "shwarma"], note: "wrap with garlic sauce" },
  { id: "paratha_roll", name: "Chicken paratha roll", urdu: "پراٹھا رول", unit: "piece", kcal: 400, protein: 22, carbs: 38, fat: 18, sodium: "high", tags: ["gluten", "nonveg"], aliases: ["paratha roll", "chicken roll", "kathi roll", "roll", "rolls", "tikka roll"], note: "" },
  { id: "sandwich", name: "Chicken sandwich", urdu: "چکن سینڈوچ", unit: "piece", kcal: 350, protein: 18, carbs: 36, fat: 15, sodium: "medium", tags: ["gluten", "egg", "nonveg"], aliases: ["sandwich", "club sandwich", "chicken sandwich", "sandwiches", "sub"], note: "" },
  { id: "bread", name: "Bread / toast", urdu: "بریڈ / ٹوسٹ", unit: "slice", kcal: 80, protein: 3, carbs: 15, fat: 1, sodium: "medium", tags: ["gluten"], aliases: ["bread", "toast", "slice", "slices", "bun", "double roti"], note: "" },
  { id: "pasta", name: "Pasta", urdu: "پاستا", unit: "bowl", kcal: 330, protein: 12, carbs: 55, fat: 7, sodium: "medium", tags: ["gluten", "dairy"], aliases: ["pasta", "macaroni", "spaghetti", "penne"], note: "" },
  { id: "chowmein", name: "Chow mein", urdu: "چاؤ مین", unit: "bowl", kcal: 360, protein: 11, carbs: 52, fat: 12, sodium: "high", tags: ["gluten"], aliases: ["chowmein", "chow mein", "noodles", "noodle", "fried noodles"], note: "" },
  { id: "ice_cream", name: "Ice cream", urdu: "آئس کریم", unit: "scoop", kcal: 140, protein: 2.5, carbs: 16, fat: 7, sodium: "low", tags: ["dairy"], aliases: ["ice cream", "icecream", "ice-cream", "scoop"], note: "" },
  { id: "cake", name: "Cake / pastry", urdu: "کیک / پیسٹری", unit: "slice", kcal: 350, protein: 4, carbs: 50, fat: 15, sodium: "low", tags: ["gluten", "dairy", "egg"], aliases: ["cake", "pastry", "cupcake", "brownie", "donut", "doughnut"], note: "" },
  { id: "cola", name: "Cold drink (cola)", urdu: "کولڈ ڈرنک", unit: "glass", kcal: 140, protein: 0, carbs: 35, fat: 0, sodium: "low", tags: [], aliases: ["cold drink", "coke", "pepsi", "cola", "soda", "soft drink", "sprite", "fanta", "7up", "mountain dew"], note: "regular, sweetened" },
  { id: "juice", name: "Fruit juice", urdu: "جوس", unit: "glass", kcal: 110, protein: 1, carbs: 26, fat: 0.3, sodium: "low", tags: [], aliases: ["juice", "orange juice", "mango juice", "apple juice", "packed juice", "fresh juice"], note: "sweetened packaged juice is higher" },
  { id: "biscuit", name: "Biscuits", urdu: "بسکٹ", unit: "piece", kcal: 50, protein: 0.8, carbs: 7.5, fat: 2, sodium: "medium", tags: ["gluten"], aliases: ["biscuit", "biscuits", "cookie", "cookies", "rusk", "cream biscuit"], note: "" },
  { id: "potato_chips", name: "Potato chips (small pack)", urdu: "آلو کے چپس", unit: "pack", kcal: 160, protein: 2, carbs: 15, fat: 10, sodium: "high", tags: [], aliases: ["potato chips", "lays", "chips pack", "crisps", "kurkure", "chips"], note: "" },
  { id: "nihari", name: "Nihari", urdu: "نہاری", unit: "bowl", kcal: 450, protein: 28, carbs: 10, fat: 33, sodium: "high", tags: ["nonveg"], aliases: ["nihari", "nehari"], note: "with gravy" },
  { id: "mutton_karahi", name: "Mutton karahi", urdu: "مٹن کڑاہی", unit: "serving", kcal: 320, protein: 26, carbs: 5, fat: 22, sodium: "high", tags: ["nonveg"], aliases: ["mutton karahi", "mutton", "gosht", "mutton curry", "lamb", "beef curry", "beef karahi", "mutton salan"], note: "" },
  { id: "aloo_gosht", name: "Aloo gosht", urdu: "آلو گوشت", unit: "bowl", kcal: 330, protein: 18, carbs: 20, fat: 19, sodium: "high", tags: ["nonveg"], aliases: ["aloo gosht", "aloo gosht curry"], note: "" },
  { id: "korma", name: "Chicken korma", urdu: "چکن قورمہ", unit: "serving", kcal: 300, protein: 22, carbs: 8, fat: 20, sodium: "high", tags: ["dairy", "nonveg"], aliases: ["korma", "qorma", "chicken korma"], note: "" },
  { id: "chapli_kebab", name: "Chapli kebab", urdu: "چپلی کباب", unit: "piece", kcal: 220, protein: 14, carbs: 8, fat: 15, sodium: "high", tags: ["egg", "nonveg"], aliases: ["chapli kebab", "chapli", "chapli kabab"], note: "" },
  { id: "aloo_paratha", name: "Aloo paratha", urdu: "آلو پراٹھا", unit: "piece", kcal: 300, protein: 6, carbs: 42, fat: 12, sodium: "medium", tags: ["gluten"], aliases: ["aloo paratha", "aloo ka paratha", "stuffed paratha"], note: "" },
  { id: "puri", name: "Puri", urdu: "پوری", unit: "piece", kcal: 150, protein: 3, carbs: 18, fat: 8, sodium: "medium", tags: ["gluten"], aliases: ["puri", "poori", "halwa puri"], note: "deep fried" },
  { id: "halwa", name: "Sooji halwa", urdu: "سوجی حلوہ", unit: "bowl", kcal: 300, protein: 4, carbs: 45, fat: 12, sodium: "low", tags: ["gluten", "dairy"], aliases: ["halwa", "sooji halwa", "suji halwa", "gajar halwa", "carrot halwa"], note: "made with ghee" },
  { id: "chana_masala", name: "Chana masala (cholay)", urdu: "چنا مسالہ / چھولے", unit: "bowl", kcal: 250, protein: 11, carbs: 33, fat: 8, sodium: "medium", tags: [], aliases: ["chana masala", "cholay", "chole", "channay", "chanay", "chickpea curry"], note: "" },
  { id: "rajma", name: "Rajma / lobia", urdu: "راجما / لوبیا", unit: "bowl", kcal: 230, protein: 11, carbs: 36, fat: 4, sodium: "medium", tags: [], aliases: ["rajma", "kidney beans", "lobia", "beans curry"], note: "" },
  { id: "dahi_bhalla", name: "Dahi bhalla", urdu: "دہی بھلے", unit: "bowl", kcal: 250, protein: 8, carbs: 32, fat: 10, sodium: "medium", tags: ["dairy"], aliases: ["dahi bhalla", "dahi baray", "dahi bhalay", "dahi baray chaat"], note: "" },
  { id: "papdi_chaat", name: "Papri chaat", urdu: "پاپڑی چاٹ", unit: "bowl", kcal: 280, protein: 7, carbs: 38, fat: 11, sodium: "high", tags: ["gluten", "dairy"], aliases: ["papri chaat", "papdi chaat", "chaat papri"], note: "" },
  { id: "golgappa", name: "Gol gappay", urdu: "گول گپے", unit: "6 pieces", kcal: 180, protein: 3, carbs: 30, fat: 6, sodium: "medium", tags: ["gluten"], aliases: ["golgappa", "gol gappay", "gol gappa", "pani puri", "pani poori", "puchka"], note: "" },
  { id: "gulab_jamun", name: "Gulab jamun", urdu: "گلاب جامن", unit: "piece", kcal: 150, protein: 2, carbs: 24, fat: 6, sodium: "low", tags: ["dairy", "gluten"], aliases: ["gulab jamun", "gulab jaman", "gulab jamuns"], note: "" },
  { id: "kulfi", name: "Kulfi", urdu: "قلفی", unit: "piece", kcal: 200, protein: 5, carbs: 24, fat: 10, sodium: "low", tags: ["dairy", "nuts"], aliases: ["kulfi", "malai kulfi"], note: "" },
  { id: "zarda", name: "Zarda (sweet rice)", urdu: "زردہ", unit: "bowl", kcal: 330, protein: 4, carbs: 62, fat: 9, sodium: "low", tags: ["dairy"], aliases: ["zarda", "meethay chawal", "sweet rice"], note: "" },
  { id: "fish_fry", name: "Fried fish", urdu: "فرائیڈ فش", unit: "piece", kcal: 250, protein: 18, carbs: 12, fat: 14, sodium: "high", tags: ["gluten", "nonveg"], aliases: ["fish", "fish fry", "fried fish", "machli", "fish tikka", "fish fillet"], note: "" },
  { id: "peanuts", name: "Peanuts (handful)", urdu: "مونگ پھلی", unit: "handful (~25 g)", kcal: 160, protein: 7, carbs: 5, fat: 14, sodium: "low", tags: ["nuts"], aliases: ["peanut", "peanuts", "moongphali", "mungfali", "groundnut"], note: "" },
  { id: "cornflakes", name: "Cornflakes / cereal", urdu: "کارن فلیکس", unit: "bowl", kcal: 150, protein: 3, carbs: 33, fat: 0.5, sodium: "medium", tags: ["gluten"], aliases: ["cornflakes", "corn flakes", "cereal", "muesli", "granola"], note: "without milk" },
  { id: "soup", name: "Chicken soup", urdu: "چکن سوپ", unit: "bowl", kcal: 120, protein: 9, carbs: 10, fat: 4, sodium: "high", tags: ["nonveg"], aliases: ["soup", "chicken soup", "corn soup", "hot and sour soup", "yakhni"], note: "" },
  { id: "green_tea", name: "Green tea / kahwa", urdu: "گرین ٹی / قہوہ", unit: "cup", kcal: 2, protein: 0, carbs: 0, fat: 0, sodium: "low", tags: [], aliases: ["green tea", "kahwa", "qehwa", "black tea", "sabz chai"], note: "unsweetened" },
  { id: "coffee", name: "Coffee with milk", urdu: "کافی", unit: "cup", kcal: 60, protein: 2, carbs: 7, fat: 2.5, sodium: "low", tags: ["dairy"], aliases: ["coffee", "latte", "cappuccino", "cold coffee"], note: "" },
  { id: "milkshake", name: "Milkshake / smoothie", urdu: "ملک شیک", unit: "glass", kcal: 300, protein: 8, carbs: 45, fat: 9, sodium: "low", tags: ["dairy"], aliases: ["milkshake", "milk shake", "shake", "smoothie"], note: "" },
  { id: "sugarcane", name: "Sugarcane juice", urdu: "گنے کا رس", unit: "glass", kcal: 180, protein: 0, carbs: 45, fat: 0, sodium: "low", tags: [], aliases: ["sugarcane", "sugarcane juice", "ganney ka juice", "ganne ka ras"], note: "" },
  { id: "orange", name: "Orange / kinnow", urdu: "مالٹا / کینو", unit: "piece", kcal: 62, protein: 1.2, carbs: 15, fat: 0.2, sodium: "low", tags: [], aliases: ["orange", "oranges", "malta", "kinnow", "kino"], note: "" },
  { id: "mango", name: "Mango", urdu: "آم", unit: "piece", kcal: 200, protein: 2.8, carbs: 50, fat: 1.3, sodium: "low", tags: [], aliases: ["mango", "mangoes", "aam", "chaunsa", "anwar ratol"], note: "medium mango" },
  { id: "watermelon", name: "Watermelon", urdu: "تربوز", unit: "cup", kcal: 46, protein: 0.9, carbs: 11.5, fat: 0.2, sodium: "low", tags: [], aliases: ["watermelon", "tarbooz", "tarbuz"], note: "diced" },
  { id: "grapes", name: "Grapes", urdu: "انگور", unit: "cup", kcal: 104, protein: 1, carbs: 27, fat: 0.2, sodium: "low", tags: [], aliases: ["grapes", "grape", "angoor"], note: "" },
  { id: "pomegranate", name: "Pomegranate", urdu: "انار", unit: "cup", kcal: 144, protein: 3, carbs: 33, fat: 2, sodium: "low", tags: [], aliases: ["pomegranate", "anar"], note: "seeds" },
  { id: "guava", name: "Guava", urdu: "امرود", unit: "piece", kcal: 112, protein: 4, carbs: 24, fat: 1.6, sodium: "low", tags: [], aliases: ["guava", "amrood", "amrud"], note: "" },
  { id: "nahari", name: "Nahari (beef stew)", urdu: "نہاری", unit: "bowl", kcal: 450, protein: 28, carbs: 12, fat: 32, sodium: "high", tags: ["nonveg"], aliases: ["nahari", "nihari", "nehari"], note: "rich, oily gravy; varies a lot" },
  { id: "paya", name: "Paya (trotters curry)", urdu: "پائے", unit: "bowl", kcal: 380, protein: 24, carbs: 6, fat: 28, sodium: "high", tags: ["nonveg"], aliases: ["paya", "paye", "siri paya", "siri paye"], note: "rich, oily gravy; varies a lot" },
  { id: "kulcha", name: "Kulcha", urdu: "کلچہ", unit: "piece", kcal: 220, protein: 6, carbs: 40, fat: 4, sodium: "medium", tags: ["gluten"], aliases: ["kulcha", "kulche"], note: "plain bakery kulcha" },
  { id: "melon", name: "Melon / cantaloupe", urdu: "خربوزہ", unit: "cup", kcal: 54, protein: 1.3, carbs: 13, fat: 0.3, sodium: "low", tags: [], aliases: ["melon", "kharbooza", "kharbuza", "cantaloupe", "honeydew"], note: "diced" },
];

export const foodById = (id: string) => FOODS.find((f) => f.id === id);
