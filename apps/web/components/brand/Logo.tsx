import Link from "next/link";

interface LogoProps {
  href?: string;
  compact?: boolean;
}

export function Logo({ href = "/", compact = false }: LogoProps) {
  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-cv-primary/40 bg-cv-bg-secondary shadow-glow">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2L20.5 7V17L12 22L3.5 17V7L12 2Z"
            stroke="#6C8CFF"
            strokeWidth="1.75"
          />
          <path
            d="M12 7L16.5 9.6V14.8L12 17.4L7.5 14.8V9.6L12 7Z"
            stroke="#39D5E8"
            strokeWidth="1.5"
          />
          <circle cx="12" cy="12" r="2" fill="#A78BFA" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-[0.14em] text-cv-text">
            CODEVISION
          </span>
          <span className="mt-0.5 text-[10px] font-medium tracking-[0.08em] text-cv-muted">
            INTELLIGENCE ENGINE
          </span>
        </span>
      )}
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
