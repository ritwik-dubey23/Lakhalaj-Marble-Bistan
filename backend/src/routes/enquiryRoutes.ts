import { Router } from 'express';
import EnquiryController from '../controllers/enquiryController.js';
import upload from '../middleware/upload.js';

const router = Router();

router.get('/', EnquiryController.getAll);
router.get('/:id', EnquiryController.getById);
router.post('/', upload.single('image'), EnquiryController.create);
router.put('/:id', EnquiryController.update);
router.delete('/:id', EnquiryController.delete);

export default router;
