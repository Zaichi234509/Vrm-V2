// Pose library for Hu Tao's VRM.
//
// Every value below was produced by a joint-limited inverse-kinematics solve
// against this model's real skeleton (see README): we asked for a wrist target
// and a finger direction, and the solver returned human arm angles.
// Bone space: front = -Z, her left = -X, up = +Y. Rest pose is a T-pose, so
// arms need roughly |z| ≈ 1.2-1.6 to come down.

/** Curl all fingers of one hand. c: 0 = open, ~0.35 = relaxed, 1.4 = fist. */
export function curlHand(side, c, perFinger = {}) {
  const prefix = side === 'right' ? 'right' : 'left';
  const sign = side === 'right' ? -1 : 1;
  const out = {};
  for (const finger of ['Index', 'Middle', 'Ring', 'Little']) {
    const amount = perFinger[finger] ?? c;
    for (const segment of ['Proximal', 'Intermediate', 'Distal']) {
      out[`${prefix}${finger}${segment}`] = [0, 0, sign * amount * (segment === 'Distal' ? 0.6 : 1)];
    }
  }
  const thumb = perFinger.Thumb ?? c * 0.5;
  for (const segment of ['ThumbProximal', 'ThumbIntermediate', 'ThumbDistal']) {
    out[`${prefix}${segment}`] = [0, sign * thumb, 0];
  }
  return out;
}

/** Peace sign: index + middle up, ring + little folded. */
const PEACE = { Index: 0.04, Middle: 0.04, Ring: 1.35, Little: 1.35, Thumb: 0.85 };
/** Pointing: only the index extended. */
const POINT = { Index: 0.04, Middle: 1.3, Ring: 1.35, Little: 1.35, Thumb: 0.9 };
/** Two-finger heart-ish gesture. */
const HALF_HEART = { Index: 0.3, Middle: 0.3, Ring: 1.2, Little: 1.2, Thumb: 0.6 };
/** Open, welcoming palm. */
const OPEN_PALM = { Index: 0.1, Middle: 0.1, Ring: 0.15, Little: 0.2, Thumb: 0.15 };

/** arm(upperY, upperZ, foreX, foreZ, handX, handY, handZ) -> bone offsets */
const arm = (side, [upperY, upperZ, foreX, foreZ, handX, handY, handZ]) => ({
  [`${side}UpperArm`]: [0, upperY, upperZ],
  [`${side}LowerArm`]: [foreX, 0, foreZ],
  [`${side}Hand`]: [handX, handY, handZ],
});

/**
 * Chapters. Each pose is a complete description of how she stands.
 * `cute`   – little signature moves layered on top of the pose
 * `expr`   – blend shape targets (verified VRM0 -> VRM1 renames applied)
 */
export const CHAPTERS = [
  {
    id: 'prologue',
    cn: '序章',
    kicker: 'Prologue',
    title: 'A Visitor!',
    accent: 'Visitor',
    bubble: 'Oh~! A visitor! Perfect timing — come on, I\u2019ll give you the grand tour of Wangsheng!',
    body: [
      'The lanterns are lit, the plum blossoms are falling, and the 77th Director of the Wangsheng Funeral Parlor is waiting for you. She\u2019s Hu Tao: Pyro Vision holder, polearm dancer, and the most cheerful person you will ever meet about the subject of death.',
      'Follow her. Every scroll, she strikes a new pose and tells you another piece of her story.',
    ],
    quote: '\u201cIf you feel bored, come find me! I\u2019ll take you on a tour of Wangsheng!\u201d',
    facts: [
      ['Vision', 'Pyro'],
      ['Weapon', 'Polearm'],
      ['Constellation', 'Papilio Praesidium'],
      ['Birthday', 'July 15'],
    ],
    pose: {
      torso: { chest: [0.02, 0.05, 0.04], spine: [0.01, 0, 0.02], neck: [0, 0.05, 0.03] },
      head: [-0.04, 0.14, 0.12],
      ...arm('left', [-0.85, -0.97, 1.59, -0.58, 0.48, 0, 0.17]),
      ...arm('right', [0.38, 0.87, 1.59, 0.15, 0.9, 0.03, -0.04]),
      ...curlHand('right', 0.3),
      ...curlHand('left', 0.5),
      legs: { left: [0.02, 0, -0.06], right: [-0.04, 0, 0.06] },
      rootTurn: 0.1,
      expr: { happy: 0.95, relaxed: 0.3 },
      cute: 'wave',
    },
  },
  {
    id: 'director',
    cn: '堂主',
    kicker: 'Chapter I',
    title: 'The 77th Director',
    accent: 'Director',
    body: [
      'Hu Tao is the 77th director to carry the plum-blossom seal of Wangsheng. Where others saw a solemn duty, she saw a chance to make funerals celebrations of a life well lived.',
      'She is famous in Liyue for two things: endless energy, and teasing Zhongli, the parlor\u2019s consultant, whenever he spends the mora on rare stones. But when it matters, she is meticulous and sincere \u2014 the dead deserve dignity, and the living deserve a proper goodbye.',
    ],
    quote: '\u201cA funeral isn\u2019t the end of a story. It\u2019s the final, brightest chapter.\u201d',
    facts: [
      ['Role', '77th Director'],
      ['Parlor', 'Wangsheng'],
      ['Companion', 'Boo Tao'],
      ['Vibe', 'Chaotic good'],
    ],
    pose: {
      torso: { chest: [0.02, 0, -0.05], spine: [0, 0, 0.03] },
      head: [0.1, -0.13, 0.07],
      ...arm('right', [-1.0, -0.57, -1.6, 0.61, -0.1, 0.72, 0.92]),
      ...arm('left', [1.03, 0.38, -1.6, -0.73, -0.14, -0.9, -0.98]),
      ...curlHand('right', 0.7),
      ...curlHand('left', 0.7),
      legs: { left: [0, 0.04, -0.07], right: [0, -0.04, 0.11] },
      rootTurn: -0.08,
      expr: { happy: 0.45, hmpf: 0.6, relaxed: 0.2 },
      cute: 'peace',
    },
  },
  {
    id: 'parlor',
    cn: '往生',
    kicker: 'Chapter II',
    title: 'Wangsheng Parlor',
    accent: 'Wangsheng',
    body: [
      'Wangsheng \u2014 \u201cthe hall of passing\u201d \u2014 has handled Liyue\u2019s farewells for generations. To outsiders it seems quiet, even eerie. Hu Tao is determined to change that.',
      'Under her direction the parlor is warm: music, flowers, stories told out loud, and a send-off that honours everything the departed loved. \u201cPeople think death is scary,\u201d she laughs. \u201cThe scariest thing is a life never truly lived.\u201d',
    ],
    quote: '\u201cDon\u2019t look so nervous! Our funerals are warm, bright, and full of life. Promise!\u201d',
    facts: [
      ['City', 'Liyue'],
      ['Motto', 'Honour every life'],
      ['Flower', 'Plum blossom'],
      ['Reputation', 'Misunderstood'],
    ],
    pose: {
      torso: { chest: [0.02, 0.08, 0], spine: [0, 0.04, 0] },
      head: [0.02, 0.1, 0.05],
      ...arm('right', [0.09, -0.1, 1.24, -0.36, 0.96, 0.99, -0.51]),
      ...arm('left', [-0.5, 0.21, 1.25, -0.13, 0.5, -0.98, 0]),
      ...curlHand('right', 0, OPEN_PALM),
      ...curlHand('left', 0, OPEN_PALM),
      legs: { left: [0.02, 0, -0.07], right: [0.02, 0, 0.07] },
      rootTurn: 0.05,
      expr: { happy: 0.8, relaxed: 0.35 },
      cute: 'bounce',
    },
  },
  {
    id: 'butterfly',
    cn: '蝶',
    kicker: 'Chapter III',
    title: "The Butterfly's Burden",
    accent: 'Butterfly',
    body: [
      'Hu Tao sees what others cannot: spirits. Butterflies carry last wishes between worlds, and her little ghost friend Boo Tao follows her everywhere as proof.',
      'In her story quest she walks to Wuwang Hill, to the border between life and death \u2014 and comes back with a gentler understanding. Every butterfly she releases is a promise that no soul is forgotten and no farewell is left unsaid.',
    ],
    quote: '\u201cShh\u2026 see that butterfly? It carries a soul\u2019s last wish. I make sure it reaches home.\u201d',
    facts: [
      ['Gift', 'Sees spirits'],
      ['Quest', "Butterfly's Burden"],
      ['Place', 'Wuwang Hill'],
      ['Symbol', 'Butterfly'],
    ],
    pose: {
      torso: { chest: [-0.3, 0, 0], spine: [-0.2, 0, 0], neck: [-0.1, 0, 0] },
      head: [-0.16, 0.04, 0.05],
      ...arm('right', [0.26, 1.49, 0.47, -1.92, 0.21, 0.91, -1.19]),
      ...arm('left', [0.23, -1.5, 0.96, 1.88, 0.31, -0.93, 1.19]),
      ...curlHand('right', 0.55),
      ...curlHand('left', 0.55),
      legs: { left: [0, 0, -0.04], right: [0, 0, 0.04] },
      rootTurn: 0.1,
      lift: -0.03,
      expr: { relaxed: 0.5, sad: 0.35 },
      cute: 'heart',
    },
  },
  {
    id: 'guide',
    cn: '引路',
    kicker: 'Chapter IV',
    title: 'Guide to the Afterlife',
    accent: 'Afterlife',
    body: [
      'In battle her Pyro flames become butterflies of fire. Her Elemental Skill, Guide to Afterlife, drops her into the Paramita Papilio state \u2014 burning brighter, striking faster, guiding lost souls with every swing.',
      'With the Staff of Homa in hand she moves like a festival lantern in the wind. Guiding the dead is not a burden to her. It is a dance, a duty, and a privilege.',
    ],
    quote: '\u201cFollow my flame, and don\u2019t get lost, okay?\u201d',
    facts: [
      ['Skill', 'Guide to Afterlife'],
      ['State', 'Paramita Papilio'],
      ['Weapon', 'Staff of Homa'],
      ['Element', 'Pyro'],
    ],
    pose: {
      torso: { chest: [0.02, 0.12, 0], spine: [0, 0.06, 0] },
      head: [0.02, 0.22, 0.04],
      ...arm('right', [-0.05, -0.35, -1.58, 1.26, 0.6, -0.37, 0.67]),
      ...arm('left', [-0.38, -0.2, 0.95, 0.83, 0.65, -0.6, 0.41]),
      ...curlHand('right', 0, POINT),
      ...curlHand('left', 0.5),
      legs: { left: [-0.2, 0, -0.06], right: [0.06, 0, 0.06] },
      knee: { left: 0.25 },
      rootTurn: -0.16,
      expr: { happy: 0.6, surprised: 0.3 },
      cute: 'point',
    },
  },
  {
    id: 'epilogue',
    cn: '再见',
    kicker: 'Epilogue',
    title: 'A Life Well-Lived',
    accent: 'Life',
    body: [
      'And so the tour ends \u2014 but her philosophy stays with you. Live brightly, love deeply, and say goodbye with gratitude. That is the real meaning of Wangsheng.',
      'She will keep running the parlor, teasing Zhongli, releasing butterflies into the Liyue night, and making sure every soul finds its way home. And if you are ever bored, lonely, or curious about the other side\u2026',
    ],
    quote: '\u201cWell~ that\u2019s our tour! Live brightly today. And if you\u2019re bored\u2026 come find me!\u201d',
    facts: [
      ['Lesson', 'Live fully'],
      ['Promise', 'Always here'],
      ['Next tour', 'Anytime'],
      ['Director', 'Hu Tao'],
    ],
    pose: {
      torso: { chest: [0.02, -0.06, -0.06], spine: [0, -0.02, -0.03] },
      head: [0.04, -0.14, -0.12],
      ...arm('right', [-0.08, -0.25, -1.15, 0.9, 0.66, -0.99, 1.18]),
      ...arm('left', [-0.33, 0.32, -0.8, -0.73, 0.9, -0.28, -1.2]),
      ...curlHand('right', 0, PEACE),
      ...curlHand('left', 0, HALF_HEART),
      legs: { left: [-0.5, 0, 0.07], right: [0.04, 0, 0.05] },
      knee: { left: 0.62 },
      foot: { left: 0.25 },
      rootTurn: 0.18,
      expr: { happy: 1.0, relaxed: 0.45 },
      cute: 'doublePeace',
    },
  },
];

/** Lines she says when you poke her. */
export const POKE_LINES = [
  'Hehe~ that tickles! Careful, Director at work!',
  'Ooh, a poke! Free tour upgrade for you.',
  'Boo Tao says hi! ...He\u2019s the ghost. Right there.',
  'Hey hey! Save the poking for the butterflies~',
  'Zhongli would charge mora for that. I\u2019m free!',
  'Woohoo! Best visitor ever!',
  'Ehe~ do that again and I\u2019ll make you a client.',
];

export const EXPRESSION_ALIASES = {
  happy: ['happy', 'joy'],
  sad: ['sad', 'sorrow'],
  relaxed: ['relaxed', 'fun'],
  surprised: ['surprised', 'Surprised'],
  angry: ['angry'],
  hmpf: ['hmpf'],
  chill: ['chill'],
};
