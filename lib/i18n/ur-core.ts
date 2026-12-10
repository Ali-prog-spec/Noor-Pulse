// Core Urdu strings: safety copy, rule-engine messages, validation errors, plan routines, adjustments.
const ur: Record<string, string> = {
  // safety.ts
  "Noor Pulse is a wellness and education tool, not a medical device or clinician. It does not decide whether anyone is fit to fast, and it never prescribes or changes medication.":
    "نور پلس صرف صحت و آگاہی کا ایک ذریعہ ہے، یہ کوئی طبی آلہ یا معالج نہیں ہے۔ یہ فیصلہ نہیں کرتا کہ کوئی شخص روزہ رکھنے کے قابل ہے یا نہیں، اور نہ ہی کبھی دوا تجویز کرتا یا تبدیل کرتا ہے۔",
  "Before Ramadan, please speak with your treating clinician for an individualized fasting risk assessment and a written plan. Nothing in this app is clearance to fast.":
    "رمضان سے پہلے براہِ کرم اپنے معالج سے مل کر روزے کے خطرات کا انفرادی جائزہ اور تحریری منصوبہ لیں۔ اس ایپ میں کوئی بھی بات روزہ رکھنے کی اجازت نہیں ہے۔",
  "Follow your clinician's stop-fast and action instructions. Seek urgent medical help for severe symptoms such as fainting, confusion, chest pain, severe weakness or breathlessness, or for readings your clinician told you to act on.":
    "روزہ توڑنے اور فوری اقدام سے متعلق اپنے معالج کی ہدایات پر عمل کریں۔ شدید علامات جیسے بے ہوشی، ذہنی الجھن، سینے میں درد، شدید کمزوری یا سانس پھولنے کی صورت میں، یا ایسی ریڈنگ آنے پر جس کے بارے میں معالج نے کارروائی کا کہا ہو، فوراً طبی مدد حاصل کریں۔",
  "Diabetes": "ذیابیطس",
  "High blood pressure": "ہائی بلڈ پریشر",
  "Low appetite / difficulty eating": "کم بھوک / کھانے میں دشواری",
  "Kidney disease": "گردوں کی بیماری",
  "Pregnancy": "حمل",
  "Heart condition": "دل کی بیماری",
  "Frailty": "کمزوری / ضعیفی",
  "Recent hospitalization": "حال ہی میں ہسپتال میں داخلہ",
  "Choose plain roti, daal or sabzi over samosa and pakora at Iftar.": "افطار میں سموسے اور پکوڑوں کے بجائے سادہ روٹی، دال یا سبزی کو ترجیح دیں۔",
  "Add salad and raita; go lighter on pickles, chutneys and packaged masala mixes.": "سلاد اور رائتہ شامل کریں؛ اچار، چٹنی اور پیکٹ والے مصالحوں کا استعمال کم رکھیں۔",
  "Taste before adding salt; use lemon, cumin, coriander and mint for flavour.": "نمک ڈالنے سے پہلے چکھ لیں؛ ذائقے کے لیے لیموں، زیرہ، دھنیا اور پودینہ استعمال کریں۔",
  "Prefer grilled tikka over salty kebabs, and limit salted snacks and papad.": "نمکین کبابوں کے بجائے گرِل کیا ہوا تکہ لیں، اور نمکین سنیکس اور پاپڑ محدود رکھیں۔",

  // rules.ts validation
  "Age must be between 18 and 90 (this MVP is for adults).": "عمر 18 سے 90 سال کے درمیان ہونی چاہیے (یہ ایپ بالغ افراد کے لیے ہے)۔",
  "Height must be between 120 and 220 cm.": "قد 120 سے 220 سینٹی میٹر کے درمیان ہونا چاہیے۔",
  "Weight must be between 30 and 250 kg.": "وزن 30 سے 250 کلوگرام کے درمیان ہونا چاہیے۔",
  "Please choose a sex for the energy equation.": "توانائی کے حساب کے لیے براہِ کرم جنس منتخب کریں۔",
  "Please choose an activity level.": "براہِ کرم سرگرمی کی سطح منتخب کریں۔",
  "Please choose a goal.": "براہِ کرم اپنا ہدف منتخب کریں۔",

  // rules.ts routines
  "Set your own hydration reminders between Iftar and Sehri (no fixed volume is prescribed).": "افطار اور سحری کے درمیان پانی پینے کی اپنی یاددہانیاں مقرر کریں (کوئی مقررہ مقدار تجویز نہیں کی جاتی)۔",
  "Days 1-3: we are learning your real eating pattern. Log meals and check in daily.": "دن 1 تا 3: ہم آپ کے کھانے کا اصل انداز سمجھ رہے ہیں۔ کھانا درج کریں اور روزانہ جائزہ دیں۔",
  "Days 4-7: small portion and preference adjustments begin; review your first weekly summary.": "دن 4 تا 7: مقدار اور پسند میں چھوٹی تبدیلیاں شروع ہوتی ہیں؛ اپنا پہلا ہفتہ وار خلاصہ دیکھیں۔",
  "Days 8-14: look for repeating patterns such as missed Sehri, low appetite or poor sleep.": "دن 8 تا 14: بار بار دہرائے جانے والے رجحانات دیکھیں، جیسے سحری چھوٹ جانا، کم بھوک یا ناکافی نیند۔",
  "Days 15-21: refine meal variety and routine based on what you actually followed.": "دن 15 تا 21: جو کچھ آپ نے عملاً اپنایا اس کی بنیاد پر کھانوں کی اقسام اور معمول کو بہتر بنائیں۔",
  "Days 22-30: keep a realistic routine; a post-Ramadan transition summary will be prepared.": "دن 22 تا 30: حقیقت پسندانہ معمول برقرار رکھیں؛ رمضان کے بعد کے لیے ایک خلاصہ تیار کیا جائے گا۔",
  "Aim for a realistic bedtime and, if possible, a short nap.": "سونے کا ایک قابلِ عمل وقت رکھیں اور ممکن ہو تو مختصر قیلولہ کریں۔",
  "Keep a consistent sleep window around Sehri.": "سحری کے گرد نیند کا وقت مستقل رکھیں۔",
  "Weekly check: how did energy, appetite and sleep trend this week?": "ہفتہ وار جائزہ: اس ہفتے توانائی، بھوک اور نیند کیسی رہی؟",
  "Your plan balances a protein-and-fibre Sehri with a gentle, familiar Iftar, and adapts as you log meals and check in each day.": "آپ کا منصوبہ پروٹین اور ریشے والی سحری کو ہلکے پھلکے اور جانے پہچانے افطار کے ساتھ متوازن رکھتا ہے، اور آپ کے کھانے درج کرنے اور روزانہ جائزے کے ساتھ ڈھلتا رہتا ہے۔",

  // adjustments (rule ids)
  "adj.low_appetite.change": "سحری کی مقدار کم اور لچکدار (تقریباً 75٪)۔",
  "adj.low_appetite.reason": "آج آپ نے بھوک کم بتائی، اس لیے کل کی سحری ہلکی اور لچکدار رکھی گئی ہے؛ جتنا آسانی سے کھا سکیں اتنا کھائیں۔",
  "adj.persistent_low_appetite.change": "پیشہ ورانہ مشورے کی تجویز۔",
  "adj.persistent_low_appetite.reason": "مسلسل 3 دن بھوک کم رہی۔ براہِ کرم ڈاکٹر یا غذائی ماہر سے بات کریں، خاص طور پر اگر یہ نیا ہو یا دیگر علامات کے ساتھ ہو۔",
  "adj.low_energy.change": "کھانے کے وقت، نیند اور پانی کا نرم جائزہ۔",
  "adj.low_energy.reason": "آج آپ نے توانائی کم بتائی۔ دیکھیں کہ سحری، نیند یا افطار سے سحری کے درمیان پانی میں کوئی بہتری ممکن ہے یا نہیں۔ ہم وجہ کی تشخیص نہیں کرتے۔",
  "adj.poor_sleep.change": "جلدی سونے کی تیاری اور ممکن ہو تو مختصر قیلولہ۔",
  "adj.poor_sleep.reason": "آپ صرف {hours} گھنٹے سوئے، اس لیے کل جلدی سونے یا مختصر قیلولے کی تجویز ہے۔",
  "adj.missed_sehri.change": "افطار معمول کی مقدار میں متوازن؛ سحری کی یاددہانی۔",
  "adj.missed_sehri.reason": "آج آپ کی سحری چھوٹ گئی۔ کل یاددہانی لگا لیں اور افطار معمول کی مقدار میں متوازن رکھیں؛ زیادہ کھا کر تلافی کرنے کی ضرورت نہیں۔",
  "adj.hydration_light.change": "افطار سے سحری کے درمیان پانی کی یاددہانی کے اوقات۔",
  "adj.hydration_light.reason": "آج آپ کا پانی کم رہا، اس لیے افطار کے بعد، تراویح کے بعد اور سحری پر یاددہانی لگانے پر غور کریں۔",

  // free-text allergies
  "Something else? Tell us in your own words": "کچھ اور ہے؟ اپنے الفاظ میں بتائیں",
  "e.g. peanuts, shellfish, I get a rash from mangoes": "مثلاً مونگ پھلی، جھینگے، آم کھانے سے مجھے الرجی ہو جاتی ہے",
  "Add with AI ✨": "اے آئی سے شامل کریں ✨",
  "Reading…": "پڑھ رہے ہیں…",
  "English, اردو or Roman Urdu all work. Only this sentence is sent to the AI.": "انگریزی، اردو یا رومن اردو، کچھ بھی لکھ سکتے ہیں۔ اے آئی کو صرف یہی جملہ بھیجا جاتا ہے۔",
  "We couldn't find any specific allergies in that. Try naming the foods, e.g. “peanuts, shellfish”.": "اس میں کوئی خاص الرجی نہیں ملی۔ کھانوں کے نام لکھ کر دیکھیں، جیسے “مونگ پھلی، جھینگے”۔",
  "Added with AI. Please check the cards below.": "اے آئی نے شامل کر دیا۔ براہِ کرم نیچے دیے گئے کارڈ دیکھ لیں۔",
  "Added. Please check the cards below.": "شامل ہو گیا۔ براہِ کرم نیچے دیے گئے کارڈ دیکھ لیں۔",
  "Could not read that. Please try again.": "یہ پڑھا نہیں جا سکا۔ براہِ کرم دوبارہ کوشش کریں۔",
  "Please describe your allergies.": "براہِ کرم اپنی الرجی کے بارے میں لکھیں۔",
  "Remove": "ہٹائیں",
  "Avoiding:": "پرہیز:",
  "no {x}": "{x} نہیں",
  "Always check ingredient labels yourself; this is not medical advice.": "اجزاء کی فہرست خود بھی ضرور دیکھیں؛ یہ طبی مشورہ نہیں ہے۔",
  "allergy.dairy": "دودھ",
  "allergy.gluten": "گلوٹن",
  "allergy.nuts": "گری دار میوے",
  "allergy.egg": "انڈا",
  "allergy.other": "دیگر",
  "allergy.mild": "ہلکی",
  "allergy.severe": "شدید",
  "allergy.unknown": "نامعلوم",

  // usual foods cards
  "Something not listed? Tell us in your own words": "کوئی کھانا فہرست میں نہیں؟ اپنے الفاظ میں بتائیں",
  "e.g. biryani, 2 samosas, a glass of lassi": "مثلاً بریانی، 2 سموسے، ایک گلاس لسی",
  "per {unit}": "فی {unit}",
  "Less": "کم",
  "More": "زیادہ",
  "Contains an allergen you listed": "اس میں آپ کی بتائی ہوئی الرجی والی چیز شامل ہے",
  "Rough total: ~{n} kcal per day": "اندازاً کل: ~{n} کلو کیلوری روزانہ",
  "Your picks become a rough baseline, marked as low confidence.": "آپ کے منتخب کھانے ایک اندازاً بنیاد بنتے ہیں، جس پر کم اعتماد کا نشان لگایا جاتا ہے۔",
  "Nothing added yet. Tap a food above or describe it.": "ابھی کچھ شامل نہیں ہوا۔ اوپر سے کوئی کھانا چنیں یا اس کا حال لکھیں۔",

  "Drag the slider or type the number": "سلائیڈر کھینچیں یا نمبر خود لکھ دیں",

  // water units
  "Fluid between Iftar and Sehri:": "افطار اور سحری کے درمیان پانی:",
  "Glasses": "گلاس",
  "Liters": "لیٹر",
  "glasses": "گلاس",
  "Water per day": "روزانہ پانی",
  "1 glass ≈ 250 mL": "1 گلاس ≈ 250 ملی لیٹر",

  "Analysing which foods contain this…": "تجزیہ ہو رہا ہے کہ کن کھانوں میں یہ شامل ہے…",
  "None of the dishes in our list contain this. We'll still warn you if you log it.": "ہماری فہرست کے کسی کھانے میں یہ شامل نہیں۔ اگر آپ ایسا کھانا درج کریں گے تو ہم پھر بھی خبردار کریں گے۔",
  "Foods we'll skip (tap to allow):": "جو کھانے ہم نکال دیں گے (دوبارہ شامل کرنے کے لیے دبائیں):",

  // food notes (expanded catalogue)
  "about 100 g cooked": "پکا ہوا، تقریباً 100 گرام",
  "battered and fried": "آٹے میں لپیٹ کر تلا ہوا",
  "deep fried": "تلی ہوئی",
  "diced": "کٹا ہوا",
  "fried fillet": "تلا ہوا فِلیٹ",
  "made with ghee": "گھی میں بنا ہوا",
  "medium mango": "درمیانے سائز کا آم",
  "medium serving": "درمیانی مقدار",
  "regular slice; varies by brand": "عام سلائس؛ برانڈ کے لحاظ سے فرق",
  "regular, sweetened": "عام، میٹھا",
  "seeds": "دانے",
  "sweetened packaged juice is higher": "میٹھے ڈبے والے جوس میں زیادہ ہوتی ہے",
  "unsweetened": "بغیر چینی",
  "varies by size": "سائز کے لحاظ سے فرق",
  "with gravy": "سالن کے ساتھ",
  "without milk": "دودھ کے بغیر",
  "wrap with garlic sauce": "لہسن کی چٹنی کے ساتھ رول",

  // common units / words
  "kcal": "کلو کیلوری",
  "Sehri": "سحری",
  "Iftar": "افطار",
  "Anything about your health we should know?": "کیا آپ کی صحت کے بارے میں کوئی ایسی بات ہے جو ہمیں معلوم ہونی چاہیے؟",
  "English": "English",
};
export default ur;
