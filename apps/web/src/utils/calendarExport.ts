export interface CalendarEventOptions {
  title?: string;
  description?: string;
  location?: string;
  meetingLink?: string;
  startTime?: Date | string;
  durationMinutes?: number;
  attendeeEmail?: string;
}

function formatIcsDate(date: Date): string {
  return `${date.toISOString().replace(/[-:]/g, '').split('.')[0] ?? ''}Z`;
}

/**
 * Downloads an .ics calendar file for a study session.
 */
export function downloadCalendarEvent({
  title = 'SkillSwap Campus Session',
  description = 'Peer learning exchange session on SkillSwap Campus.',
  location = 'Campus Library (Collab Zone)',
  startTime = new Date(),
  durationMinutes = 60,
}: CalendarEventOptions): void {
  const start = new Date(startTime);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

  const icsData = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SkillSwap Campus//Study Session//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:skillswap-${Date.now()}@skillswap.campus`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${title.replace(/,/g, '\\,')}`,
    `DESCRIPTION:${description.replace(/\n/g, '\\n')}`,
    `LOCATION:${location.replace(/,/g, '\\,')}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Reminder: SkillSwap session starting in 15 minutes',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsData], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `skillswap-${start.toISOString().slice(0, 10)}.ics`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates a direct Google Calendar web intent URL.
 */
export function generateGoogleCalendarUrl({
  title = 'SkillSwap Campus Session',
  description = '',
  location = '',
  meetingLink = '',
  startTime = new Date(),
  durationMinutes = 45,
  attendeeEmail = '',
}: CalendarEventOptions): string {
  const start = new Date(startTime);
  const end = new Date(
    start.getTime() + (durationMinutes || 45) * 60 * 1000
  );

  const finalLocation = meetingLink || location;

  let finalDetails = description;
  if (meetingLink && !finalDetails.includes(meetingLink)) {
    finalDetails = `📹 Video Meeting Link: ${meetingLink}\n\n${finalDetails}`;
  }

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${formatIcsDate(start)}/${formatIcsDate(end)}`,
    details: finalDetails,
    location: finalLocation,
  });

  if (attendeeEmail) {
    params.set('add', attendeeEmail);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Opens Google Calendar event creation directly in a new tab.
 */
export function openGoogleCalendarEvent(options: CalendarEventOptions): string {
  const url = generateGoogleCalendarUrl(options);
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  return url;
}
