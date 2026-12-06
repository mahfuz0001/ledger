"use client";
import { useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarDays } from "lucide-react";
import { Calendar } from "./ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { localDate } from "@/lib/finance";

/** Portal into a native dialog's top layer, not its inert body sibling. */
export function DatePicker({ name, label, defaultValue = localDate(), optional = false, value, onChange }: { name: string; label: string; defaultValue?: string; optional?: boolean; value?: string; onChange?: (value: string) => void }) {
  const [internal, setInternal] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const ref = useRef<HTMLButtonElement>(null);
  const current = value ?? internal;
  const date = current ? parseISO(current) : undefined;
  function change(next: string) { setInternal(next); onChange?.(next); setOpen(false); }
  return <div className="date-field"><span id={`${name}-label`} className="field-label">{label}</span><input type="hidden" name={name} value={current} />
    <Popover open={open} onOpenChange={next => { setContainer(ref.current?.closest("dialog") ?? null); setOpen(next); }}>
      <PopoverTrigger asChild><button ref={ref} type="button" className="date-trigger" aria-labelledby={`${name}-label ${name}-value`}><CalendarDays size={16} /><span id={`${name}-value`}>{date ? format(date, "PPP") : "Choose a date"}</span></button></PopoverTrigger>
      <PopoverContent container={container} className="calendar-popover" align="start" onEscapeKeyDown={e => e.stopPropagation()}>
        <Calendar mode="single" selected={date} defaultMonth={date} captionLayout="dropdown" startMonth={new Date(1900, 0)} endMonth={new Date(2100, 11)} onSelect={(selected, triggered) => change(localDate(selected ?? triggered))} />
        {optional && <button type="button" className="button ghost full-width" onClick={() => change("")}>No due date</button>}
      </PopoverContent>
    </Popover>
  </div>;
}
export function MonthPicker({ value, onChange }: { value: string; onChange: (month: string) => void }) {
  const [open, setOpen] = useState(false);
  const date = parseISO(value + "-01");
  return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><button className="date-trigger month-trigger" aria-label="Reporting month"><CalendarDays size={16} />{format(date, "MMMM yyyy")}</button></PopoverTrigger><PopoverContent className="calendar-popover" align="start"><Calendar mode="single" selected={date} defaultMonth={date} captionLayout="dropdown" startMonth={new Date(1900, 0)} endMonth={new Date(2100, 11)} onMonthChange={d => onChange(format(d, "yyyy-MM"))} onSelect={(d, triggered) => { onChange(format(d ?? triggered, "yyyy-MM")); setOpen(false); }} /><p className="form-hint">Browse a month or choose any day to view that month.</p></PopoverContent></Popover>;
}
