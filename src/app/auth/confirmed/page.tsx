import { AuthConfirmedClient } from "./_components/auth-confirmed-client";

export default async function AuthConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; flow?: string }>;
}) {
  const params = await searchParams;
  return <AuthConfirmedClient next={params.next} flowId={params.flow} />;
}
