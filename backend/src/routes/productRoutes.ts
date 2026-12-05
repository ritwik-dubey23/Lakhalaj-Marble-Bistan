import { Router } from 'express';
import ProductController from '../controllers/productController.js';
import upload from '../middleware/upload.js';

const router = Router();

router.get('/', ProductController.getAll);
router.get('/:id', ProductController.getById);
router.post('/', upload.any(), ProductController.create);
router.put('/:id', upload.any(), ProductController.update);
router.put('/:id/replace-image', upload.single('image'), ProductController.replaceImage);
router.delete('/:id', ProductController.delete);
// upload.any() supports unrestricted batch image uploads with any field name (images, image, files)
router.post('/upload', upload.any(), ProductController.upload);

export default router;
