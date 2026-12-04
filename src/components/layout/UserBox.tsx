"use client";
import { UserButton, useUser } from "@clerk/nextjs";

export function UserBox() {
  const { user, isLoaded } = useUser();
  const label = isLoaded
    ? (user?.primaryEmailAddress?.emailAddress ?? user?.username ?? "")
    : "…";

  return (
    <div className="mt-auto flex items-center gap-3 border-t border-border pt-4">
      <UserButton />
      <p className="truncate text-xs text-muted">{label}</p>
    </div>
  );
}