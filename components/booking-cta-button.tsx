"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const HIDE_ON = ["/booking", "/booking/success", "/plan"];

export function BookingCtaButton() {
  const pathname = usePathname();

  // Don't show on booking, success, or planner pages
  if (HIDE_ON.some((p) => pathname.startsWith(p))) return null;

  return (
    <Link
      href="/booking"
      aria-label="Book a session"
      className="fixed left-4 bottom-6 z-40 flex items-center gap-2 rounded-full bg-[#00C6AE] px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#00a896] active:scale-95 transition-all duration-200 select-none"
      style={{ writingMode: "horizontal-tb" }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
        className="w-4 h-4 shrink-0"
        aria-hidden="true"
      >
        <path d="M5.25 12a.75.75 0 01.75-.75h.01a.75.75 0 01.75.75v.01a.75.75 0 01-.75.75H6a.75.75 0 01-.75-.75V12zM6 13.25a.75.75 0 00-.75.75v.01c0 .414.336.75.75.75h.01a.75.75 0 00.75-.75V14a.75.75 0 00-.75-.75H6zM9.25 12a.75.75 0 01.75-.75h.01a.75.75 0 01.75.75v.01a.75.75 0 01-.75.75H10a.75.75 0 01-.75-.75V12zM10 13.25a.75.75 0 00-.75.75v.01c0 .414.336.75.75.75h.01a.75.75 0 00.75-.75V14a.75.75 0 00-.75-.75H10zM13.25 12a.75.75 0 01.75-.75h.01a.75.75 0 01.75.75v.01a.75.75 0 01-.75.75H14a.75.75 0 01-.75-.75V12z" />
        <path
          fillRule="evenodd"
          d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75z"
          clipRule="evenodd"
        />
      </svg>
      Book a Session
    </Link>
  );
}
