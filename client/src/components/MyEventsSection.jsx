import UserLink from "./UserLink";
import {
  moderationBadgePastel,
  moderationStatusLabel,
  MODERATION_MESSAGES,
  registrationStatusClass,
  registrationStatusLabel
} from "../utils";

function ModerationNotice({ item }) {
  const hasReason = Boolean(item.rejection_reason?.trim());
  const hasComment = Boolean(item.moderation_comment?.trim());
  if (item.moderation_status === "APPROVED" && !hasComment) return null;
  if (item.moderation_status === "ARCHIVED") return null;

  return (
    <div className="mt-3 border-t border-zinc-100 pt-3 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
      <p>{MODERATION_MESSAGES[item.moderation_status]}</p>
      {hasReason && (
        <p className="mt-1 font-medium text-rose-700 dark:text-rose-400">
          Причина отказа: {item.rejection_reason}
        </p>
      )}
      {hasComment && (
        <p className="mt-1">
          Комментарий модератора: <span className="text-zinc-800 dark:text-zinc-200">{item.moderation_comment}</span>
        </p>
      )}
    </div>
  );
}

function ParticipantRow({ person, onReview, onKick, onOpenUser }) {
  return (
    <li className="py-3 text-sm first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <UserLink
              userId={person.id}
              name={person.display_name || person.login}
              avatarUrl={person.avatar_url}
              onOpenUser={onOpenUser}
              className="font-medium"
            />
            <span className={`px-2 py-0.5 text-xs font-medium ${registrationStatusClass(person.status)}`}>
              {registrationStatusLabel(person.status)}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {[person.email, person.phone, person.telegram].filter(Boolean).join(" · ")}
          </p>
          {person.message && (
            <p className="mt-1 text-xs text-zinc-700 dark:text-zinc-300">
              Сообщение: {person.message}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {person.status === "PENDING" && onReview && (
            <>
              <button
                type="button"
                className="btn-primary px-2.5 py-1 text-xs"
                onClick={() => onReview(person.id, "APPROVED")}
              >
                Подтвердить
              </button>
              <button
                type="button"
                className="btn-secondary px-2.5 py-1 text-xs"
                onClick={() => onReview(person.id, "REJECTED")}
              >
                Отклонить
              </button>
            </>
          )}
          {person.status === "APPROVED" && onKick && (
            <button
              type="button"
              className="btn-danger px-2.5 py-1 text-xs"
              onClick={() => onKick(person.id, person.display_name || person.login)}
            >
              Исключить
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

export default function MyEventsSection({
  myEvents,
  participantsByEvent,
  onShowParticipants,
  onReviewRegistration,
  onKickParticipant,
  onEdit,
  onOpen,
  onDelete,
  onOpenUser,
  onCreateEvent
}) {
  if (myEvents.length === 0) {
    return (
      <div className="empty-state space-y-3">
        <p>Вы ещё не создали ни одного события.</p>
        {onCreateEvent && (
          <button type="button" className="btn-primary text-xs" onClick={onCreateEvent}>
            Предложить событие
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {myEvents.map((item) => {
        const participants = participantsByEvent[item.id] || [];
        const loadedParticipants = Object.hasOwn(participantsByEvent, item.id);
        const pendingCount = participants.filter((p) => p.status === "PENDING").length;
        const canOpenPublic = ["APPROVED", "ARCHIVED"].includes(item.moderation_status);
        const dateStr = new Date(item.starts_at).toLocaleString("ru-RU", {
          day: "numeric",
          month: "long",
          hour: "2-digit",
          minute: "2-digit"
        });

        return (
          <article key={item.id} className="card-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs tabular-nums text-muted">
                  {dateStr}
                  {item.district_name ? ` · ${item.district_name} р-н` : ""}
                  {` · ${item.category_name}`}
                  {` · записались: ${item.registrations_count}`}
                  {item.event_type === "OFFICIAL" ? " · Официальная афиша" : " · Событие от жителей"}
                </p>
              </div>
              <span className={`shrink-0 px-2.5 py-0.5 text-xs font-medium ${moderationBadgePastel(item.moderation_status)}`}>
                {moderationStatusLabel(item.moderation_status)}
              </span>
            </div>

            <ModerationNotice item={item} />

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {canOpenPublic && (
                <button
                  type="button"
                  className="btn-secondary px-3 py-1.5 text-xs"
                  onClick={() => onOpen(item.id)}
                >
                  Открыть карточку
                </button>
              )}
              <button
                type="button"
                className="btn-secondary px-3 py-1.5 text-xs"
                onClick={() => onShowParticipants(item.id)}
              >
                <span>Заявки участников</span>
                {pendingCount > 0 && (
                  <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">
                    {pendingCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                className="btn-secondary px-3 py-1.5 text-xs"
                onClick={() => onEdit(item)}
              >
                {item.moderation_status === "REJECTED" || item.moderation_status === "NEEDS_EDIT"
                  ? "Доработать и отправить"
                  : "Редактировать"}
              </button>
              <button
                type="button"
                className="btn-danger ml-auto px-3 py-1.5 text-xs"
                onClick={() => onDelete(item.id)}
              >
                Удалить
              </button>
            </div>

            {loadedParticipants && (
              <div className="mt-4 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                {participants.length > 0 ? (
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {participants.map((person) => (
                      <ParticipantRow
                        key={person.id}
                        person={person}
                        onReview={
                          onReviewRegistration
                            ? (userId, status) => onReviewRegistration(item.id, userId, status)
                            : null
                        }
                        onKick={
                          onKickParticipant
                            ? (userId, name) => onKickParticipant(item.id, userId, name)
                            : null
                        }
                        onOpenUser={onOpenUser}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted">Заявок на участие пока не поступало.</p>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
