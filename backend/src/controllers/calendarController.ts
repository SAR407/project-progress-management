import { Request, Response } from 'express';
import { parseUpdateCalendarBody } from '../middleware/validateRequest';
import { CalendarService } from '../services/calendarService';

export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  getCalendar = async (req: Request, res: Response): Promise<void> => {
    const calendar = await this.calendarService.getCalendar(req.params.projectId);
    res.status(200).json({
      success: true,
      data: calendar
    });
  };

  updateCalendar = async (req: Request, res: Response): Promise<void> => {
    const payload = parseUpdateCalendarBody(req.body);
    const updated = await this.calendarService.updateCalendar(
      req.params.projectId,
      payload
    );
    res.status(200).json({
      success: true,
      data: updated
    });
  };
}
