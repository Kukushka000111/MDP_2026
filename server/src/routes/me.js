const express = require("express");
const pool = require("../db/pool");
const { requireAuth } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { updateProfileSchema, updateThemeSchema } = require("../schemas/me");
const HttpError = require("../utils/http-error");
const { normalizePhoneNumber } = require("../utils/user-validation");

const router = express.Router();

router.use(requireAuth);

const profileFields = `id, email, login, first_name, last_name, display_name,
  phone, is_phone_verified, avatar_url, vk_url, telegram, bio, gender, is_adult, role, theme, created_at`;

router.get("/profile", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT ${profileFields} FROM users WHERE id = $1`,
      [req.user.sub]
    );
    return res.json({ item: result.rows[0] || null });
  } catch (error) {
    return next(error);
  }
});

router.patch("/profile", validate(updateProfileSchema), async (req, res, next) => {
  try {
    const { firstName, lastName, phone, avatarUrl, vkUrl, telegram, bio } = req.validated.body;
    const displayName = `${firstName.trim()} ${lastName.trim()}`.trim();
    const normalizedPhone = phone ? normalizePhoneNumber(phone) : "";

    const currentRes = await pool.query(
      "SELECT phone, is_phone_verified, role FROM users WHERE id = $1",
      [req.user.sub]
    );
    if (currentRes.rowCount === 0) {
      throw new HttpError(404, "Пользователь не найден");
    }

    const current = currentRes.rows[0];
    const prevDigits = normalizePhoneNumber(current.phone || "").replace(/\D/g, "");
    const nextDigits = normalizedPhone.replace(/\D/g, "");
    const keepVerified =
      Boolean(current.is_phone_verified) && nextDigits !== "" && prevDigits === nextDigits;

    const result = await pool.query(
      `UPDATE users
       SET first_name = $1,
           last_name = $2,
           display_name = $3,
           phone = $4,
           is_phone_verified = $5,
           avatar_url = $6,
           vk_url = $7,
           telegram = $8,
           bio = $9,
           updated_at = NOW()
       WHERE id = $10
       RETURNING ${profileFields}`,
      [
        firstName.trim(),
        lastName.trim(),
        displayName,
        normalizedPhone,
        keepVerified,
        avatarUrl || "",
        vkUrl || "",
        telegram || "",
        bio || "",
        req.user.sub
      ]
    );

    return res.json({ item: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

router.patch("/theme", validate(updateThemeSchema), async (req, res, next) => {
  try {
    const { theme } = req.validated.body;

    const result = await pool.query(
      `UPDATE users
       SET theme = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING ${profileFields}`,
      [theme, req.user.sub]
    );

    if (result.rowCount === 0) {
      throw new HttpError(404, "Пользователь не найден");
    }

    return res.json({ item: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

router.get("/created-events", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT e.*,
              c.name AS category_name,
              d.name AS district_name,
              COALESCE(reg.registrations_count, 0) AS registrations_count
       FROM events e
       JOIN categories c ON c.id = e.category_id
       LEFT JOIN districts d ON d.id = e.district_id
       LEFT JOIN (
         SELECT event_id, COUNT(*)::int AS registrations_count
         FROM event_registrations
         WHERE status = 'APPROVED'
         GROUP BY event_id
       ) reg ON reg.event_id = e.id
       WHERE e.created_by = $1
       ORDER BY e.created_at DESC`,
      [req.user.sub]
    );
    return res.json({ items: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.get("/attending-events", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT e.*,
              c.name AS category_name,
              d.name AS district_name,
              er.status AS registration_status,
              er.message AS registration_message,
              COALESCE(reg.registrations_count, 0) AS registrations_count
       FROM event_registrations er
       JOIN events e ON e.id = er.event_id
       JOIN categories c ON c.id = e.category_id
       LEFT JOIN districts d ON d.id = e.district_id
       LEFT JOIN (
         SELECT event_id, COUNT(*)::int AS registrations_count
         FROM event_registrations
         WHERE status = 'APPROVED'
         GROUP BY event_id
       ) reg ON reg.event_id = e.id
       WHERE er.user_id = $1
       ORDER BY e.starts_at ASC`,
      [req.user.sub]
    );
    return res.json({ items: result.rows });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
