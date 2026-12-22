export default function UserLink({ userId, name, avatarUrl, onOpenUser, className = "" }) {
  if (!userId || !onOpenUser) {
    return <span className={className}>{name}</span>;
  }

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onOpenUser(userId);
      }}
      className={`inline-flex items-center gap-2 text-left text-zinc-900 underline-offset-2 hover:text-blue-700 hover:underline dark:text-zinc-100 dark:hover:text-blue-400 ${className}`}
    >
      {avatarUrl && (
        <img src={avatarUrl} alt="" className="h-5 w-5 shrink-0 rounded-full object-cover" />
      )}
      <span>{name}</span>
    </button>
  );
}
