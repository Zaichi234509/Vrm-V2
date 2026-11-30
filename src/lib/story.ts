export type Chapter = {
  id: string;
  number: string;
  eyebrow: string;
  title: string;
  accent?: string;
  body: string;
  note?: string;
  align: "left" | "right" | "center";
  mood: string;
};
export const chapters: Chapter[] = [
  {
    id: "arrival",
    number: "01",
    eyebrow: "A little knock at the door",
    title: "Between the\nlanterns",
    accent: "a story in eight breaths",
    body: "Somewhere in Liyue, a hat brim dips beneath the lantern light. You hear a laugh before you see its owner.",
    note: "Come along. The night is still young.",
    align: "left",
    mood: "arrival",
  },
  {
    id: "director",
    number: "02",
    eyebrow: "Wangsheng Funeral Parlor",
    title: "The 77th\nDirector",
    accent: "a lively sort of duty",
    body: "Hu Tao leads the Wangsheng Funeral Parlor with a light step and an unexpectedly steady hand. Her work is not gloomy to her; it is a promise to honor life by giving every farewell its due.",
    note: "A bright greeting, and a warm welcome.",
    align: "right",
    mood: "parlor",
  },
  {
    id: "mischief",
    number: "03",
    eyebrow: "Poems, pranks & peppermint",
    title: "Never quite\nwhat you expect",
    accent: "a mind always in motion",
    body: "She writes little verses, invents oddball slogans, and delights in catching friends off guard. Beneath the mischief is a sharp observer who notices more than she lets on.",
    note: "A wink. A rhyme. And then—was that a ghost?",
    align: "left",
    mood: "mischief",
  },
  {
    id: "memories",
    number: "04",
    eyebrow: "A quieter kind of courage",
    title: "What we\ncarry with us",
    accent: "a memory held gently",
    body: "Her grandfather’s passing shaped the girl who would one day take up the family’s work. At thirteen, she crossed the border of life and death—and returned understanding that some paths must be walked alone.",
    note: "Not every goodbye asks to be chased.",
    align: "right",
    mood: "memory",
  },
  {
    id: "border",
    number: "05",
    eyebrow: "Where the road grows still",
    title: "Beyond the\nborder",
    accent: "her own way of seeing",
    body: "Hu Tao respects the boundary between this world and the next. To her, life and death are not enemies, but two sides of a natural passage—each deserving honesty, and neither to be treated lightly.",
    note: "A lantern is brightest in the dark.",
    align: "left",
    mood: "border",
  },
  {
    id: "flame",
    number: "06",
    eyebrow: "A spark, then a flame",
    title: "The butterfly\nand the flame",
    accent: "Pyro, bright and unafraid",
    body: "Her Vision burns with the same lively resolve she brings to everything. A flash of red, a familiar staff, and suddenly the playful director stands ready to meet the night.",
    note: "The Staff of Homa — her signature polearm.",
    align: "right",
    mood: "flame",
  },
  {
    id: "climax",
    number: "07",
    eyebrow: "A dance through the dark",
    title: "A little\nfirework",
    accent: "life, fiercely lived",
    body: "The butterflies wheel. The embers rise. For one bright instant, Hu Tao turns the unknown into something almost joyful—then grins as if it was all part of the plan.",
    note: "No need to be afraid of a little sparkle.",
    align: "left",
    mood: "climax",
  },
  {
    id: "ending",
    number: "08",
    eyebrow: "Until we meet again",
    title: "Life goes\non",
    accent: "and so does the song",
    body: "The lanterns settle into a softer glow. Hu Tao waves you onward, carrying her work—and her warmth—into another night in Liyue.",
    note: "Goodbye for now; stay safe out there.",
    align: "center",
    mood: "ending",
  },
];
export const chapterIndex = (p: number) =>
  Math.min(
    chapters.length - 1,
    Math.floor(Math.max(0, p) * (chapters.length - 1) + 1e-6),
  );
