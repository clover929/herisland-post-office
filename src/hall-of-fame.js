import { HALL_DATA } from './hall-of-fame-data.js';

export const HALL_PROFILES = HALL_DATA;

const recurringCorrespondents = [
  '阿遥', '林婶', '茉茉', '小禾', '晓缇', '映雪', '阿鹭', '栀栀',
  '小榕', '燕枝', '念竹', '小霁', '雨棠', '荞麦', '岑岑', '杉杉',
];

const earlierLetters = {
  'jane-goodall': { id: 'gombe', sender: '小榕' },
  'wang-zhenyi': { id: 'moon-shadow', sender: '燕枝' },
  'tu-youyou': { id: 'leaf-study', sender: '念竹' },
  'marie-curie': { id: 'radioactive', sender: '小霁' },
};

function stableNumber(text) {
  let value = 2166136261;
  for (const unit of text) value = Math.imul(value ^ unit.charCodeAt(0), 16777619);
  return value >>> 0;
}

const profilesByField = new Map();
for (const profile of HALL_PROFILES) {
  if (!profilesByField.has(profile.field)) profilesByField.set(profile.field, []);
  profilesByField.get(profile.field).push(profile);
}

export function fameLetter(profile, index = 0) {
  const seed = stableNumber(profile.slug);
  const earlier = earlierLetters[profile.slug];
  const sender = earlier?.sender ?? recurringCorrespondents[seed % recurringCorrespondents.length];
  const alternatives = profilesByField.get(profile.field).filter(({ slug }) => slug !== profile.slug);
  const order = (seed + index) >>> 0;
  const first = order % alternatives.length;
  const second = (first + 1 + ((seed >>> 8) % (alternatives.length - 1))) % alternatives.length;
  const choices = [alternatives[first].name, alternatives[second].name];
  choices.splice(order % 3, 0, profile.name);
  return {
    id: earlier?.id ?? 'hall-' + profile.slug,
    slug: profile.slug,
    sender,
    title: '寄给' + profile.title,
    body: profile.clue,
    question: sender + '想把信寄给谁？',
    choices,
    answer: profile.name,
    hints: [
      sender + '说，她是一位' + profile.occupation + '。',
      sender + '又补了一句：「' + profile.hint + '」',
    ],
    fact: sender + '说，收信人是' + profile.name + '。' + profile.fact,
    source: profile.source,
    sourceLabel: profile.sourceLabel,
    sources: profile.sources ?? [{ label: profile.sourceLabel, url: profile.source }],
  };
}
