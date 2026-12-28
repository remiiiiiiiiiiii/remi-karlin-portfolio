"use client";

import { useRouter } from "next/navigation";
import { ArrowLeftIcon } from "./icons";

export default function BackButton() {
  const router = useRouter();

  return (
    <button
      onClick={() => router.back()}
      aria-label="Go back"
      className="back-btn glass"
    >
      <ArrowLeftIcon />
    </button>
  );
}
