import Link from "next/link";
import { EmptyState } from "@/components/kit/states";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <EmptyState
      title="Não encontramos esta página"
      description="Ela pode ter sido excluída, ou você não tem acesso a ela." // dp:auth
      // dp:no-auth| description="Ela pode ter sido excluída ou mudado de endereço."
      action={
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Ir para o início
        </Link>
      }
    />
  );
}
