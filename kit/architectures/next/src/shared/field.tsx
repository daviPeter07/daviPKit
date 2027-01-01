import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = { name: string; label: string; error?: string } & Omit<React.ComponentProps<"input">, "name" | "id">;

/** A labeled input, with its error next to it. */
export function Field({ name, label, error, ...input }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error && `${name}-error`}
        {...input}
      />
      {error && (
        <p id={`${name}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
