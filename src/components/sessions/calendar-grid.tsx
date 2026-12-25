import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "./calendar.css";

import FullCalendar, { type EventDisplayInfo } from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import classicTheme from "@fullcalendar/react/themes/classic";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import {
  fromDate,
  getLocalTimeZone,
  toCalendarDate,
} from "@internationalized/date";
import { useRouter } from "@tanstack/react-router";
import { Banknote, Ban, Check } from "lucide-react";
import { useMemo, useState } from "react";
import { useMediaQuery } from "usehooks-ts";

import { useSessionSchedule } from "@/hooks/use-session-schedule";
import type { Session } from "@/lib/appwrite/rows";
import type { DayRange } from "@/lib/day";
import { defaultSessionValues } from "@/lib/schemas/session";
import type { CalendarView } from "@/lib/schemas/session-calendar";
import {
  firstScrollTime,
  formatClock,
  type SessionEvent,
  sessionEvent,
} from "@/lib/session-calendar";
import {
  applyChanges,
  isMovable,
  moveSchedule,
  resizeSchedule,
  type Schedule,
  SNAP_MINUTES,
} from "@/lib/session-schedule";

import type { SessionCalendarProps } from "./calendar";

const PLUGINS = [
  dayGridPlugin,
  timeGridPlugin,
  interactionPlugin,
  classicTheme,
];

const VIEW_TYPES: Record<CalendarView, string> = {
  day: "timeGridDay",
  week: "timeGridWeek",
  month: "dayGridMonth",
};

const CLOCK = {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
} as const;

const SLOT_MINUTES = 30;

const propsOf = (event: { extendedProps: Record<string, unknown> }) =>
  event.extendedProps as SessionEvent["extendedProps"];

const localDate = (date: Date) => fromDate(date, getLocalTimeZone());

interface CalendarGridProps extends Pick<SessionCalendarProps, "onCreate"> {
  view: CalendarView;
  date: string;
  period: DayRange;
  sessions: Session[];
  onShowDay: (date: string) => void;
}

/** The calendar itself, in its own file because FullCalendar is loaded only when needed. */
export default function CalendarGrid({
  view,
  date,
  period,
  sessions,
  onShowDay,
  onCreate,
}: CalendarGridProps) {
  const router = useRouter();
  const isTouch = useMediaQuery("(pointer: coarse)");
  const { changeSchedule, pendingChanges } = useSessionSchedule();
  // Fixed, because a new value would scroll the calendar while the user works in it.
  const [scrollTime] = useState(() => firstScrollTime(sessions, period));
  const events = useMemo(
    () =>
      applyChanges(sessions, pendingChanges).map((session) =>
        sessionEvent(
          session,
          router.buildLocation({
            to: "/app/sessions/$sessionId",
            params: { sessionId: session.$id },
          }).href,
        ),
      ),
    [sessions, pendingChanges, router],
  );

  const save = (session: Session, to: Schedule) =>
    changeSchedule({
      id: session.$id,
      from: { date: session.date, duration: session.duration },
      to,
    });
  const showDay = (day: Date) =>
    onShowDay(toCalendarDate(localDate(day)).toString());

  return (
    <FullCalendar
      plugins={PLUGINS}
      initialView={VIEW_TYPES[view]}
      initialDate={date}
      headerToolbar={false}
      // The frame with the round corners is around it, see `SessionCalendar`.
      borderless
      height="100%"
      scopeClass="session-calendar"
      locale={navigator.language}
      firstDay={1}
      allDaySlot={false}
      nowIndicator
      scrollTime={scrollTime}
      slotDuration={{ minutes: SLOT_MINUTES }}
      slotMinHeight={isTouch ? 44 : 32}
      slotHeaderFormat={CLOCK}
      eventTimeFormat={CLOCK}
      eventMinHeight={22}
      eventShortHeight={40}
      eventDisplay="block"
      dayMaxEvents
      events={events}
      eventContent={renderEvent}
      eventClass={({ event }) => {
        const { session, status } = propsOf(event);
        return `session-event session-event--${status} ${isMovable(session) ? "session-event--movable" : ""}`;
      }}
      eventClick={({ event, jsEvent }) => {
        // With a modifier key the browser opens the link in a new tab or window.
        if (
          jsEvent.ctrlKey ||
          jsEvent.metaKey ||
          jsEvent.shiftKey ||
          jsEvent.altKey
        )
          return;
        jsEvent.preventDefault();
        void router.navigate({
          to: "/app/sessions/$sessionId",
          params: { sessionId: propsOf(event).session.$id },
        });
      }}
      // Each event says itself whether it can be moved, see `sessionEvent`.
      editable
      eventDurationEditable={view !== "month"}
      snapDuration={{ minutes: SNAP_MINUTES }}
      eventLongPressDelay={500}
      eventDrop={({ oldEvent, delta }) => {
        const { session } = propsOf(oldEvent);
        save(session, moveSchedule(session, delta));
      }}
      eventResize={({ oldEvent, endDelta }) => {
        const { session } = propsOf(oldEvent);
        save(session, resizeSchedule(session, endDelta));
      }}
      // In narrow columns FullCalendar leaves only the first letter of the weekday.
      dayHeaderContent={({ text, dayNumberText, date: day }) =>
        view === "week" && !dayNumberText ? (
          <>
            <span>{text}</span>
            <span>{day.getDate()}</span>
          </>
        ) : (
          text
        )
      }
      navLinks={view !== "day"}
      navLinkDayClick={showDay}
      moreLinkClick={({ date: day }) => {
        showDay(day);
        // Without a view FullCalendar would open its own popover.
        return VIEW_TYPES.day;
      }}
      dateClick={({ date: clicked }) => {
        // A day of the month has no time to choose, so it opens first.
        if (view === "month") return showDay(clicked);
        const start = localDate(clicked);
        onCreate({
          date: start.set({
            minute: start.minute - (start.minute % SLOT_MINUTES),
          }),
          duration: defaultSessionValues().duration,
        });
      }}
      selectable={view !== "month"}
      selectMinDistance={5}
      select={({ start, end, view: { calendar } }) => {
        calendar.unselect();
        const duration = (end.getTime() - start.getTime()) / 60_000;
        // One step is a click with a shaky hand, which `dateClick` handles.
        if (duration > SNAP_MINUTES)
          onCreate({ date: localDate(start), duration });
      }}
    />
  );
}

const STATUS_ICONS = { scheduled: null, completed: Check, cancelled: Ban };

function renderEvent({ event, timeText, timeClass, titleClass }: EventDisplayInfo) {
  const { session, studentName, subjectName, status, label } = propsOf(event);
  const StatusIcon = STATUS_ICONS[status];
  return (
    <>
      <span className="sr-only">{label}</span>
      <span aria-hidden className={`${timeClass} session-event__time`}>
        {StatusIcon && <StatusIcon className="session-event__icon" />}
        {session.paidAt && <Banknote className="session-event__icon" />}
        {/* The end of a session without a duration is made up. */}
        {session.duration || !event.start ? timeText : formatClock(event.start)}
      </span>
      <span aria-hidden className={`${titleClass} session-event__title`}>
        <strong>{studentName}</strong> <span>{subjectName}</span>
      </span>
    </>
  );
}
