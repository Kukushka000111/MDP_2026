const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const pool = require("../db/pool");
const env = require("../config/env");
const validate = require("../middleware/validate");
const { requireAuth } = require("../middleware/auth");
const {
  registerSchema,
  loginSchema,
  sendPhoneCodeSchema,
  verifyPhoneSchema,
  checkAvailabilitySchema
} = require("../schemas/auth");
const HttpError = require("../utils/http-error");
const { normalizePhoneNumber, validatePhone } = require("../utils/user-validation");

const router = express.Router();

const SMS_CODE_TTL_SECONDS = 180;

function generateSmsCode() {
  return String(crypto.randomInt(1000, 10000));
}

function publicUser(row) {
  return {
    id: row.id,
    email: row.email,
    login: row.login,
    first_name: row.first_name,
    last_name: row.last_name,
    display_name: row.display_name,
    phone: row.phone || "",
    is_phone_verified: Boolean(row.is_phone_verified),
    avatar_url: row.avatar_url || "",
    is_blocked: Boolean(row.is_blocked),
    role: row.role,
    theme: row.theme || "light"
  };
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email, login: user.login },
    env.jwtSecret,
    { expiresIn: "1d" }
  );
}

function splitFullName(fullName, firstName, lastName) {
  if (firstName?.trim() || lastName?.trim()) {
    const first = firstName.trim();
    const last = lastName.trim();
    const display = `${first} ${last}`.trim();
    return { firstName: first || display, lastName: last, displayName: display };
  }
  const clean = fullName.trim().replace(/\s+/g, " ");
  const parts = clean.split(" ");
  return {
    firstName: parts[0] || clean,
    lastName: parts.slice(1).join(" "),
    displayName: clean
  };
}

async function buildUniqueLogin(requestedLogin, email) {
  if (requestedLogin?.trim()) {
    return requestedLogin.trim().toLowerCase();
  }
  const baseRaw = email.split("@")[0].toLowerCase().replace(/[^a-z0-9_.-]/g, "");
  const base = baseRaw.length >= 3 ? baseRaw.slice(0, 28) : `user_${crypto.randomBytes(2).toString("hex")}`;
  const existing = await pool.query("SELECT 1 FROM users WHERE login = $1", [base]);
  if (existing.rowCount === 0) return base;
  return `${base}_${crypto.randomBytes(2).toString("hex")}`;
}

router.get("/check-availability", validate(checkAvailabilitySchema), async (req, res, next) => {
  try {
    const { field, value } = req.validated.query;
    if (field === "phone") {
      const normalizedPhone = normalizePhoneNumber(value);
      const digits = normalizedPhone.replace(/\D/g, "");
      if (!digits) return res.json({ available: true, field });
      const result = await pool.query(
        `SELECT id FROM users
         WHERE is_phone_verified = TRUE
           AND regexp_replace(COALESCE(phone, ''), '\\D', '', 'g') = $1
         LIMIT 1`,
        [digits]
      );
      return res.json({ available: result.rowCount === 0, field });
    }

    const normalized = value.trim().toLowerCase();
    const column = field === "email" ? "email" : "login";
    const result = await pool.query(`SELECT id FROM users WHERE LOWER(${column}) = $1`, [normalized]);

    return res.json({ available: result.rowCount === 0, field });
  } catch (error) {
    return next(error);
  }
});

router.post("/register", validate(registerSchema), async (req, res, next) => {
  try {
    const {
      fullName,
      firstName,
      lastName,
      email,
      phone,
      login,
      password
    } = req.validated.body;

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = normalizePhoneNumber(phone);
    const phoneDigits = normalizedPhone.replace(/\D/g, "");
    const normalizedLogin = await buildUniqueLogin(login, normalizedEmail);
    const names = splitFullName(fullName, firstName, lastName);

    const dup = await pool.query(
      `SELECT
         EXISTS(SELECT 1 FROM users WHERE LOWER(email) = $1) AS email_taken,
         EXISTS(SELECT 1 FROM users WHERE LOWER(login) = $2) AS login_taken,
         EXISTS(
           SELECT 1 FROM users
           WHERE is_phone_verified = TRUE
             AND regexp_replace(COALESCE(phone, ''), '\\D', '', 'g') = $3
         ) AS phone_taken`,
      [normalizedEmail, normalizedLogin, phoneDigits]
    );

    if (dup.rows[0].email_taken) {
      throw new HttpError(409, "Пользователь с таким email уже зарегистрирован");
    }
    if (dup.rows[0].login_taken) {
      throw new HttpError(409, "Этот логин уже занят");
    }
    if (dup.rows[0].phone_taken) {
      throw new HttpError(409, "Этот номер телефона уже подтверждён в другом аккаунте");
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const role = env.adminEmails.includes(normalizedEmail) ? "ADMIN" : "USER";
    const smsCode = generateSmsCode();

    const result = await pool.query(
      `INSERT INTO users (
          email, login, password_hash, first_name, last_name, display_name,
          phone, is_phone_verified, phone_verification_code, phone_verification_expires_at,
          is_adult, rules_accepted, role
       )
       VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, FALSE, $8, NOW() + ($9 || ' seconds')::interval,
          TRUE, TRUE, $10
       )
       RETURNING id, email, login, first_name, last_name, display_name,
                 phone, is_phone_verified, avatar_url, is_blocked, role, theme, created_at`,
      [
        normalizedEmail,
        normalizedLogin,
        passwordHash,
        names.firstName,
        names.lastName,
        names.displayName,
        normalizedPhone,
        smsCode,
        String(SMS_CODE_TTL_SECONDS),
        role
      ]
    );

    const user = result.rows[0];
    const token = signToken(user);

    return res.status(201).json({
      token,
      user: publicUser(user),
      verificationRequired: true,
      expiresInSeconds: SMS_CODE_TTL_SECONDS,
      demoSmsCode: smsCode
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/send-phone-code", requireAuth, validate(sendPhoneCodeSchema), async (req, res, next) => {
  try {
    const incomingPhone = req.validated.body.phone;
    const currentResult = await pool.query(
      "SELECT phone FROM users WHERE id = $1",
      [req.user.sub]
    );
    if (currentResult.rowCount === 0) {
      throw new HttpError(404, "Пользователь не найден");
    }

    const rawPhone = incomingPhone?.trim() || currentResult.rows[0].phone || "";
    const phoneErr = validatePhone(rawPhone);
    if (phoneErr) {
      throw new HttpError(400, phoneErr);
    }

    const normalizedPhone = normalizePhoneNumber(rawPhone);
    const smsCode = generateSmsCode();

    await pool.query(
      `UPDATE users
       SET phone = $1,
           phone_verification_code = $2,
           phone_verification_expires_at = NOW() + ($3 || ' seconds')::interval,
           updated_at = NOW()
       WHERE id = $4`,
      [normalizedPhone, smsCode, String(SMS_CODE_TTL_SECONDS), req.user.sub]
    );

    return res.json({
      ok: true,
      phone: normalizedPhone,
      expiresInSeconds: SMS_CODE_TTL_SECONDS,
      demoSmsCode: smsCode
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/verify-phone", requireAuth, validate(verifyPhoneSchema), async (req, res, next) => {
  try {
    const { code } = req.validated.body;
    const result = await pool.query(
      `SELECT id, phone, phone_verification_code, phone_verification_expires_at
       FROM users WHERE id = $1`,
      [req.user.sub]
    );
    if (result.rowCount === 0) {
      throw new HttpError(404, "Пользователь не найден");
    }

    const row = result.rows[0];
    if (!row.phone_verification_code || !row.phone_verification_expires_at) {
      throw new HttpError(400, "Сначала запросите код подтверждения");
    }
    if (new Date(row.phone_verification_expires_at) < new Date()) {
      throw new HttpError(400, "Время действия кода истекло. Отправьте код повторно");
    }
    if (row.phone_verification_code !== code) {
      throw new HttpError(400, "Неверный код подтверждения");
    }

    const updated = await pool.query(
      `UPDATE users
       SET is_phone_verified = TRUE,
           phone_verification_code = NULL,
           phone_verification_expires_at = NULL,
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, email, login, first_name, last_name, display_name,
                 phone, is_phone_verified, avatar_url, vk_url, telegram, bio,
                 is_blocked, role, theme, created_at`,
      [req.user.sub]
    );

    return res.json({
      ok: true,
      user: publicUser(updated.rows[0]),
      profile: updated.rows[0]
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", validate(loginSchema), async (req, res, next) => {
  try {
    const { login, password } = req.validated.body;
    const normalizedInput = login.trim().toLowerCase();
    const phoneDigits = normalizePhoneNumber(login).replace(/\D/g, "");

    const result = await pool.query(
      `SELECT id, email, login, display_name, first_name, last_name,
              phone, is_phone_verified, avatar_url, is_blocked, blocked_reason,
              role, theme, password_hash
       FROM users
       WHERE LOWER(login) = $1
          OR LOWER(email) = $1
          OR ($2 <> '' AND LENGTH($2) >= 10 AND regexp_replace(COALESCE(phone, ''), '\\D', '', 'g') = $2)
       ORDER BY CASE WHEN LOWER(login) = $1 OR LOWER(email) = $1 THEN 0 ELSE 1 END,
                CASE WHEN role = 'ADMIN' THEN 0 ELSE 1 END
       LIMIT 1`,
      [normalizedInput, phoneDigits]
    );

    if (result.rowCount === 0) {
      throw new HttpError(401, "Неверный логин или пароль");
    }

    const user = result.rows[0];
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      throw new HttpError(401, "Неверный логин или пароль");
    }

    if (user.is_blocked) {
      const reason = user.blocked_reason?.trim();
      throw new HttpError(
        403,
        reason ? `Ваш аккаунт заблокирован. Причина: ${reason}` : "Ваш аккаунт заблокирован"
      );
    }

    const token = signToken(user);

    return res.json({
      token,
      user: publicUser(user)
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, email, login, first_name, last_name, display_name,
              phone, is_phone_verified, avatar_url, vk_url, telegram, bio,
              is_blocked, role, theme, created_at
       FROM users WHERE id = $1`,
      [req.user.sub]
    );

    if (result.rowCount === 0) {
      throw new HttpError(404, "Пользователь не найден");
    }

    return res.json({ user: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
