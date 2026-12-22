const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const {
  validatePersonName,
  normalizePhoneNumber,
  validatePhone,
  validatePassword,
  validateLogin
} = require("../src/utils/user-validation");
const HttpError = require("../src/utils/http-error");
const {
  REJECTION_REASONS,
  createEventSchema,
  listEventsSchema,
  moderateEventSchema
} = require("../src/schemas/events");
const {
  registerSchema,
  verifyPhoneSchema
} = require("../src/schemas/auth");

describe("Валидация пользовательских данных (user-validation)", () => {
  it("принимает корректные русские и двойные имена через дефис", () => {
    assert.equal(validatePersonName("Никита Волков", "Имя и фамилия"), null);
    assert.equal(validatePersonName("Анна-Мария Соколова", "Имя и фамилия"), null);
  });

  it("отклоняет некорректные имена (цифры, короткие слова, двойной дефис, > 4 слов)", () => {
    assert.match(validatePersonName("А", "Имя"), /от 2 до 60/);
    assert.match(validatePersonName("Иван 123", "Имя"), /буквы и дефис/);
    assert.match(validatePersonName("А Б", "Имя"), /не короче 2/);
    assert.match(validatePersonName("Анна--Мария", "Имя"), /двойной дефис/);
    assert.match(
      validatePersonName("Один Два Три Четыре Пять", "Имя"),
      /укажите имя и фамилию/
    );
  });

  it("нормализует российские номера телефонов к формату +7...", () => {
    assert.equal(normalizePhoneNumber("8 (910) 954-12-30"), "+79109541230");
    assert.equal(normalizePhoneNumber("9109541230"), "+79109541230");
    assert.equal(normalizePhoneNumber("+7 915 918-44-20"), "+79159184420");
    assert.equal(normalizePhoneNumber("   "), "");
  });

  it("валидирует длину номера телефона", () => {
    assert.equal(validatePhone("89109541230"), null);
    assert.match(validatePhone("12345"), /корректный номер/);
    assert.match(validatePhone("1234567890123456"), /корректный номер/);
  });

  it("проверяет требования к паролю (длина, буквы, цифры)", () => {
    assert.equal(validatePassword("Kostroma2026!"), null);
    assert.match(validatePassword("Ab1"), /не менее 8/);
    assert.match(validatePassword("12345678"), /буквы/);
    assert.match(validatePassword("KostromaOnly"), /цифру/);
  });

  it("валидирует логин пользователя", () => {
    assert.equal(validateLogin("nikita_volkov"), null);
    assert.equal(validateLogin("moderator.44-ok"), null);
    assert.match(validateLogin("ab"), /от 3 до 40/);
    assert.match(validateLogin("логин!"), /латиницу/);
  });
});

describe("Бизнес-правила событий и модерации (schemas/events)", () => {
  const validCategoryId = "11111111-1111-4111-8111-111111111111";
  const validEventId = "22222222-2222-4222-8222-222222222222";

  const baseEvent = {
    title: "Вечер камерной музыки",
    description: "Концерт струнного квартета",
    categoryId: validCategoryId,
    address: "Кострома, проспект Мира, 5",
    latitude: 57.7679,
    longitude: 40.9269,
    startsAt: "2026-12-25T18:00:00.000Z",
    endsAt: "2026-12-25T20:00:00.000Z",
    eventType: "OFFICIAL"
  };

  it("принимает корректное событие с полным адресом и координатами", () => {
    const result = createEventSchema.safeParse({ body: baseEvent });
    assert.equal(result.success, true);
  });

  it("запрещает окончание события раньше или одновременно с началом", () => {
    const result = createEventSchema.safeParse({
      body: {
        ...baseEvent,
        startsAt: "2026-12-25T20:00:00.000Z",
        endsAt: "2026-12-25T18:00:00.000Z"
      }
    });
    assert.equal(result.success, false);
    assert.ok(result.error.issues.some((i) => i.message.includes("позже начала")));
  });

  it("требует полный адрес с улицей и номером дома", () => {
    const result = createEventSchema.safeParse({
      body: { ...baseEvent, address: "Кострома" }
    });
    assert.equal(result.success, false);
    assert.ok(result.error.issues.some((i) => i.message.includes("полный адрес")));
  });

  it("требует координаты точки проведения на карте", () => {
    const result = createEventSchema.safeParse({
      body: { ...baseEvent, latitude: null, longitude: null }
    });
    assert.equal(result.success, false);
    assert.ok(result.error.issues.some((i) => i.message.includes("точку проведения")));
  });

  it("требует регламентную причину отказа при отклонении заявки модератором", () => {
    const rejectedWithoutReason = moderateEventSchema.safeParse({
      params: { eventId: validEventId },
      body: { status: "REJECTED", rejectionReason: "   " }
    });
    assert.equal(rejectedWithoutReason.success, false);
    assert.ok(
      rejectedWithoutReason.error.issues.some((i) => i.message.includes("причину отказа"))
    );

    const rejectedWithReason = moderateEventSchema.safeParse({
      params: { eventId: validEventId },
      body: { status: "REJECTED", rejectionReason: REJECTION_REASONS[0] }
    });
    assert.equal(rejectedWithReason.success, true);

    const approved = moderateEventSchema.safeParse({
      params: { eventId: validEventId },
      body: { status: "APPROVED" }
    });
    assert.equal(approved.success, true);
  });

  it("приводит параметры пагинации и архива в listEventsSchema", () => {
    const result = listEventsSchema.parse({
      query: { page: "2", limit: "20", archive: "true" }
    });
    assert.equal(result.query.page, 2);
    assert.equal(result.query.limit, 20);
    assert.equal(result.query.archive, "true");
  });
});

describe("Схемы регистрации, SMS-подтверждения и ошибок", () => {
  it("проверяет совпадение паролей при регистрации", () => {
    const ok = registerSchema.safeParse({
      body: {
        fullName: "Елена Морозова",
        email: "e.morozova@mail.ru",
        phone: "+7 920 645-88-12",
        login: "elena_morozova",
        password: "Password123",
        passwordConfirm: "Password123"
      }
    });
    assert.equal(ok.success, true);

    const mismatch = registerSchema.safeParse({
      body: {
        fullName: "Елена Морозова",
        email: "e.morozova@mail.ru",
        phone: "+7 920 645-88-12",
        login: "elena_morozova",
        password: "Password123",
        passwordConfirm: "Different123"
      }
    });
    assert.equal(mismatch.success, false);
    assert.ok(mismatch.error.issues.some((i) => i.message.includes("Пароли не совпадают")));
  });

  it("принимает только 4-значный код подтверждения телефона", () => {
    assert.equal(verifyPhoneSchema.safeParse({ body: { code: "4421" } }).success, true);
    assert.equal(verifyPhoneSchema.safeParse({ body: { code: "44" } }).success, false);
    assert.equal(verifyPhoneSchema.safeParse({ body: { code: "abcd" } }).success, false);
  });

  it("HttpError сохраняет HTTP-статус и сообщение", () => {
    const err = new HttpError(403, "Недостаточно прав");
    assert.ok(err instanceof Error);
    assert.equal(err.status, 403);
    assert.equal(err.message, "Недостаточно прав");
  });
});
