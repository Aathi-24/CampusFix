import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import * as complaintService from '../services/complaint.service';
import { sendSuccess } from '../utils/apiResponse';

export async function createComplaint(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const complaint = await complaintService.createComplaint(req.user!, req.body, req.file);
    return sendSuccess(res, 201, 'Complaint submitted successfully', { complaint });
  } catch (error) {
    next(error);
  }
}

export async function listComplaints(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await complaintService.listComplaints(
      req.user!,
      req.query as Record<string, string>
    );
    return sendSuccess(res, 200, 'Complaints retrieved', result);
  } catch (error) {
    next(error);
  }
}

export async function getComplaintById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const complaint = await complaintService.getComplaintDetails(req.user!, String(req.params.id));
    return sendSuccess(res, 200, 'Complaint retrieved', { complaint });
  } catch (error) {
    next(error);
  }
}

export async function updateComplaint(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const complaint = await complaintService.updateComplaint(req.user!, String(req.params.id), req.body);
    return sendSuccess(res, 200, 'Complaint updated successfully', { complaint });
  } catch (error) {
    next(error);
  }
}

export async function assignComplaint(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const complaint = await complaintService.assignComplaint(
      req.user!,
      String(req.params.id),
      req.body.staffId,
      req.body.note
    );
    return sendSuccess(res, 200, 'Complaint assigned successfully', { complaint });
  } catch (error) {
    next(error);
  }
}

export async function updateComplaintStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const complaint = await complaintService.updateComplaintStatus(
      req.user!,
      String(req.params.id),
      req.body.status,
      req.body.note
    );
    return sendSuccess(res, 200, 'Complaint status updated', { complaint });
  } catch (error) {
    next(error);
  }
}

export async function confirmResolution(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const complaint = await complaintService.confirmResolution(
      req.user!,
      String(req.params.id),
      req.body?.note
    );
    return sendSuccess(res, 200, 'Complaint resolution confirmed and closed', { complaint });
  } catch (error) {
    next(error);
  }
}

export async function reopenComplaint(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const complaint = await complaintService.reopenComplaint(
      req.user!,
      String(req.params.id),
      req.body.reason
    );
    return sendSuccess(res, 200, 'Complaint reopened successfully', { complaint });
  } catch (error) {
    next(error);
  }
}

export async function getComplaintActivity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const activity = await complaintService.getComplaintActivity(req.user!, String(req.params.id));
    return sendSuccess(res, 200, 'Activity history retrieved', { activity });
  } catch (error) {
    next(error);
  }
}

export async function getAssignmentHistory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const history = await complaintService.getAssignmentHistory(req.user!, String(req.params.id));
    return sendSuccess(res, 200, 'Assignment history retrieved', { history });
  } catch (error) {
    next(error);
  }
}
