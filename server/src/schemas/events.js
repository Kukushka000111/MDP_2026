const { z } = require("zod");

const eventType = z.enum(["OFFICIAL", "COMMUNITY"]);
const moderationStatus = z.enum(["PENDING", "NEEDS_EDIT", "APPROVED", "REJECTED", "ARCHIVED"]);
const MAX_IMAGE_URL_LENGTH = 5000000;

const REJECTION_REASONS = [
  "Недостоверные сведения",
  "Реклама или спам",
  "Некорректный адрес или время",
  "Нарушение правил площадки"
];

function isHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch (_error) {
    return false;
  }
}

function isDataImageUrl(value) {
  return /^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(value);
}

const eventBodySchema = z
  .object({
    title: z.string().trim().min(3, "Название слишком короткое").max(160),
    description: z.string().max(3000).optional().default(""),
    categoryId: z.string().uuid("Выберите категорию"),
    districtId: z.string().uuid("Выберите район").nullable().optional().default(null),
    address: z.string().trim().min(3, "Укажите адрес").max(220),
    addressPublic: z.boolean().optional().default(true),
    imageUrl: z
      .string()
      .max(MAX_IMAGE_URL_LENGTH)
      .optional()
      .default("")
      .refine(
        (value) => value === "" || isHttpUrl(value) || isDataImageUrl(value),
        "Некорректный формат ссылки или файла изображения"
      ),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    organizerName: z.string().max(120).optional(),
    organizerContact: z.string().max(320).optional().default(""),
    organizerPhone: z.string().max(40).optional().default(""),
    organizerTelegram: z.string().max(120).optional().default(""),
    organizerVk: z.string().max(200).optional().default(""),
    maxParticipants: z.number().int().min(1).max(10000).nullable().optional().default(null),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
    eventType
  })
  .superRefine((data, ctx) => {
    const startsAt = new Date(data.startsAt);
    const endsAt = new Date(data.endsAt);
    if (startsAt >= endsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Время окончания должно быть позже начала",
        path: ["endsAt"]
      });
    }
    const addressParts = data.address
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (addressParts.length < 2 || !/\d/.test(data.address)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Укажите полный адрес: улица и номер дома (например: Кострома, проспект Мира, 5)",
        path: ["address"]
      });
    }
    const hasLat = data.latitude != null && Number.isFinite(data.latitude);
    const hasLng = data.longitude != null && Number.isFinite(data.longitude);
    if (!hasLat || !hasLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Отметьте точку проведения на карте",
        path: ["latitude"]
      });
    }
  });

const reportEventSchema = z.object({
  body: z.object({
    reason: z.string().max(1000).optional().default("")
  }),
  query: z.object({}).optional(),
  params: z.object({
    eventId: z.string().uuid()
  })
});

const createEventSchema = z.object({
  body: eventBodySchema,
  query: z.object({}).optional(),
  params: z.object({}).optional()
});

const updateEventSchema = z.object({
  body: eventBodySchema,
  query: z.object({}).optional(),
  params: z.object({
    eventId: z.string().uuid()
  })
});

const listEventsSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({
    q: z.string().optional(),
    categoryId: z.string().uuid().optional(),
    districtId: z.string().uuid().optional(),
    type: eventType.optional(),
    dateFrom: z.string().datetime().optional(),
    dateTo: z.string().datetime().optional(),
    archive: z.enum(["true", "false"]).optional().default("false"),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(10)
  }),
  params: z.object({}).optional()
});

const suggestEventsSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({
    q: z.string().optional().default("")
  }),
  params: z.object({}).optional()
});

const listModerationQueueSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({
    status: moderationStatus.optional()
  }),
  params: z.object({}).optional()
});

const moderateEventSchema = z
  .object({
    body: z.object({
      status: z.enum(["NEEDS_EDIT", "APPROVED", "REJECTED"]),
      rejectionReason: z.string().max(200).optional().default(""),
      moderationComment: z.string().max(2000).optional().default("")
    }),
    query: z.object({}).optional(),
    params: z.object({
      eventId: z.string().uuid()
    })
  })
  .superRefine((data, ctx) => {
    if (data.body.status === "REJECTED" && !data.body.rejectionReason.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Выберите регламентную причину отказа",
        path: ["body", "rejectionReason"]
      });
    }
  });

module.exports = {
  REJECTION_REASONS,
  createEventSchema,
  updateEventSchema,
  listEventsSchema,
  suggestEventsSchema,
  listModerationQueueSchema,
  moderateEventSchema,
  reportEventSchema
};
