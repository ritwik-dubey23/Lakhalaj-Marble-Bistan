import { Router } from 'express';
import CategoryController from '../controllers/categoryController.js';
import upload from '../middleware/upload.js';

const router = Router();

router.get('/', CategoryController.getAll);
router.get('/:id', CategoryController.getById);
router.post('/', upload.single('coverImage'), CategoryController.create);
router.post('/upload', upload.single('image'), CategoryController.uploadImage);
router.put('/:id', upload.single('coverImage'), CategoryController.update);
router.delete('/:id', CategoryController.delete);
router.get('/:id/products', CategoryController.getProducts);

export default router;
