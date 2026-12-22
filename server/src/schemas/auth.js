const { z } = require("zod");
const {
  validatePersonName,
  validatePassword,
  validateLogin,
  validatePhone
} = require("../utils/user-validation");

const registerSchema = z
  .object({
    body: z.object({
      fullName: z.string().optional().default(""),
      firstName: z.string().optional().default(""),
      lastName: z.string().optional().default(""),
      email: z.string().email("Укажите корректный email"),
      phone: z.string().min(1, "Укажите номер телефона"),
      login: z.string().optional().default(""),
      password: z.string().min(1, "Укажите пароль"),
      passwordConfirm: z.string().optional()
    }),
    query: z.object({}).optional(),
    params: z.object({}).optional()
  })
  .superRefine((data, ctx) => {
    const b = data.body;
    const combinedName = b.fullName.trim() || `${b.firstName.trim()} ${b.lastName.trim()}`.trim();
    const nameErr = validatePersonName(combinedName, "Имя и фамилия");
    if (nameErr) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: nameErr,
        path: ["body", b.fullName ? "fullName" : "firstName"]
      });
    }

    const phoneErr = validatePhone(b.phone);
    if (phoneErr) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: phoneErr, path: ["body", "phone"] });
    }

    if (b.login.trim()) {
      const loginErr = validateLogin(b.login);
      if (loginErr) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: loginErr, path: ["body", "login"] });
      }
    }

    const passErr = validatePassword(b.password);
    if (passErr) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: passErr, path: ["body", "password"] });
    }

    if (b.passwordConfirm !== undefined && b.password !== b.passwordConfirm) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Пароли не совпадают",
        path: ["body", "passwordConfirm"]
      });
    }
  });

const loginSchema = z.object({
  body: z.object({
    login: z.string().min(1, "Введите email, телефон или логин"),
    password: z.string().min(1, "Введите пароль")
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional()
});

const sendPhoneCodeSchema = z.object({
  body: z.object({
    phone: z.string().optional().default("")
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional()
});

const verifyPhoneSchema = z.object({
  body: z.object({
    code: z
      .string()
      .trim()
      .regex(/^\d{4}$/, "Введите 4-значный код из SMS")
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional()
});

const checkAvailabilitySchema = z.object({
  body: z.object({}).optional(),
  query: z.object({
    field: z.enum(["email", "login", "phone"]),
    value: z.string().min(1)
  }),
  params: z.object({}).optional()
});

module.exports = {
  registerSchema,
  loginSchema,
  sendPhoneCodeSchema,
  verifyPhoneSchema,
  checkAvailabilitySchema
};
