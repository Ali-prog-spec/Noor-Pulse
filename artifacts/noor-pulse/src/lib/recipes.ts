import { INGREDIENTS, RECIPES, fmtAmount } from "./grocery";

/** Short home-cooking method per dish (3 simple steps). Dishes without one still show their ingredients. */
export const METHODS: Record<string, string[]> = {
  roti: ["Knead atta with water and a pinch of salt into a soft dough and rest it 15 minutes.", "Roll into thin rounds.", "Cook on a hot tawa, flipping until light brown spots appear, then puff over the flame."],
  paratha: ["Knead atta into a soft dough, roll it out and brush with oil.", "Fold into layers and roll again.", "Cook on a tawa with a little oil until golden on both sides."],
  rice: ["Wash the rice until the water runs clear and soak 20 minutes.", "Boil in plenty of salted water until just tender.", "Drain and let it steam for 5 minutes."],
  biryani: ["Fry sliced onion until golden, add ginger-garlic, tomato, yoghurt and the biryani masala, then cook the chicken in it.", "Par-boil the soaked rice until 70% done.", "Layer rice over the chicken, add herbs and a little oil, cover tightly and steam on low heat for 20 minutes."],
  daal_moong: ["Wash the moong daal and boil until soft; no need to soak.", "Make a light tarka: fry onion, ginger-garlic, tomato and the spices in oil.", "Pour over the daal and simmer 5 minutes. Finish with coriander and lemon."],
  daal_chana: ["Soak the chana daal for 1 hour, then boil until tender but still holding its shape.", "Fry onion, ginger-garlic and tomato in oil with the spices.", "Add the daal, simmer for 10 minutes and finish with a hot garlic tarka."],
  daal_mash: ["Wash the mash daal and boil until soft and slightly creamy.", "Fry ginger, garlic and onion in oil with the spices until golden.", "Mix into the daal, simmer 5 minutes and top with green chilli and coriander."],
  kala_chana: ["Soak the kala chana overnight, then pressure-cook until soft.", "Fry onion, ginger-garlic and tomato in oil with the spices into a thick masala.", "Add the chana with a little of its water and simmer 10 minutes. Serve with roti or rice."],
  daal: ["Boil the washed daal until soft and mash lightly.", "Make a tarka: fry onion, ginger-garlic and tomato in oil with the spices.", "Pour the tarka over the daal and simmer for 5 minutes."],
  chicken_karahi: ["Heat oil, fry ginger-garlic, then add the chicken and cook until it changes colour.", "Add tomatoes, yoghurt, green chilli and karahi masala, then cook uncovered until the oil separates.", "Finish with ginger strips and coriander."],
  khichdi: ["Wash and soak the rice and daal together.", "Fry onion in oil, add spices, rice and daal with about 3 cups of water.", "Cook covered until soft and creamy."],
  sabzi: ["Fry onion in oil, add tomato and spices and cook into a masala.", "Add the chopped vegetables and a splash of water.", "Cover and cook on low heat until tender."],
  salad: ["Chop cucumber, tomato and onion.", "Toss with lemon juice and a pinch of salt.", "Serve fresh."],
  chana_chaat: ["Use boiled chickpeas and diced boiled potato.", "Mix with onion, tomato and herbs.", "Add lemon juice and chaat masala and toss."],
  chana_masala: ["Soak and boil the chickpeas until soft.", "Fry onion and tomato with chana masala into a thick gravy.", "Add the chickpeas and simmer for 10 minutes."],
  rajma: ["Soak and boil the beans until soft.", "Fry onion and tomato with the spices.", "Add the beans and simmer until the gravy thickens."],
  haleem: ["Boil the beef with the soaked daal and daliya until everything is falling apart.", "Mash or blend into a thick paste and cook with ginger-garlic and haleem mix.", "Top with fried onion, lemon and ginger."],
  nihari: ["Fry onion in oil, add ginger-garlic and the beef and brown it.", "Add nihari masala and water, then cook on very low heat for 3 hours.", "Thicken with an atta slurry and serve with ginger and lemon."],
  korma: ["Fry sliced onion until golden, then blend it with yoghurt.", "Cook the chicken with ginger-garlic and korma masala, then add the onion-yoghurt mix.", "Simmer until the oil rises on top."],
  aloo_gosht: ["Brown the mutton with onion and ginger-garlic.", "Add tomato and salan masala and cook well.", "Add potato and water and simmer until both are tender."],
  mutton_karahi: ["Boil the mutton with ginger-garlic until nearly tender.", "Fry in oil with tomato and karahi masala until the oil separates.", "Finish with green chilli and coriander."],
  chicken_tikka: ["Marinate the chicken in yoghurt, ginger-garlic, lemon and tikka masala for 2 hours.", "Thread onto skewers.", "Grill or bake until charred and cooked through."],
  seekh_kebab: ["Mix minced beef with onion, green chilli and spices.", "Shape around skewers.", "Grill, turning, until browned all over."],
  chapli_kebab: ["Mix minced beef with onion, tomato, egg and chapli kebab masala.", "Shape into flat rounds.", "Shallow-fry until crisp on both sides."],
  fruit_chaat: ["Chop the fruit into bite-size pieces.", "Add a squeeze of lemon and a pinch of chaat masala.", "Chill before serving."],
  raita: ["Whisk the yoghurt until smooth.", "Stir in grated cucumber, mint and a pinch of salt.", "Chill and serve."],
  lassi: ["Blend the yoghurt, milk and sugar.", "Add a few ice cubes.", "Serve cold."],
  chai: ["Boil water and tea leaves for 2 minutes.", "Add milk and sugar and simmer until rich.", "Strain and serve hot."],
  omelette: ["Beat the egg with chopped onion, chilli and salt.", "Heat a little oil in a pan.", "Pour in the egg and cook until set, flipping once."],
  oats: ["Simmer the oats in milk for 5 minutes, stirring.", "Add a little sugar.", "Top with fruit if you like."],
  daliya: ["Roast the daliya lightly.", "Cook in milk (or water) until soft.", "Sweeten lightly and serve warm."],
  kheer: ["Boil the milk, add washed rice and cook on low heat for 40 minutes, stirring often.", "Add sugar once the rice is soft.", "Garnish with sliced almonds and serve chilled or warm."],
  halwa: ["Roast the sooji in ghee until golden.", "Add a sugar syrup carefully and stir.", "Cook until thick and top with almonds."],
  samosa: ["Cook the spiced potato filling.", "Fill rolled maida sheets and fold into triangles.", "Fry in oil until golden."],
  pakora: ["Mix besan with sliced onion, potato, spices and a little water into a thick batter.", "Drop spoonfuls into hot oil.", "Fry until crisp and golden."],
  aloo_paratha: ["Mash boiled potato with spices.", "Stuff it into atta dough balls and roll out.", "Cook on a tawa with a little oil."],
  dahi_bhalla: ["Soak ground daal fritters in water after frying them.", "Squeeze and top with whisked yoghurt.", "Sprinkle chaat masala."],
  zarda: ["Boil the rice until nearly done.", "Add sugar, ghee and colour and steam on low heat.", "Top with almonds."],
  fish_fry: ["Marinate the fish with fish masala, salt and lemon.", "Coat lightly in maida.", "Shallow-fry until golden."],
  soup: ["Boil the chicken with vegetables and spices until tender.", "Shred the chicken and return to the pot.", "Season and serve hot."],
  pasta: ["Boil the pasta until tender and drain.", "Cook onion, tomato and chicken into a sauce.", "Toss together and serve."],
  chowmein: ["Boil the noodles and drain.", "Stir-fry chicken, vegetables and onion in oil.", "Add the noodles and toss on high heat."],
};

export type RecipeView = { foodId: string; ingredients: { id: string; name: string; unit: string; amount: number; cost: number; text: string }[]; method: string[]; costPerServing: number };

// Friendly amount text for one serving scaled by `servings`.
const fraction = (n: number) => { const f = Math.round(n * 4) / 4; const whole = Math.floor(f), part = f - whole; const sym = part === 0.25 ? "¼" : part === 0.5 ? "½" : part === 0.75 ? "¾" : ""; return whole ? `${whole}${sym}` : sym || String(f); };
export function recipeFor(foodId: string, servings: number): RecipeView | null {
  const r = RECIPES[foodId];
  if (!r) return null;
  const ingredients = r.map(([id, per]) => {
    const ing = INGREDIENTS[id]; const raw = per * servings;
    const amount = ing.unit === "g" || ing.unit === "ml" ? Math.max(1, Math.round(raw / 5) * 5) : raw;
    const text = ing.unit === "g" || ing.unit === "ml" ? fmtAmount(ing.unit, amount)! : fraction(raw);
    return { id, name: ing.name, unit: ing.unit, amount, cost: Math.round(raw * ing.price), text };
  });
  return { foodId, ingredients, method: METHODS[foodId] ?? [], costPerServing: Math.round(ingredients.reduce((a, i) => a + i.cost, 0) / servings) };
}
export const hasRecipe = (foodId: string) => !!RECIPES[foodId];
