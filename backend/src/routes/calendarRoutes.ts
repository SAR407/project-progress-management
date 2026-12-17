import { Router } from 'express';
import { CalendarController } from '../controllers/calendarController';
import { asyncHandler } from '../middleware/asyncHandler';

export function createCalendarRouter(calendarController: CalendarController): Router {
  const router = Router({ mergeParams: true });

  router.get('/', asyncHandler(calendarController.getCalendar));
  router.put('/', asyncHandler(calendarController.updateCalendar));

  return router;
}
