import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';
import { validate } from '../middleware/validation.middleware';
import { ROLES } from '../utils/constants';
import {
  createStaffSchema,
  updateUserSchema,
  updateUserStatusSchema,
} from '../validators/user.validator';

const router = Router();

router.use(authenticate);

router.get('/', authorize(ROLES.ADMIN), userController.listUsers);
router.post('/staff', authorize(ROLES.ADMIN), validate(createStaffSchema), userController.createStaffAccount);
router.get('/:id', userController.getUserById);
router.patch('/:id/status', authorize(ROLES.ADMIN), validate(updateUserStatusSchema), userController.updateUserStatus);
router.patch('/:id', validate(updateUserSchema), userController.updateUserProfile);

export default router;
