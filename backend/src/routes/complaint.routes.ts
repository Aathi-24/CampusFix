import { Router } from 'express';
import * as complaintController from '../controllers/complaint.controller';
import * as commentController from '../controllers/comment.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';
import { uploadSingleImage } from '../middleware/upload.middleware';
import { validate } from '../middleware/validation.middleware';
import { ROLES } from '../utils/constants';
import {
  assignComplaintSchema,
  confirmComplaintSchema,
  createComplaintSchema,
  reopenComplaintSchema,
  updateComplaintSchema,
  updateStatusSchema,
} from '../validators/complaint.validator';
import { createCommentSchema } from '../validators/comment.validator';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  authorize(ROLES.STUDENT, ROLES.ADMIN),
  uploadSingleImage,
  validate(createComplaintSchema),
  complaintController.createComplaint
);

router.get('/', complaintController.listComplaints);
router.get('/:id', complaintController.getComplaintById);
router.patch('/:id', validate(updateComplaintSchema), complaintController.updateComplaint);

router.patch(
  '/:id/assign',
  authorize(ROLES.ADMIN),
  validate(assignComplaintSchema),
  complaintController.assignComplaint
);

router.patch(
  '/:id/status',
  authorize(ROLES.STAFF, ROLES.ADMIN),
  validate(updateStatusSchema),
  complaintController.updateComplaintStatus
);

router.post(
  '/:id/confirm',
  authorize(ROLES.STUDENT, ROLES.ADMIN),
  validate(confirmComplaintSchema),
  complaintController.confirmResolution
);

router.post(
  '/:id/reopen',
  authorize(ROLES.STUDENT, ROLES.ADMIN),
  validate(reopenComplaintSchema),
  complaintController.reopenComplaint
);

router.get('/:id/activity', complaintController.getComplaintActivity);
router.get('/:id/assignment-history', complaintController.getAssignmentHistory);

router.get('/:id/comments', commentController.getComments);
router.post('/:id/comments', validate(createCommentSchema), commentController.addComment);

export default router;
