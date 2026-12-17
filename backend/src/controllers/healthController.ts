import { Request, Response } from 'express';
import { getDatabaseHealth } from '../config/database';

export class HealthController {
  constructor(private readonly usesDatabase: boolean) {}

  getHealth = (_req: Request, res: Response): void => {
    const db = this.usesDatabase
      ? getDatabaseHealth()
      : { connected: true, readyState: 1, stateLabel: 'in-memory' };

    const isHealthy = db.connected;
    res.status(isHealthy ? 200 : 503).json({
      success: isHealthy,
      data: {
        status: isHealthy ? 'UP' : 'DOWN',
        database: db,
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString()
      }
    });
  };
}
