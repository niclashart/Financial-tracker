# Smart Input Account Selection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add account selection to SmartInputBar so smart-parsed transactions include `account_id`.

**Architecture:** Add a GET handler to `/api/accounts` route. SmartInputBar fetches accounts on mount and shows an account dropdown in the preview card between parsed fields and confirm/discard buttons.

**Tech Stack:** Next.js App Router, React hooks, Supabase, existing UI patterns from TransactionForm.

---

### Task 1: Add GET handler to `/api/accounts`

**Files:**
- Modify: `apps/web/src/app/api/accounts/route.ts`

The route currently only has `POST`. Add a `GET` handler that returns the user's active accounts so client components can fetch them.

- [ ] **Step 1: Add GET handler to accounts route**

Add to `apps/web/src/app/api/accounts/route.ts` (after the existing POST handler, before the closing of the file):

```typescript
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('accounts')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
```

- [ ] **Step 2: Verify the endpoint works**

Run: `curl -s http://localhost:3000/api/accounts | head -20` (or check in browser dev tools network tab)

Expected: JSON array of account objects or 401 if not authenticated.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/api/accounts/route.ts
git commit -m "feat: add GET handler to /api/accounts for client-side fetching"
```

---

### Task 2: Add account fetching and dropdown to SmartInputBar

**Files:**
- Modify: `apps/web/src/components/transactions/SmartInputBar.tsx`

- [ ] **Step 1: Add imports and state for accounts**

At the top of `SmartInputBar.tsx`, add `useEffect` to the React import:

```typescript
import { useState, useEffect } from 'react';
```

Add `Account` type import:

```typescript
import type { Account } from '@financeos/core';
```

Inside the component function, after the existing `useState` declarations (after line 12), add:

```typescript
const [accounts, setAccounts] = useState<Account[]>([]);
const [selectedAccountId, setSelectedAccountId] = useState('');
```

- [ ] **Step 2: Add useEffect to fetch accounts**

After the new state declarations, add:

```typescript
useEffect(() => {
  fetch('/api/accounts')
    .then((res) => res.json())
    .then((data) => {
      if (Array.isArray(data)) {
        setAccounts(data);
        if (data.length > 0) setSelectedAccountId(data[0].id);
      }
    })
    .catch(() => {});
}, []);
```

- [ ] **Step 3: Add account_id to confirm payload**

Replace the `body` in `handleConfirm` (line 56):

Old:
```typescript
body: JSON.stringify({ ...preview, source: 'ai_parse' }),
```

New:
```typescript
body: JSON.stringify({ ...preview, account_id: selectedAccountId, source: 'ai_parse' }),
```

- [ ] **Step 4: Add account dropdown to preview card**

In the preview card's grid section (after the date field, around line 148), add a new grid item:

```tsx
<div>
  <span className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
    {locale === 'de' ? 'Konto:' : 'Account:'}
  </span>{' '}
  {accounts.length > 0 ? (
    <select
      value={selectedAccountId}
      onChange={(e) => setSelectedAccountId(e.target.value)}
      className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-2 py-0.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
    >
      {accounts.map((a) => (
        <option key={a.id} value={a.id}>{a.name}</option>
      ))}
    </select>
  ) : (
    <span className="text-xs text-white/[0.4]">
      {locale === 'de' ? 'Keine Konten — erstelle eins im Formular unten' : 'No accounts — create one in the form below'}
    </span>
  )}
</div>
```

Also update the grid to accommodate the new field. Change line 132 from:

```tsx
<div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
```

to:

```tsx
<div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-5">
```

- [ ] **Step 5: Disable confirm button when no account selected**

In the confirm button (line 152-155), add `disabled`:

```tsx
<button
  onClick={handleConfirm}
  disabled={!selectedAccountId}
  className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] px-3 py-1 text-xs active:scale-[0.98] transition-all disabled:opacity-50"
>
  {locale === 'de' ? 'Bestätigen' : 'Confirm'}
</button>
```

- [ ] **Step 6: Verify in browser**

Run the dev server, navigate to `/transactions`, type a transaction in the smart input bar, hit parse. Expected: preview card shows account dropdown with your accounts. Select an account, hit confirm. Transaction should save successfully.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/components/transactions/SmartInputBar.tsx
git commit -m "feat: add account selection to SmartInputBar"
```
