import { Request, Response, NextFunction } from 'express';
import DataService from '../services/dataService.js';
import ImageService from '../services/imageService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export class CategoryController {
  static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await DataService.getCategories();
      return sendSuccess(res, categories, 'Categories retrieved successfully');
    } catch (error: any) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const category = await DataService.getCategoryById(id);
      if (!category) {
        return sendError(res, 'Category not found', 404);
      }
      return sendSuccess(res, category, 'Category retrieved successfully');
    } catch (error: any) {
      next(error);
    }
  }

  static async uploadImage(req: Request, res: Response, next: NextFunction) {
    try {
      const file = req.file || (req.files && Array.isArray(req.files) ? req.files[0] : null);
      if (!file) {
        return sendError(res, 'No cover image provided for upload', 400);
      }
      const result = await ImageService.uploadImage(file, 'lakhalaj_marble/categories');
      return sendSuccess(res, result, 'Category image uploaded successfully');
    } catch (error: any) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      let { name, description, coverImage, order } = req.body;
      if (!name || !name.trim()) {
        return sendError(res, 'Category name is required', 400);
      }

      let cloudinaryPublicId = '';

      // Direct file upload in multipart form
      if (req.file) {
        const uploadResult = await ImageService.uploadImage(req.file, 'lakhalaj_marble/categories');
        coverImage = uploadResult.url;
        cloudinaryPublicId = uploadResult.publicId || '';
      }

      const created = await DataService.createCategory({
        name: name.trim(),
        description: description?.trim() || '',
        coverImage: coverImage?.trim() || '',
        cloudinaryPublicId,
        order: Number(order) || 0,
      });

      return sendSuccess(res, created, 'Category created successfully', 201);
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        return sendError(res, error.message, 409);
      }
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      let { name, description, coverImage, order, isActive } = req.body;

      const existing = await DataService.getCategoryById(id);
      if (!existing) {
        return sendError(res, 'Category not found', 404);
      }

      let cloudinaryPublicId = existing.cloudinaryPublicId;

      // If a new file is uploaded
      if (req.file) {
        const uploadResult = await ImageService.uploadImage(req.file, 'lakhalaj_marble/categories');
        coverImage = uploadResult.url;
        cloudinaryPublicId = uploadResult.publicId;
      } else if (coverImage === undefined) {
        // Keep existing cover image if not provided
        coverImage = existing.coverImage;
      }

      const updated = await DataService.updateCategory(id, {
        name: name ? name.trim() : undefined,
        description,
        coverImage,
        cloudinaryPublicId,
        order: order !== undefined ? Number(order) : undefined,
        isActive: isActive !== undefined ? (isActive === 'true' || isActive === true) : undefined,
      });

      return sendSuccess(res, updated, 'Category updated successfully');
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        return sendError(res, error.message, 409);
      }
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const result = await DataService.deleteCategory(id);
      return sendSuccess(
        res,
        result,
        `Category deleted successfully. ${result.reallocatedCount} listings safely retained under Uncategorized.`
      );
    } catch (error: any) {
      if (error.message.includes('not found')) {
        return sendError(res, error.message, 404);
      }
      next(error);
    }
  }

  static async getProducts(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const category = await DataService.getCategoryById(id);
      if (!category) {
        return sendError(res, 'Category not found', 404);
      }

      const result = await DataService.getProducts({
        category: category.id || category._id,
        limit: 10000,
      });

      return sendSuccess(res, result.products, `Products for ${category.name} retrieved successfully`);
    } catch (error: any) {
      next(error);
    }
  }
}

export default CategoryController;
