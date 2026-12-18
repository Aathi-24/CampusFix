import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import * as complaintService from '../services/complaint.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getComments(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const comments = await complaintService.getComments(req.user!, String(req.params.id));
    return sendSuccess(res, 200, 'Comments retrieved', { comments });
  } catch (error) {
    next(error);
  }
}

export async function addComment(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const comment = await complaintService.addComment(req.user!, String(req.params.id), req.body);
    return sendSuccess(res, 201, 'Comment added successfully', { comment });
  } catch (error) {
    next(error);
  }
}
