import { redirect } from 'next/navigation';

/** No landing page: the tracker is the app. The middleware sends visitors without a session to the login. */
export default function HomePage() {
  redirect('/dashboard');
}
