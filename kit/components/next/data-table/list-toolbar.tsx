"use client";

import { useQueryStates } from "nuqs";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Filter, ListParams } from "./list-params";

type Props = { params: ListParams; searchLabel: string; filters?: Filter[] };

/** Search and filters of a list. They live in the URL. Put it inside a `<Suspense>`. */
export function ListToolbar({ params, searchLabel, filters = [] }: Props) {
  const id = useId();
  const [query, setQuery] = useQueryStates(params);
  const values: Record<string, unknown> = query;

  const [text, setText] = useState(query.search);
  const [seen, setSeen] = useState(query.search);
  // The URL changed from outside, such as with the back button.
  if (query.search !== seen) {
    setSeen(query.search);
    if (query.search !== text.trim()) setText(query.search);
  }

  // Any change goes back to page 1, and does not fill the browser history.
  const change = (changes: Record<string, string | null>) => setQuery({ ...changes, page: null });

  useEffect(() => {
    const search = text.trim();
    if (search === query.search) return;
    const timer = setTimeout(() => change({ search }), 300);
    return () => clearTimeout(timer);
    // Only typing starts the wait.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const dirty = text !== "" || filters.some((filter) => values[filter.name]);

  return (
    <div role="search" className="flex flex-wrap items-end gap-3">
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
            value={String(values[filter.name] ?? "")}
            onChange={(event) => change({ [filter.name]: event.target.value || null })}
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
            change(Object.fromEntries(["search", ...filters.map((filter) => filter.name)].map((name) => [name, null])));
          }}
        >
          Limpar
        </Button>
      )}
    </div>
  );
}
