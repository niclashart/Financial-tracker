'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const EMOJIS = ['🎯', '🏠', '🚗', '✈️', '💍', '🎓', '💰', '🏖️', '📱', '💻'];

interface GoalFormProps {
  locale?: string;
}

export function GoalForm({ locale = 'en' }: GoalFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          target_amount: parseFloat(target),
          deadline: deadline || null,
          emoji,
        }),
      });
      if (!res.ok) {
        const { error } = await res.json();
        alert(error);
        return;
      }
      setOpen(false);
      setName('');
      setTarget('');
      setDeadline('');
      router.refresh();
    } catch {
      alert('Failed to create goal');
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-[16px] border border-dashed border-white/20 bg-white/[0.02] p-5 text-white/40 hover:text-white/60 hover:border-white/30 transition-colors w-full"
      >
        + {locale === 'de' ? 'Ziel hinzufügen' : 'Add Goal'}
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5 space-y-4">
      <div className="flex gap-2 flex-wrap">
        {EMOJIS.map(e => (
          <button
            key={e}
            type="button"
            onClick={() => setEmoji(e)}
            className={`text-xl p-1 rounded-lg ${emoji === e ? 'bg-white/10' : ''}`}
          >
            {e}
          </button>
        ))}
      </div>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={locale === 'de' ? 'Zielname' : 'Goal name'}
        required
        className="w-full rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
      />
      <input
        type="number"
        step="0.01"
        min="0"
        value={target}
        onChange={(e) => setTarget(e.target.value)}
        placeholder={locale === 'de' ? 'Zielbetrag' : 'Target amount'}
        required
        className="w-full rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
      />
      <input
        type="date"
        value={deadline}
        onChange={(e) => setDeadline(e.target.value)}
        className="w-full rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white"
      />
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="flex-1 rounded-[12px] bg-[#DA5427] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {locale === 'de' ? 'Erstellen' : 'Create'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-[12px] border border-white/[0.08] px-4 py-2 text-sm text-white/60">
          {locale === 'de' ? 'Abbrechen' : 'Cancel'}
        </button>
      </div>
    </form>
  );
}
