
export default function BrandLogo({
  size = 'navbar',
  descriptor = 'Event Intelligence',
  showBadge = false,
}) {
  const iconSize =
    size === 'auth'
      ? 'h-12 w-12'
      : size === 'sidebar'
        ? 'h-9 w-9'
        : 'h-10 w-10';

  const nameSize =
    size === 'sidebar'
      ? 'text-base'
      : size === 'auth'
        ? 'text-2xl'
        : 'text-xl';

  return (
    <div className="flex items-center gap-2.5">
      {/* Orbit Icon */}
      <div
        className={`${iconSize} flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-teal-400 to-cyan-400 shadow-glow`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 40 40"
          className="h-[82%] w-[82%]"
          fill="none"
        >
          <circle
            cx="20"
            cy="20"
            r="9.5"
            stroke="white"
            strokeWidth="3"
          />

          <ellipse
            cx="20"
            cy="20"
            rx="17"
            ry="6.5"
            transform="rotate(-32 20 20)"
            stroke="#CCFBF1"
            strokeWidth="2.6"
          />

          <circle
            cx="31.5"
            cy="9"
            r="2.1"
            fill="white"
          />
        </svg>
      </div>

      {/* Brand Name and Descriptor */}
      <div
        className={
          showBadge
            ? 'flex items-center gap-2.5'
            : 'flex flex-col'
        }
      >
        <span
          className={`${nameSize} font-display font-semibold leading-none text-white`}
        >
          Orbit
        </span>

        {descriptor && showBadge ? (
          <span className="hidden rounded-full border border-brand-500/20 bg-brand-500/15 px-2.5 py-1 text-xs font-medium text-brand-300 sm:inline">
            {descriptor}
          </span>
        ) : descriptor ? (
          <span className="mt-1 text-xs leading-none text-slate-500">
            {descriptor}
          </span>
        ) : null}
      </div>
    </div>
  );
}
