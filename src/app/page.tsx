
'use client';

import { redirect } from 'next/navigation';

export default function HomePage() {
  // Always redirect from the root to the contacts page.
  // The AuthProvider will handle redirecting to login if the user is not authenticated.
  redirect('/contacts');

  return null;
}
