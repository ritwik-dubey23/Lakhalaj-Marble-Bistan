import { Router } from 'express';
import ShopController from '../controllers/shopController.js';

const router = Router();

router.get('/settings', ShopController.getSettings);
router.put('/settings', ShopController.updateSettings);

export default router;
