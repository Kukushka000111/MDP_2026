const NAME_PART_REGEX = /^[\p{L}\-]+$/u;

function validatePersonName(value, label) {
  const trimmed = String(value || "").trim().replace(/\s+/g, " ");
  if (trimmed.length < 2 || trimmed.length > 60) {
    return `${label}: от 2 до 60 символов`;
  }
  const parts = trimmed.split(" ");
  if (parts.length > 4) {
    return `${label}: укажите имя и фамилию`;
  }
  for (const part of parts) {
    if (part.length < 2) {
      return `${label}: каждое слово не короче 2 символов`;
    }
    if (!NAME_PART_REGEX.test(part)) {
      return `${label}: допускаются только буквы и дефис`;
    }
    if (part.includes("--")) {
      return `${label}: двойной дефис недопустим`;
    }
  }
  return null;
}

function normalizePhoneNumber(raw) {
  const value = String(raw || "").trim();
  if (!value) return "";
  let digits = value.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("8")) {
    digits = `7${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `7${digits}`;
  }
  return digits ? `+${digits}` : "";
}

function validatePhone(phone) {
  const normalized = normalizePhoneNumber(phone);
  const digits = normalized.replace(/\D/g, "");
  if (digits.length < 11 || digits.length > 15) {
    return "Укажите корректный номер телефона, например +7 910 954-12-30";
  }
  return null;
}

function validatePassword(password) {
  if (password.length < 8) {
    return "Пароль должен содержать не менее 8 символов";
  }
  if (!/[a-zа-яё]/i.test(password)) {
    return "Добавьте в пароль буквы";
  }
  if (!/\d/.test(password)) {
    return "Добавьте в пароль хотя бы одну цифру";
  }
  return null;
}

function validateLogin(login) {
  const trimmed = String(login || "").trim();
  if (trimmed.length < 3 || trimmed.length > 40) {
    return "Логин: от 3 до 40 символов";
  }
  if (!/^[A-Za-z0-9_.-]+$/.test(trimmed)) {
    return "Логин может содержать латиницу, цифры и символы . _ -";
  }
  return null;
}

module.exports = {
  validatePersonName,
  validatePassword,
  validateLogin,
  validatePhone,
  normalizePhoneNumber,
  NAME_PART_REGEX
};
