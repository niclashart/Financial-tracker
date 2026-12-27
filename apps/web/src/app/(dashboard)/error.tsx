'use client';

import { useEffect, useRef, useState } from 'react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Error boundaries get no props from the layout, so read the language it set.
  const ref = useRef<HTMLDivElement>(null);
  const [german, setGerman] = useState(true);
  useEffect(() => {
    setGerman(ref.current?.closest('[lang]')?.getAttribute('lang') === 'de');
  }, []);

  return (
    <div ref={ref} className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
      <h2 className="text-lg font-semibold text-slate-900">{german ? 'Etwas ist schiefgelaufen' : 'Something went wrong'}</h2>
      <p className="max-w-md text-center text-sm text-slate-500">
        {error.message || (german ? 'Ein unerwarteter Fehler ist aufgetreten. Bitte versuche es erneut.' : 'An unexpected error occurred. Please try again.')}
      </p>
      <button
        onClick={reset}
        className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
      >
        {german ? 'Erneut versuchen' : 'Try again'}
      </button>
    </div>
  );
}
