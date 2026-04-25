import type { CalendarEvent } from '@financeos/core';

interface UpcomingEventsProps {
  events: CalendarEvent[];
}

const EVENT_ICONS: Record<CalendarEvent['type'], string> = {
  earnings: '📊',
  ex_dividend: '💰',
  dividend_payment: '🏦',
};

const EVENT_COLORS: Record<CalendarEvent['type'], string> = {
  earnings: 'bg-blue-50 text-blue-700',
  ex_dividend: 'bg-amber-50 text-amber-700',
  dividend_payment: 'bg-emerald-50 text-emerald-700',
};

export function UpcomingEvents({ events }: UpcomingEventsProps) {
  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Upcoming Events</h3>
        <p className="text-xs text-slate-400">No upcoming events found.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">Upcoming Events</h3>
      <div className="space-y-2">
        {events.map((event, i) => (
          <div key={i} className="flex items-center gap-3 rounded-md border border-slate-100 p-2.5">
            <span className="text-base">{EVENT_ICONS[event.type]}</span>
            <div className="flex-1">
              <p className="text-xs font-medium text-slate-900">{event.description}</p>
              <p className="text-[10px] text-slate-500">{event.date}</p>
            </div>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${EVENT_COLORS[event.type]}`}>
              {event.type.replace('_', ' ')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
