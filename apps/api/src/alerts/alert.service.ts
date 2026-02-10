import { Injectable, Logger } from '@nestjs/common';
import dayjs from 'dayjs';

export interface AlertRule {
  id: string;
  name: string;
  metric: string;
  threshold: number;
  operator: 'gt' | 'lt' | 'eq';
  severity: 'critical' | 'warning' | 'info';
  enabled: boolean;
}

export interface Alert {
  id: string;
  ruleId: string;
  message: string;
  severity: 'critical' | 'warning' | 'info';
  timestamp: Date;
  resolved: boolean;
  resolvedAt?: Date;
}

@Injectable()
export class AlertService {
  private readonly logger = new Logger(AlertService.name);
  private readonly alerts: Map<string, Alert> = new Map();
  private readonly rules: AlertRule[] = [
    {
      id: 'high-error-rate',
      name: 'High Error Rate',
      metric: 'http_requests_total',
      threshold: 0.1,
      operator: 'gt',
      severity: 'critical',
      enabled: true,
    },
    {
      id: 'high-response-time',
      name: 'High Response Time',
      metric: 'http_request_duration_seconds',
      threshold: 2.0,
      operator: 'gt',
      severity: 'warning',
      enabled: true,
    },
    {
      id: 'low-active-users',
      name: 'Low Active Users',
      metric: 'active_users',
      threshold: 1,
      operator: 'lt',
      severity: 'info',
      enabled: true,
    },
  ];

  constructor() {}

  async checkAlerts(metrics: Record<string, number>): Promise<Alert[]> {
    const newAlerts: Alert[] = [];

    for (const rule of this.rules) {
      if (!rule.enabled) continue;

      const value = metrics[rule.metric];
      if (value === undefined) continue;

      let shouldAlert = false;
      switch (rule.operator) {
        case 'gt':
          shouldAlert = value > rule.threshold;
          break;
        case 'lt':
          shouldAlert = value < rule.threshold;
          break;
        case 'eq':
          shouldAlert = value === rule.threshold;
          break;
      }

      if (shouldAlert) {
        const existingAlert = Array.from(this.alerts.values()).find(
          (a) => a.ruleId === rule.id && !a.resolved,
        );

        if (!existingAlert) {
          const alert: Alert = {
            id: `${rule.id}-${dayjs().valueOf()}`,
            ruleId: rule.id,
            message: `${rule.name}: ${rule.metric} = ${value} (threshold: ${rule.threshold})`,
            severity: rule.severity,
            timestamp: dayjs().toDate(),
            resolved: false,
          };

          this.alerts.set(alert.id, alert);
          newAlerts.push(alert);

          this.logger.warn(`Alert triggered: ${alert.message}`, {
            alertId: alert.id,
            ruleId: rule.id,
            severity: alert.severity,
          });
        }
      }
    }

    return newAlerts;
  }

  getActiveAlerts(): Alert[] {
    return Array.from(this.alerts.values()).filter((a) => !a.resolved);
  }

  getAllAlerts(limit = 100): Alert[] {
    return Array.from(this.alerts.values())
      .sort(
        (a, b) => dayjs(b.timestamp).valueOf() - dayjs(a.timestamp).valueOf(),
      )
      .slice(0, limit);
  }

  resolveAlert(alertId: string): boolean {
    const alert = this.alerts.get(alertId);
    if (!alert || alert.resolved) {
      return false;
    }

    alert.resolved = true;
    alert.resolvedAt = dayjs().toDate();
    this.logger.log(`Alert resolved: ${alertId}`);

    return true;
  }

  getRules(): AlertRule[] {
    return [...this.rules];
  }

  updateRule(ruleId: string, updates: Partial<AlertRule>): boolean {
    const ruleIndex = this.rules.findIndex((r) => r.id === ruleId);
    if (ruleIndex === -1) {
      return false;
    }

    this.rules[ruleIndex] = { ...this.rules[ruleIndex], ...updates };
    return true;
  }
}
