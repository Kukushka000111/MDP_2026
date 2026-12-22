CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('USER', 'MODERATOR', 'ADMIN');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'event_type') THEN
    CREATE TYPE event_type AS ENUM ('OFFICIAL', 'COMMUNITY');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'moderation_status') THEN
    CREATE TYPE moderation_status AS ENUM ('PENDING', 'NEEDS_EDIT', 'APPROVED', 'REJECTED', 'ARCHIVED');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_gender') THEN
    CREATE TYPE user_gender AS ENUM ('MALE', 'FEMALE');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'registration_status') THEN
    CREATE TYPE registration_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
  END IF;
END
$$;

ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'MODERATOR';
ALTER TYPE moderation_status ADD VALUE IF NOT EXISTS 'ARCHIVED';

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  login TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  display_name TEXT NOT NULL,
  phone TEXT,
  is_phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  phone_verification_code TEXT,
  phone_verification_expires_at TIMESTAMPTZ,
  avatar_url TEXT,
  vk_url TEXT,
  telegram TEXT,
  bio TEXT,
  gender user_gender,
  is_adult BOOLEAN NOT NULL DEFAULT TRUE,
  rules_accepted BOOLEAN NOT NULL DEFAULT TRUE,
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  blocked_reason TEXT NOT NULL DEFAULT '',
  role user_role NOT NULL DEFAULT 'USER',
  theme TEXT NOT NULL DEFAULT 'light',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  slug TEXT,
  icon_url TEXT NOT NULL DEFAULT '',
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS districts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  district_id UUID REFERENCES districts(id) ON DELETE SET NULL,
  address TEXT NOT NULL,
  address_public BOOLEAN NOT NULL DEFAULT TRUE,
  image_url TEXT,
  latitude NUMERIC(9, 6),
  longitude NUMERIC(9, 6),
  organizer_name TEXT NOT NULL,
  organizer_contact TEXT,
  organizer_phone TEXT,
  organizer_telegram TEXT,
  organizer_vk TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  max_participants INTEGER,
  event_type event_type NOT NULL,
  moderation_status moderation_status NOT NULL DEFAULT 'PENDING',
  rejection_reason TEXT NOT NULL DEFAULT '',
  moderation_comment TEXT,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  moderated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  moderated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT event_time_check CHECK (ends_at >= starts_at),
  CONSTRAINT event_coords_check CHECK (
    (latitude IS NULL AND longitude IS NULL)
    OR (latitude IS NOT NULL AND longitude IS NOT NULL)
  )
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS login TEXT,
  ADD COLUMN IF NOT EXISTS first_name TEXT,
  ADD COLUMN IF NOT EXISTS last_name TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS is_phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS phone_verification_code TEXT,
  ADD COLUMN IF NOT EXISTS phone_verification_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS vk_url TEXT,
  ADD COLUMN IF NOT EXISTS telegram TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS gender user_gender,
  ADD COLUMN IF NOT EXISTS is_adult BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS rules_accepted BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS blocked_reason TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS theme TEXT NOT NULL DEFAULT 'light';

UPDATE users
SET login = COALESCE(login, split_part(email, '@', 1) || '_' || substr(id::text, 1, 4))
WHERE login IS NULL;

UPDATE users
SET first_name = COALESCE(NULLIF(first_name, ''), split_part(display_name, ' ', 1)),
    last_name = COALESCE(NULLIF(NULLIF(last_name, '—'), ''), split_part(display_name, ' ', 2))
WHERE first_name IS NULL OR first_name = '' OR last_name IS NULL OR last_name = '' OR last_name = '—';

UPDATE users
SET is_phone_verified = TRUE
WHERE is_phone_verified = FALSE
  AND (COALESCE(TRIM(phone), '') <> '' OR role::text IN ('ADMIN', 'MODERATOR'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_login ON users (login);

ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS icon_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_slug
  ON categories (slug)
  WHERE slug IS NOT NULL AND slug <> '';

ALTER TABLE events
  ADD COLUMN IF NOT EXISTS district_id UUID REFERENCES districts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS address_public BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS organizer_phone TEXT,
  ADD COLUMN IF NOT EXISTS organizer_telegram TEXT,
  ADD COLUMN IF NOT EXISTS organizer_vk TEXT,
  ADD COLUMN IF NOT EXISTS max_participants INTEGER,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT NOT NULL DEFAULT '';

ALTER TABLE events ALTER COLUMN address_public SET DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS moderation_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  moderator_id UUID REFERENCES users(id) ON DELETE SET NULL,
  decision moderation_status NOT NULL,
  rejection_reason TEXT NOT NULL DEFAULT '',
  moderator_comment TEXT NOT NULL DEFAULT '',
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, event_id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, event_id)
);

CREATE TABLE IF NOT EXISTS event_registrations (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  message TEXT NOT NULL DEFAULT '',
  status registration_status NOT NULL DEFAULT 'PENDING',
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, event_id)
);

ALTER TABLE event_registrations
  ADD COLUMN IF NOT EXISTS message TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS status registration_status DEFAULT 'APPROVED',
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

UPDATE event_registrations SET status = 'APPROVED' WHERE status IS NULL;

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, event_id)
);

CREATE INDEX IF NOT EXISTS idx_events_public_filters
  ON events (moderation_status, ends_at, starts_at, category_id, district_id);

CREATE INDEX IF NOT EXISTS idx_events_creator_rate
  ON events (created_by, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_moderation_records_event
  ON moderation_records (event_id, reviewed_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user
  ON notifications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_unread
  ON notifications (user_id) WHERE read_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_events_title_search
  ON events USING GIN (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(description, '')));

CREATE INDEX IF NOT EXISTS idx_reviews_event
  ON reviews (event_id);

CREATE INDEX IF NOT EXISTS idx_event_registrations_event
  ON event_registrations (event_id);

UPDATE categories SET name = 'Театр и кино', slug = 'theater-cinema'
WHERE name IN ('Кино & Театр', 'Кино')
  AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Театр и кино');

UPDATE categories SET name = 'Концерты', slug = 'concerts'
WHERE name = 'Концерты & Вечеринки'
  AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Концерты');

UPDATE categories SET name = 'Лекции', slug = 'lectures'
WHERE name = 'Лекции & Воркшопы'
  AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Лекции');

UPDATE categories SET name = 'Спорт', slug = 'sport'
WHERE name = 'Спорт & Активный отдых'
  AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Спорт');

UPDATE categories SET name = 'Выставки', slug = 'exhibitions'
WHERE name = 'Выставки & Арт'
  AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Выставки');

UPDATE categories SET name = 'Мастер-классы', slug = 'workshops'
WHERE name = 'Квизы & Настолки'
  AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Мастер-классы');

UPDATE categories SET name = 'Городские встречи', slug = 'community-meetups'
WHERE name = 'Ламповые тусовки'
  AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Городские встречи');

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
