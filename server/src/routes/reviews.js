const express = require("express");
const pool = require("../db/pool");
const { requireAuth } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { createReviewSchema, listReviewsSchema } = require("../schemas/reviews");
const HttpError = require("../utils/http-error");

const router = express.Router();

router.get("/event/:eventId", validate(listReviewsSchema), async (req, res, next) => {
  try {
    const { eventId } = req.validated.params;
    const [listResult, summaryResult] = await Promise.all([
      pool.query(
        `SELECT r.id, r.user_id, r.rating, r.body, r.created_at, u.display_name, u.avatar_url
         FROM reviews r
         JOIN users u ON u.id = r.user_id
         WHERE r.event_id = $1
         ORDER BY r.created_at DESC`,
        [eventId]
      ),
      pool.query(
        `SELECT
            ROUND(AVG(rating)::numeric, 1)::float AS average_rating,
            COUNT(*)::int AS total_count
         FROM reviews
         WHERE event_id = $1`,
        [eventId]
      )
    ]);

    return res.json({
      items: listResult.rows,
      averageRating: summaryResult.rows[0]?.average_rating || null,
      totalCount: summaryResult.rows[0]?.total_count || 0
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/", requireAuth, validate(createReviewSchema), async (req, res, next) => {
  try {
    const { eventId, rating, body } = req.validated.body;

    const eventResult = await pool.query(
      "SELECT id, ends_at, moderation_status, created_by FROM events WHERE id = $1",
      [eventId]
    );
    if (eventResult.rowCount === 0) {
      throw new HttpError(404, "Мероприятие не найдено");
    }

    const event = eventResult.rows[0];
    if (!["APPROVED", "ARCHIVED"].includes(event.moderation_status)) {
      throw new HttpError(400, "Оценивать можно только опубликованные мероприятия");
    }

    if (new Date(event.ends_at) > new Date()) {
      throw new HttpError(400, "Отзыв можно оставить только после завершения мероприятия");
    }

    if (event.created_by === req.user.sub) {
      throw new HttpError(400, "Организатор не может оценивать собственное мероприятие");
    }

    const result = await pool.query(
      `INSERT INTO reviews (user_id, event_id, rating, body)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, event_id)
       DO UPDATE SET rating = EXCLUDED.rating, body = EXCLUDED.body, updated_at = NOW()
       RETURNING *`,
      [req.user.sub, eventId, rating, body]
    );

    return res.status(201).json({ item: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
