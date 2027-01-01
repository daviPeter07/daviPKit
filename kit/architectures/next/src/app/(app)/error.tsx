"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { ErrorState } from "@/components/kit/states";

export default function AppError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });
  return <ErrorState title="Não foi possível abrir esta página" description="Confira sua conexão e tente de novo." onRetry={retry} />;
}
