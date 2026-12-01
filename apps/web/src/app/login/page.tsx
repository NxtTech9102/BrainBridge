import { redirect } from 'next/navigation';

import {
  buildAliasRedirectUrl,
  type RawSearchParams,
} from '../auth-redirect';

export default async function LoginAliasPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const resolved = await searchParams;
  redirect(buildAliasRedirectUrl('/sign-in', resolved));
}
