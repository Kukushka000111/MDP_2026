import { useEffect, useState } from "react";
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  getAdminUsers,
  setAdminUserBlock,
  setAdminUserRole,
  updateAdminCategory
} from "../api";
import { moderationBadgePastel, moderationStatusLabel, roleDisplayLabel } from "../utils";
import AdminStatsBar from "./AdminStatsBar";
import CustomSelect from "./CustomSelect";
import { IconCheck, IconImage, IconSearch } from "./Icons";

const DEFAULT_REJECTION_REASONS = [
  "Недостоверные сведения",
  "Реклама или спам",
  "Некорректный адрес или время",
  "Нарушение правил площадки"
];

const QUEUE_FILTER_OPTIONS = [
  { value: "", label: "Ожидают проверки" },
  { value: "PENDING", label: "Только новые" },
  { value: "NEEDS_EDIT", label: "На доработке" },
  { value: "APPROVED", label: "Опубликованные" },
  { value: "REJECTED", label: "Отклонённые" },
  { value: "ARCHIVED", label: "В архиве" }
];

const ROLE_OPTIONS = [
  { value: "USER", label: "Житель" },
  { value: "MODERATOR", label: "Модератор" },
  { value: "ADMIN", label: "Администратор" }
];

function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export default function ModerationPanel({
  token,
  userRole,
  currentUserId,
  meta,
  stats,
  queue,
  reports = [],
  moderationFilter,
  setModerationFilter,
  moderationComments,
  setModerationComments,
  onApplyModeration,
  onOpenEvent,
  onCategoriesChanged,
  showToast
}) {
  const isAdmin = userRole === "ADMIN";
  const reasons =
    meta?.rejectionReasons?.length > 0 ? meta.rejectionReasons : DEFAULT_REJECTION_REASONS;
  const rejectionOptions = [
    { value: "", label: "Выберите причину из справочника" },
    ...reasons.map((r) => ({ value: r, label: r }))
  ];

  const [activeTab, setActiveTab] = useState("queue");
  const [rejectionReasonsByEvent, setRejectionReasonsByEvent] = useState({});
  const [reasonErrors, setReasonErrors] = useState({});

  const [usersQuery, setUsersQuery] = useState("");
  const [usersList, setUsersList] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [blockReasonByUser, setBlockReasonByUser] = useState({});

  const [categoriesList, setCategoriesList] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategorySlug, setNewCategorySlug] = useState("");
  const [editingCategory, setEditingCategory] = useState({ id: "", name: "", slug: "" });

  useEffect(() => {
    if (!isAdmin || !token || activeTab !== "users") return undefined;
    let cancelled = false;
    setUsersLoading(true);
    const timer = setTimeout(async () => {
      try {
        const items = await getAdminUsers(token, usersQuery);
        if (!cancelled) setUsersList(items);
      } catch (error) {
        if (!cancelled) showToast?.(error.message, "error");
      } finally {
        if (!cancelled) setUsersLoading(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isAdmin, token, activeTab, usersQuery, showToast]);

  useEffect(() => {
    if (!isAdmin || !token || activeTab !== "categories") return undefined;
    let cancelled = false;
    (async () => {
      try {
        const items = await getAdminCategories(token);
        if (!cancelled) setCategoriesList(items);
      } catch (error) {
        if (!cancelled) showToast?.(error.message, "error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, token, activeTab, showToast]);

  function handleDecision(eventId, status) {
    if (status === "REJECTED") {
      const selectedReason = (rejectionReasonsByEvent[eventId] || "").trim();
      if (!selectedReason) {
        setReasonErrors((prev) => ({
          ...prev,
          [eventId]: "Укажите причину отказа согласно регламенту"
        }));
        return;
      }
      setReasonErrors((prev) => ({ ...prev, [eventId]: "" }));
      onApplyModeration(eventId, status, selectedReason);
      return;
    }
    setReasonErrors((prev) => ({ ...prev, [eventId]: "" }));
    onApplyModeration(eventId, status, "");
  }

  async function handleToggleBlock(targetUser) {
    const nextBlocked = !targetUser.is_blocked;
    const reason = (blockReasonByUser[targetUser.id] || "").trim() || "Нарушение правил площадки";
    try {
      const updated = await setAdminUserBlock(token, targetUser.id, nextBlocked, reason);
      setUsersList((prev) => prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)));
      showToast?.(
        nextBlocked ? "Пользователь заблокирован" : "Блокировка снята",
        "success"
      );
    } catch (error) {
      showToast?.(error.message, "error");
    }
  }

  async function handleChangeRole(targetUser, nextRole) {
    try {
      const updated = await setAdminUserRole(token, targetUser.id, nextRole);
      setUsersList((prev) => prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)));
      showToast?.(`Назначена роль: ${roleDisplayLabel(nextRole)}`, "success");
    } catch (error) {
      showToast?.(error.message, "error");
    }
  }

  async function handleAddCategory(event) {
    event.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const created = await createAdminCategory(token, {
        name: newCategoryName.trim(),
        slug: newCategorySlug.trim()
      });
      setCategoriesList((prev) => [...prev, created]);
      setNewCategoryName("");
      setNewCategorySlug("");
      onCategoriesChanged?.();
      showToast?.("Категория добавлена в справочник", "success");
    } catch (error) {
      showToast?.(error.message, "error");
    }
  }

  async function handleSaveCategoryEdit(categoryId) {
    try {
      const updated = await updateAdminCategory(token, categoryId, {
        name: editingCategory.name.trim(),
        slug: editingCategory.slug.trim()
      });
      setCategoriesList((prev) => prev.map((c) => (c.id === categoryId ? updated : c)));
      setEditingCategory({ id: "", name: "", slug: "" });
      onCategoriesChanged?.();
      showToast?.("Категория обновлена", "success");
    } catch (error) {
      showToast?.(error.message, "error");
    }
  }

  async function handleToggleCategoryArchive(category) {
    try {
      const updated = await updateAdminCategory(token, category.id, {
        isArchived: !category.is_archived
      });
      setCategoriesList((prev) => prev.map((c) => (c.id === category.id ? updated : c)));
      onCategoriesChanged?.();
      showToast?.(
        updated.is_archived ? "Категория переведена в архив" : "Категория возвращена в афишу",
        "success"
      );
    } catch (error) {
      showToast?.(error.message, "error");
    }
  }

  async function handleDeleteCategory(category) {
    try {
      await deleteAdminCategory(token, category.id);
      setCategoriesList((prev) => prev.filter((c) => c.id !== category.id));
      onCategoriesChanged?.();
      showToast?.("Категория удалена", "success");
    } catch (error) {
      showToast?.(error.message, "error");
    }
  }

  return (
    <div className="mb-10 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-heading text-2xl">
          {isAdmin ? "Панель модерации и управления" : "Панель модерации"}
        </h1>

        <div className="tab-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "queue"}
            className={`tab-btn ${activeTab === "queue" ? "tab-btn-active" : "tab-btn-inactive"}`}
            onClick={() => setActiveTab("queue")}
          >
            Очередь заявок ({queue.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "reports"}
            className={`tab-btn ${activeTab === "reports" ? "tab-btn-active" : "tab-btn-inactive"}`}
            onClick={() => setActiveTab("reports")}
          >
            Обращения ({reports.length})
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "users"}
                className={`tab-btn ${activeTab === "users" ? "tab-btn-active" : "tab-btn-inactive"}`}
                onClick={() => setActiveTab("users")}
              >
                Пользователи
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "categories"}
                className={`tab-btn ${activeTab === "categories" ? "tab-btn-active" : "tab-btn-inactive"}`}
                onClick={() => setActiveTab("categories")}
              >
                Категории
              </button>
            </>
          )}
        </div>
      </div>

      <AdminStatsBar stats={stats} />

      {activeTab === "queue" && (
        <section className="card-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Заявки пользователей
            </h2>
            <CustomSelect
              ariaLabel="Фильтр статуса заявок"
              value={moderationFilter}
              onChange={setModerationFilter}
              options={QUEUE_FILTER_OPTIONS}
              className="w-56"
            />
          </div>

          {queue.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              Все входящие заявки обработаны. Очередь пуста
            </p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {queue.map((item) => (
                <div key={item.id} className="py-5 first:pt-1 last:pb-1">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="h-24 w-full shrink-0 overflow-hidden rounded-lg bg-zinc-100 sm:w-40 dark:bg-zinc-800">
                      {item.image_url ? (
                        <img src={item.image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-zinc-400">
                          <IconImage className="h-6 w-6" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            className="text-left text-base font-semibold text-ink hover:text-terracotta hover:underline dark:text-[#F4F3EF] dark:hover:text-orange-400"
                            onClick={() => onOpenEvent?.(item.id)}
                          >
                            {item.title}
                          </button>
                          <span className={`px-2 py-0.5 text-xs font-medium ${moderationBadgePastel(item.moderation_status)}`}>
                            {moderationStatusLabel(item.moderation_status)}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
                          onClick={() => onOpenEvent?.(item.id)}
                        >
                          Просмотреть
                        </button>
                      </div>

                      <p className="mt-1 text-xs text-muted">
                        Автор: {item.created_by_name}
                        {item.created_by_email ? ` (${item.created_by_email})` : ""}
                        {item.created_by_phone ? ` · ${item.created_by_phone}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-muted">
                        {item.category_name}
                        {item.district_name ? ` · ${item.district_name} р-н` : ""}
                        {item.address ? ` · ${item.address}` : ""}
                        {` · ${formatDate(item.starts_at)}`}
                      </p>
                      {item.description && (
                        <p className="mt-2 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`reason-${item.id}`} className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                        Причина отказа (обязательна при отклонении)
                      </label>
                      <CustomSelect
                        id={`reason-${item.id}`}
                        value={rejectionReasonsByEvent[item.id] || ""}
                        onChange={(val) => {
                          setRejectionReasonsByEvent((prev) => ({ ...prev, [item.id]: val }));
                          if (val) setReasonErrors((prev) => ({ ...prev, [item.id]: "" }));
                        }}
                        options={rejectionOptions}
                        placeholder="Выберите причину из справочника"
                        hasError={Boolean(reasonErrors[item.id])}
                      />
                      {reasonErrors[item.id] && (
                        <p className="mt-1 text-xs text-rose-600">{reasonErrors[item.id]}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor={`comment-${item.id}`} className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                        Пояснение для автора
                      </label>
                      <input
                        id={`comment-${item.id}`}
                        className="input-field"
                        placeholder="Что исправить или уточнить"
                        value={moderationComments[item.id] || ""}
                        onChange={(event) =>
                          setModerationComments((prev) => ({
                            ...prev,
                            [item.id]: event.target.value
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn-primary px-4 py-1.5 text-xs"
                      onClick={() => handleDecision(item.id, "APPROVED")}
                    >
                      Утвердить публикацию
                    </button>
                    <button
                      type="button"
                      className="btn-secondary px-4 py-1.5 text-xs"
                      onClick={() => handleDecision(item.id, "NEEDS_EDIT")}
                    >
                      На доработку
                    </button>
                    <button
                      type="button"
                      className="btn-danger px-4 py-1.5 text-xs"
                      onClick={() => handleDecision(item.id, "REJECTED")}
                    >
                      Отклонить заявку
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "reports" && (
        <section className="card-surface p-5">
          <h2 className="mb-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Обращения пользователей по опубликованным карточкам
          </h2>
          {reports.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Обращений пока не поступало</p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {reports.map((item) => (
                <div key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        className="text-left text-sm font-semibold text-ink hover:text-terracotta hover:underline dark:text-[#F4F3EF] dark:hover:text-orange-400"
                        onClick={() => onOpenEvent?.(item.event_id)}
                      >
                        {item.event_title}
                      </button>
                      <p className="mt-0.5 text-xs tabular-nums text-muted">
                        Отправил: {item.reporter_name || item.reporter_login}
                        {item.reporter_email ? ` (${item.reporter_email})` : ""}
                        {" · "}
                        {formatDate(item.created_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary px-3 py-1 text-xs"
                      onClick={() => onOpenEvent?.(item.event_id)}
                    >
                      Открыть карточку
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
                    {item.reason?.trim() || "Без комментария"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "users" && isAdmin && (
        <section className="card-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Реестр зарегистрированных пользователей
            </h2>
            <div className="relative w-full sm:w-72">
              <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                aria-label="Поиск пользователя"
                className="input-field pl-9 text-xs"
                placeholder="Имя, email или телефон"
                value={usersQuery}
                onChange={(e) => setUsersQuery(e.target.value)}
              />
            </div>
          </div>

          {usersLoading && <p className="py-4 text-sm text-muted">Загрузка списка…</p>}

          {!usersLoading && (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {usersList.map((u) => {
                const isSelf = u.id === currentUserId;
                return (
                  <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {u.display_name}
                        </span>
                        <span className="text-xs text-muted">@{u.login}</span>
                        {u.is_phone_verified && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <IconCheck className="h-3 w-3" />
                            Телефон подтверждён
                          </span>
                        )}
                        {u.is_blocked && (
                          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                            Заблокирован{u.blocked_reason ? `: ${u.blocked_reason}` : ""}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs tabular-nums text-muted">
                        {u.email}
                        {u.phone ? ` · ${u.phone}` : ""}
                        {` · Событий: ${u.events_count}`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <CustomSelect
                        ariaLabel={`Роль пользователя ${u.display_name}`}
                        disabled={isSelf}
                        value={u.role}
                        onChange={(val) => handleChangeRole(u, val)}
                        options={ROLE_OPTIONS}
                        className="w-40"
                        buttonClassName="py-1.5 text-xs"
                      />

                      {!isSelf && !u.is_blocked && (
                        <input
                          className="input-field w-44 py-1.5 text-xs"
                          placeholder="Причина блокировки"
                          value={blockReasonByUser[u.id] || ""}
                          onChange={(e) =>
                            setBlockReasonByUser((prev) => ({ ...prev, [u.id]: e.target.value }))
                          }
                        />
                      )}

                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => handleToggleBlock(u)}
                          className={u.is_blocked ? "btn-secondary px-3 py-1.5 text-xs" : "btn-danger px-3 py-1.5 text-xs"}
                        >
                          {u.is_blocked ? "Разблокировать" : "Заблокировать"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {usersList.length === 0 && (
                <p className="py-4 text-center text-sm text-muted">Пользователи не найдены</p>
              )}
            </div>
          )}
        </section>
      )}

      {activeTab === "categories" && isAdmin && (
        <section className="card-surface space-y-5 p-5">
          <div>
            <h2 className="mb-3 text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Справочник категорий афиши
            </h2>
            <form onSubmit={handleAddCategory} className="flex flex-wrap items-end gap-2.5">
              <div className="min-w-[200px] flex-1">
                <label htmlFor="new-cat-name" className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Наименование категории
                </label>
                <input
                  id="new-cat-name"
                  className="input-field text-xs"
                  placeholder="Например: Уличный спорт"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  required
                />
              </div>
              <div className="w-48">
                <label htmlFor="new-cat-slug" className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Код (slug, необязательно)
                </label>
                <input
                  id="new-cat-slug"
                  className="input-field text-xs"
                  placeholder="street-sport"
                  value={newCategorySlug}
                  onChange={(e) => setNewCategorySlug(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary px-4 py-2 text-xs">
                Добавить категорию
              </button>
            </form>
          </div>

          <div className="divide-y divide-zinc-100 border-t border-zinc-100 pt-2 dark:divide-zinc-800 dark:border-zinc-800">
            {categoriesList.map((cat) => {
              const isEditing = editingCategory.id === cat.id;
              return (
                <div key={cat.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  {isEditing ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <input
                        className="input-field w-48 py-1 text-xs"
                        value={editingCategory.name}
                        onChange={(e) =>
                          setEditingCategory((prev) => ({ ...prev, name: e.target.value }))
                        }
                      />
                      <input
                        className="input-field w-36 py-1 text-xs"
                        value={editingCategory.slug}
                        onChange={(e) =>
                          setEditingCategory((prev) => ({ ...prev, slug: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn-primary px-3 py-1 text-xs"
                        onClick={() => handleSaveCategoryEdit(cat.id)}
                      >
                        Сохранить
                      </button>
                      <button
                        type="button"
                        className="btn-secondary px-3 py-1 text-xs"
                        onClick={() => setEditingCategory({ id: "", name: "", slug: "" })}
                      >
                        Отмена
                      </button>
                    </div>
                  ) : (
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {cat.name}
                        </span>
                        {cat.slug && (
                          <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                            {cat.slug}
                          </code>
                        )}
                        {cat.is_archived && (
                          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                            В архиве
                          </span>
                        )}
                      </div>
                      <p className="text-xs tabular-nums text-muted">
                        Привязано событий: {cat.events_count}
                      </p>
                    </div>
                  )}

                  {!isEditing && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="btn-secondary px-2.5 py-1 text-xs"
                        onClick={() =>
                          setEditingCategory({
                            id: cat.id,
                            name: cat.name,
                            slug: cat.slug || ""
                          })
                        }
                      >
                        Изменить
                      </button>
                      <button
                        type="button"
                        className="btn-secondary px-2.5 py-1 text-xs"
                        onClick={() => handleToggleCategoryArchive(cat)}
                      >
                        {cat.is_archived ? "Вернуть из архива" : "В архив"}
                      </button>
                      {cat.events_count === 0 && (
                        <button
                          type="button"
                          className="btn-danger px-2.5 py-1 text-xs"
                          onClick={() => handleDeleteCategory(cat)}
                        >
                          Удалить
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
