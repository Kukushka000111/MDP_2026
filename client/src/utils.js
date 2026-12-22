export const MODERATION_LABELS = {
  PENDING: "На проверке",
  NEEDS_EDIT: "Нужна доработка",
  APPROVED: "Опубликовано",
  REJECTED: "Отклонено",
  ARCHIVED: "Завершено"
};

export const MODERATION_MESSAGES = {
  APPROVED: "Событие прошло проверку и опубликовано в городской афише.",
  NEEDS_EDIT: "Модератор попросил уточнить описание или адрес. Внесите правки и отправьте повторно.",
  REJECTED: "Заявка отклонена модератором.",
  PENDING: "Заявка находится в очереди на проверку.",
  ARCHIVED: "Мероприятие завершилось и перенесено в архив."
};

export function moderationStatusLabel(status) {
  return MODERATION_LABELS[status] || status;
}

export function isStaffRole(role) {
  return role === "ADMIN" || role === "MODERATOR";
}

export function roleDisplayLabel(role) {
  if (role === "ADMIN") return "Администратор";
  if (role === "MODERATOR") return "Модератор";
  return "Житель города";
}

export function toDatetimeLocalValue(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024;

export function readImageFileAsDataUrl(file) {
  if (!file) return Promise.reject(new Error("Файл не выбран"));
  if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type)) {
    return Promise.reject(new Error("Поддерживаются изображения JPG, PNG и WebP"));
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return Promise.reject(new Error("Размер файла не должен превышать 5 МБ"));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Не удалось прочитать выбранный файл"));
    reader.readAsDataURL(file);
  });
}

export const EMPTY_EVENT_FORM = {
  title: "",
  description: "",
  categoryId: "",
  districtId: "",
  address: "",
  addressPublic: true,
  latitude: "",
  longitude: "",
  imageUrl: "",
  startsAt: "",
  endsAt: "",
  eventType: "COMMUNITY",
  maxParticipants: ""
};

export const REGISTRATION_STATUS_LABELS = {
  PENDING: "На рассмотрении",
  APPROVED: "Подтверждено",
  REJECTED: "Отклонено"
};

export function registrationStatusLabel(status) {
  return REGISTRATION_STATUS_LABELS[status] || status;
}

export function registrationStatusClass(status) {
  switch (status) {
    case "APPROVED":
      return "rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300";
    case "REJECTED":
      return "rounded-md border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/80 dark:bg-rose-950/50 dark:text-rose-300";
    case "PENDING":
      return "rounded-md border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-300";
    default:
      return "rounded-md border border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
  }
}

export function moderationBadgePastel(status) {
  switch (status) {
    case "APPROVED":
      return "rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300";
    case "NEEDS_EDIT":
      return "rounded-md border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-300";
    case "REJECTED":
      return "rounded-md border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/80 dark:bg-rose-950/50 dark:text-rose-300";
    case "ARCHIVED":
      return "rounded-md border border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
    default:
      return "rounded-md border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-300";
  }
}

export function attendButtonLabel(status, spots) {
  if (status === "APPROVED") return "Отменить запись";
  if (status === "PENDING") return "Отозвать заявку";
  if (spots.isFull) return "Мест нет";
  return "Записаться";
}

export function isAddressPublic(event) {
  if (event?.address_public === false || event?.address_public === "f") return false;
  return true;
}

export function canViewOrganizerContacts({ event, registrationStatus, isOrganizer, isAdmin }) {
  if (isOrganizer || isAdmin) return true;
  if (isAddressPublic(event)) return true;
  return registrationStatus === "APPROVED";
}

export function canViewEventLocation({ event, registrationStatus, isOrganizer, isAdmin }) {
  if (!event) return false;
  if (isOrganizer || isAdmin) return true;
  if (isAddressPublic(event)) return true;
  return registrationStatus === "APPROVED";
}

export function eventLocationLabel(event, canView) {
  if (canView) return event?.address || "Адрес не указан";
  return "Точный адрес виден подтверждённым участникам";
}

export function isEventOrganizer(event, userId) {
  if (!event || !userId) return false;
  return event.created_by === userId;
}

export function spotsBadgeText(event) {
  const spots = eventSpotsInfo(event);
  if (!spots.hasLimit) return null;
  if (spots.isFull) return "Мест нет";
  const n = spots.remaining;
  const mod10 = n % 10;
  const mod100 = n % 100;
  let word = "мест";
  if (mod10 === 1 && mod100 !== 11) word = "место";
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) word = "места";
  return `Свободно ${n} ${word}`;
}

export function platformTenureLabel(memberSince) {
  if (!memberSince) return "Новый участник";
  const start = new Date(memberSince);
  const now = new Date();
  const months =
    (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (months < 1) return "В сервисе меньше месяца";
  if (months < 12) return `В сервисе ${months} мес.`;
  const years = Math.floor(months / 12);
  return `В сервисе ${years} ${years === 1 ? "год" : years < 5 ? "года" : "лет"}`;
}

export function organizerEventsLabel(count) {
  const n = Number(count) || 0;
  const mod10 = n % 10;
  const mod100 = n % 100;
  let word = "событий";
  if (mod10 === 1 && mod100 !== 11) word = "событие";
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) word = "события";
  return `Провёл ${n} ${word}`;
}

export function reviewsCountLabel(count) {
  const n = Number(count) || 0;
  const mod10 = n % 10;
  const mod100 = n % 100;
  let word = "оценок";
  if (mod10 === 1 && mod100 !== 11) word = "оценка";
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) word = "оценки";
  return `${n} ${word}`;
}

export function eventSpotsInfo(event) {
  const registered = Number(event.registrations_count) || 0;
  const max = event.max_participants != null ? Number(event.max_participants) : null;

  if (max == null) {
    return {
      hasLimit: false,
      registered,
      remaining: null,
      isFull: false,
      label: registered > 0 ? `Записались: ${registered}` : "Вход свободный"
    };
  }

  const remaining = Math.max(0, max - registered);
  return {
    hasLimit: true,
    registered,
    max,
    remaining,
    isFull: remaining <= 0,
    label: remaining > 0 ? `Свободно ${remaining} из ${max} мест` : "Все места заняты"
  };
}

export function isPreciseAddress(address) {
  const normalized = address.trim();
  const hasComma = normalized.includes(",");
  const hasHouseNumber = /\d/.test(normalized);
  return hasComma && hasHouseNumber;
}

export function fieldErrorClass(hasError) {
  return hasError
    ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
    : "border-zinc-300 dark:border-zinc-700";
}

export function validateEventForm(form, { isEditing = false } = {}) {
  const errors = {};

  if (!form.title?.trim() || form.title.trim().length < 3) {
    errors.title = "Укажите название мероприятия (не короче 3 символов)";
  }
  if (!form.categoryId) errors.categoryId = "Выберите тематическую категорию";
  if (!form.startsAt) errors.startsAt = "Укажите дату и время начала";
  if (!form.endsAt) errors.endsAt = "Укажите дату и время окончания";

  if (form.address?.trim()) {
    if (!isPreciseAddress(form.address)) {
      errors.address = "Укажите полный адрес: улица и дом (например: Кострома, проспект Мира, 5)";
    }
  } else {
    errors.address = "Укажите адрес проведения";
  }

  if (form.startsAt && !isEditing && new Date(form.startsAt).getTime() < Date.now() - 5 * 60 * 1000) {
    errors.startsAt = "Дата начала не может быть в прошлом";
  }

  if (form.startsAt && form.endsAt && new Date(form.startsAt) >= new Date(form.endsAt)) {
    errors.endsAt = "Время окончания должно быть позже начала";
  }

  if (form.maxParticipants !== "" && form.maxParticipants != null) {
    const limit = Number(form.maxParticipants);
    if (!Number.isInteger(limit) || limit < 1) {
      errors.maxParticipants = "Укажите целое число участников от 1";
    }
  }

  const hasMarker =
    form.latitude !== ""
    && form.longitude !== ""
    && Number.isFinite(Number(form.latitude))
    && Number.isFinite(Number(form.longitude));
  if (!hasMarker) {
    errors.mapMarker = "Поставьте отметку места проведения на карте";
  }

  return errors;
}

function normalizeHttpsUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch (_error) {
    return null;
  }
}

function normalizeTelegram(value) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return normalizeHttpsUrl(trimmed);
  const handle = trimmed.replace(/^@/, "").replace(/^t\.me\//i, "");
  if (!/^[A-Za-z0-9_]{3,64}$/.test(handle)) return null;
  return `https://t.me/${handle}`;
}

function normalizeVk(value) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return normalizeHttpsUrl(trimmed);
  const path = trimmed.replace(/^vk\.com\//i, "").replace(/^@/, "");
  if (!/^[A-Za-z0-9_.-]{2,64}$/.test(path)) return null;
  return `https://vk.com/${path}`;
}

function normalizePhone(value) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  const formatted = digits.length === 11 && digits.startsWith("8") ? `7${digits.slice(1)}` : digits;
  return `tel:+${formatted.startsWith("7") ? formatted : `7${formatted}`}`;
}

export function buildContactLinks(event) {
  if (!event) return [];
  const links = [];
  if (event.organizer_phone) {
    const href = normalizePhone(event.organizer_phone);
    if (href) links.push({ label: event.organizer_phone, href, kind: "phone", title: "Телефон" });
  }
  if (event.organizer_telegram) {
    const href = normalizeTelegram(event.organizer_telegram);
    if (href) {
      const display = event.organizer_telegram.startsWith("@")
        ? event.organizer_telegram
        : `Telegram: ${event.organizer_telegram}`;
      links.push({ label: display, href, kind: "telegram", title: "Telegram" });
    }
  }
  if (event.organizer_vk) {
    const href = normalizeVk(event.organizer_vk);
    if (href) links.push({ label: "ВКонтакте", href, kind: "vk", title: "Страница ВКонтакте" });
  }
  if (links.length === 0 && event.organizer_contact) {
    links.push({ label: event.organizer_contact, href: null, kind: "text", title: "Контакт" });
  }
  return links;
}

export function getQuickDateRange(preset) {
  const now = new Date();
  const toYmd = (date) => {
    const pad = (v) => String(v).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  };

  if (preset === "today") {
    const today = toYmd(now);
    return { dateFrom: today, dateTo: today };
  }

  if (preset === "weekend") {
    const day = now.getDay();
    const diffToSat = day === 0 ? 0 : 6 - day;
    const sat = new Date(now);
    sat.setDate(now.getDate() + diffToSat);
    const sun = new Date(sat);
    if (day !== 0) {
      sun.setDate(sat.getDate() + 1);
    }
    return { dateFrom: toYmd(sat), dateTo: toYmd(sun) };
  }

  return { dateFrom: "", dateTo: "" };
}
