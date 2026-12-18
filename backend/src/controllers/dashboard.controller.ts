import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import * as dashboardService from '../services/dashboard.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getSummary(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const summary = await dashboardService.getDashboardSummary(req.user!);
    return sendSuccess(res, 200, 'Dashboard summary retrieved', summary);
  } catch (error) {
    next(error);
  }
}

export async function getAnalytics(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const analytics = await dashboardService.getAnalyticsData();
    return sendSuccess(res, 200, 'Analytics retrieved', analytics);
  } catch (error) {
    next(error);
  }
}

export async function getStaffWorkload(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const workload = await dashboardService.getStaffWorkload();
    return sendSuccess(res, 200, 'Staff workload retrieved', { staff: workload });
  } catch (error) {
    next(error);
  }
}
