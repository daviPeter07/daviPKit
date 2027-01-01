"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { listHref } from "./list-query";

export type Filter = {
  name: string;
  label: string;
  /** Without the option that shows everything, which is added first. */
  options: { value: string; label: string }[];
};

/** Search and filters of a list. They live in the URL. Put it inside a `<Suspense>`. */
export function ListToolbar({ searchLabel, filters = [] }: { searchLabel: string; filters?: Filter[] }) {
  const id = useId();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const urlSearch = params.get("search") ?? "";
  const [text, setText] = useState(urlSearch);
  const [sent, setSent] = useState(urlSearch);
  const [seen, setSeen] = useState(urlSearch);
  // The URL changed from outside, such as with the back button. A result of
  // what was typed here must not replace what was typed since.
  if (urlSearch !== seen) {
    setSeen(urlSearch);
    if (urlSearch !== sent && !pending) setText(urlSearch);
  }

  function change(changes: Record<string, string>) {
    if ("search" in changes) setSent(changes.search);
    const query = listHref(new URLSearchParams(params), changes);
    startTransition(() => router.replace(query === "?" ? pathname : query, { scroll: false }));
  }

  useEffect(() => {
    const search = text.trim();
    if (search === urlSearch) return;
    const timer = setTimeout(() => change({ search }), 300);
    return () => clearTimeout(timer);
    // Only typing starts the wait.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const dirty = text !== "" || filters.some((filter) => params.get(filter.name));

  return (
    <div role="search" aria-busy={pending} className="flex flex-wrap items-end gap-3">
      <div className="flex min-w-48 flex-1 flex-col gap-1.5">
        <Label htmlFor={`${id}-search`}>{searchLabel}</Label>
        <Input
          id={`${id}-search`}
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && change({ search: text.trim() })}
          autoComplete="off"
        />
      </div>
      {filters.map((filter) => (
        <div key={filter.name} className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-${filter.name}`}>{filter.label}</Label>
          <NativeSelect
            id={`${id}-${filter.name}`}
            value={params.get(filter.name) ?? ""}
            onChange={(event) => change({ [filter.name]: event.target.value })}
          >
            <NativeSelectOption value="">Todos</NativeSelectOption>
            {filter.options.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      ))}
      {dirty && (
        <Button
          variant="ghost"
          onClick={() => {
            setText("");
            change(Object.fromEntries(["search", ...filters.map((filter) => filter.name)].map((name) => [name, ""])));
          }}
        >
          Limpar
        </Button>
      )}
    </div>
  );
}
