"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fullLoad } from "@/shared/full-load";
import { send } from "@/shared/problem";

export function LogoutButton() {
  const [state, setState] = useState<"idle" | "leaving" | "failed">("idle");

  async function leave() {
    setState("leaving");
    const failed = await send("POST", "/api/auth/logout");
    // Who leaves a shared computer has to know that the session is still open.
    if (failed) return setState("failed");
    fullLoad("/login");
  }

  return (
    <Button variant="outline" size="sm" onClick={leave} disabled={state === "leaving"}>
      {state === "failed" ? "Não saiu. Tentar de novo" : "Sair"}
    </Button>
  );
}
