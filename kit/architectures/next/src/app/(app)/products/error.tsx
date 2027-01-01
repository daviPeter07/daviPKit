"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { Button } from "@/components/ui/button";

export default function ProductsError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col items-start gap-4 p-6">
      <h1 className="text-2xl font-semibold">Não foi possível carregar os produtos</h1>
      <p className="text-muted-foreground">Confira se a API está no ar e tente de novo.</p>
      <Button onClick={retry}>Tentar de novo</Button>
    </main>
  );
}
