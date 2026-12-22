export default function SiteLogo({ size = 28, className = "" }) {
  const dimension = typeof size === "number" ? size : 28;
  return (
    <svg
      width={dimension}
      height={dimension}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path
        d="M16 3C10.5 3 6 7.3 6 12.6C6 19.9 16 29.5 16 29.5C16 29.5 26 19.9 26 12.6C26 7.3 21.5 3 16 3Z"
        fill="#C2410C"
      />
      <circle cx="16" cy="12.5" r="3.8" fill="#FAF9F6" />
    </svg>
  );
}
