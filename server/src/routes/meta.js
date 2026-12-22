const express = require("express");
const pool = require("../db/pool");
const { REJECTION_REASONS } = require("../schemas/events");

const router = express.Router();

router.get("/categories", async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, slug, icon_url
       FROM categories
       WHERE is_archived = FALSE
       ORDER BY name ASC`
    );
    return res.json({ items: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.get("/districts", async (_req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT id, name, slug FROM districts ORDER BY name ASC"
    );
    return res.json({ items: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.get("/rejection-reasons", (_req, res) => {
  return res.json({ items: REJECTION_REASONS });
});

router.get("/geocode", async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    if (!q) return res.json({ items: [] });

    const queryWithCity = /костром/i.test(q) ? q : `Кострома, ${q}`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(queryWithCity)}`;
    const response = await fetch(url, {
      headers: {
        "User-Agent": "CulturalNavigator/1.0",
        Accept: "application/json"
      }
    });
    if (!response.ok) {
      return res.json({ items: [] });
    }
    const data = await response.json();
    const items = Array.isArray(data)
      ? data.map((item) => ({
          latitude: Number(item.lat),
          longitude: Number(item.lon),
          displayName: item.display_name
        }))
      : [];
    return res.json({ items });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
