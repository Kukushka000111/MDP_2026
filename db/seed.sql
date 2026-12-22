INSERT INTO categories (name, slug)
VALUES
  ('Выставки', 'exhibitions'),
  ('Концерты', 'concerts'),
  ('Театр и кино', 'theater-cinema'),
  ('Мастер-классы', 'workshops'),
  ('Лекции', 'lectures'),
  ('Спорт', 'sport'),
  ('Городские встречи', 'community-meetups')
ON CONFLICT (name) DO UPDATE SET slug = COALESCE(categories.slug, EXCLUDED.slug);

INSERT INTO districts (name, slug)
VALUES
  ('Центральный', 'central'),
  ('Фабричный', 'fabrichny'),
  ('Заволжский', 'zavolzhsky'),
  ('Давыдовский', 'davydovsky'),
  ('Черноречье', 'chernorechye')
ON CONFLICT (name) DO NOTHING;

DELETE FROM events WHERE title IN ('Скучно', 'Спортзал2');

INSERT INTO users (
  email, login, password_hash, first_name, last_name, display_name,
  phone, is_phone_verified, vk_url, telegram, bio, role
)
VALUES
  (
    'afisha@kostroma-parks.ru',
    'afisha_kostroma',
    crypt('Kostroma2026!', gen_salt('bf', 10)),
    'Дирекция',
    'парков Костромы',
    'Дирекция парков Костромы',
    '+74942314500',
    TRUE,
    'vk.com/parks44',
    '@kostroma_parks',
    'Городские парки, открытые площадки и культурные программы Костромы.',
    'ADMIN'
  ),
  (
    'sokolova@kostroma-afisha.ru',
    'moderator_44',
    crypt('Kostroma2026!', gen_salt('bf', 10)),
    'Марина',
    'Соколова',
    'Марина Соколова',
    '+79109541230',
    TRUE,
    '',
    '@m_sokolova44',
    'Модератор городской афиши Костромы.',
    'MODERATOR'
  ),
  (
    'n.volkov@yandex.ru',
    'nikita_volkov',
    crypt('Kostroma2026!', gen_salt('bf', 10)),
    'Никита',
    'Волков',
    'Никита Волков',
    '+79159184420',
    TRUE,
    'vk.com/volkov_kostroma',
    '@volkov_run44',
    'Провожу субботние пробежки в Берендеевке и открытые встречи любителей бега.',
    'USER'
  ),
  (
    'e.morozova@mail.ru',
    'elena_morozova',
    crypt('Kostroma2026!', gen_salt('bf', 10)),
    'Елена',
    'Морозова',
    'Елена Морозова',
    '+79206458812',
    TRUE,
    'vk.com/morozova_clay',
    '@morozova_ceramics',
    'Керамист и экскурсовод, веду мастер-классы по лепке и прогулки по старой Костроме.',
    'USER'
  )
ON CONFLICT (login) DO NOTHING;

INSERT INTO events (
  title, description, category_id, district_id, address, address_public,
  latitude, longitude, organizer_name, organizer_contact, organizer_phone,
  organizer_telegram, organizer_vk, starts_at, ends_at, max_participants,
  event_type, moderation_status, created_by
)
SELECT
  'Вечер камерной музыки в Романовском музее',
  'Концерт струнного квартета Костромской филармонии в парадном зале Романовского музея. В программе произведения Чайковского, Рахманинова и Бородина. Вход свободный по предварительной записи.',
  (SELECT id FROM categories WHERE slug = 'concerts' LIMIT 1),
  (SELECT id FROM districts WHERE slug = 'central' LIMIT 1),
  'Кострома, проспект Мира, 5',
  TRUE,
  57.769400,
  40.930800,
  'Дирекция парков Костромы',
  '+74942314500 · @kostroma_parks · vk.com/parks44',
  '+74942314500',
  '@kostroma_parks',
  'vk.com/parks44',
  date_trunc('hour', NOW() + interval '2 days') + interval '18 hours' - date_trunc('hour', NOW() + interval '2 days') + date_trunc('day', NOW() + interval '2 days'),
  date_trunc('day', NOW() + interval '2 days') + interval '20 hours',
  60,
  'OFFICIAL',
  'APPROVED',
  (SELECT id FROM users WHERE login = 'afisha_kostroma' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM events WHERE title = 'Вечер камерной музыки в Романовском музее'
);

INSERT INTO events (
  title, description, category_id, district_id, address, address_public,
  latitude, longitude, organizer_name, organizer_contact, organizer_phone,
  organizer_telegram, organizer_vk, starts_at, ends_at, max_participants,
  event_type, moderation_status, created_by
)
SELECT
  'Выставка деревянного зодчества Костромского края',
  'Экспозиция архивных чертежей, наличников и макетов северных изб из уездов Костромской губернии. В 14:00 начнётся обзорная экскурсия с хранителем коллекции.',
  (SELECT id FROM categories WHERE slug = 'exhibitions' LIMIT 1),
  (SELECT id FROM districts WHERE slug = 'zavolzhsky' LIMIT 1),
  'Кострома, улица Просвещения, 1Б',
  TRUE,
  57.777400,
  40.892600,
  'Дирекция парков Костромы',
  '+74942314500 · @kostroma_parks · vk.com/parks44',
  '+74942314500',
  '@kostroma_parks',
  'vk.com/parks44',
  date_trunc('day', NOW() + interval '3 days') + interval '11 hours',
  date_trunc('day', NOW() + interval '3 days') + interval '18 hours',
  NULL,
  'OFFICIAL',
  'APPROVED',
  (SELECT id FROM users WHERE login = 'afisha_kostroma' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM events WHERE title = 'Выставка деревянного зодчества Костромского края'
);

INSERT INTO events (
  title, description, category_id, district_id, address, address_public,
  latitude, longitude, organizer_name, organizer_contact, organizer_phone,
  organizer_telegram, organizer_vk, starts_at, ends_at, max_participants,
  event_type, moderation_status, created_by
)
SELECT
  'Субботний забег 5 км по парку Берендеевка',
  'Дружеский старт в спокойном темпе по лесным дорожкам Берендеевки. Собираемся у центрального входа со стороны улицы Ленина за 15 минут до начала для общей разминки. Темп подбираем под группу, после финиша пьём горячий чай.',
  (SELECT id FROM categories WHERE slug = 'sport' LIMIT 1),
  (SELECT id FROM districts WHERE slug = 'fabrichny' LIMIT 1),
  'Кострома, улица Ленина, 150',
  TRUE,
  57.795600,
  40.946300,
  'Никита Волков',
  '+79159184420 · @volkov_run44 · vk.com/volkov_kostroma',
  '+79159184420',
  '@volkov_run44',
  'vk.com/volkov_kostroma',
  date_trunc('day', NOW() + interval '4 days') + interval '9 hours',
  date_trunc('day', NOW() + interval '4 days') + interval '10 hours 30 minutes',
  30,
  'COMMUNITY',
  'APPROVED',
  (SELECT id FROM users WHERE login = 'nikita_volkov' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM events WHERE title = 'Субботний забег 5 км по парку Берендеевка'
);

INSERT INTO events (
  title, description, category_id, district_id, address, address_public,
  latitude, longitude, organizer_name, organizer_contact, organizer_phone,
  organizer_telegram, organizer_vk, starts_at, ends_at, max_participants,
  event_type, moderation_status, created_by
)
SELECT
  'Показ документального кино о Волге и обсуждение с авторами',
  'Смотрим документальный фильм о малых волжских пристанях и речном судоходстве, снятый осенью в Костромской области. После сеанса оператор и режиссёр ответят на вопросы зрителей.',
  (SELECT id FROM categories WHERE slug = 'theater-cinema' LIMIT 1),
  (SELECT id FROM districts WHERE slug = 'central' LIMIT 1),
  'Кострома, улица Советская, 23',
  TRUE,
  57.765200,
  40.936900,
  'Дирекция парков Костромы',
  '+74942314500 · @kostroma_parks · vk.com/parks44',
  '+74942314500',
  '@kostroma_parks',
  'vk.com/parks44',
  date_trunc('day', NOW() + interval '5 days') + interval '18 hours 30 minutes',
  date_trunc('day', NOW() + interval '5 days') + interval '21 hours',
  45,
  'OFFICIAL',
  'APPROVED',
  (SELECT id FROM users WHERE login = 'afisha_kostroma' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM events WHERE title = 'Показ документального кино о Волге и обсуждение с авторами'
);

INSERT INTO events (
  title, description, category_id, district_id, address, address_public,
  latitude, longitude, organizer_name, organizer_contact, organizer_phone,
  organizer_telegram, organizer_vk, starts_at, ends_at, max_participants,
  event_type, moderation_status, created_by
)
SELECT
  'Открытый мастер-класс по ручной лепке из глины',
  'Знакомство с техниками жгутовой и пластовой лепки для начинающих. Глину, стеки и фартуки выдаём на месте, готовые кружки останутся в мастерской на утильный обжиг.',
  (SELECT id FROM categories WHERE slug = 'workshops' LIMIT 1),
  (SELECT id FROM districts WHERE slug = 'central' LIMIT 1),
  'Кострома, улица Чайковского, 9',
  TRUE,
  57.762900,
  40.932400,
  'Елена Морозова',
  '+79206458812 · @morozova_ceramics · vk.com/morozova_clay',
  '+79206458812',
  '@morozova_ceramics',
  'vk.com/morozova_clay',
  date_trunc('day', NOW() + interval '6 days') + interval '15 hours',
  date_trunc('day', NOW() + interval '6 days') + interval '17 hours',
  12,
  'COMMUNITY',
  'APPROVED',
  (SELECT id FROM users WHERE login = 'elena_morozova' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM events WHERE title = 'Открытый мастер-класс по ручной лепке из глины'
);

INSERT INTO events (
  title, description, category_id, district_id, address, address_public,
  latitude, longitude, organizer_name, organizer_contact, organizer_phone,
  organizer_telegram, organizer_vk, starts_at, ends_at, max_participants,
  event_type, moderation_status, created_by
)
SELECT
  'Встреча клуба настольных игр в библиотеке № 6',
  'Собираемся поиграть в стратегические и кооперативные настольные игры. Приносите свои коробки или присоединяйтесь к столам, правила объясняем перед каждой партией.',
  (SELECT id FROM categories WHERE slug = 'community-meetups' LIMIT 1),
  (SELECT id FROM districts WHERE slug = 'davydovsky' LIMIT 1),
  'Кострома, микрорайон Давыдовский-2, 29',
  TRUE,
  57.743800,
  40.992100,
  'Никита Волков',
  '+79159184420 · @volkov_run44 · vk.com/volkov_kostroma',
  '+79159184420',
  '@volkov_run44',
  'vk.com/volkov_kostroma',
  date_trunc('day', NOW() + interval '7 days') + interval '17 hours',
  date_trunc('day', NOW() + interval '7 days') + interval '20 hours',
  16,
  'COMMUNITY',
  'APPROVED',
  (SELECT id FROM users WHERE login = 'nikita_volkov' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM events WHERE title = 'Встреча клуба настольных игр в библиотеке № 6'
);

INSERT INTO events (
  title, description, category_id, district_id, address, address_public,
  latitude, longitude, organizer_name, organizer_contact, organizer_phone,
  organizer_telegram, organizer_vk, starts_at, ends_at, max_participants,
  event_type, moderation_status, created_by
)
SELECT
  'Лекция об истории костромских торговых рядов',
  'Разберём, как строился ансамбль Красных и Больших Мучных рядов в конце XVIII века, зачем купцам были нужны внутренние дворики и какие лавки сохранили историческую планировку.',
  (SELECT id FROM categories WHERE slug = 'lectures' LIMIT 1),
  (SELECT id FROM districts WHERE slug = 'central' LIMIT 1),
  'Кострома, площадь Советская, 2',
  TRUE,
  57.767100,
  40.926400,
  'Елена Морозова',
  '+79206458812 · @morozova_ceramics · vk.com/morozova_clay',
  '+79206458812',
  '@morozova_ceramics',
  'vk.com/morozova_clay',
  date_trunc('day', NOW() + interval '8 days') + interval '18 hours 30 minutes',
  date_trunc('day', NOW() + interval '8 days') + interval '20 hours',
  25,
  'COMMUNITY',
  'PENDING',
  (SELECT id FROM users WHERE login = 'elena_morozova' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM events WHERE title = 'Лекция об истории костромских торговых рядов'
);

INSERT INTO events (
  title, description, category_id, district_id, address, address_public,
  latitude, longitude, organizer_name, organizer_contact, organizer_phone,
  organizer_telegram, organizer_vk, starts_at, ends_at, max_participants,
  event_type, moderation_status, created_by
)
SELECT
  'Пешеходная прогулка по купеческой улице Симановского',
  'Маршрут от Богоявленского монастыря до Сусанинской площади с рассказом о доходных домах, старых вывесках и городских усадьбах XIX века.',
  (SELECT id FROM categories WHERE slug = 'lectures' LIMIT 1),
  (SELECT id FROM districts WHERE slug = 'central' LIMIT 1),
  'Кострома, улица Симановского, 11',
  TRUE,
  57.770600,
  40.922800,
  'Елена Морозова',
  '+79206458812 · @morozova_ceramics · vk.com/morozova_clay',
  '+79206458812',
  '@morozova_ceramics',
  'vk.com/morozova_clay',
  date_trunc('day', NOW() - interval '4 days') + interval '14 hours',
  date_trunc('day', NOW() - interval '4 days') + interval '16 hours',
  20,
  'COMMUNITY',
  'ARCHIVED',
  (SELECT id FROM users WHERE login = 'elena_morozova' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM events WHERE title = 'Пешеходная прогулка по купеческой улице Симановского'
);

INSERT INTO events (
  title, description, category_id, district_id, address, address_public,
  latitude, longitude, organizer_name, organizer_contact, organizer_phone,
  organizer_telegram, organizer_vk, starts_at, ends_at, max_participants,
  event_type, moderation_status, created_by
)
SELECT
  'Открытая тренировка по волейболу на набережной',
  'Товарищеские игры на открытой площадке у Волги. Разделились на три команды по уровню подготовки и сыграли круговой турнир.',
  (SELECT id FROM categories WHERE slug = 'sport' LIMIT 1),
  (SELECT id FROM districts WHERE slug = 'chernorechye' LIMIT 1),
  'Кострома, улица Нижняя Дебря, 58',
  TRUE,
  57.756800,
  40.953500,
  'Никита Волков',
  '+79159184420 · @volkov_run44 · vk.com/volkov_kostroma',
  '+79159184420',
  '@volkov_run44',
  'vk.com/volkov_kostroma',
  date_trunc('day', NOW() - interval '6 days') + interval '17 hours',
  date_trunc('day', NOW() - interval '6 days') + interval '19 hours',
  18,
  'COMMUNITY',
  'ARCHIVED',
  (SELECT id FROM users WHERE login = 'nikita_volkov' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM events WHERE title = 'Открытая тренировка по волейболу на набережной'
);

UPDATE events SET image_url = '/events/chamber-music.jpg' WHERE title = 'Вечер камерной музыки в Романовском музее';
UPDATE events SET image_url = '/events/wooden-architecture.jpg' WHERE title = 'Выставка деревянного зодчества Костромского края';
UPDATE events SET image_url = '/events/park-run.jpg' WHERE title = 'Субботний забег 5 км по парку Берендеевка';
UPDATE events SET image_url = '/events/volga-cinema.jpg' WHERE title = 'Показ документального кино о Волге и обсуждение с авторами';
UPDATE events SET image_url = '/events/clay-workshop.jpg' WHERE title = 'Открытый мастер-класс по ручной лепке из глины';
UPDATE events SET image_url = '/events/board-games.jpg' WHERE title = 'Встреча клуба настольных игр в библиотеке № 6';
UPDATE events SET image_url = '/events/trading-rows.jpg' WHERE title = 'Лекция об истории костромских торговых рядов';
UPDATE events SET image_url = '/events/simanovskogo-walk.jpg' WHERE title = 'Пешеходная прогулка по купеческой улице Симановского';
UPDATE events SET image_url = '/events/volleyball-river.jpg' WHERE title = 'Открытая тренировка по волейболу на набережной';

INSERT INTO reviews (user_id, event_id, rating, body)
SELECT
  (SELECT id FROM users WHERE login = 'nikita_volkov' LIMIT 1),
  (SELECT id FROM events WHERE title = 'Пешеходная прогулка по купеческой улице Симановского' LIMIT 1),
  5,
  'Отличный маршрут и много живых деталей про дворы, мимо которых каждый день ходишь не глядя. Два часа пролетели незаметно.'
WHERE EXISTS (SELECT 1 FROM users WHERE login = 'nikita_volkov')
  AND EXISTS (SELECT 1 FROM events WHERE title = 'Пешеходная прогулка по купеческой улице Симановского')
ON CONFLICT (user_id, event_id) DO NOTHING;

INSERT INTO reviews (user_id, event_id, rating, body)
SELECT
  (SELECT id FROM users WHERE login = 'moderator_44' LIMIT 1),
  (SELECT id FROM events WHERE title = 'Пешеходная прогулка по купеческой улице Симановского' LIMIT 1),
  4,
  'Очень содержательный рассказ и удачный темп прогулки. В ветреную погоду лучше одеваться теплее, у площади продувает.'
WHERE EXISTS (SELECT 1 FROM users WHERE login = 'moderator_44')
  AND EXISTS (SELECT 1 FROM events WHERE title = 'Пешеходная прогулка по купеческой улице Симановского')
ON CONFLICT (user_id, event_id) DO NOTHING;

INSERT INTO reviews (user_id, event_id, rating, body)
SELECT
  (SELECT id FROM users WHERE login = 'elena_morozova' LIMIT 1),
  (SELECT id FROM events WHERE title = 'Открытая тренировка по волейболу на набережной' LIMIT 1),
  5,
  'Собралась ровная компания, без суеты поделились на составы и поиграли до темноты. Спасибо за сетку и мячи.'
WHERE EXISTS (SELECT 1 FROM users WHERE login = 'elena_morozova')
  AND EXISTS (SELECT 1 FROM events WHERE title = 'Открытая тренировка по волейболу на набережной')
ON CONFLICT (user_id, event_id) DO NOTHING;
