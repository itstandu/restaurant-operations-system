'use client';

import { CalendarIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';
import type { DateRange } from 'react-day-picker';
import { twMerge } from 'tailwind-merge';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import dayjs from '@/utils/dayjs';

interface DatePickerProps {
  value?: DateRange | Date | [Date | undefined, Date | undefined];
  onChange?: (value: [Date | undefined, Date | undefined] | undefined) => void;
  label?: React.ReactElement | string;
  placeholder?: string;
  className?: string;
  containerClassname?: string;
  labelClassname?: string;
  disabled?: boolean;
  mode?: 'single' | 'range';
  dateFormat?: string;
  hasTime?: boolean;
  minDate?: Date;
  maxDate?: Date;
  fromYear?: number;
  toYear?: number;
  calendarProps?: React.ComponentProps<typeof Calendar>;
  returnAs?: 'date' | 'string';
}

export default function DatePicker({
  value,
  onChange,
  label = '',
  placeholder,
  className = '',
  containerClassname = '',
  labelClassname = '',
  disabled = false,
  mode = 'range',
  dateFormat = 'DD/MM/YYYY',
  hasTime = false,
  fromYear = new Date().getFullYear() - 1,
  toYear = new Date().getFullYear() + 1,
  calendarProps = {},
}: DatePickerProps) {
  const t = useTranslations('UI.datePicker');
  const defaultPlaceholder = hasTime ? t('selectDateTime') : t('selectDate');
  const finalPlaceholder = placeholder || defaultPlaceholder;

  const [open, setOpen] = React.useState(false);
  const [selectedTime, setSelectedTime] = React.useState<{
    hour: number | null;
    minute: number | null;
  }>({ hour: null, minute: null });

  React.useEffect(() => {
    if (hasTime && mode === 'single') {
      const current = asDate(value);
      if (current instanceof Date) {
        setSelectedTime({
          hour: current.getHours(),
          minute: current.getMinutes(),
        });
      } else {
        setSelectedTime({ hour: null, minute: null });
      }
    }
  }, [hasTime, value, mode]);

  const asDate = (val: unknown): Date | undefined => {
    if (!val) return undefined;
    if (val instanceof Date) return val;
    if (typeof val === 'string') {
      const d = dayjs(val);
      return d.isValid() ? d.toDate() : undefined;
    }
    return undefined;
  };

  const formatDate = (date: Date | undefined) => {
    if (!date) return '';
    const d = dayjs(date);
    return hasTime ? d.format(`${dateFormat} HH:mm`) : d.format(dateFormat);
  };

  const getDisplayValue = (val: unknown) => {
    if (!val) return finalPlaceholder;

    if (mode === 'range') {
      const range = val as { from?: Date; to?: Date };
      if (!range.from && !range.to) return finalPlaceholder;
      if (range.from) {
        if (range.to) {
          return `${formatDate(range.from)} - ${formatDate(range.to)}`;
        }
        return formatDate(range.from);
      }
      return finalPlaceholder;
    }

    return formatDate(asDate(val));
  };

  const handleSelect = (selected: unknown) => {
    if (mode === 'single') {
      let finalDate = selected as Date;
      if (
        hasTime &&
        finalDate &&
        selectedTime.hour != null &&
        selectedTime.minute != null
      ) {
        const newDate = new Date(finalDate);
        newDate.setHours(selectedTime.hour, selectedTime.minute, 0, 0);
        finalDate = newDate;
      }
      onChange?.([finalDate, undefined]);
    } else if (mode === 'range') {
      const rangeValue = selected as DateRange;
      if (rangeValue?.to) {
        rangeValue.to = dayjs(rangeValue.to).endOf('day').toDate();
      }
      onChange?.([rangeValue?.from, rangeValue?.to]);
    }
  };

  const clearSelection = () => {
    if (mode === 'single') {
      onChange?.(undefined);
    } else if (mode === 'range') {
      onChange?.([undefined, undefined]);
    }
  };

  const rangeValue: DateRange | undefined =
    mode === 'range' && value && typeof value === 'object' && 'from' in value
      ? (value as DateRange)
      : Array.isArray(value)
        ? { from: value[0], to: value[1] }
        : undefined;
  const singleValue = mode === 'single' ? asDate(value) : undefined;

  return (
    <div className={twMerge('space-y-2', containerClassname)}>
      {label && (
        <label
          className={cn(
            'text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
            labelClassname,
          )}
        >
          <span
            className={twMerge(
              'flex items-center gap-1 text-[15px] leading-[27px]',
              labelClassname,
            )}
          >
            {label}
          </span>
        </label>
      )}

      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (nextOpen) {
            const current = mode === 'single' ? asDate(value) : null;
            if (hasTime && mode === 'single' && current instanceof Date) {
              setSelectedTime({
                hour: current.getHours(),
                minute: current.getMinutes(),
              });
            } else {
              setSelectedTime({ hour: null, minute: null });
            }
          }
        }}
      >
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              'mb-0 h-10 w-full justify-between',
              (mode === 'single'
                ? !value
                : !value || (!rangeValue?.from && !rangeValue?.to)) &&
                'text-muted-foreground',
              className,
            )}
            disabled={disabled}
          >
            <span className="truncate">
              {mode === 'range'
                ? getDisplayValue(rangeValue ?? value)
                : getDisplayValue(value)}
            </span>
            <CalendarIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-auto p-0" align="start">
          <div className="flex">
            <Calendar
              mode={mode}
              onSelect={handleSelect as never}
              disabled={disabled}
              startYear={fromYear}
              endYear={toYear}
              {...calendarProps}
              selected={(mode === 'single' ? singleValue : rangeValue) as never}
              hasTime={hasTime && mode === 'single'}
              time={selectedTime}
              onTimeChange={(h, m) => {
                setSelectedTime({ hour: h, minute: m });
                const currentDate = mode === 'single' ? asDate(value) : null;
                if (
                  mode === 'single' &&
                  currentDate instanceof Date &&
                  h != null &&
                  m != null
                ) {
                  const updated = new Date(currentDate);
                  updated.setHours(h, m, 0, 0);
                  onChange?.([updated, undefined]);
                }
              }}
              className={cn('rounded-md border-0', calendarProps.className)}
            />
          </div>

          {mode === 'range' && (
            <div className="border-t p-3">
              <Button
                variant="outline"
                size="sm"
                onClick={clearSelection}
                className="w-full"
              >
                {t('clearSelection')}
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}

interface DateRangePickerProps {
  startDate: Date | undefined;
  endDate: Date | undefined;
  onStartDateChange: (date: Date | undefined) => void;
  onEndDateChange: (date: Date | undefined) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}

export function DateRangePicker({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  label,
  placeholder,
  className,
}: DateRangePickerProps) {
  return (
    <DatePicker
      mode="range"
      value={
        startDate || endDate
          ? { from: startDate ?? undefined, to: endDate ?? undefined }
          : undefined
      }
      onChange={(val) => {
        if (val) {
          onStartDateChange(val[0]);
          onEndDateChange(val[1]);
        }
      }}
      label={label}
      placeholder={placeholder}
      className={className}
    />
  );
}
