import {
  DateField,
  DateRangePicker,
  FieldError,
  Label,
  RangeCalendar,
  ToggleButton,
  ToggleButtonGroup,
} from "@heroui/react";
import { type DateValue, toCalendarDate } from "@internationalized/date";
import { useState } from "react";

import { DateObserver } from "@/components/form/date-observer";
import {
  formatPeriod,
  type Period,
  periodYear,
  yearPeriod,
} from "@/lib/period";
import type { PaidYear } from "@/queries/paid-sessions";

interface PeriodPickerProps {
  label: string;
  /** Years to offer; only those with payments. */
  years: PaidYear[];
  /** Null selects `allTime`. */
  value: Period | null;
  onChange: (period: Period | null) => void;
  /** Label of a first choice without a period. */
  allTime?: string;
}

const ALL_TIME = "all-time";
const CUSTOM = "custom";

/** One tap for a whole year, or any range of days. */
export function PeriodPicker({
  label,
  years,
  value,
  onChange,
  allTime,
}: PeriodPickerProps) {
  const year = value && periodYear(value);
  const [isCustom, setIsCustom] = useState(false);
  const showsRange = isCustom || (value !== null && !hasYear(years, year));

  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm font-medium">{label}</span>
      <ToggleButtonGroup
        aria-label={label}
        isDetached
        disallowEmptySelection
        className="flex flex-wrap gap-2"
        selectedKeys={[
          showsRange ? CUSTOM : value === null ? ALL_TIME : String(year),
        ]}
        onSelectionChange={(keys) => {
          const [key] = keys;
          setIsCustom(key === CUSTOM);
          if (key === ALL_TIME) onChange(null);
          else if (key !== CUSTOM) onChange(yearPeriod(Number(key)));
          else if (value === null && years[0]) onChange(yearPeriod(years[0].year));
        }}
      >
        {allTime && (
          <ToggleButton id={ALL_TIME} className="min-h-11">
            {allTime}
          </ToggleButton>
        )}
        {years.map(({ year, count }) => (
          <ToggleButton
            key={year}
            id={String(year)}
            className="min-h-11"
            aria-label={`${year}, ${count} paid sessions`}
          >
            {year}
            <span className="text-xs tabular-nums opacity-70">{count}</span>
          </ToggleButton>
        ))}
        <ToggleButton id={CUSTOM} className="min-h-11">
          Other period
        </ToggleButton>
      </ToggleButtonGroup>
      {showsRange && <RangePicker value={value} onChange={onChange} />}
    </div>
  );
}

const hasYear = (years: PaidYear[], year: number | null) =>
  years.some((entry) => entry.year === year);

function RangePicker({
  value,
  onChange,
}: Pick<PeriodPickerProps, "value" | "onChange">) {
  const [isStartFull, setIsStartFull] = useState(true);
  const [isEndFull, setIsEndFull] = useState(true);
  return (
    <DateRangePicker
      value={value}
      onChange={(range: { start: DateValue; end: DateValue } | null) => {
        // While a date is being typed, the range can be reversed for a moment.
        if (range && range.start.compare(range.end) <= 0)
          onChange({
            start: toCalendarDate(range.start),
            end: toCalendarDate(range.end),
          });
      }}
      isInvalid={!isStartFull || !isEndFull}
      validationBehavior="aria"
    >
      <Label>First and last day</Label>
      <DateField.Group fullWidth variant="secondary" className="min-h-11">
        <DateField.InputContainer>
          <DateField.Input slot="start">
            {(segment) => (
              <>
                <DateField.Segment segment={segment} />
                {segment.type === "year" && (
                  <DateObserver
                    onChange={(completeness) =>
                      setIsStartFull(completeness === "full")
                    }
                  />
                )}
              </>
            )}
          </DateField.Input>
          <DateRangePicker.RangeSeparator />
          <DateField.Input slot="end">
            {(segment) => (
              <>
                <DateField.Segment segment={segment} />
                {segment.type === "year" && (
                  <DateObserver
                    onChange={(completeness) =>
                      setIsEndFull(completeness === "full")
                    }
                  />
                )}
              </>
            )}
          </DateField.Input>
        </DateField.InputContainer>
        <DateField.Suffix>
          <DateRangePicker.Trigger aria-label="Open the calendar">
            <DateRangePicker.TriggerIndicator />
          </DateRangePicker.Trigger>
        </DateField.Suffix>
      </DateField.Group>
      <FieldError>
        Enter two full dates.
        {value && ` Until then, the period stays ${formatPeriod(value)}.`}
      </FieldError>
      <DateRangePicker.Popover>
        <RangeCalendar aria-label="First and last day">
          <RangeCalendar.Header>
            <RangeCalendar.YearPickerTrigger>
              <RangeCalendar.YearPickerTriggerHeading />
              <RangeCalendar.YearPickerTriggerIndicator />
            </RangeCalendar.YearPickerTrigger>
            <RangeCalendar.NavButton slot="previous" />
            <RangeCalendar.NavButton slot="next" />
          </RangeCalendar.Header>
          <RangeCalendar.Grid>
            <RangeCalendar.GridHeader>
              {(day) => (
                <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>
              )}
            </RangeCalendar.GridHeader>
            <RangeCalendar.GridBody>
              {(date) => <RangeCalendar.Cell date={date} />}
            </RangeCalendar.GridBody>
          </RangeCalendar.Grid>
          <RangeCalendar.YearPickerGrid>
            <RangeCalendar.YearPickerGridBody>
              {({ year }) => <RangeCalendar.YearPickerCell year={year} />}
            </RangeCalendar.YearPickerGridBody>
          </RangeCalendar.YearPickerGrid>
        </RangeCalendar>
      </DateRangePicker.Popover>
    </DateRangePicker>
  );
}
