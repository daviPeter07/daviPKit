"use client";

import { useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type Props = {
  /** The record, as the person knows it: "Café". */
  name: string;
  /** What else happens. Change it when the record can be recovered or takes others with it. */
  consequence?: string;
  /** Returns why it failed, or null when it worked. */
  remove: () => Promise<string | null>;
  onRemoved: () => void;
};

export function ConfirmDelete({ name, consequence = "Não dá para desfazer.", remove, onRemoved }: Props) {
  const cancel = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setRemoving(true);
    setError(null);
    const failed = await remove();
    setRemoving(false);
    if (failed) return setError(failed);
    setOpen(false);
    onRemoved();
  }

  function change(next: boolean) {
    if (removing) return;
    setError(null);
    setOpen(next);
  }

  return (
    <AlertDialog open={open} onOpenChange={change}>
      <AlertDialogTrigger render={<Button type="button" variant="destructive" />}>Excluir</AlertDialogTrigger>
      <AlertDialogContent initialFocus={cancel}>
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-anywhere">Excluir “{name}”?</AlertDialogTitle>
          <AlertDialogDescription>{consequence}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel ref={cancel} disabled={removing}>
            Cancelar
          </AlertDialogCancel>
          <Button variant="destructive" onClick={confirm} disabled={removing}>
            {removing ? "Excluindo…" : "Excluir"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
