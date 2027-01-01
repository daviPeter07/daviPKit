import NotFound from "./(app)/not-found";

/** For addresses that no page answers. */
export default function UnknownAddress() {
  return (
    <main className="mx-auto w-full max-w-5xl p-6">
      <NotFound />
    </main>
  );
}
