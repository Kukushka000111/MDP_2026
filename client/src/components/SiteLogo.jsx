export default function SiteLogo({ size = 34, className = "" }) {
  const dimension = typeof size === "number" ? size : 34;
  return (
    <svg
      width={dimension}
      height={dimension}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="9" fill="#1d4ed8" />
      <circle cx="20" cy="20" r="12" stroke="white" strokeWidth="1.25" strokeOpacity="0.28" />
      <path
        d="M20 12.5c-3.1 0-5.6 2.4-5.6 5.5 0 3.9 5.6 9.8 5.6 9.8s5.6-5.9 5.6-9.8c0-3.1-2.5-5.5-5.6-5.5Z"
        fill="white"
      />
      <circle cx="20" cy="18" r="2" fill="#1d4ed8" />
    </svg>
  );
}
