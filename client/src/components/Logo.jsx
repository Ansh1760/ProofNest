export function Logo({ size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-8 w-8' : 'h-7 w-7';
  const textSize = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-[15px]';

  return (
    <div className="inline-flex items-center gap-2 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="10" fill="#5E6AD2" />
        <path
          d="M18 8L10 11.4V17.4C10 22.7 13.4 27.6 18 29C22.6 27.6 26 22.7 26 17.4V11.4L18 8Z"
          fill="white"
          fillOpacity="0.16"
          stroke="white"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 18.2L16.9 20.6L21.8 15.6"
          stroke="white"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 ${textSize}`}>
        ProofNest
      </span>
    </div>
  );
}
