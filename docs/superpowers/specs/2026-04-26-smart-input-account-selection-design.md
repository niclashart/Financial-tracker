# Smart Input Account Selection

## Problem

SmartInputBar parses natural language into transactions but sends no `account_id`. The `/api/transactions` route rejects the request: "Missing required fields: account_id, amount, date".

## Solution

Add account dropdown inside the preview card (appears after parse, before confirm). Fetch accounts via API on mount.

## Changes

### SmartInputBar.tsx

1. Fetch accounts on mount (`GET /api/accounts`) → store in state
2. Add account `<select>` in preview card, between parsed fields and confirm/discard buttons
3. Default to `accounts[0].id`
4. Confirm payload becomes `{ ...preview, account_id: selectedAccountId, source: 'ai_parse' }`
5. Disable confirm when no accounts; show inline create prompt

### No changes

- `/api/transactions` — already validates `account_id`
- `/api/smart-parse` — returns amount/category/vendor/date (not account_id, correct)
