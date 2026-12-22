export default function AdminStatsBar({ stats }) {
  if (!stats) return null;

  const { totals, moderation } = stats;
  const onCheck = (moderation.PENDING || 0) + (moderation.NEEDS_EDIT || 0);

  const items = [
    { label: "На проверке", value: onCheck, highlight: onCheck > 0 },
    { label: "Опубликовано", value: moderation.APPROVED || 0 },
    { label: "В архиве", value: moderation.ARCHIVED || 0 },
    { label: "Отклонено", value: moderation.REJECTED || 0 },
    { label: "Пользователей", value: totals.users_count || 0 },
    { label: "Обращений", value: totals.reports_count ?? 0 }
  ];

  return (
    <section className="card-surface grid grid-cols-2 divide-y divide-zinc-100 sm:grid-cols-3 sm:divide-y-0 lg:grid-cols-6 lg:divide-x dark:divide-zinc-800">
      {items.map((item) => (
        <div key={item.label} className="px-4 py-3.5">
          <p className="text-xs text-muted">{item.label}</p>
          <p
            className={`mt-1 text-2xl font-semibold tabular-nums ${
              item.highlight
                ? "text-terracotta dark:text-orange-400"
                : "text-zinc-900 dark:text-zinc-100"
            }`}
          >
            {item.value}
          </p>
        </div>
      ))}
    </section>
  );
}
