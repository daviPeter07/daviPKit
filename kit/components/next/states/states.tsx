import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

/** For the `fallback` of the `<Suspense>` around a list. */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Carregando…</span>
      {Array.from({ length: rows }, (_, row) => (
        <Skeleton key={row} className="h-10 w-full" />
      ))}
    </div>
  );
}

type StateProps = { title: string; description?: string; action?: ReactNode };

export function EmptyState({ title, description, action }: StateProps) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}

/** For `error.tsx`. Say what the person can do, not what broke. */
export function ErrorState({ title, description, onRetry }: Omit<StateProps, "action"> & { onRetry: () => void }) {
  return (
    <div role="alert">
      <EmptyState title={title} description={description} action={<Button onClick={onRetry}>Tentar de novo</Button>} />
    </div>
  );
}
