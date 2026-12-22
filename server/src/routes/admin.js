const express = require("express");
const { z } = require("zod");
const pool = require("../db/pool");
const { requireAuth, requireStaff, requireAdmin } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { listModerationQueueSchema, moderateEventSchema } = require("../schemas/events");
const HttpError = require("../utils/http-error");
const { notifyModerationResult } = require("../utils/notifications");

const router = express.Router();

router.use(requireAuth, requireStaff);

function slugifyCategory(input) {
  const cyrMap = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z",
    и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
    с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch",
    ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya"
  };
  return String(input || "")
    .trim()
    .toLowerCase()
    .split("")
    .map((ch) => (ch in cyrMap ? cyrMap[ch] : ch))
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

router.get("/stats", async (_req, res, next) => {
  try {
    const [eventsByStatus, totals] = await Promise.all([
      pool.query(
        `SELECT moderation_status, COUNT(*)::int AS count
         FROM events
         GROUP BY moderation_status`
      ),
      pool.query(
        `SELECT
            (SELECT COUNT(*)::int FROM users) AS users_count,
            (SELECT COUNT(*)::int FROM users WHERE is_blocked = TRUE) AS blocked_users_count,
            (SELECT COUNT(*)::int FROM events) AS events_count,
            (SELECT COUNT(*)::int FROM event_registrations) AS registrations_count,
            (SELECT COUNT(*)::int FROM reviews) AS reviews_count,
            (SELECT COUNT(*)::int FROM favorites) AS favorites_count,
            (SELECT COUNT(*)::int FROM event_reports) AS reports_count`
      )
    ]);

    const moderation = Object.fromEntries(
      eventsByStatus.rows.map((row) => [row.moderation_status, row.count])
    );

    return res.json({
      totals: totals.rows[0],
      moderation: {
        PENDING: moderation.PENDING || 0,
        NEEDS_EDIT: moderation.NEEDS_EDIT || 0,
        APPROVED: moderation.APPROVED || 0,
        REJECTED: moderation.REJECTED || 0,
        ARCHIVED: moderation.ARCHIVED || 0
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/events/moderation-queue", validate(listModerationQueueSchema), async (req, res, next) => {
  try {
    const status = req.validated.query.status;
    const values = [];
    let whereSql =
      "e.moderation_status IN ('PENDING', 'NEEDS_EDIT') AND e.event_type = 'COMMUNITY'";

    if (status) {
      values.push(status);
      whereSql = `e.moderation_status = $${values.length}`;
    }

    const result = await pool.query(
      `SELECT
          e.id, e.title, e.description, e.address, e.starts_at, e.ends_at,
          e.image_url, e.event_type, e.moderation_status,
          e.rejection_reason, e.moderation_comment, e.created_at,
          c.name AS category_name,
          d.name AS district_name,
          u.id AS created_by,
          u.display_name AS created_by_name,
          u.email AS created_by_email,
          u.phone AS created_by_phone
       FROM events e
       JOIN categories c ON c.id = e.category_id
       LEFT JOIN districts d ON d.id = e.district_id
       JOIN users u ON u.id = e.created_by
       WHERE ${whereSql}
       ORDER BY e.created_at ASC`,
      values
    );

    return res.json({ items: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.get("/reports", async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
          r.id,
          r.reason,
          r.created_at,
          e.id AS event_id,
          e.title AS event_title,
          u.id AS reporter_id,
          u.display_name AS reporter_name,
          u.login AS reporter_login,
          u.email AS reporter_email
       FROM event_reports r
       JOIN events e ON e.id = r.event_id
       JOIN users u ON u.id = r.user_id
       ORDER BY r.created_at DESC
       LIMIT 200`
    );

    return res.json({ items: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.patch("/events/:eventId/moderation", validate(moderateEventSchema), async (req, res, next) => {
  try {
    const { eventId } = req.validated.params;
    const { status, rejectionReason, moderationComment } = req.validated.body;

    const eventResult = await pool.query(
      "SELECT id, title, event_type, moderation_status FROM events WHERE id = $1",
      [eventId]
    );

    if (eventResult.rowCount === 0) {
      throw new HttpError(404, "Мероприятие не найдено");
    }

    const event = eventResult.rows[0];
    if (event.event_type !== "COMMUNITY" && status !== "APPROVED") {
      throw new HttpError(400, "Премодерация применяется к пользовательским заявкам");
    }

    const cleanReason = status === "REJECTED" ? rejectionReason.trim() : "";
    const cleanComment = moderationComment.trim();

    const result = await pool.query(
      `UPDATE events
       SET moderation_status = $1,
           rejection_reason = $2,
           moderation_comment = $3,
           moderated_by = $4,
           moderated_at = NOW(),
           updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [status, cleanReason, cleanComment, req.user.sub, eventId]
    );

    await pool.query(
      `INSERT INTO moderation_records (
          event_id, moderator_id, decision, rejection_reason, moderator_comment
       )
       VALUES ($1, $2, $3, $4, $5)`,
      [eventId, req.user.sub, status, cleanReason, cleanComment]
    );

    await notifyModerationResult(
      eventId,
      status,
      result.rows[0]?.title,
      cleanReason,
      cleanComment
    );

    return res.json({ item: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

router.get("/users", requireAdmin, async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    const values = [];
    let whereSql = "TRUE";
    if (q) {
      values.push(`%${q}%`);
      whereSql = `(
        u.display_name ILIKE $1
        OR u.email ILIKE $1
        OR u.login ILIKE $1
        OR COALESCE(u.phone, '') ILIKE $1
      )`;
    }

    const result = await pool.query(
      `SELECT
          u.id,
          u.display_name,
          u.login,
          u.email,
          u.phone,
          u.is_phone_verified,
          u.role,
          u.is_blocked,
          u.blocked_reason,
          u.created_at,
          COUNT(e.id)::int AS events_count
       FROM users u
       LEFT JOIN events e ON e.created_by = u.id
       WHERE ${whereSql}
       GROUP BY u.id
       ORDER BY u.created_at DESC
       LIMIT 100`,
      values
    );

    return res.json({ items: result.rows });
  } catch (error) {
    return next(error);
  }
});

const blockUserSchema = z.object({
  body: z.object({
    isBlocked: z.boolean(),
    reason: z.string().max(400).optional().default("")
  }),
  query: z.object({}).optional(),
  params: z.object({
    userId: z.string().uuid()
  })
});

router.patch("/users/:userId/block", requireAdmin, validate(blockUserSchema), async (req, res, next) => {
  try {
    const { userId } = req.validated.params;
    const { isBlocked, reason } = req.validated.body;

    if (userId === req.user.sub) {
      throw new HttpError(400, "Нельзя заблокировать собственный аккаунт");
    }

    const cleanReason = isBlocked ? reason.trim() || "Нарушение правил площадки" : "";

    const result = await pool.query(
      `UPDATE users
       SET is_blocked = $1,
           blocked_reason = $2,
           updated_at = NOW()
       WHERE id = $3
       RETURNING id, display_name, login, email, phone, is_phone_verified, role, is_blocked, blocked_reason`,
      [isBlocked, cleanReason, userId]
    );

    if (result.rowCount === 0) {
      throw new HttpError(404, "Пользователь не найден");
    }

    return res.json({ item: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

const updateUserRoleSchema = z.object({
  body: z.object({
    role: z.enum(["USER", "MODERATOR", "ADMIN"])
  }),
  query: z.object({}).optional(),
  params: z.object({
    userId: z.string().uuid()
  })
});

router.patch("/users/:userId/role", requireAdmin, validate(updateUserRoleSchema), async (req, res, next) => {
  try {
    const { userId } = req.validated.params;
    const { role } = req.validated.body;

    if (userId === req.user.sub && role !== "ADMIN") {
      throw new HttpError(400, "Нельзя снять права администратора со своего аккаунта");
    }

    const result = await pool.query(
      `UPDATE users
       SET role = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, display_name, login, email, phone, is_phone_verified, role, is_blocked, blocked_reason`,
      [role, userId]
    );

    if (result.rowCount === 0) {
      throw new HttpError(404, "Пользователь не найден");
    }

    return res.json({ item: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

router.get("/categories", requireAdmin, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
          c.id,
          c.name,
          c.slug,
          c.is_archived,
          COUNT(e.id)::int AS events_count
       FROM categories c
       LEFT JOIN events e ON e.category_id = c.id
       GROUP BY c.id
       ORDER BY c.is_archived ASC, c.name ASC`
    );
    return res.json({ items: result.rows });
  } catch (error) {
    return next(error);
  }
});

const createCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, "Укажите название категории").max(60),
    slug: z.string().trim().max(48).optional().default("")
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional()
});

router.post("/categories", requireAdmin, validate(createCategorySchema), async (req, res, next) => {
  try {
    const { name, slug } = req.validated.body;
    const finalSlug = (slug || slugifyCategory(name)).toLowerCase();
    if (!finalSlug || !/^[a-z0-9-]+$/.test(finalSlug)) {
      throw new HttpError(400, "Код категории (slug) должен содержать латиницу, цифры и дефис");
    }

    const dup = await pool.query(
      "SELECT 1 FROM categories WHERE LOWER(name) = LOWER($1) OR slug = $2 LIMIT 1",
      [name, finalSlug]
    );
    if (dup.rowCount > 0) {
      throw new HttpError(409, "Категория с таким названием или кодом уже существует");
    }

    const result = await pool.query(
      `INSERT INTO categories (name, slug, is_archived)
       VALUES ($1, $2, FALSE)
       RETURNING id, name, slug, is_archived, 0::int AS events_count`,
      [name, finalSlug]
    );

    return res.status(201).json({ item: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

const updateCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(60).optional(),
    slug: z.string().trim().max(48).optional(),
    isArchived: z.boolean().optional()
  }),
  query: z.object({}).optional(),
  params: z.object({
    categoryId: z.string().uuid()
  })
});

router.patch("/categories/:categoryId", requireAdmin, validate(updateCategorySchema), async (req, res, next) => {
  try {
    const { categoryId } = req.validated.params;
    const { name, slug, isArchived } = req.validated.body;

    const currentRes = await pool.query(
      "SELECT id, name, slug, is_archived FROM categories WHERE id = $1",
      [categoryId]
    );
    if (currentRes.rowCount === 0) {
      throw new HttpError(404, "Категория не найдена");
    }

    const current = currentRes.rows[0];
    const nextName = name !== undefined ? name : current.name;
    const nextSlug = slug !== undefined ? slug.toLowerCase() : current.slug;
    const nextArchived = isArchived !== undefined ? isArchived : current.is_archived;

    if (nextSlug && !/^[a-z0-9-]+$/.test(nextSlug)) {
      throw new HttpError(400, "Код категории (slug) должен содержать латиницу, цифры и дефис");
    }

    const dup = await pool.query(
      `SELECT 1 FROM categories
       WHERE id <> $1 AND (LOWER(name) = LOWER($2) OR ($3 <> '' AND slug = $3))
       LIMIT 1`,
      [categoryId, nextName, nextSlug || ""]
    );
    if (dup.rowCount > 0) {
      throw new HttpError(409, "Категория с таким названием или кодом уже существует");
    }

    const result = await pool.query(
      `UPDATE categories
       SET name = $1, slug = $2, is_archived = $3
       WHERE id = $4
       RETURNING id, name, slug, is_archived,
                 (SELECT COUNT(*)::int FROM events WHERE category_id = $4) AS events_count`,
      [nextName, nextSlug, nextArchived, categoryId]
    );

    return res.json({ item: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

router.delete("/categories/:categoryId", requireAdmin, async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    const linked = await pool.query(
      "SELECT COUNT(*)::int AS cnt FROM events WHERE category_id = $1",
      [categoryId]
    );
    if ((linked.rows[0]?.cnt || 0) > 0) {
      throw new HttpError(
        409,
        "К категории уже привязаны события. Удаление запрещено, переведите её в архив"
      );
    }

    await pool.query("DELETE FROM categories WHERE id = $1", [categoryId]);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
