const jwt = require("jsonwebtoken");
const env = require("../config/env");
const pool = require("../db/pool");
const HttpError = require("../utils/http-error");

async function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return next(new HttpError(401, "Требуется вход в систему"));
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (_error) {
    return next(new HttpError(401, "Сессия истекла, войдите заново"));
  }

  try {
    const result = await pool.query(
      "SELECT id, role, email, login, is_blocked, blocked_reason, is_phone_verified FROM users WHERE id = $1",
      [payload.sub]
    );
    if (result.rowCount === 0) {
      return next(new HttpError(401, "Пользователь не найден"));
    }
    const dbUser = result.rows[0];
    if (dbUser.is_blocked) {
      const reason = dbUser.blocked_reason?.trim();
      return next(
        new HttpError(
          403,
          reason ? `Ваш аккаунт заблокирован. Причина: ${reason}` : "Ваш аккаунт заблокирован"
        )
      );
    }
    req.user = {
      sub: dbUser.id,
      role: dbUser.role,
      email: dbUser.email,
      login: dbUser.login,
      isPhoneVerified: dbUser.is_phone_verified
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireStaff(req, _res, next) {
  if (!req.user || !["ADMIN", "MODERATOR"].includes(req.user.role)) {
    return next(new HttpError(403, "Недостаточно прав для модерации"));
  }
  return next();
}

function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== "ADMIN") {
    return next(new HttpError(403, "Доступ только для администратора"));
  }
  return next();
}

function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return next();
  }

  try {
    req.user = jwt.verify(token, env.jwtSecret);
  } catch (_error) {
    req.user = undefined;
  }
  return next();
}

module.exports = {
  requireAuth,
  requireStaff,
  requireAdmin,
  optionalAuth
};
