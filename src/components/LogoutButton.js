"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();

  async function handleLogout(event) {
    event.preventDefault();
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <form onSubmit={handleLogout}>
      <button type="submit" className="logout-button">
        Log out
      </button>
    </form>
  );
}