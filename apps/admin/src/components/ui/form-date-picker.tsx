'use client';

import { CalendarIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';
import type { DateRange } from 'react-day-picker';
import { Controller, useFormContext } from 'react-hook-form';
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

function getFieldError(
  errors: unknown,
  name: string,
): { message?: string } | undefined {
  const parts = name.split('.');
  let obj: unknown = errors;
  for (const p of parts) {
    obj =
      obj && typeof obj === 'object' && p in obj
        ? (obj as Record<string, unknown>)[p]
        : undefined;
  }
  return obj as { message?: string } | undefined;
}

interface FormDatePickerProps {
  name: string;
  label?: React.ReactElement | string;
  placeholder?: string;
  className?: string;
  containerClassname?: string;
  errorClassname?: string;
  labelClassname?: string;
  required?: boolean;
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

export default function FormDatePicker({
  name,
  label = '',
  placeholder,
  className = '',
  containerClassname = '',
  errorClassname = '',
  labelClassname = '',
  required = false,
  disabled = false,
  mode = 'single',
  dateFormat = 'DD/MM/YYYY',
  hasTime = false,
  fromYear = new Date().getFullYear() - 1,
  toYear = new Date().getFullYear() + 1,
  calendarProps = {},
  returnAs = 'date',
}: FormDatePickerProps) {
  const t = useTranslations('UI.datePicker');
  const defaultPlaceholder = hasTime ? t('selectDateTime') : t('selectDate');
  const finalPlaceholder = placeholder || defaultPlaceholder;
  const {
    control,
    formState: { errors },
  } = useFormContext();

  const [open, setOpen] = React.useState(false);
  const [selectedTime, setSelectedTime] = React.useState<{
    hour: number | null;
    minute: number | null;
  }>({ hour: null, minute: null });

  React.useEffect(() => {
    if (hasTime) setSelectedTime({ hour: null, minute: null });
  }, [hasTime]);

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

  const handleSelect = (
    selected: unknown,
    field: { onChange: (v: unknown) => void },
  ) => {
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
      field.onChange(
        returnAs === 'string' ? dayjs(finalDate).toISOString() : finalDate,
      );
    } else if (mode === 'range') {
      const range = selected as DateRange;
      if (range?.to) {
        const toDate = dayjs(range.to).endOf('day').toDate();
        field.onChange({ from: range.from, to: toDate });
      } else {
        field.onChange(range);
      }
    }
  };

  const clearSelection = (field: { onChange: (v: unknown) => void }) => {
    if (mode === 'single') {
      field.onChange(undefined);
    } else if (mode === 'range') {
      field.onChange({ from: undefined, to: undefined });
    }
  };

  const fieldError = getFieldError(errors, name);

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
            {required && <span className="text-red-500">*</span>}
          </span>
        </label>
      )}

      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <Popover
            open={open}
            onOpenChange={(nextOpen) => {
              setOpen(nextOpen);
              if (nextOpen) {
                const current = asDate(field?.value);
                if (hasTime && mode === 'single' && current instanceof Date) {
                  setSelectedTime({
                    hour: current.getHours(),
                    minute: current.getMinutes(),
                  });
                } else {
                  if (hasTime && mode === 'single') {
                    const now = new Date();
                    setSelectedTime({
                      hour: now.getHours(),
                      minute: now.getMinutes(),
                    });
                  } else {
                    setSelectedTime({ hour: null, minute: null });
                  }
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
                    ? !field.value
                    : !field.value?.from && !field.value?.to) &&
                    'text-muted-foreground',
                  fieldError && 'border-red-500',
                  className,
                )}
                disabled={disabled}
              >
                <span className="truncate">{getDisplayValue(field.value)}</span>
                <CalendarIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-auto p-0" align="start">
              <div className="flex">
                <Calendar
                  mode={mode}
                  selected={
                    mode === 'single' ? asDate(field.value) : field.value
                  }
                  onSelect={(selected: unknown) => {
                    if (mode === 'single') {
                      handleSelect(selected as Date, field);
                    } else {
                      handleSelect(selected as DateRange, field);
                    }
                  }}
                  disabled={disabled}
                  startYear={fromYear}
                  endYear={toYear}
                  {...calendarProps}
                  hasTime={hasTime && mode === 'single'}
                  time={selectedTime}
                  onTimeChange={(h, m) => {
                    setSelectedTime({ hour: h, minute: m });
                    const currentDate = asDate(field?.value);
                    if (
                      mode === 'single' &&
                      currentDate instanceof Date &&
                      h != null &&
                      m != null
                    ) {
                      const updated = new Date(currentDate);
                      updated.setHours(h, m, 0, 0);
                      field.onChange(
                        returnAs === 'string'
                          ? dayjs(updated).toISOString()
                          : updated,
                      );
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
                    onClick={() => clearSelection(field)}
                    className="w-full"
                  >
                    {t('clearSelection')}
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>
        )}
      />

      {fieldError?.message && (
        <p className={cn('text-sm text-red-500', errorClassname)}>
          {fieldError.message}
        </p>
      )}
    </div>
  );
}
