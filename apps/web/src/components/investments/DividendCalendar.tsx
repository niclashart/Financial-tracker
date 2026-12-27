'use client';

import { useState, useMemo } from 'react';
import { formatCurrency } from '@/lib/format';

export interface CalendarEvent {
  ticker: string;
  name: string;
  type: 'ex_date' | 'pay_date';
  amount: number | null;
  rawDate: string; // ISO date string like "2026-05-15"
}

interface DividendCalendarProps {
  events: CalendarEvent[];
  currency: string;
  locale?: string;
}

const MONTH_NAMES = {
  de: [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
  ],
  en: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
};

const DAY_LABELS = {
  de: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
};

export function DividendCalendar({ events, currency, locale = 'en' }: DividendCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const monthNames = MONTH_NAMES[locale as keyof typeof MONTH_NAMES] || MONTH_NAMES.en;
  const dayLabels = DAY_LABELS[locale as keyof typeof DAY_LABELS] || DAY_LABELS.en;

  // Group events by date for quick lookup
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach(event => {
      const dateKey = event.rawDate;
      if (!map.has(dateKey)) {
        map.set(dateKey, []);
      }
      map.get(dateKey)!.push(event);
    });
    return map;
  }, [events]);

  // Get events for a specific day
  const getEventsForDay = (date: Date) => {
    const dateKey = date.toISOString().split('T')[0];
    return eventsByDate.get(dateKey) || [];
  };

  // Navigate to previous/next month
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  // Generate calendar grid
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // First day of month
    const firstDay = new Date(year, month, 1);
    // Last day of month

    // Get Monday of the week containing the first day (ISO week: Monday = 1, Sunday = 0)
    const startMonday = new Date(firstDay);
    const dayOfWeek = firstDay.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    const isoDay = dayOfWeek === 0 ? 7 : dayOfWeek; // Convert to ISO: Monday = 1, ..., Sunday = 7
    startMonday.setDate(firstDay.getDate() - isoDay + 1);

    const days: Date[] = [];
    const currentDay = new Date(startMonday);

    // Generate 6 weeks to cover all possible month layouts
    for (let week = 0; week < 6; week++) {
      for (let d = 0; d < 7; d++) {
        days.push(new Date(currentDay));
        currentDay.setDate(currentDay.getDate() + 1);
      }
    }

    return days;
  }, [currentDate]);

  const today = new Date();
  const isToday = (date: Date) => {
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  };

  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === currentDate.getMonth();
  };

  const handleDayClick = (date: Date) => {
    const dayEvents = getEventsForDay(date);
    if (dayEvents.length > 0) {
      setSelectedDay(date);
    } else {
      setSelectedDay(null);
    }
  };

  const selectedDayEvents = selectedDay ? getEventsForDay(selectedDay) : [];

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      {/* Header with month navigation */}
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={prevMonth}
          className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-sm font-medium text-white/[0.7] hover:border-white/[0.14] hover:bg-white/[0.06] transition-all"
        >
          ←
        </button>
        <h3 className="text-lg font-semibold text-white/[0.9]">
          {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
        </h3>
        <button
          onClick={nextMonth}
          className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-sm font-medium text-white/[0.7] hover:border-white/[0.14] hover:bg-white/[0.06] transition-all"
        >
          →
        </button>
      </div>

      {/* Legend */}
      <div className="mb-4 flex items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full bg-blue-500" />
          <span className="text-white/[0.6]">{locale === 'de' ? 'Ex-Tag' : 'Ex-Date'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full bg-[#4ADE80]" />
          <span className="text-white/[0.6]">{locale === 'de' ? 'Zahltag' : 'Pay Date'}</span>
        </div>
      </div>

      {/* Calendar grid */}
      <div className="space-y-1">
        {/* Day labels */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {dayLabels.map(label => (
            <div key={label} className="text-[10px] font-medium uppercase tracking-wider text-white/[0.4] py-2">
              {label}
            </div>
          ))}
        </div>

        {/* Days */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((date, index) => {
            const dayEvents = getEventsForDay(date);
            const hasEvents = dayEvents.length > 0;
            const currentMonth = isCurrentMonth(date);
            const today = isToday(date);

            return (
              <button
                key={index}
                onClick={() => handleDayClick(date)}
                disabled={!hasEvents}
                className={`
                  relative aspect-square rounded-lg border p-1 text-xs transition-all
                  ${currentMonth
                    ? 'border-white/[0.08] bg-white/[0.02] text-white/[0.8] hover:border-white/[0.14] hover:bg-white/[0.06]'
                    : 'border-transparent bg-transparent text-white/[0.2]'
                  }
                  ${hasEvents ? 'cursor-pointer' : 'cursor-default'}
                  ${selectedDay && date.getTime() === selectedDay.getTime() ? 'border-[#DA5427]/50 bg-[#DA5427]/10' : ''}
                `}
              >
                <span className={today ? 'font-bold text-[#DA5427]' : ''}>
                  {date.getDate()}
                </span>

                {/* Event indicators */}
                {hasEvents && (
                  <div className="absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-0.5">
                    {dayEvents.some(e => e.type === 'ex_date') && (
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                    )}
                    {dayEvents.some(e => e.type === 'pay_date') && (
                      <div className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Popover for selected day */}
      {selectedDay && selectedDayEvents.length > 0 && (
        <div className="mt-4 rounded-lg border border-white/[0.08] bg-white/[0.02] p-3">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-white/[0.9]">
              {selectedDay.toLocaleDateString(locale === 'de' ? 'de-DE' : 'en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric'
              })}
            </h4>
            <button
              onClick={() => setSelectedDay(null)}
              className="text-xs text-white/[0.5] hover:text-white/[0.8]"
            >
              ✕
            </button>
          </div>
          <div className="space-y-2">
            {selectedDayEvents.map((event, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-md border border-white/[0.06] bg-white/[0.02] p-2"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white/[0.9]">{event.ticker}</span>
                    <span
                      className={`text-[10px] font-medium uppercase ${
                        event.type === 'ex_date' ? 'text-blue-500' : 'text-[#4ADE80]'
                      }`}
                    >
                      {event.type === 'ex_date' ? (locale === 'de' ? 'Ex-Tag' : 'Ex-Date') : (locale === 'de' ? 'Zahltag' : 'Pay Date')}
                    </span>
                  </div>
                  <p className="text-xs text-white/[0.5]">{event.name}</p>
                </div>
                {event.amount !== null && (
                  <span className="text-sm font-mono font-semibold text-white/[0.9]">
                    {formatCurrency(event.amount, currency, locale)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
