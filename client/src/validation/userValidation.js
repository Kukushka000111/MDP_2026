const NAME_PART_REGEX = /^[\p{L}\-]+$/u;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validatePersonName(value, label) {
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
  return "";
}

export function validatePhoneInput(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    return "Введите номер телефона в формате +7 910 954-12-30";
  }
  return "";
}

export function getPasswordChecks(password) {
  return [
    { id: "len", label: "Минимум 8 символов", ok: password.length >= 8 },
    { id: "letter", label: "Буквы", ok: /[a-zа-яё]/i.test(password) },
    { id: "digit", label: "Хотя бы одна цифра", ok: /\d/.test(password) }
  ];
}

export function validatePassword(password) {
  const failed = getPasswordChecks(password).find((item) => !item.ok);
  if (!failed) return "";
  if (failed.id === "len") return "Пароль должен быть не короче 8 символов";
  if (failed.id === "letter") return "Добавьте в пароль буквы";
  return "Добавьте в пароль хотя бы одну цифру";
}

export function validateRegisterForm(form, availability = {}) {
  const errors = {};

  const fullName = form.fullName?.trim().replace(/\s+/g, " ") || "";
  if (!fullName || fullName.split(" ").length < 2) {
    errors.fullName = "Укажите имя и фамилию";
  } else {
    const nameErr = validatePersonName(fullName, "Имя и фамилия");
    if (nameErr) errors.fullName = nameErr;
  }

  if (!form.email.trim()) {
    errors.email = "Укажите электронную почту";
  } else if (!EMAIL_REGEX.test(form.email.trim())) {
    errors.email = "Проверьте формат электронной почты";
  } else if (availability.email === false) {
    errors.email = "Пользователь с таким email уже зарегистрирован";
  }

  const phoneErr = validatePhoneInput(form.phone);
  if (phoneErr) {
    errors.phone = phoneErr;
  } else if (availability.phone === false) {
    errors.phone = "Этот номер уже подтверждён в другом аккаунте";
  }

  const passErr = validatePassword(form.password);
  if (passErr) errors.password = passErr;

  return errors;
}

export function validateLoginForm(form) {
  const errors = {};
  if (!form.login.trim()) errors.login = "Введите email, телефон или логин";
  if (!form.password) errors.password = "Введите пароль";
  return errors;
}
