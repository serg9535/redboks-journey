# Roadmap: больше вызова (после прохождения всей игры за ~1.5 ч)

Статусы: ✅ сделано · 🔨 частично · ⬜ запланировано.

## Приоритет от 20.12.2026 · Редбок, 2.5D и сюжетные приключения

**Принятое направление.** Характер Редбока связывает исследование, бои и бытовые
истории. Объёмные модели и свет готовим в Blender, кадры и слои показываем в Phaser.
Старые задачи ниже остаются в списке идей. Порядок ближайших работ задан здесь.

- ✅ 0. [Интерактивная сказка и восемь кадров](docs/2.5d/mockups/README.md), [стартовая сцена Blender и инструменты](docs/2.5d/studio/README.md).
- ✅ 1. [Редбок v01 в Blender](docs/2.5d/hero-v01/Redbok-v01.blend) — четыре ракурса и жест «спокойной ночи». Проверены повторное открытие и [сравнение со спрайтом](docs/2.5d/hero-v01/comparison.html) на двух фонах, включая кадры Map 62 × 62.
- ✅ 2. [Прогулка Редбока](docs/2.5d/hero-v02/Redbok.html) в лесу и доме, [сцена Blender с позами](docs/2.5d/hero-v02/Redbok-v02.blend). Проба в Phaser работает отдельно от основной игры. Проверку с ребёнком оставили на этап 5.
- ✅ 3. Первое движение за три касания, восстановление урока, один фон при запуске и крупные кнопки на полях карты.
- ✅ 4. [«Сказка на ночь»](docs/2.5d/Redbok.html) в доме и в «Дне Редбока», повтор на слух после перестановки. [Сцена Blender](docs/2.5d/bedtime/Bedtime.blend).
- ✅ 5. Редбок v02 в основной игре [на карте](docs/2.5d/hero-v02/hero-main.png) и [в бою](docs/2.5d/hero-v02/hero-battle.png). Можно переключать «Пиксели» и «2.5D». Проверены сборка, Chrome и эмуляция касаний.
- ✅ 6. [«Завтрак для друга»](docs/2.5d/Redbok.html) в кухне и в «Дне Редбока». Шесть видов урожая, подарок соседа, повтор на слух. [Кухня в Blender](docs/2.5d/breakfast/Breakfast.blend).
- 🔨 Перед выпуском проверить управление и скорость на физическом Android, затем показать обе истории ребёнку. На следующий день дать три просьбы с новой расстановкой предметов.
- ✅ Книга историй с первой страницей за встречу с боссом и мини-сцена «Редбок ошибается» без таймера и потери звёзд реализованы; остаётся проверка с ребёнком на реальном телефоне.

[Описание этапов, критерии готовности и ограничения](docs/2.5d/README.md).

**Вариант для обсуждения от 20.12.2026.** [Полная изометрия и пробная Лесная поляна](docs/2.5d/ISOMETRY.md).
Исходная оценка для всей игры составляет 3–6 недельных лимитов Plus.
Перед решением о переходе стоит измерить расход на одном биоме.

## 1. Глубина боя
- ✅ Сложность растёт с повторами биома: ⭐ 3 варианта → ⭐⭐ 4 + таймер → ⭐⭐⭐ «на слух».
- ✅ Серия верных ответов → суперудар (2 урона).
- ✅ Боссы с фазами (`BOSS_PHASES`): кто это → какого цвета клякса → кто это → что лишнее → кто это.
- ✅ **Лесной Король** (заказ сына, `data/bosses.js`): арсенал — кристальный пистолет (кристаллы),
  ураган (смерчи), ветродуй (ветер, трясёт экран), ягодное ружьё (ягоды), меч. Снаряд летит, пока
  идёт таймер; успел ответить — «Отбил!». Победа отдаёт оружие арсенала (трофей) в рюкзак.
- ✅ Элитные монстры при повторе биома (каждый третий, светятся, 4 раунда разных типов, +2 ★).
- ✅ Новая карта при повторе биома (seed + номер зачистки).
- ✅ Свои уникальные боссы для всех биомов: оригинальные спрайты Хранителей песков, пещеры, океана, фермы, радуги, еды, зимы, домика; у каждого уже есть отдельный план фаз.

## 2. Мини-игры на реакцию (Арена)
- ✅ Молоток — Go/No-Go «Hit only the CAT!».
- ✅ Корзина — лови падающее названное, чужое — минус сердечко.
- ✅ Ритм — хлопай под метроном, только если слово из категории (животные / еда / вещи из дома).

## 3. Нейропсихология (Арена)
- ✅ Карта — графический диктант UP/DOWN/LEFT/RIGHT (с 5-го уровня — по памяти).
- ✅ Память — Simon/Корси.
- ✅ Цвета — слуховой Струп «Хитрый голос».
- ✅ Числа — таблицы Шульте с английскими числами (3×3 → 5×5).
- ✅ Лишнее — «что лишнее?» + «что пропало?».
- ✅ Саймон — Simon Says, зарядка телом.

## 4. Системы
- ✅ Рюкзак: оружие (4 из лавки + 4 трофея Короля), зелья, ключи, факел.
- ✅ Лавка с вкладками: шапки / оружие / зелья / вещи / питомцы.
- ✅ KEY открывает кладовую в центре деревни (+10 ★), TORCH — свет в тёмной пещере.
- ✅ Питомцы (щенок, котёнок, цыплёнок) ходят за Redbok'ом.
- ✅ Диалоги с выбором (`npc.talk`, `TalkScene`): Дыня, Учитель (вопросы на знание), Бабочка.
- ✅ Поручения «принеси»: цветы на поляне для Пчёлки, Бабочки, Кролика.
- 🔨 RPG-пилот для леса: 3 навыка и 2 предмета экипировки в рюкзаке; открываются за освоение слов и победу над боссом. Остальные биомы и расширение системы — после проверки пилота.
  Определить слоты для оружия, брони и аксессуаров, источники снаряжения и способ сравнения
  предметов по понятным ребёнку эффектам. Продумать 2–3 навыка, которые развиваются
  через освоение слов и прохождение испытаний. Проверить на одном биоме, какие бонусы
  дают интересный выбор в бою, и предусмотреть перенос существующих вещей и экипированного оружия.

## 5. Следующий уровень английского
- ✅ Фразы (Арена): числа + существительное, big/small, предлоги on/under/in/next to, глаголы -ing,
  «What is it? — It's a dog.».

## 6. Повторяемость
- ✅ Задание дня у Старейшины (`data/daily.js`).
- ✅ Бесконечная Башня (Арена, рекорд этажа).
- ✅ Звёзды мастерства в Словарике (3 / 6 / 10 верных ответов).
- ✅ Рекорды всех игр Арены.

## Арт
- ✅ Иконки предметов, оружие арсенала, снаряды, корзина, коробка и Лесной Король — из Gemini web
  (ВМ, 2026-10-30). Старые версии, нарисованные скриптом, — `raw/replaced/*_drawn.png`.
- 🔨 Питомцы: [новый оригинальный макет щенка, котёнка и цыплёнка в полный рост](docs/art/pet-review-v01/comparison.png). Старые игровые спрайты и эффекты сохранены; замена после оценки на маленьком экране.


## Расширение: повседневные слова и числа (2026-11)
- ✅ Восемь биомов, 60 карточек, собственные фоны и образы боссов.
- ✅ Карта с постраничным выбором локаций в обычном интерфейсе.
- ✅ Тематическая слуховая практика в каждом новом биоме.
- ✅ Счётный остров: диапазоны 1–3 / 1–5 / 1–10, цифры, количество, сбор заказа.
- ✅ Новые существительные в упражнениях с фразами; транспорт и одежда в Ритме.
- Подробности реализации и проверки: `EXPANSION.md`.

## Испытания и приключения

- ✅ Тайная тропа, печать памяти, фраза-пароль и загадка хранителя открывают встречи в биомах.
- ✅ Монстры патрулируют карту между шагами Редбока.
- ✅ Биомы погоды, насекомых и форм с новыми заданиями и боссами.
- ✅ Локации, станции Арены и режим «Вызов» открываются после побед над боссами. В сборке для тестирования есть галка режима разработчика.

## Идеи из ChatGPT — 2026-11-23

- ✅ Постепенное выращивание за три победы над боссами; перенос растений в рюкзак и на поверхности дома.
- ✅ Независимый масштаб героя, жителей и монстров в родительских настройках.
- ✅ Повторение сложных слов из Словарика; учёт ошибок также в сопоставлении.
- ✅ Половины часа, дневной/ночной сон и викторина частей суток в «Дне Редбока».
- ✅ Необязательные тайники: команда OPEN открывает дверь к награде.
- ✅ Игровая помощь трёх существующих питомцев.
- ✅ Оптимизация загрузки графики без изменения пикселей; туман войны одним слоем.
- 🔨 «Волшебная тропа» в Книге историй: составление трёх английских заклинаний, перемещение ящика по сетке, сборка и пересечение моста, одно из трёх сохраняемых событий. Без таймера и потери звёзд. Это первый отдельный сценарий; расширение на основные карты и общую систему крафта после проверки с ребёнком.
- ✅ Роща времени: 8 новых слов, собственные оригинальные карточки, фон и Хранитель времени; доступ после первой победы. Динамические утро/день/вечер/ночь и ясная погода/облачность/дождь/ветер на открытых картах, часы сохраняются и движутся в активной игре. Эффекты визуальные, без штрафов и ограничений маршрутов.
- ✅ Отдельная громкость голоса, музыки и эффектов в родительских настройках; голосовые записи и озвучка сохранены. Оригинальный тихий музыкальный фон и звуки касаний включаются отдельно, по умолчанию выключены.
- 🔨 Голосовой ответ в «Волшебной тропе» через сменяемый адаптер: только при отдельном разрешении в родительских настройках, processLocally и статусе установленной модели available; при недоступности и отказе сохраняется ответ кнопкой. Запись/отправка речи приложением отсутствует, реальный микрофон ещё не проверялся.
- ✅ Упаковка Capacitor Android 7.6.11: нативный проект, локальная сборка Vite, оригинальные иконка/заставка, проверенная debug APK 1.0 (versionCode 1), подпись и содержимое проверены. [Инструкция](docs/ANDROID.md). Физическое устройство, перенос сохранений и release-подпись остаются отдельно.
- Подробная сверка и ограничения — `CHAT_IDEAS_AUDIT.md`.

## 2.5D character integration (2026-12-29)
- Seven approved character studies connected to the existing 2.5D switch; original pixel sprites retained. See [review sheet](docs/2.5d/npc-review-v01/contact.png).
- Nearby NPCs turn to Redbok; dialogues use front/idle/listening/happy stills; Forest King uses model in map and battle. Teacher and other characters retain their old sprites until further review.
- 56 Node tests and mobile-sized Chrome scenarios passed. Physical Android and recognition by child still pending.

- Battle art: corrected unscaled placeholder in calm/listen mode; proportional held weapons and compact projectile effects in timed fights. Pixel and 2.5D modes verified; 58 tests passed. APK candidate 1.2.

## Approved 2.5D V02 art (2026-12-29)
- Sunny forest arena V02 used in forest battles only when 2.5D is selected; pixel arena, grid and collisions remain unchanged. See [comparison](docs/2.5d/art-review-v02/woodland/forest-palette-comparison.png).
- Sprout, mushroom and leaf now use approved models on the map, in battles and learning cards; original vocabulary IDs retained. Four props and three effects appear in 2.5D, using proportional render limits; pixel mode preserves original artwork and names.
- 62 tests, Vite build and matched 844x390 Chrome gameplay passed. Runtime 11 WebP assets add about 246 KB; Android 1.3 candidate, physical phone still pending.
- Next: prototype background/decorative depth layers for the map on the original grid; test walkability, occlusion and pinch zoom before replacing any map art.

## Woodland map V03 · 2026-12-29
- В 2.5D лесная карта получила оригинальную растительность, мягкие тропы, тени, слои глубины и мягкий туман. Логическая сетка 32×20 на 48 px, seed, коллизии, позиции, прогресс и пиксельный режим сохранены. Подробнее: [раскладка](docs/2.5d/map-v03/forest-study.png).
- 66/66 Node-тестов, Vite build, отдельный Chrome 844×390: 359 декоративных объектов, переключение без изменения карты/позиции, обе модели боя V02 и пиксельный режим, без ошибок. Физический телефон ещё не проверен.

## P1a · Питомцы · 29.12.2026
- ✅ [Три спутника в четырёх ракурсах](docs/art/pet-review-v02/contact.png) на карте, в лавке, рюкзаке и бою. Пиксельные варианты сохранены. 70/70 тестов и сборка прошли. Проверить на устройстве размер, повороты и кнопку подсказки котёнка.

## P1b · Мирные карты · 29.12.2026
- ✅ Два слоя для [деревни](docs/2.5d/peaceful-v01/village-study.png), [луга](docs/2.5d/peaceful-v01/meadow-study.png) и [огорода](docs/2.5d/peaceful-v01/garden-study.png). Макеты проверены локально. 75/75 тестов и сборка прошли. Проверить на телефоне проход KEY, цветы, урожай и подписи переходов.

## P2 · Почта Учителя Листа · 29.12.2026
- ✅ [Учитель Лист](docs/2.5d/mail-v01/teacher.png) и [три посылки](docs/2.5d/mail-v01/letter-1.png) из деревни и Книги историй. Первая попытка, помощь и повтор с перестановкой. 80/80 тестов и сборка прошли. Проверить на телефоне звук, паузу и первый выбор без подсказки взрослого.

## P2 · Сравнение экипировки · 29.12.2026
- ✅ Подсветка выбора, общие значки эффектов, сравнение оружия для леса и пояснение совпадающих бонусов. 85/85 тестов и сборка прошли. Проверить чтение карточек и касания с ребёнком. [Журнал этапов](REDBOK_RUN_REPORT.md).

## P3 · Карты приключений и выбор локаций · 29.12.2026
- ✅ [Пустыня](public/assets/map-2.5d/desert.webp), [Пещера](public/assets/map-2.5d/cave.webp) и [Зимний край](public/assets/map-2.5d/winter.webp) получили 2.5D-рельеф и декор на процедурной сетке. Пиксельный режим и исходный туман сохранены. [Исходники миниатюр](scripts/biome_models.py), [сборка этюдов](scripts/biome_studies.py), [контактный лист с макетами](docs/2.5d/biomes-v01/contact.png). Три атласа занимают 151 760 байт.
- ✅ В существующем списке мест видны текущая локация, замки и победы. Подсказка считает недостающих разных боссов без раскрытия карты.
- Локально прошли 29/29 профильных проверок и 99/99 всех тестов, Vite build и `git diff --check`. Сверены 96 раскладок, BFS, OPEN, радиусы пещеры 1–4, сохранения после двух шагов с патрулями, переключение стиля и четыре страницы выбора с имитацией Phaser. Атласы в сборке совпали с исходными. Vite предупреждает о размере JS. [Результаты и ограничения](REDBOK_RUN_REPORT.md).
- 🔨 Dot проверит Chrome и релиз. Остались реальные жесты, туман и значки при увеличении, задержка первого показа и FPS на Android, проверка с ребёнком. В P3 браузер и Android не запускались.

## Атмосферный туман 2.5D · 29.12.2026

- ✅ Лес, Пустыня, Зимний край и Пещера используют [общую маску](src/world/atmosphericMist.js) с разным освещением. Неизведанные клетки закрыты, края смягчены внутрь. Правила обзора, факел, память карты и пиксельный режим сохранены.
- ✅ [Этюд до и после](docs/2.5d/mist-v01/study.png) собран из игровых ресурсов вне браузера. [Отчёт и ограничения](REDBOK_RUN_REPORT.md) включают проверку границ тумана при движении. Все 106 тестов и сборка прошли.
- 🔨 Dot проверит мобильный Chrome, подсказки у края обзора, смену стиля, плавность и публикацию.

## P5 · Четыре карты приключений · 29.12.2026
- ✅ Океан, Ферма, Техно-планета и Радуга получили [миниатюры](docs/2.5d/biomes-v02/models.webp) и [свой свет в тумане](docs/2.5d/biomes-v02/contact.webp). Четыре WebP занимают 206 228 байт. Сетка, маршруты и правила видимости прежние.
- ✅ 119/119 тестов и сборка Vite. [Подробности проверки](REDBOK_RUN_REPORT.md). Дальше проверить в Chrome переключение в движении, OPEN и возврат из боя, на телефоне измерить первый кадр.

## P6 · Краб, корова и робот · 29.12.2026
- ✅ [Три модели, четыре ракурса](docs/2.5d/biomes-v02/actors.webp) на карте, в бою и карточках. [Композиции на местности](docs/2.5d/biomes-v02/contact.webp). Сохранены слова, спрайты для пиксельного режима и размеры. 122/122 тестов и сборка прошли. Проверить узнаваемость и повороты на телефоне.

## P7 · Первый показ и возврат на карту · 30.12.2026
- ✅ [Локальный замер CPU](scripts/bench_biomes.mjs) показал сокращение медианы расчёта почвы с 33,33 до 27,34 мс и тумана при повторном входе с 16,54 до 1,81 мс. Ввод не менялся. [Методика и ограничения](REDBOK_RUN_REPORT.md). 123/123 тестов, сборка Vite.
- Дальше измерить первый показ, ввод и загрузку текстур в Chrome и на слабом Android. Локальные этапы P5–P7 оставлены в рабочем дереве без коммитов из-за ограничений записи Git.

## P8 · Семь карт повседневных слов · 30.12.2026

[Атласы и этюды](docs/2.5d/biomes-p8/contact.webp) для food, home, transport, toys, clothes, actions и family. Домашние комнаты сохранены отдельно. При смене биома освобождается предыдущий атлас. Покрыто 15 из 22 боевых карт.

## P9 · Все 22 боевые карты · 30.12.2026

[Последние семь карт](docs/2.5d/biomes-p9/contact.webp) для feelings, body, numbers, weather, bugs, time и shapes. Лес использует woodland, остальные 21 локация получают свой атлас и палитру. Проверяются точный состав, загрузка и резервный пиксельный режим.

## P10 - five original vocabulary models - 2026-12-30
Apple, lamp, plane, wind-up robot and butterfly are mapped to existing vocabulary IDs through optional 2.5D sheets. Four directions; pixel art and learning rules remain unchanged. [Contact sheet](docs/2.5d/actors-p10/contact.webp).

## P11 · Арены 2.5D · 30.12.2026

- [Первые семь](docs/2.5d/arenas-p11/batch-1.webp) · desert, cave, winter, ocean, farm, robots, colors. Лес остаётся на forest-v02. В памяти игры максимум один дополнительный фон арены. При отсутствии текстуры остаётся исходный фон.
- [Ещё семь](docs/2.5d/arenas-p11/batch-2.webp) · food, home, transport, toys, clothes, actions, family.
- [Последние семь](docs/2.5d/arenas-p11/batch-3.webp) · feelings, body, numbers, weather, bugs, time, shapes. Покрыты все 22 биома. Осталась проверка Dot в браузере.

## P12 · Пять слов · 30.12.2026

[Облако, часы, мишка, пара туфель и книга](docs/2.5d/actors-p12/contact.webp). Четыре ракурса и прежние ID. Проверить на устройстве узнаваемость в масштабе карты и карточки.

## P13 · Хранители · 30.12.2026

[Сравнение с оригиналами](docs/2.5d/guardians-p13/contact.webp) и [макеты боя](docs/2.5d/guardians-p13/arenas.webp). Пустыня, пещера, зима, роботы, океан и ферма. Четыре ракурса в режиме моделей. Dot проверит переключение в Chrome, размеры и читаемость на телефоне.

## P14 - eight original directional 2.5D guardians - 2026-12-31

[Contact sheet](docs/2.5d/guardians-p14/contact.webp) for colors, food, home, transport, toys, clothes, actions and family. 173 tests, Vite and eight real browser map/battle scenes passed; original pixel mode and gameplay retained. [Verification](REDBOK_P14_RESULT.md). Physical Android check pending.

## P15 · All 22 guardians have directional art · 2026-12-31

[Seven new guardians](docs/2.5d/guardians-p15/contact.webp) cover feelings, body, numbers, weather, bugs, time and shapes. All 173 tests and the sandboxed Vite build passed. [Source, checks and limitations](REDBOK_P15_RESULT.md). Next steps are independent browser checks and a phone review of map readability and texture memory during the combined release.

## P16 · Load guardian models on demand · 2026-12-31

Boot keeps all pixel originals and requests zero guardian sheets. The model tour held one sheet across each map and battle, with two needed only for overlapping scenes using different guardians. [Request counts, RGBA estimates and verification](REDBOK_P16_RESULT.md) cover 181 passing tests and the native Vite build. Next, verify real browser transitions and measure frame times and memory on Android.

## P17 · Forest and farm vocabulary complete · 2026-12-31

[Nine new four-view figures](docs/2.5d/actors-p17/contact.webp) complete all 13 words across the forest and farm. The sheets add 388,140 encoded bytes and an estimated 6.890625 MiB of base RGBA. All 22 guardians still load on demand. [Render, size review and checks](REDBOK_P17_RESULT.md) cover 183 passing Node tests and a successful native-config Vite build. Independent Chrome checks and a physical Android review of recognition, memory and frame times are pending.

## P18 · Ocean and food vocabulary complete · 2026-12-31

[Ten new four-view figures](docs/2.5d/actors-p18/contact.webp) join the existing crab and apple to cover all twelve words. The new strips add 432,444 encoded bytes and an estimated 7.65625 MiB of base RGBA. Both boot styles queue 45 ordinary character sheets and zero guardian sheets. [Art review and verification](REDBOK_P18_RESULT.md) cover 40 decoded frames, 185 passing Node tests and a successful native-config Vite build. Independent Chrome QA and physical Android checks of recognition, memory and frame times remain pending for the combined release.
