// Огород (мирная локация garden): грядки на карте — MAPS.garden.plotTiles.
// Семечко → росток → молодое растение → урожай: одна победа над боссом = одна стадия.
// Полив — уход без ускорения роста. Реальное время не влияет на растения.
export const CROPS = [
  { id: 'tomato', word: 'tomato', ru: 'помидор' },
  { id: 'carrot', word: 'carrot', ru: 'морковь' },
  { id: 'cucumber', word: 'cucumber', ru: 'огурец' },
  { id: 'cabbage', word: 'cabbage', ru: 'капуста' },
  { id: 'melon', word: 'melon', ru: 'дыня' },
  { id: 'pumpkin', word: 'pumpkin', ru: 'тыква' },
];

export const RIPE_STAGE = 3;
export const GROWTH_VERSION = 2;
export const GROWTH_LABELS = ['Семечко', 'Росток', 'Молодое растение', 'Взрослое растение'];

// 0 — семечко (процедурная текстура); 1 — общий росток; 2 — молодое; 3 — взрослое.
export const cropSprite = (cropId, stage) => stage === 0 ? 'garden_seed' : stage === 1 ? 'garden_seedling' : `garden_${cropId}_${stage === 2 ? 1 : 2}`;

export const ALL_GARDEN_SPRITES = ['garden_seedling', ...CROPS.flatMap((c) => [cropSprite(c.id, 2), cropSprite(c.id, 3)])];

export const getCrop = (id) => CROPS.find((c) => c.id === id);
