export const DAY_EVENTS = [
  {
    label: 'Подъём', hour: 8, sprite: 'item_torch',
    when: 'в восемь утра', action: 'просыпается', done: 'Редбок встал!', english: 'Wake up', period: 'morning',
  },
  {
    id: 'breakfast', label: 'Завтрак', hour: 9, sprite: 'food_00',
    when: 'в девять утра', action: 'завтракает', done: 'Редбок позавтракал!', english: 'Have breakfast', period: 'morning',
  },
  {
    label: 'Прогулка', hour: 11, sprite: 'item_map', read: true,
    when: 'в одиннадцать утра', action: 'идёт гулять', done: 'Редбок вышел гулять!', english: 'Play', period: 'morning',
  },
  { label: 'Обед', hour: 1, sprite: 'food_00', when: 'в час дня', action: 'обедает', done: 'Редбок пообедал!', english: 'Have lunch', period: 'afternoon' },
  { label: 'Дневной сон', hour: 2, sprite: 'redbok_00', when: 'в два часа дня', action: 'спит днём', done: 'Редбок отдохнул!', english: 'Take a nap', period: 'afternoon' },
  { label: 'Ужин', hour: 6, sprite: 'food_00', when: 'в шесть вечера', action: 'ужинает', done: 'Редбок поужинал!', english: 'Have dinner', period: 'evening' },
  { id: 'bedtime', label: 'Пора в кровать', hour: 8, sprite: 'redbok_00', when: 'в восемь вечера', action: 'ложится спать', done: 'Спокойной ночи!', english: 'Go to bed', period: 'evening' },
  { label: 'Ночной сон', hour: 10, sprite: 'redbok_00', when: 'в десять вечера', action: 'спит ночью', done: 'Редбок спит!', english: 'Sleep at night', period: 'night', read: true },
];

export const DAY_PERIODS = [
  { word: 'morning', ru: 'Утро', color: 0xffd46c }, { word: 'afternoon', ru: 'День', color: 0x93c9e8 },
  { word: 'evening', ru: 'Вечер', color: 0xe4a0a4 }, { word: 'night', ru: 'Ночь', color: 0x655485 },
];
const HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
export const clockLabel = (hour, minute = 0) => `${hour}:${minute === 30 ? '30' : '00'}`;
export const clockEnglish = (hour, minute = 0) => minute === 30 ? `It's half past ${HOURS[hour % 12]}` : `It's ${HOURS[hour % 12]} o'clock`;

export const MINUTE_MS = 60_000;
