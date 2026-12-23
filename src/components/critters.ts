// Someone who hasn't signed in gets a made-up name and an animal's face, so a list of them can be told apart and talked
// about: "Calm Otter". Both come from the visitor's random id alone, so they stay the same everywhere and say nothing
// about the person. The database builds the same name (`visitor_alias` in 015_visitor_names.sql) so search can find it.
// The words are friendly or neutral on purpose: never one that could be read as a remark about someone, and never a color,
// because the face has its own.

export const ADJECTIVES = [
  "Agile", "Airy", "Autumn", "Bold", "Bouncy", "Brave", "Breezy", "Bright", "Bubbly", "Buoyant", "Calm", "Candid", "Charming", "Cheerful", "Chipper", "Clever",
  "Cloudy", "Coastal", "Cosmic", "Cozy", "Curious", "Dapper", "Daring", "Dashing", "Dazzling", "Dreamy", "Eager", "Early", "Electric", "Epic", "Fearless", "Festive",
  "Fleet", "Floral", "Forest", "Friendly", "Frosty", "Funky", "Gallant", "Genial", "Gentle", "Glad", "Gleaming", "Graceful", "Grand", "Groovy", "Handy", "Happy",
  "Harbor", "Hearty", "Heroic", "Honest", "Hopeful", "Humming", "Inventive", "Island", "Jolly", "Jovial", "Joyful", "Keen", "Kind", "Lake", "Lively", "Lofty",
  "Loyal", "Lucky", "Lunar", "Magic", "Meadow", "Mellow", "Merry", "Mighty", "Mindful", "Misty", "Musical", "Neat", "Nifty", "Nimble", "Noble", "Northern",
  "Ocean", "Patient", "Peppy", "Perky", "Playful", "Plucky", "Poetic", "Polar", "Polite", "Prairie", "Proud", "Quick", "Quiet", "Radiant", "Rapid", "River",
  "Roaming", "Rustic", "Savvy", "Serene", "Snowy", "Solar", "Sparkling", "Spirited", "Spring", "Starry", "Steady", "Stellar", "Stormy", "Sturdy", "Summer", "Sunny",
  "Swift", "Thoughtful", "Tidy", "Tranquil", "Tropical", "Trusty", "Twilight", "Upbeat", "Valiant", "Vibrant", "Vivid", "Wandering", "Warm", "Willow", "Winter", "Zesty",
] as const;

export const ANIMALS = [
  "Otter", "Fox", "Panda", "Koala", "Cat", "Rabbit", "Owl", "Penguin", "Duck", "Frog", "Mouse", "Lion", "Tiger", "Deer", "Hedgehog", "Raccoon", "Seal", "Llama", "Bear", "Robin",
] as const;
export type Animal = (typeof ANIMALS)[number];

/** The colors a face comes in: tokens in globals.css, a pale one behind and a deeper one for its fur. */
export const COATS = ["blue", "mint", "peach", "lilac", "lemon", "rose"] as const;
export type Coat = (typeof COATS)[number];

export type Alias = { name: string; animal: Animal; coat: Coat };
/** The name and face an id gives. Three separate parts of it pick the word, the animal and the color. */
export function aliasOf(id: string): Alias {
  const hex = id.toLowerCase().replace(/[^0-9a-f]/g, "").padEnd(32, "0");
  const pick = (from: number, of: number) => parseInt(hex.slice(from, from + 6), 16) % of;
  const animal = ANIMALS[pick(26, ANIMALS.length)]!;
  return { name: `${ADJECTIVES[pick(0, ADJECTIVES.length)]} ${animal}`, animal, coat: COATS[pick(20, COATS.length)]! };
}

/** One shape of a face, in a 40 by 40 box: what it is, its attributes, its fill and whether it has the ink line. */
export type Shape = { tag: "path" | "circle" | "ellipse"; at: Record<string, string | number>; fill: "fur" | "white" | "ink" | "back" | "none"; line: boolean };
type Fill = Shape["fill"];
const p = (d: string, fill: Fill = "none", line = true): Shape => ({ tag: "path", at: { d }, fill, line });
const c = (cx: number, cy: number, r: number, fill: Fill = "fur", line = true): Shape => ({ tag: "circle", at: { cx, cy, r }, fill, line });
const e = (cx: number, cy: number, rx: number, ry: number, fill: Fill = "fur", line = true): Shape => ({ tag: "ellipse", at: { cx, cy, rx, ry }, fill, line });
/** The same shape on both sides of the face. */
const both = (make: (x: (v: number) => number) => Shape): Shape[] => [make((v) => v), make((v) => 40 - v)];
const eyes = (y = 22, x = 15.4, r = 1.35) => both((m) => c(m(x), y, r, "ink", false));
const nose = (y = 25.4, w = 1.7) => e(20, y, w, w * 0.72, "ink", false);
const smile = (y = 27.2) => p(`M17.6 ${y}q1.2 1.5 2.4 0q1.2 1.5 2.4 0`);
const whiskers = both((m) => p(`M${m(12)} 25.6L${m(6.6)} 24.6M${m(12)} 27.4L${m(7)} 28.4`));

export const FACES: Record<Animal, Shape[]> = {
  Otter: [...both((m) => c(m(9.6), 16.4, 2.9)), e(20, 22.4, 12.4, 10.6), e(20, 26.6, 6.6, 4.6, "white"), ...eyes(20.6, 14.6), nose(24.6, 2), smile(26.8)],
  Fox: [p("M8.2 8.6 15.4 13q4.6-1.3 9.2 0l7.2-4.4q1.6 8.6-.6 14Q28.4 29.6 20 33.4 11.6 29.6 8.8 22.6 6.6 17.2 8.2 8.6Z", "fur"), p("M9.4 23.6q5.6-1.4 10.6 5 5-6.4 10.6-5-2.8 6-10.6 9.8-7.8-3.8-10.6-9.8Z", "white", false), ...eyes(20.6, 15), nose(31.4, 2)],
  Panda: [...both((m) => c(m(10.4), 12.8, 4, "fur")), e(20, 22.4, 12.2, 11, "white"), ...both((m) => e(m(14.6), 21.4, 3, 3.6, "fur", false)), ...eyes(21.6, 15), nose(25.8), smile(27.4)],
  Koala: [...both((m) => c(m(8.8), 16, 5.4)), ...both((m) => c(m(8.8), 16, 2.6, "white", false)), e(20, 22.4, 10.8, 10.8), e(20, 23.4, 2.5, 3.7, "ink", false), ...eyes(20.6, 14.4), p("M17.4 29.4q2.6 1.6 5.2 0")],
  Cat: [p("M9 9.4 15.6 13.2q4.4-1 8.8 0L31 9.4q1.8 6.4 1.4 12.6Q31.4 33 20 33T7.6 22Q7.2 15.8 9 9.4Z", "white"), p("M17.2 13.2 18.2 17.4M22.8 13.2 21.8 17.4"), ...eyes(21.6, 14.8), nose(25.2), smile(26.8), ...whiskers],
  Rabbit: [...both((m) => p(`M${m(17.4)} 15.6Q${m(9.4)} 13.6 ${m(11)} 4.6 ${m(12.6)} 2.2 ${m(15)} 4.4 ${m(18.2)} 8 ${m(18.2)} 14.4Z`, "white")), ...both((m) => p(`M${m(15.4)} 13Q${m(12.2)} 10.6 ${m(12.8)} 6.4 ${m(15.6)} 8.6 ${m(16.2)} 12.8Z`, "fur", false)), e(20, 23.6, 11, 9.8, "white"), ...eyes(22.4, 15.2), nose(25.6, 1.5), smile(27.2)],
  Owl: [p("M9 8.6q3 3.2 7 3.2h8q4 0 7-3.2 1.6 5.4 1.2 13Q31.6 33 20 33T7.8 21.6Q7.4 14 9 8.6Z", "fur"), ...both((m) => c(m(14.4), 20.6, 5, "white")), ...eyes(20.6, 14.8, 1.9), p("M18 24.6h4L20 28.4Z", "white")],
  Penguin: [e(20, 21.6, 12, 11.8), p("M20 16.6q-2.6-3.2-6-1.8-4 2.2-3.4 7.6Q11.6 30.8 20 31t9.4-8.6q.6-5.4-3.4-7.6-3.4-1.4-6 1.8Z", "white", false), ...eyes(20.8, 15.6), p("M17.2 23.8h5.6Q22 27 20 27.2 18 27 17.2 23.8Z", "fur")],
  Duck: [p("M18.4 11.6q-.4-3.6 2.8-5M21 11.6q.4-2.4 2.8-3"), e(20, 21.4, 11.2, 10.8, "white"), ...eyes(19.4, 14.6), p("M13 24.4q7-2.8 14 0 1.6 2.2-1 3.6-6 2.4-12 0-2.6-1.4-1-3.6Z", "fur"), p("M14.4 26q5.6 1.2 11.2 0")],
  Frog: [...both((m) => c(m(12.6), 13.8, 4.6)), e(20, 23, 12.6, 9.8), ...both((m) => c(m(12.6), 14, 4.2, "fur", false)), ...both((m) => c(m(12.6), 13.4, 2.4, "white", false)), ...eyes(13.6, 12.8, 1.4), p("M12.6 24.6q7.4 5.6 14.8 0"), ...both((m) => c(m(18.6), 21, 0.55, "ink", false))],
  Mouse: [...both((m) => c(m(9.6), 13.2, 6, "fur")), ...both((m) => c(m(9.6), 13.2, 3.2, "white", false)), e(20, 23.4, 10.2, 9.6, "white"), ...eyes(22, 15.6), nose(26, 1.5), smile(27.4), ...whiskers],
  Lion: [p("M20 6.8q3-1.8 5 .8 3.4-.6 4.2 2.6 3.2.8 2.8 4.2 2.8 2 1.2 4.8 1.8 3-1 4.8.4 3.4-2.8 4.2-.8 3.2-4.2 3-2 2.8-5.2 1.2-3.2 1.6-5.2-1.2-3.4.2-4.2-3-3.2-.8-2.8-4.2-2.8-1.8-1-4.8-1.6-2.8 1.2-4.8-.4-3.4 2.8-4.2.8-3.2 4.2-2.6 2-2.6 5-.8Z", "fur"), e(20, 21, 8.6, 8.8, "white"), ...eyes(19.6, 16.2), nose(22.8), smile(24.6)],
  Tiger: [...both((m) => c(m(10.2), 13, 3.8)), e(20, 22.4, 12.2, 11), e(20, 27, 6, 4.2, "white", false), p("M20 11.6v4M16.6 12.2l.6 2.8M23.4 12.2l-.6 2.8M8 21.2l3.2.6M8.4 25.2l3-.4M32 21.2l-3.2.6M31.6 25.2l-3-.4"), ...eyes(21, 15), nose(25), smile(26.8)],
  Deer: [...both((m) => p(`M${m(15)} 13.6Q${m(12.6)} 10 ${m(12.8)} 5M${m(13)} 9.4Q${m(10)} 9 ${m(9)} 6.2`)), ...both((m) => p(`M${m(13)} 16.8Q${m(6.6)} 17 ${m(5.2)} 12.8 ${m(10.6)} 11.8 ${m(14.4)} 14.6Z`, "fur")), p("M11 19.6Q11.4 12.8 20 12.8t9 6.8Q29 25 25.4 29.2 23.2 33 20 33t-5.4-3.8Q11 25 11 19.6Z", "fur"), e(20, 28.8, 4.2, 3.4, "white", false), ...eyes(21, 15), nose(27.6, 1.9)],
  Hedgehog: [p("M6.6 25.4 8.6 22 5.8 19.6 9.2 17.8 7.8 14.2 11.6 13.8 11.6 9.8 15.2 11.4 16.8 7.6 20 10.2 23.2 7.6 24.8 11.4 28.4 9.8 28.4 13.8 32.2 14.2 30.8 17.8 34.2 19.6 31.4 22 33.4 25.4Q30 33 20 33T6.6 25.4Z", "fur"), p("M10.6 25.2q0-6 4.8-6 3 0 4.6 2.4 1.6-2.4 4.6-2.4 4.8 0 4.8 6Q28.4 32.6 20 32.6T10.6 25.2Z", "white"), ...eyes(24.2, 15.8), nose(27, 1.9), smile(28.8)],
  Raccoon: [...both((m) => p(`M${m(8.6)} 19Q${m(6.4)} 10.6 ${m(9)} 9.4 ${m(13.4)} 9.6 ${m(16)} 13.2Z`, "fur")), e(20, 22.4, 12.4, 10.6, "white"), p("M8.2 22q4-4.6 8.6-3.8 2 .4 3.2 2 1.2-1.6 3.2-2 4.6-.8 8.6 3.8-1.6 3.8-6.2 3.8-3.6 0-5.6-2.6-2 2.6-5.6 2.6-4.6 0-6.2-3.8Z", "fur", false), ...both((m) => c(m(14.6), 21.8, 2, "white", false)), ...eyes(21.8, 14.8), nose(26.6), smile(28.2)],
  Seal: [p("M20 10.8q11.4 0 12 11.6Q32 33 20 33T8 22.4Q8.6 10.8 20 10.8Z", "fur"), ...eyes(20.8, 14.2, 1.7), ...both((m) => e(m(17), 26.8, 3.2, 2.6, "white")), nose(24.6, 2.1), ...both((m) => p(`M${m(13.4)} 26.6L${m(8.6)} 26M${m(13.4)} 28.2L${m(9.2)} 29.2`))],
  Llama: [...both((m) => p(`M${m(15.6)} 13Q${m(11)} 9.8 ${m(12)} 4.2 ${m(16.2)} 5.8 ${m(17.2)} 11Z`, "white")), p("M12 17q-1-4.6 3-5.2 1.4-2.8 5-2.8t5 2.8q4 .6 3 5.2v9.4Q28 33 20 33t-8-6.6Z", "white"), p("M12 17.4q-1-5 3-5.6 1.4-2.8 5-2.8t5 2.8q4 .6 3 5.6-2.2 1.4-4-.6-1.8 2-4 .4-2.2 1.6-4-.4-1.8 2-4 .6Z", "fur"), ...eyes(21.6, 15.6), e(20, 27.2, 4.4, 3.4, "fur"), nose(26.2, 1.5), p("M20 27.2v1.6")],
  Bear: [...both((m) => c(m(10.4), 13, 4)), ...both((m) => c(m(10.4), 13, 1.9, "white", false)), e(20, 22.4, 12, 11), e(20, 26.2, 5, 4, "white"), ...eyes(20.6, 14.8), nose(24.8, 1.9), p("M20 26.2v1.6")],
  Robin: [p("M20 7.6q1.4 1 1.2 2.8Q32 11.4 32 22.4 32 33 20 33T8 22.4q0-11 10.8-12Q18.6 8.6 20 7.6Z", "white"), p("M9.2 26.2Q14 21.8 20 24.8q6-3 10.8 1.4Q28.6 33 20 33T9.2 26.2Z", "fur", false), ...eyes(19.2, 14.6), p("M17.6 21h4.8L20 25.2Z", "ink", false)],
};
