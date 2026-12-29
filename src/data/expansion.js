// New biomes share the existing exploration / presentation / battle pipeline.
const entries = (key, pairs) => pairs.map(([word, ru], i) => ({
  sprite: `${key}_${String(i).padStart(2, '0')}`, word, ru,
}));
const biome = (key, label, pairs, bossName, mission) => ({
  label, background: `background_${key}`, words: entries(key, pairs), bossName, mission,
});

export const EXPANSION = {
  transport: biome('transport', 'Город транспорта', [
    ['car', 'машина'], ['bus', 'автобус'], ['train', 'поезд'], ['bike', 'велосипед'],
    ['boat', 'лодка'], ['plane', 'самолёт'], ['stop', 'стой'], ['go', 'езжай'],
  ], 'Диспетчер Бип', 'Помоги диспетчеру отправить транспорт в путь.'),
  toys: biome('toys', 'Мастерская игрушек', [
    ['balloon', 'воздушный шарик'], ['doll', 'кукла'], ['kite', 'воздушный змей'], ['teddy bear', 'плюшевый мишка'],
    ['block', 'кубик'], ['puzzle', 'пазл'], ['drum', 'барабан'], ['robot', 'робот'],
  ], 'Мастер Игрушкин', 'Собери игрушки для подарков.'),
  clothes: biome('clothes', 'Гардероб великана', [
    ['hat', 'шляпа'], ['shirt', 'рубашка'], ['dress', 'платье'], ['shoes', 'туфли'],
    ['socks', 'носки'], ['coat', 'пальто'], ['trousers', 'брюки'], ['skirt', 'юбка'],
  ], 'Великан Пуговка', 'Помоги великану разобрать гардероб.'),
  actions: biome('actions', 'Парк действий', [
    ['walk', 'иди'], ['run', 'беги'], ['jump', 'прыгай'], ['sit', 'сядь'], ['stand', 'встань'], ['clap', 'хлопай'],
  ], 'Тренер Прыг', 'Выполняй команды тренера и помоги открыть парк.'),
  family: biome('family', 'Дом семьи', [
    ['mum', 'мама'], ['dad', 'папа'], ['sister', 'сестра'], ['brother', 'брат'], ['baby', 'малыш'], ['family', 'семья'],
  ], 'Хранитель альбома', 'Собери семейный альбом котят.'),
  feelings: biome('feelings', 'Остров чувств', [
    ['happy', 'радостный'], ['sad', 'грустный'], ['angry', 'сердитый'],
    ['scared', 'испуганный'], ['tired', 'уставший'], ['hungry', 'голодный'],
  ], 'Облачко настроений', 'Узнай, как чувствуют себя жители острова.'),
  body: biome('body', 'Клиника игрушек', [
    ['head', 'голова'], ['eyes', 'глаза'], ['ears', 'уши'], ['nose', 'нос'],
    ['mouth', 'рот'], ['hands', 'кисти рук'], ['feet', 'ступни'], ['arms', 'руки'],
  ], 'Доктор Лапка', 'Помоги доктору осмотреть плюшевых пациентов.'),
  numbers: biome('numbers', 'Счётный остров', [
    ['one', 'один'], ['two', 'два'], ['three', 'три'], ['four', 'четыре'], ['five', 'пять'],
    ['six', 'шесть'], ['seven', 'семь'], ['eight', 'восемь'], ['nine', 'девять'], ['ten', 'десять'],
  ], 'Счётный великан', 'Считай предметы и собирай заказы великана.'),
  weather: biome('weather', 'Долина облаков', [
    ['sun', 'солнце'], ['cloud', 'облако'], ['rain', 'дождь'],
    ['wind', 'ветер'], ['rainbow', 'радуга'], ['lightning', 'молния'],
  ], 'Туча Громушка', 'Помоги Громушке собрать погоду на завтра.'),
  bugs: biome('bugs', 'Тропа насекомых', [
    ['butterfly', 'бабочка'], ['ladybug', 'божья коровка'], ['bee', 'пчела'],
    ['grasshopper', 'кузнечик'], ['dragonfly', 'стрекоза'], ['caterpillar', 'гусеница'], ['ant', 'муравей'],
  ], 'Жук Листовик', 'Найди друзей Жука Листовика среди травы и цветов.'),
  time: biome('time', 'Роща времени', [
    ['clock','часы'], ['watch','наручные часы'], ['hourglass','песочные часы'], ['calendar','календарь'],
    ['morning','утро'], ['afternoon','день'], ['evening','вечер'], ['night','ночь'],
  ], 'Хранитель времени', 'Помоги Хранителю времени собрать потерянные части дня.'),
  shapes: biome('shapes', 'Храм фигур', [
    ['circle', 'круг'], ['square', 'квадрат'], ['triangle', 'треугольник'],
    ['rectangle', 'прямоугольник'], ['star', 'звезда'], ['heart', 'сердце'],
  ], 'Хранитель мозаики', 'Узнай фигуры и собери мозаику Хранителя.'),
};

EXPANSION.numbers.words.forEach((entry, i) => { entry.quantity = i + 1; });
EXPANSION.shapes.words.forEach((entry) => { entry.shape = entry.word; });

export const EXPANSION_PALETTES = {
  transport: [0x416f92, 0x81b4d5, 0x2d506c, 0x182b3e, 0xffd15b],
  toys: [0xa95c85, 0xed97bd, 0x733c61, 0x39283d, 0xffd570],
  clothes: [0x865eae, 0xcba2e8, 0x5d4278, 0x30243e, 0xf8dab3],
  actions: [0x558652, 0x9dc77c, 0x365e38, 0x203c2b, 0xffdc73],
  family: [0xa9774d, 0xe6b47b, 0x785138, 0x422e26, 0xffe2a5],
  feelings: [0x6963b0, 0xb8a8e9, 0x49467f, 0x2c294e, 0xf6b4d2],
  body: [0x4f9999, 0xa0d9cf, 0x366a70, 0x213f4a, 0xffdfca],
  numbers: [0x3b88a4, 0x8ed2df, 0x2b5f79, 0x183747, 0xffd978],
  weather: [0x6577b8, 0xaab8ea, 0x465581, 0x252942, 0xffe780],
  bugs: [0x627d34, 0xacbf62, 0x415321, 0x253019, 0xe9ac4f],
  time: [0x72658e,0xb0a1d1,0x51436f,0x302945,0xffdb80],
  shapes: [0xa35b48, 0xe7a783, 0x713c35, 0x44292f, 0xffdb80],
};
