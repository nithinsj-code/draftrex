import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      className={cn("h-6 w-6", className)}
      fill="none"
    >
      <path
        d="M72 64h48c35.346 0 64 28.654 64 64s-28.654 64-64 64H72V64z"
        stroke="currentColor"
        strokeWidth="24"
        strokeLinejoin="round"
      />
      <path d="M72 128l48 48 48-48-48-48-48 48z" fill="currentColor" />
      <path
        d="M120 128v48"
        stroke="var(--background)"
        strokeWidth="8"
        strokeLinecap="round"
      />
    </svg>
  );
}
