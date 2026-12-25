import {
  Calendar,
  ColorArea,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  ColorSwatchPicker,
  DateField,
  DatePicker,
  Description,
  FieldError,
  Input,
  Label,
  NumberField,
  parseColor,
  TextArea,
  TextField,
} from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import type { ZonedDateTime } from "@internationalized/date";
import { Palette } from "lucide-react";
import {
  type ComponentProps,
  use,
  useEffect,
  useEffectEvent,
  useState,
} from "react";
import { DateFieldStateContext } from "react-aria-components";

import { useFieldContext } from "@/lib/form-context";
import { SUBJECT_COLORS } from "@/lib/schemas/subject";

export interface FieldProps {
  label: string;
  description?: string;
  className?: string;
}

/** Value, change handler and first error of the surrounding `form.AppField`. */
export function useBoundField<TValue>() {
  const field = useFieldContext<TValue>();
  const [issue] = field.state.meta.errors as { message: string }[];
  return {
    name: field.name,
    value: field.state.value,
    onChange: field.handleChange,
    onBlur: field.handleBlur,
    error: issue?.message,
  };
}

export function FormTextField({
  label,
  description,
  className,
  ...inputProps
}: FieldProps &
  Pick<
    ComponentProps<typeof Input>,
    "type" | "placeholder" | "autoComplete" | "autoFocus"
  >) {
  const { name, value, onChange, onBlur, error } = useBoundField<string>();
  return (
    <TextField
      className={className}
      name={name}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      isInvalid={!!error}
      validationBehavior="aria"
    >
      <Label>{label}</Label>
      <Input variant="secondary" {...inputProps} />
      {description && <Description>{description}</Description>}
      <FieldError>{error}</FieldError>
    </TextField>
  );
}

export function FormTextAreaField({
  label,
  description,
  className,
  ...textAreaProps
}: FieldProps &
  Pick<ComponentProps<typeof TextArea>, "placeholder" | "rows">) {
  const { name, value, onChange, onBlur, error } = useBoundField<string>();
  return (
    <TextField
      className={className}
      name={name}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      isInvalid={!!error}
      validationBehavior="aria"
    >
      <Label>{label}</Label>
      <TextArea variant="secondary" rows={4} {...textAreaProps} />
      {description && <Description>{description}</Description>}
      <FieldError>{error}</FieldError>
    </TextField>
  );
}

export function FormNumberField({
  label,
  description,
  className,
  ...numberProps
}: FieldProps &
  Pick<
    ComponentProps<typeof NumberField>,
    "minValue" | "maxValue" | "step" | "formatOptions"
  >) {
  const { name, value, onChange, onBlur, error } = useBoundField<
    number | null
  >();
  return (
    <NumberField
      className={className}
      name={name}
      variant="secondary"
      // React Aria shows NaN as an empty input.
      value={value ?? Number.NaN}
      onChange={(next) =>
        onChange(next === undefined || Number.isNaN(next) ? null : next)
      }
      onBlur={onBlur}
      isInvalid={!!error}
      validationBehavior="aria"
      {...numberProps}
    >
      <Label>{label}</Label>
      <NumberField.Group>
        <NumberField.DecrementButton />
        <NumberField.Input />
        <NumberField.IncrementButton />
      </NumberField.Group>
      {description && <Description>{description}</Description>}
      <FieldError>{error}</FieldError>
    </NumberField>
  );
}

/** Tells whether only a part of the date is filled in, which the picker itself does not report. */
function PartialDateObserver({
  onChange,
}: {
  onChange: (isPartial: boolean) => void;
}) {
  const segments =
    use(DateFieldStateContext)?.segments.filter(
      ({ isEditable }) => isEditable,
    ) ?? [];
  const isPartial =
    segments.some(({ isPlaceholder }) => isPlaceholder) &&
    !segments.every(({ isPlaceholder }) => isPlaceholder);
  const report = useEffectEvent(onChange);
  useEffect(() => report(isPartial), [isPartial]);
  return null;
}

export function FormDateTimeField({
  label,
  description,
  className,
}: FieldProps) {
  const { name, value, onChange, onBlur, error } =
    useBoundField<ZonedDateTime | null>();
  // The picker keeps its last full date while a part is missing. The form gets null then, so
  // it shows an error instead of saving the old date; giving the picker null would clear the rest.
  const [lastFull, setLastFull] = useState<ZonedDateTime | null>(null);
  const handlePartial = (isPartial: boolean) => {
    if (isPartial && value) {
      setLastFull(value);
      onChange(null);
    } else if (!isPartial && !value && lastFull) {
      // The same date was typed again, which the picker does not count as a change.
      onChange(lastFull);
    }
  };
  return (
    <DatePicker<ZonedDateTime>
      className={className}
      name={name}
      value={value ?? lastFull}
      onChange={(next) => {
        setLastFull(null);
        onChange(next);
      }}
      onBlur={onBlur}
      granularity="minute"
      hideTimeZone
      isInvalid={!!error}
      validationBehavior="aria"
    >
      <Label>{label}</Label>
      <DateField.Group fullWidth variant="secondary">
        <DateField.Input>
          {(segment) => (
            <>
              <DateField.Segment segment={segment} />
              {segment.type === "year" && (
                <PartialDateObserver onChange={handlePartial} />
              )}
            </>
          )}
        </DateField.Input>
        <DateField.Suffix>
          <DatePicker.Trigger>
            <DatePicker.TriggerIndicator />
          </DatePicker.Trigger>
        </DateField.Suffix>
      </DateField.Group>
      {description && <Description>{description}</Description>}
      <FieldError>{error}</FieldError>
      <DatePicker.Popover>
        <Calendar aria-label={label}>
          <Calendar.Header>
            <Calendar.YearPickerTrigger>
              <Calendar.YearPickerTriggerHeading />
              <Calendar.YearPickerTriggerIndicator />
            </Calendar.YearPickerTrigger>
            <Calendar.NavButton slot="previous" />
            <Calendar.NavButton slot="next" />
          </Calendar.Header>
          <Calendar.Grid>
            <Calendar.GridHeader>
              {(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}
            </Calendar.GridHeader>
            <Calendar.GridBody>
              {(date) => <Calendar.Cell date={date} />}
            </Calendar.GridBody>
          </Calendar.Grid>
          <Calendar.YearPickerGrid>
            <Calendar.YearPickerGridBody>
              {({ year }) => <Calendar.YearPickerCell year={year} />}
            </Calendar.YearPickerGridBody>
          </Calendar.YearPickerGrid>
        </Calendar>
      </DatePicker.Popover>
    </DatePicker>
  );
}

/** Stores the colour as a `#rrggbb` string. */
export function FormColorField({ label, className }: FieldProps) {
  const { value, onChange } = useBoundField<string>();
  // The picker's own HSB colour keeps the hue at grey and black, which a hex value cannot.
  const [picked, setPicked] = useState(() => parseColor(value).toFormat("hsb"));
  const color =
    picked.toString("hex").toLowerCase() === value.toLowerCase()
      ? picked
      : parseColor(value).toFormat("hsb");
  return (
    <div className={className}>
      <Label>{label}</Label>
      <ColorPicker
        value={color}
        onChange={(next) => {
          setPicked(next.toFormat("hsb"));
          onChange(next.toString("hex"));
        }}
      >
        <ColorPicker.Trigger
          aria-label={`${label}: ${value}`}
          className={buttonVariants({
            variant: "secondary",
            className: "w-full justify-between",
          })}
        >
          <span className="flex items-center gap-3">
            <ColorSwatch color={value} size="sm" />
            <span className="font-mono text-sm uppercase">{value}</span>
          </span>
          <Palette className="size-4 text-muted" />
        </ColorPicker.Trigger>
        <ColorPicker.Popover>
          <ColorArea
            aria-label="Saturation and brightness"
            colorSpace="hsb"
            xChannel="saturation"
            yChannel="brightness"
          >
            <ColorArea.Thumb />
          </ColorArea>
          <ColorSlider aria-label="Hue" channel="hue" colorSpace="hsb">
            <ColorSlider.Track>
              <ColorSlider.Thumb />
            </ColorSlider.Track>
          </ColorSlider>
          <ColorSwatchPicker size="sm">
            {SUBJECT_COLORS.map((color) => (
              <ColorSwatchPicker.Item key={color} color={color}>
                <ColorSwatchPicker.Swatch />
              </ColorSwatchPicker.Item>
            ))}
          </ColorSwatchPicker>
        </ColorPicker.Popover>
      </ColorPicker>
    </div>
  );
}
