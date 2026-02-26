'use client';

import { vi } from 'date-fns/locale';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from 'lucide-react';
import * as React from 'react';
import {
  type DayButton,
  DayPicker,
  getDefaultClassNames,
} from 'react-day-picker';

import { cn } from '@/lib/utils';

import { Button, buttonVariants } from './button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select';

type CalendarTime = { hour: number | null; minute: number | null };

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = 'dropdown',
  buttonVariant = 'ghost',
  formatters,
  components,
  startYear,
  endYear,
  hasTime,
  time,
  onTimeChange,
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>['variant'];
  startYear?: number;
  endYear?: number;
  hasTime?: boolean;
  time?: CalendarTime;
  onTimeChange?: (hour: number | null, minute: number | null) => void;
}) {
  const defaultClassNames = getDefaultClassNames();

  const getInitialMonth = React.useCallback((): Date => {
    const today = new Date();
    if ('selected' in props && props.selected instanceof Date) {
      return props.selected;
    }
    if ('defaultMonth' in props && props.defaultMonth instanceof Date) {
      return props.defaultMonth;
    }
    if (startYear !== undefined || endYear !== undefined) {
      const year = today.getFullYear();
      const withinStart = startYear === undefined || startYear <= year;
      const withinEnd = endYear === undefined || endYear >= year;
      if (withinStart && withinEnd) return today;
      if (
        startYear !== undefined &&
        (endYear === undefined || year < startYear)
      ) {
        return new Date(startYear, today.getMonth(), today.getDate());
      }
      if (
        endYear !== undefined &&
        (startYear === undefined || year > endYear)
      ) {
        return new Date(endYear, today.getMonth(), today.getDate());
      }
    }
    return today;
  }, [endYear, startYear, props]);

  const externalMonth = props.month;
  const [currentMonth, setCurrentMonth] = React.useState<Date | undefined>(
    () => externalMonth ?? getInitialMonth(),
  );

  React.useEffect(() => {
    if (externalMonth) setCurrentMonth(externalMonth);
  }, [externalMonth]);

  const handleMonthChange = React.useCallback(
    (month: Date) => {
      if (!externalMonth) setCurrentMonth(month);
      props.onMonthChange?.(month);
    },
    [externalMonth, props],
  );

  const sy = startYear ?? 2025;
  const ey = endYear ?? 2049;

  const now = new Date();
  const [innerHour, setInnerHour] = React.useState<number | null>(
    now.getHours(),
  );
  const [innerMinute, setInnerMinute] = React.useState<number | null>(
    now.getMinutes(),
  );

  const hour = time?.hour ?? innerHour;
  const minute = time?.minute ?? innerMinute;

  const setHour = (next: number | null) => {
    if (onTimeChange) onTimeChange(next, minute ?? null);
    else setInnerHour(next);
  };
  const setMinute = (next: number | null) => {
    if (onTimeChange) onTimeChange(hour ?? null, next);
    else setInnerMinute(next);
  };

  return (
    <div className="inline-flex flex-col gap-2">
      <DayPicker
        showOutsideDays={showOutsideDays}
        className={cn(
          'bg-background group/calendar p-3 [--cell-size:--spacing(8)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent',
          String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
          String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
          className,
        )}
        captionLayout={captionLayout}
        month={currentMonth}
        onMonthChange={handleMonthChange}
        startMonth={new Date(sy, 0, 1)}
        endMonth={new Date(ey, 11, 31)}
        locale={vi}
        formatters={{ ...formatters }}
        classNames={{
          root: cn('w-fit max-w-[375px]', defaultClassNames.root),
          months: cn(
            'flex gap-4 flex-col md:flex-row relative',
            defaultClassNames.months,
          ),
          month: cn('flex flex-col w-full gap-4', defaultClassNames.month),
          nav: cn(
            'flex items-center gap-1 w-full absolute top-0 inset-x-0 justify-between pointer-events-none',
            defaultClassNames.nav,
          ),
          button_previous: cn(
            buttonVariants({ variant: buttonVariant }),
            'size-(--cell-size) aria-disabled:opacity-50 p-0 select-none pointer-events-auto',
            defaultClassNames.button_previous,
          ),
          button_next: cn(
            buttonVariants({ variant: buttonVariant }),
            'size-(--cell-size) aria-disabled:opacity-50 p-0 select-none pointer-events-auto',
            defaultClassNames.button_next,
          ),
          month_caption: cn(
            'flex items-center justify-center h-(--cell-size) w-full px-(--cell-size)',
            defaultClassNames.month_caption,
          ),
          dropdowns: cn(
            'w-full flex items-center text-sm font-medium justify-center h-(--cell-size) gap-4 px-8',
            defaultClassNames.dropdowns,
          ),
          dropdown_root: cn(
            'relative has-focus:border-ring border border-input shadow-xs has-focus:ring-ring/50 has-focus:ring-[3px] rounded-md h-9 px-3 [&:first-of-type]:w-42 [&:first-of-type]:min-w-42 [&:last-of-type]:w-20 [&:last-of-type]:min-w-20',
            defaultClassNames.dropdown_root,
          ),
          dropdown: cn(
            'absolute bg-popover inset-0 opacity-0 min-w-[96px]',
            defaultClassNames.dropdown,
          ),
          caption_label: cn(
            'select-none font-medium',
            captionLayout === 'label'
              ? 'text-sm'
              : 'rounded-md pl-2 pr-1 flex items-center gap-1 text-sm h-8 [&>svg]:text-muted-foreground [&>svg]:size-3.5 justify-between',
            defaultClassNames.caption_label,
          ),
          table: 'w-full border-collapse',
          weekdays: cn('flex', defaultClassNames.weekdays),
          weekday: cn(
            'text-muted-foreground rounded-md flex-1 font-normal text-[0.8rem] select-none',
            defaultClassNames.weekday,
          ),
          week: cn('flex w-full mt-2', defaultClassNames.week),
          week_number_header: cn(
            'select-none w-(--cell-size)',
            defaultClassNames.week_number_header,
          ),
          week_number: cn(
            'text-[0.8rem] select-none text-muted-foreground',
            defaultClassNames.week_number,
          ),
          day: cn(
            'relative w-full h-full p-0 text-center [&:first-child[data-selected=true]_button]:rounded-l-md [&:last-child[data-selected=true]_button]:rounded-r-md group/day aspect-square select-none',
            defaultClassNames.day,
          ),
          range_start: cn(
            'rounded-l-md bg-accent',
            defaultClassNames.range_start,
          ),
          range_middle: cn('rounded-none', defaultClassNames.range_middle),
          range_end: cn('rounded-r-md bg-accent', defaultClassNames.range_end),
          today: cn(
            'bg-accent text-accent-foreground rounded-md data-[selected=true]:rounded-none',
            defaultClassNames.today,
          ),
          outside: cn(
            'text-muted-foreground aria-selected:text-muted-foreground',
            defaultClassNames.outside,
          ),
          disabled: cn(
            'text-muted-foreground opacity-50',
            defaultClassNames.disabled,
          ),
          hidden: cn('invisible', defaultClassNames.hidden),
          ...classNames,
        }}
        components={{
          Root: ({ className: rootClassName, rootRef, ...rootProps }) => (
            <div
              data-slot="calendar"
              ref={rootRef}
              className={cn(rootClassName)}
              {...rootProps}
            />
          ),
          Chevron: ({
            className: chevronClassName,
            orientation,
            ...chevronProps
          }) => {
            if (orientation === 'left') {
              return (
                <ChevronLeftIcon
                  className={cn('size-4', chevronClassName)}
                  {...chevronProps}
                />
              );
            }
            if (orientation === 'right') {
              return (
                <ChevronRightIcon
                  className={cn('size-4', chevronClassName)}
                  {...chevronProps}
                />
              );
            }
            return (
              <ChevronDownIcon
                className={cn('size-4', chevronClassName)}
                {...chevronProps}
              />
            );
          },
          DayButton: CalendarDayButton,
          WeekNumber: ({ children, ...weekProps }) => (
            <td {...weekProps}>
              <div className="flex size-(--cell-size) items-center justify-center text-center">
                {children}
              </div>
            </td>
          ),
          ...components,
        }}
        {...props}
      />
      {hasTime && (
        <div className="flex items-center justify-center gap-3 px-3 pb-2">
          <span className="text-muted-foreground text-sm">Thời gian</span>
          <div className="flex items-center gap-2">
            <Select
              value={hour != null ? hour.toString() : undefined}
              onValueChange={(value) => setHour(parseInt(value, 10))}
            >
              <SelectTrigger className="h-8 w-[72px]">
                <SelectValue placeholder="Giờ" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 24 }, (_, i) => (
                  <SelectItem key={i} value={i.toString()}>
                    {i.toString().padStart(2, '0')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={minute != null ? minute.toString() : undefined}
              onValueChange={(value) => setMinute(parseInt(value, 10))}
            >
              <SelectTrigger className="h-8 w-[80px]">
                <SelectValue placeholder="Phút" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 60 }, (_, i) => (
                  <SelectItem key={i} value={i.toString()}>
                    {i.toString().padStart(2, '0')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </div>
  );
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  ...props
}: React.ComponentProps<typeof DayButton>) {
  const defaultClassNames = getDefaultClassNames();
  const ref = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString()}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        'data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground data-[range-middle=true]:bg-accent data-[range-middle=true]:text-accent-foreground data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:ring-ring/50 dark:hover:text-accent-foreground flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 leading-none font-normal group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:ring-[3px] data-[range-end=true]:rounded-md data-[range-end=true]:rounded-r-md data-[range-middle=true]:rounded-none data-[range-start=true]:rounded-md data-[range-start=true]:rounded-l-md [&_span]:text-xs [&_span]:opacity-70',
        defaultClassNames.day,
        className,
      )}
      {...props}
    />
  );
}

export { Calendar, CalendarDayButton };
