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
      className={`inline-flex items-center gap-1.5 text-left text-ink underline-offset-2 transition-colors hover:text-terracotta hover:underline dark:text-[#E7E5E0] dark:hover:text-orange-400 ${className}`}
    >
      {avatarUrl && (
        <img src={avatarUrl} alt="" className="h-5 w-5 shrink-0 rounded-full object-cover" />
      )}
      <span>{name}</span>
    </button>
  );
}
