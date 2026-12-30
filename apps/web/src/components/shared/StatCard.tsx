import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  trend?: string;
  trendDirection?: 'up' | 'down';
  trendLabel?: string;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'destructive';
  className?: string;
}

const toneClasses = {
  default: 'text-foreground',
  success: 'text-success',
  warning: 'text-warning',
  destructive: 'text-destructive',
};

const dotClasses = {
  default: 'bg-muted-foreground/40',
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
};

export function StatCard({
  label,
  value,
  trend,
  trendDirection = 'up',
  trendLabel,
  hint,
  icon,
  tone = 'default',
  className,
}: StatCardProps) {
  const TrendIcon = trendDirection === 'down' ? TrendingDown : TrendingUp;

  return (
    <Card className={cn('flex flex-col justify-between transition-colors', className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 pb-1.5 pt-4">
        <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          {tone !== 'default' && (
            <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dotClasses[tone])} />
          )}
          {label}
        </span>
        {trend ? (
          <Badge variant="outline" className="gap-1 font-mono text-[11px] font-medium">
            <TrendIcon className="h-3 w-3" />
            {trend}
          </Badge>
        ) : (
          icon && <span className="text-muted-foreground">{icon}</span>
        )}
      </CardHeader>

      <CardContent className="px-5 pb-1">
        <div
          className={cn(
            'text-2xl font-semibold tabular-nums tracking-tight sm:text-[28px]',
            toneClasses[tone]
          )}
        >
          {value}
        </div>
      </CardContent>

      {(trendLabel || hint) && (
        <CardFooter className="flex-col items-start gap-0.5 px-5 pb-4 pt-1 text-xs">
          {trendLabel && (
            <div className="flex items-center gap-1.5 font-medium text-foreground">
              <span>{trendLabel}</span>
              <TrendIcon className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
          )}
          {hint && <p className="text-muted-foreground">{hint}</p>}
        </CardFooter>
      )}
    </Card>
  );
}
