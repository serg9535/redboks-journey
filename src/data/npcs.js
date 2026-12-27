import { BIOMES } from './vocab.js';

// Жители мирных локаций (деревня, поляна) — не бойцы, при встрече открывают
// диалог вместо боя. Реплики на русском с вкраплениями английских слов
// (ЗАГЛАВНЫМИ, с переводом в скобках) — тот же принцип "картинка/слово +
// перевод", что и в бою, но в форме простого разговора.
// Каждая мирная локация держит свой список — см. MAPS.<location>.npcs в maps.js.
export const VILLAGE_NPCS = [
  {
    id: 'elder',
    sprite: 'npc_elder',
    name: 'Старейшина Мосс',
    lines: [
      'Здравствуй, юный герой! Добро пожаловать в нашу деревню.',
      'Когда-то с неба прилетели чужаки — теперь их ROBOT (робот) можно встретить на техно-планете.',
      'Иди и находи новые слова — это сделает тебя сильнее!',
    ],
  },
  {
    id: 'merchant',
    sprite: 'npc_merchant',
    name: 'Торговец Пузырь',
    // после разговора открывается магазин шапок (ShopScene)
    shop: true,
    lines: [
      'О, гость! У меня лучший в округе CACTUS (кактус) — привезён прямиком из пустыни.',
      'А ещё торгую CORAL (коралл) с самого дна океана, если доберёшься дотуда.',
      'А ещё у меня есть шапки, оружие и зелья! Плати звёздами ★ — посмотри, что нравится.',
    ],
  },
  {
    id: 'teacher',
    sprite: 'npc_teacher',
    name: 'Учитель Лист',
    // answer — вопрос «на знание»: right/wrong — ответы жителя (en и ru).
    talk: [
      {
        q: { en: 'Which one is big: a COW or a BEE?', ru: 'Кто большой: корова или пчела?' },
        options: ['cow', 'bee'], answer: 'cow',
        right: { en: 'Yes! A COW is big.', ru: 'Да! Корова большая.' },
        wrong: { en: 'A COW is big. A BEE is small.', ru: 'Корова большая, а пчела маленькая.' },
      },
      {
        q: { en: 'Which one can fly: a BAT or a PIG?', ru: 'Кто умеет летать: летучая мышь или свинья?' },
        options: ['bat', 'pig'], answer: 'bat',
        right: { en: 'Yes! A BAT can fly.', ru: 'Да! Летучая мышь умеет летать.' },
        wrong: { en: "A BAT can fly. A PIG can't.", ru: 'Летучая мышь умеет летать, а свинья — нет.' },
      },
      {
        q: { en: 'Which one lives in the sea: a SHARK or a FOX?', ru: 'Кто живёт в море: акула или лиса?' },
        options: ['shark', 'fox'], answer: 'shark',
        right: { en: 'Yes! A SHARK lives in the sea.', ru: 'Да! Акула живёт в море.' },
        wrong: { en: 'A SHARK lives in the sea.', ru: 'Акула живёт в море.' },
      },
      {
        q: { en: 'Which one is cold: ICE or the SUN?', ru: 'Что холодное: лёд или солнце?' },
        options: ['ice', 'sun'], answer: 'ice',
        right: { en: 'Brr! ICE is cold.', ru: 'Бр-р! Лёд холодный.' },
        wrong: { en: 'ICE is cold. The SUN is hot.', ru: 'Лёд холодный, а солнце горячее.' },
      },
    ],
    lines: [
      'Здравствуй! Давай проверим твои знания английского.',
      'Помнишь, что такое SHARK? По-русски — акула, большая рыба с острыми зубами!',
      'А в пещере тебя ждёт CRYSTAL (кристалл) — очень красивый камень.',
      'Продолжай в том же духе, у тебя отлично получается!',
    ],
  },
  {
    id: 'melon',
    sprite: 'npc_melon',
    name: 'Огородник Дыня',
    // Диалог с выбором: q — вопрос, options — слова-картинки, reply — ответ ({a}, {word}, {ru}).
    talk: [
      {
        q: { en: 'Do you want an APPLE or a BANANA?', ru: 'Хочешь яблоко или банан?' },
        options: ['apple', 'banana'],
        reply: { en: "Here you are! It's {a} {word}.", ru: 'Вот, держи! Это {ru}.' },
      },
      {
        q: { en: 'Do you want a CARROT or a CAKE?', ru: 'Хочешь морковку или торт?' },
        options: ['carrot', 'cake'],
        reply: { en: "Here you are! It's {a} {word}.", ru: 'Вот, держи! Это {ru}.' },
      },
      {
        q: { en: 'MILK or an EGG for breakfast?', ru: 'На завтрак молоко или яйцо?' },
        options: ['milk', 'egg'],
        reply: { en: 'Good choice: {word}!', ru: 'Хороший выбор! Это {ru}!' },
      },
    ],
    lines: [
      'Привет, сосед! Я весь из огорода. Моё туловище — MELON (дыня)!',
      'А голова у меня — TOMATO (помидор), совсем как ты!',
      'Руки — это CUCUMBER (огурец), целых два. Хрум-хрум!',
      'А ноги из CABBAGE (капуста) — мягкие, как листики.',
      'Ешь овощи — и будешь сильным, как я!',
    ],
  },
];

export const MEADOW_NPCS = [
  {
    id: 'bee',
    sprite: 'npc_bee',
    name: 'Пчёлка Жужа',
    lines: [
      'Жжж! Привет! Видишь этот BEE (пчела)? Это я!',
      'Я живу среди FLOWER (цветок) — здесь их сотни, выбирай любой.',
      'Возвращайся, когда соберёшь мёд из новых английских слов!',
    ],
  },
  {
    id: 'butterfly',
    sprite: 'npc_butterfly',
    name: 'Бабочка Искра',
    talk: [
      {
        q: { en: 'What is your favourite colour: RED, BLUE or GREEN?', ru: 'Какой твой любимый цвет: красный, синий или зелёный?' },
        options: ['red', 'blue', 'green'],
        reply: { en: 'Wow! I love {word} too!', ru: 'Ух ты! Мой любимый цвет тоже {ru}!' },
      },
      {
        q: { en: 'Who do you like more: a DOG or a CAT?', ru: 'Кто тебе больше нравится: собака или кот?' },
        options: ['dog', 'cat'],
        reply: { en: 'Me too! {a} {word} is my friend!', ru: 'Мне тоже! Это мой друг!' },
      },
    ],
    lines: [
      'Привет! Я BUTTERFLY (бабочка) — а ты кто?',
      'Я летаю над этим GARDEN (сад) целый день и никогда не устаю.',
      'До встречи — лети, куда глаза глядят, как я!',
    ],
  },
  {
    id: 'rabbit',
    sprite: 'npc_rabbit',
    name: 'Кролик Клевер',
    lines: [
      'Здравствуй! Я RABBIT (кролик), а это моё любимое место.',
      'Мы называем его MEADOW (луг) — тут мягкая трава и много друзей.',
      'Заходи ещё поиграть на лугу!',
    ],
  },
];

export const ALL_NPCS = [...VILLAGE_NPCS, ...MEADOW_NPCS];

// Спасённые жители: после победы над Боссом биома первый монстр этого биома
// переезжает в деревню (MAPS.village.rescueTiles) и рассказывает о своих друзьях.
export function rescuedNpcs(defeatedBosses) {
  return Object.entries(BIOMES)
    .filter(([key]) => defeatedBosses.has(key))
    .map(([key, biome]) => {
      const [me, ...friends] = biome.words;
      const named = friends.slice(0, 3).map((f) => `${f.word.toUpperCase()} (${f.ru})`).join(', ');
      return {
        id: `rescued_${key}`,
        sprite: me.sprite,
        name: `${me.word.toUpperCase()} из биома «${biome.label}»`,
        lines: [
          `Привет! Я ${me.word.toUpperCase()} (${me.ru}). Ты победил Босса — теперь я живу в деревне!`,
          `Мои друзья остались дома: ${named}. Навещай их!`,
        ],
      };
    });
}
