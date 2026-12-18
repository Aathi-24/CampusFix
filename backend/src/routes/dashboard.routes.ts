import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';
import { ROLES } from '../utils/constants';

const router = Router();

router.use(authenticate);

router.get('/summary', dashboardController.getSummary);
router.get('/analytics', authorize(ROLES.ADMIN), dashboardController.getAnalytics);
router.get('/staff-workload', authorize(ROLES.ADMIN), dashboardController.getStaffWorkload);

export default router;
