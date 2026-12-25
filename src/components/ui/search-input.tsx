import { SearchField } from "@heroui/react";
import { useEffect, useEffectEvent, useRef, useState } from "react";

interface SearchInputProps {
  label: string;
  placeholder: string;
  className?: string;
  /** The applied search term, usually from the URL. */
  value: string;
  /** Called once typing pauses. */
  onChange: (value: string) => void;
}

/** Search field that applies its text after a pause and follows outside changes of the term. */
export function SearchInput({
  label,
  placeholder,
  className,
  value,
  onChange,
}: SearchInputProps) {
  const [text, setText] = useState(value);
  // Tells an outside change from our own one arriving while the user types on.
  const appliedRef = useRef(value);
  const apply = useEffectEvent((next: string) => {
    appliedRef.current = next;
    onChange(next);
  });

  useEffect(() => {
    if (value === appliedRef.current) return;
    appliedRef.current = value;
    setText(value);
  }, [value]);

  useEffect(() => {
    if (text === appliedRef.current) return;
    const timer = setTimeout(() => apply(text), 250);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <SearchField
      aria-label={label}
      className={className}
      value={text}
      onChange={setText}
    >
      <SearchField.Group>
        <SearchField.SearchIcon />
        <SearchField.Input placeholder={placeholder} />
        <SearchField.ClearButton />
      </SearchField.Group>
    </SearchField>
  );
}
