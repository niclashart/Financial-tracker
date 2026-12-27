import type { CalendarEvent } from '@financeos/core';

interface UpcomingEventsProps {
  events: CalendarEvent[];
  locale?: string;
}

const GERMAN_EVENTS: Record<CalendarEvent['type'], { title: string; badge: string }> = {
  earnings: { title: 'Quartalsbericht', badge: 'Zahlen' },
  ex_dividend: { title: 'Ex-Dividenden-Tag', badge: 'Ex-Tag' },
  dividend_payment: { title: 'Dividendenzahlung', badge: 'Zahltag' },
};

const EVENT_ICONS: Record<CalendarEvent['type'], string> = {
  earnings: '📊',
  ex_dividend: '💰',
  dividend_payment: '🏦',
};

const EVENT_COLORS: Record<CalendarEvent['type'], string> = {
  earnings: 'bg-[#3b82f6]/10 text-[#3b82f6]',
  ex_dividend: 'bg-[#f59e0b]/10 text-[#f59e0b]',
  dividend_payment: 'bg-[#4ADE80]/10 text-[#4ADE80]',
};

export function UpcomingEvents({ events, locale = 'en' }: UpcomingEventsProps) {
  if (events.length === 0) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Anstehende Termine' : 'Upcoming Events'}</h3>
        <p className="text-xs text-white/[0.4]">{locale === 'de' ? 'Keine anstehenden Termine.' : 'No upcoming events found.'}</p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Anstehende Termine' : 'Upcoming Events'}</h3>
      <div className="space-y-2">
        {events.map((event, i) => (
          <div key={i} className="flex items-center gap-3 rounded-md border border-white/[0.06] p-2.5 hover:bg-white/[0.02]">
            <span className="text-base">{EVENT_ICONS[event.type]}</span>
            <div className="flex-1">
              <p className="text-xs font-medium text-white/[0.9]">{locale === 'de' ? GERMAN_EVENTS[event.type].title : event.description}</p>
              <p className="text-[10px] text-white/[0.5]">{event.date}</p>
            </div>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${EVENT_COLORS[event.type]}`}>
              {locale === 'de' ? GERMAN_EVENTS[event.type].badge : event.type.replace('_', ' ')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
