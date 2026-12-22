const express = require("express");
const pool = require("../db/pool");
const validate = require("../middleware/validate");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const {
  createEventSchema,
  updateEventSchema,
  listEventsSchema,
  suggestEventsSchema,
  reportEventSchema
} = require("../schemas/events");
const HttpError = require("../utils/http-error");
const { getOrganizerFromUser } = require("../utils/organizer-from-user");
const {
  ORGANIZER_JOIN,
  ORGANIZER_SELECT,
  REVIEWS_STATS_SUBQUERY
} = require("../utils/event-queries");
const { attendEventSchema, reviewRegistrationSchema } = require("../schemas/registrations");
const { createNotification, notifyFavoriteSubscribers } = require("../utils/notifications");

const router = express.Router();

const APPROVED_REG_COUNT_SUBQUERY = `
  SELECT event_id, COUNT(*)::int AS registrations_count
  FROM event_registrations
  WHERE status = 'APPROVED'
  GROUP BY event_id
`;

const MAX_HOURLY_SUBMISSIONS = 3;

async function archiveExpiredEvents() {
  await pool.query(
    `UPDATE events
     SET moderation_status = 'ARCHIVED',
         updated_at = NOW()
     WHERE moderation_status = 'APPROVED'
       AND ends_at < NOW()`
  );
}

router.get("/suggest", validate(suggestEventsSchema), async (req, res, next) => {
  try {
    const q = req.validated.query.q.trim();
    if (q.length < 2) {
      return res.json({ items: [] });
    }
    await archiveExpiredEvents();

    const pattern = `%${q}%`;
    const result = await pool.query(
      `SELECT
          e.id,
          e.title,
          e.starts_at,
          e.moderation_status,
          e.event_type,
          c.name AS category_name,
          d.name AS district_name
       FROM events e
       JOIN categories c ON c.id = e.category_id
       LEFT JOIN districts d ON d.id = e.district_id
       WHERE e.moderation_status IN ('APPROVED', 'ARCHIVED')
         AND (e.title ILIKE $1 OR e.description ILIKE $1)
       ORDER BY
         CASE WHEN e.moderation_status = 'APPROVED' THEN 0 ELSE 1 END,
         CASE WHEN e.title ILIKE $1 THEN 0 ELSE 1 END,
         e.starts_at ASC
       LIMIT 6`,
      [pattern]
    );
    return res.json({ items: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.get("/", validate(listEventsSchema), async (req, res, next) => {
  try {
    await archiveExpiredEvents();

    const {
      q,
      categoryId,
      districtId,
      type,
      dateFrom,
      dateTo,
      archive,
      page,
      limit
    } = req.validated.query;
    const offset = (page - 1) * limit;
    const isArchiveView = archive === "true";

    const where = isArchiveView
      ? ["e.moderation_status = 'ARCHIVED'"]
      : ["e.moderation_status = 'APPROVED'", "e.ends_at >= NOW()"];
    const values = [];

    if (q && q.trim()) {
      values.push(`%${q.trim()}%`);
      where.push(`(e.title ILIKE $${values.length} OR COALESCE(e.description, '') ILIKE $${values.length})`);
    }
    if (categoryId) {
      values.push(categoryId);
      where.push(`e.category_id = $${values.length}`);
    }
    if (districtId) {
      values.push(districtId);
      where.push(`e.district_id = $${values.length}`);
    }
    if (type) {
      values.push(type);
      where.push(`e.event_type = $${values.length}`);
    }
    if (dateFrom) {
      values.push(dateFrom);
      where.push(`e.starts_at >= $${values.length}`);
    }
    if (dateTo) {
      values.push(dateTo);
      where.push(`e.starts_at <= $${values.length}`);
    }

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM events e WHERE ${where.join(" AND ")}`,
      values
    );
    const total = countResult.rows[0]?.total || 0;

    const orderDirection = isArchiveView ? "DESC" : "ASC";
    values.push(limit, offset);
    const result = await pool.query(
      `SELECT
          e.id, e.title, e.description, e.address, e.address_public, e.latitude, e.longitude,
          e.image_url,
          e.organizer_name, e.organizer_contact, e.organizer_phone, e.organizer_telegram, e.organizer_vk,
          e.starts_at, e.ends_at, e.max_participants,
          e.event_type, e.moderation_status, e.created_by, e.created_at,
          c.id AS category_id, c.name AS category_name,
          d.id AS district_id, d.name AS district_name,
          COALESCE(reg.registrations_count, 0) AS registrations_count,
          rev.rating_avg,
          COALESCE(rev.reviews_count, 0) AS reviews_count,
          ${ORGANIZER_SELECT}
       FROM events e
       JOIN categories c ON c.id = e.category_id
       LEFT JOIN districts d ON d.id = e.district_id
       ${ORGANIZER_JOIN}
       LEFT JOIN (${APPROVED_REG_COUNT_SUBQUERY}) reg ON reg.event_id = e.id
       LEFT JOIN (${REVIEWS_STATS_SUBQUERY}) rev ON rev.event_id = e.id
       WHERE ${where.join(" AND ")}
       ORDER BY e.starts_at ${orderDirection}
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );

    return res.json({
      items: result.rows,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/:eventId/attend", requireAuth, validate(attendEventSchema), async (req, res, next) => {
  try {
    await archiveExpiredEvents();

    const { eventId } = req.validated.params;
    const { message } = req.validated.body;

    const eventResult = await pool.query(
      `SELECT e.id, e.title, e.moderation_status, e.ends_at, e.max_participants, e.created_by,
              COALESCE(reg.cnt, 0)::int AS registrations_count
       FROM events e
       LEFT JOIN (
         SELECT event_id, COUNT(*) AS cnt
         FROM event_registrations
         WHERE status = 'APPROVED'
         GROUP BY event_id
       ) reg ON reg.event_id = e.id
       WHERE e.id = $1`,
      [eventId]
    );
    if (eventResult.rowCount === 0) {
      throw new HttpError(404, "Мероприятие не найдено");
    }
    const eventRow = eventResult.rows[0];
    if (eventRow.moderation_status !== "APPROVED" || new Date(eventRow.ends_at) < new Date()) {
      throw new HttpError(400, "Запись открыта только для актуальных опубликованных мероприятий");
    }
    if (eventRow.created_by === req.user.sub) {
      throw new HttpError(400, "Организатор не может записаться на собственное событие");
    }
    if (
      eventRow.max_participants != null
      && eventRow.registrations_count >= eventRow.max_participants
    ) {
      throw new HttpError(409, "Свободных мест нет");
    }

    const existing = await pool.query(
      "SELECT status FROM event_registrations WHERE user_id = $1 AND event_id = $2",
      [req.user.sub, eventId]
    );
    if (existing.rowCount > 0) {
      throw new HttpError(409, "Вы уже отправили заявку на участие");
    }

    await pool.query(
      `INSERT INTO event_registrations (user_id, event_id, message, status)
       VALUES ($1, $2, $3, 'PENDING')`,
      [req.user.sub, eventId, message || ""]
    );

    if (eventRow.created_by !== req.user.sub) {
      await createNotification({
        userId: eventRow.created_by,
        type: "REGISTRATION_REQUEST",
        title: "Новая заявка на участие",
        body: `Поступила заявка на «${eventRow.title}».`,
        eventId
      });
    }

    return res.status(201).json({ ok: true, status: "PENDING" });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:eventId/attend", requireAuth, async (req, res, next) => {
  try {
    const { eventId } = req.params;
    await pool.query(
      "DELETE FROM event_registrations WHERE user_id = $1 AND event_id = $2",
      [req.user.sub, eventId]
    );
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.get("/:eventId/attendees", requireAuth, async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const eventResult = await pool.query(
      "SELECT id, created_by FROM events WHERE id = $1",
      [eventId]
    );
    if (eventResult.rowCount === 0) {
      throw new HttpError(404, "Мероприятие не найдено");
    }
    const event = eventResult.rows[0];
    const isOrganizer = event.created_by === req.user.sub;
    const isStaff = ["ADMIN", "MODERATOR"].includes(req.user.role);

    if (!isOrganizer && !isStaff) {
      const reg = await pool.query(
        `SELECT 1 FROM event_registrations
         WHERE user_id = $1 AND event_id = $2 AND status = 'APPROVED'`,
        [req.user.sub, eventId]
      );
      if (reg.rowCount === 0) {
        throw new HttpError(403, "Список участников доступен после подтверждения записи");
      }
    }

    const result = await pool.query(
      `SELECT u.id, u.display_name, u.login, u.avatar_url
       FROM event_registrations er
       JOIN users u ON u.id = er.user_id
       WHERE er.event_id = $1 AND er.status = 'APPROVED'
       ORDER BY er.created_at ASC`,
      [eventId]
    );
    return res.json({ items: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.get("/:eventId/participants", requireAuth, async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const permissionCheck = await pool.query(
      "SELECT id, created_by FROM events WHERE id = $1",
      [eventId]
    );
    if (permissionCheck.rowCount === 0) {
      throw new HttpError(404, "Мероприятие не найдено");
    }
    const event = permissionCheck.rows[0];
    const isAllowed =
      ["ADMIN", "MODERATOR"].includes(req.user.role) || event.created_by === req.user.sub;
    if (!isAllowed) {
      throw new HttpError(403, "Список заявок виден только организатору");
    }

    const result = await pool.query(
      `SELECT u.id, u.login, u.display_name, u.email, u.phone, u.avatar_url, u.vk_url, u.telegram,
              er.message, er.status, er.created_at, er.reviewed_at
       FROM event_registrations er
       JOIN users u ON u.id = er.user_id
       WHERE er.event_id = $1
       ORDER BY
         CASE er.status WHEN 'PENDING' THEN 0 WHEN 'APPROVED' THEN 1 ELSE 2 END,
         er.created_at ASC`,
      [eventId]
    );
    return res.json({ items: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:eventId/registrations/:userId", requireAuth, async (req, res, next) => {
  try {
    const { eventId, userId } = req.params;

    const eventResult = await pool.query(
      "SELECT id, title, created_by FROM events WHERE id = $1",
      [eventId]
    );
    if (eventResult.rowCount === 0) {
      throw new HttpError(404, "Мероприятие не найдено");
    }
    const event = eventResult.rows[0];
    const isAllowed =
      ["ADMIN", "MODERATOR"].includes(req.user.role) || event.created_by === req.user.sub;
    if (!isAllowed) {
      throw new HttpError(403, "Только организатор может исключать участников");
    }
    if (String(userId) === String(req.user.sub)) {
      throw new HttpError(400, "Нельзя исключить самого себя");
    }

    const regResult = await pool.query(
      "SELECT status FROM event_registrations WHERE user_id = $1 AND event_id = $2",
      [userId, eventId]
    );
    if (regResult.rowCount === 0) {
      throw new HttpError(404, "Участник не найден");
    }

    await pool.query(
      "DELETE FROM event_registrations WHERE user_id = $1 AND event_id = $2",
      [userId, eventId]
    );

    await createNotification({
      userId,
      type: "REGISTRATION_REMOVED",
      title: "Запись отменена организатором",
      body: `Организатор отменил ваше участие в событии «${event.title}».`,
      eventId
    });

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.patch(
  "/:eventId/registrations/:userId",
  requireAuth,
  validate(reviewRegistrationSchema),
  async (req, res, next) => {
    try {
      const { eventId, userId } = req.validated.params;
      const { status } = req.validated.body;

      const eventResult = await pool.query(
        "SELECT id, title, created_by, max_participants FROM events WHERE id = $1",
        [eventId]
      );
      if (eventResult.rowCount === 0) {
        throw new HttpError(404, "Мероприятие не найдено");
      }
      const event = eventResult.rows[0];
      const isAllowed =
        ["ADMIN", "MODERATOR"].includes(req.user.role) || event.created_by === req.user.sub;
      if (!isAllowed) {
        throw new HttpError(403, "Только организатор может рассматривать заявки");
      }

      const regResult = await pool.query(
        "SELECT status FROM event_registrations WHERE user_id = $1 AND event_id = $2",
        [userId, eventId]
      );
      if (regResult.rowCount === 0) {
        throw new HttpError(404, "Заявка не найдена");
      }
      if (regResult.rows[0].status !== "PENDING") {
        throw new HttpError(400, "Заявка уже рассмотрена");
      }

      if (status === "APPROVED" && event.max_participants != null) {
        const countResult = await pool.query(
          `SELECT COUNT(*)::int AS cnt FROM event_registrations
           WHERE event_id = $1 AND status = 'APPROVED'`,
          [eventId]
        );
        if (countResult.rows[0].cnt >= event.max_participants) {
          throw new HttpError(409, "Все места уже заняты");
        }
      }

      await pool.query(
        `UPDATE event_registrations
         SET status = $1, reviewed_at = NOW()
         WHERE user_id = $2 AND event_id = $3`,
        [status, userId, eventId]
      );

      await createNotification({
        userId,
        type: status === "APPROVED" ? "REGISTRATION_APPROVED" : "REGISTRATION_REJECTED",
        title: status === "APPROVED" ? "Заявка подтверждена" : "Заявка отклонена",
        body:
          status === "APPROVED"
            ? `Организатор подтвердил вашу запись на «${event.title}».`
            : `Организатор отклонил заявку на участие в «${event.title}».`,
        eventId
      });

      return res.json({ ok: true, status });
    } catch (error) {
      return next(error);
    }
  }
);

router.post("/:eventId/report", requireAuth, validate(reportEventSchema), async (req, res, next) => {
  try {
    const { eventId } = req.validated.params;
    const { reason } = req.validated.body;

    const eventResult = await pool.query(
      "SELECT id, moderation_status FROM events WHERE id = $1",
      [eventId]
    );
    if (eventResult.rowCount === 0) {
      throw new HttpError(404, "Мероприятие не найдено");
    }
    if (!["APPROVED", "ARCHIVED"].includes(eventResult.rows[0].moderation_status)) {
      throw new HttpError(400, "Жалоба доступна только для опубликованных событий");
    }

    await pool.query(
      `INSERT INTO event_reports (event_id, user_id, reason)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, event_id) DO UPDATE SET reason = EXCLUDED.reason, created_at = NOW()`,
      [eventId, req.user.sub, reason || "Без комментария"]
    );

    return res.status(201).json({ ok: true, message: "Обращение отправлено модераторам" });
  } catch (error) {
    return next(error);
  }
});

router.get("/:eventId", optionalAuth, async (req, res, next) => {
  try {
    await archiveExpiredEvents();

    const { eventId } = req.params;
    const userId = req.user?.sub || null;
    const result = await pool.query(
      `SELECT
          e.id, e.title, e.description, e.address, e.address_public, e.latitude, e.longitude, e.image_url,
          e.organizer_name, e.organizer_contact, e.organizer_phone, e.organizer_telegram, e.organizer_vk,
          e.starts_at, e.ends_at, e.max_participants,
          e.event_type, e.moderation_status, e.rejection_reason, e.moderation_comment,
          e.created_by, e.created_at,
          c.id AS category_id, c.name AS category_name,
          d.id AS district_id, d.name AS district_name,
          COALESCE(reg.registrations_count, 0) AS registrations_count,
          rev.rating_avg,
          COALESCE(rev.reviews_count, 0) AS reviews_count,
          my_reg.status AS my_registration_status,
          my_reg.message AS my_registration_message,
          ${ORGANIZER_SELECT}
       FROM events e
       JOIN categories c ON c.id = e.category_id
       LEFT JOIN districts d ON d.id = e.district_id
       ${ORGANIZER_JOIN}
       LEFT JOIN (${APPROVED_REG_COUNT_SUBQUERY}) reg ON reg.event_id = e.id
       LEFT JOIN (${REVIEWS_STATS_SUBQUERY}) rev ON rev.event_id = e.id
       LEFT JOIN event_registrations my_reg
         ON my_reg.event_id = e.id AND my_reg.user_id = $2
       WHERE e.id = $1`,
      [eventId, userId]
    );
    if (result.rowCount === 0) {
      throw new HttpError(404, "Мероприятие не найдено или было удалено");
    }
    const item = result.rows[0];
    const isOwner = req.user?.sub === item.created_by;
    const isStaff = ["ADMIN", "MODERATOR"].includes(req.user?.role);
    const isPublic = ["APPROVED", "ARCHIVED"].includes(item.moderation_status);
    if (!isPublic && !isOwner && !isStaff) {
      throw new HttpError(403, "Карточка находится на проверке и пока скрыта");
    }
    return res.json({ item });
  } catch (error) {
    return next(error);
  }
});

router.post("/", requireAuth, validate(createEventSchema), async (req, res, next) => {
  try {
    const input = req.validated.body;
    const userRole = req.user.role;
    const userId = req.user.sub;
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);

    if (startsAt >= endsAt) {
      throw new HttpError(400, "Время окончания должно быть позже начала");
    }
    if (startsAt.getTime() < Date.now() - 5 * 60 * 1000) {
      throw new HttpError(400, "Дата начала не может быть в прошлом");
    }

    if (userRole === "USER") {
      if (!req.user.isPhoneVerified) {
        throw new HttpError(
          403,
          "Для подачи заявки необходимо подтвердить номер телефона в профиле"
        );
      }

      const rateCheck = await pool.query(
        `SELECT COUNT(*)::int AS cnt
         FROM events
         WHERE created_by = $1
           AND created_at > NOW() - interval '1 hour'`,
        [userId]
      );
      if ((rateCheck.rows[0]?.cnt || 0) >= MAX_HOURLY_SUBMISSIONS) {
        throw new HttpError(
          429,
          "Превышен лимит отправки заявок (не более 3 в час). Попробуйте позже"
        );
      }
    }

    const effectiveType =
      userRole === "ADMIN" && input.eventType === "OFFICIAL" ? "OFFICIAL" : "COMMUNITY";
    const status = effectiveType === "OFFICIAL" ? "APPROVED" : "PENDING";
    const organizer = await getOrganizerFromUser(userId);

    const result = await pool.query(
      `INSERT INTO events (
          title, description, category_id, district_id, address, address_public, latitude, longitude,
          image_url, organizer_name, organizer_contact, organizer_phone, organizer_telegram, organizer_vk,
          starts_at, ends_at, max_participants, event_type,
          moderation_status, created_by
       )
       VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8,
          $9, $10, $11, $12, $13, $14,
          $15, $16, $17, $18,
          $19, $20
       )
       RETURNING *`,
      [
        input.title,
        input.description || "",
        input.categoryId,
        input.districtId || null,
        input.address,
        input.addressPublic !== false,
        input.latitude ?? null,
        input.longitude ?? null,
        input.imageUrl || "",
        organizer.organizerName,
        organizer.organizerContact,
        organizer.organizerPhone,
        organizer.organizerTelegram,
        organizer.organizerVk,
        input.startsAt,
        input.endsAt,
        input.maxParticipants ?? null,
        effectiveType,
        status,
        userId
      ]
    );

    return res.status(201).json({ item: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:eventId", requireAuth, validate(updateEventSchema), async (req, res, next) => {
  try {
    const { eventId } = req.validated.params;
    const input = req.validated.body;
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);

    if (startsAt >= endsAt) {
      throw new HttpError(400, "Время окончания должно быть позже начала");
    }

    const existingResult = await pool.query(
      "SELECT id, title, created_by, event_type, moderation_status FROM events WHERE id = $1",
      [eventId]
    );
    if (existingResult.rowCount === 0) {
      throw new HttpError(404, "Мероприятие не найдено");
    }

    const existing = existingResult.rows[0];
    const isOwner = existing.created_by === req.user.sub;
    const isAdmin = req.user.role === "ADMIN";
    const isStaff = ["ADMIN", "MODERATOR"].includes(req.user.role);
    if (!isOwner && !isStaff) {
      throw new HttpError(403, "Редактировать карточку может только автор или модератор");
    }

    const effectiveType =
      isAdmin && input.eventType === "OFFICIAL"
        ? "OFFICIAL"
        : existing.event_type === "OFFICIAL" && isStaff
          ? "OFFICIAL"
          : "COMMUNITY";

    let nextStatus = existing.moderation_status;
    if (effectiveType === "OFFICIAL" && isStaff) {
      nextStatus = "APPROVED";
    } else if (!isStaff) {
      nextStatus = "PENDING";
    } else if (existing.moderation_status === "APPROVED") {
      nextStatus = "APPROVED";
    }

    const organizer = await getOrganizerFromUser(existing.created_by);

    const result = await pool.query(
      `UPDATE events
       SET title = $1,
           description = $2,
           category_id = $3,
           district_id = $4,
           address = $5,
           address_public = $6,
           latitude = $7,
           longitude = $8,
           image_url = $9,
           organizer_name = $10,
           organizer_contact = $11,
           organizer_phone = $12,
           organizer_telegram = $13,
           organizer_vk = $14,
           starts_at = $15,
           ends_at = $16,
           max_participants = $17,
           event_type = $18,
           moderation_status = $19,
           rejection_reason = CASE WHEN $20 = 'PENDING' THEN '' ELSE rejection_reason END,
           moderation_comment = CASE WHEN $20 = 'PENDING' THEN '' ELSE moderation_comment END,
           updated_at = NOW()
       WHERE id = $21
       RETURNING *`,
      [
        input.title,
        input.description || "",
        input.categoryId,
        input.districtId || null,
        input.address,
        input.addressPublic !== false,
        input.latitude ?? null,
        input.longitude ?? null,
        input.imageUrl || "",
        organizer.organizerName,
        organizer.organizerContact,
        organizer.organizerPhone,
        organizer.organizerTelegram,
        organizer.organizerVk,
        input.startsAt,
        input.endsAt,
        input.maxParticipants ?? null,
        effectiveType,
        nextStatus,
        nextStatus,
        eventId
      ]
    );

    if (existing.moderation_status === "APPROVED") {
      await notifyFavoriteSubscribers(
        eventId,
        input.title,
        nextStatus === "PENDING"
          ? "организатор обновил описание, карточка на повторной проверке."
          : "обновлены детали расписания или места проведения."
      );
    }

    return res.json({ item: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:eventId", requireAuth, async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const result = await pool.query("SELECT id, created_by FROM events WHERE id = $1", [eventId]);
    if (result.rowCount === 0) {
      throw new HttpError(404, "Мероприятие не найдено");
    }
    const event = result.rows[0];
    const canDelete =
      ["ADMIN", "MODERATOR"].includes(req.user.role) || event.created_by === req.user.sub;
    if (!canDelete) {
      throw new HttpError(403, "Удалить карточку может только автор или модератор");
    }
    await pool.query("DELETE FROM events WHERE id = $1", [eventId]);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
