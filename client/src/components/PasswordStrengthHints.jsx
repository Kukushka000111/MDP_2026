import { getPasswordChecks } from "../validation/userValidation";
import { IconCheck } from "./Icons";

export default function PasswordStrengthHints({ password }) {
  const checks = getPasswordChecks(password);

  return (
    <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {checks.map((item) => (
        <li
          key={item.id}
          className={`inline-flex items-center gap-1 transition-colors ${
            item.ok
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          {item.ok ? (
            <IconCheck className="h-3.5 w-3.5" />
          ) : (
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-zinc-300 dark:bg-zinc-600" />
          )}
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
