'use client';

import * as React from 'react';

import { Button, type ButtonProps } from './button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './tooltip';

interface ButtonWithTooltipProps extends ButtonProps {
  tooltip?: string;
  tooltipSide?: 'top' | 'right' | 'bottom' | 'left';
}

export function ButtonWithTooltip({
  tooltip,
  tooltipSide = 'top',
  children,
  ...props
}: ButtonWithTooltipProps) {
  if (!tooltip) {
    return <Button {...props}>{children}</Button>;
  }

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button {...props}>{children}</Button>
        </TooltipTrigger>
        <TooltipContent side={tooltipSide}>
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
