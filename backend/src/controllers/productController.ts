import { Request, Response, NextFunction } from 'express';
import DataService from '../services/dataService.js';
import ImageService from '../services/imageService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export class ProductController {
  static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { category, search, finish, page, limit } = req.query;

      const result = await DataService.getProducts({
        category: category as string,
        search: search as string,
        finish: finish as string,
        page: page ? parseInt(page as string, 10) : 1,
        // Unlimited by default (10000) so no image count limit exists for any category
        limit: limit ? parseInt(limit as string, 10) : 10000,
      });

      return sendSuccess(
        res,
        result.products,
        'Products retrieved successfully',
        200,
        {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        }
      );
    } catch (error: any) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const product = await DataService.getProductById(id);
      if (!product) {
        return sendError(res, 'Product listing not found', 404);
      }
      return sendSuccess(res, product, 'Product retrieved successfully');
    } catch (error: any) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      let {
        title,
        description,
        category,
        categoryName,
        imageUrl,
        images,
        cloudinaryPublicId,
        finish,
        thickness,
        origin,
        inStock,
        isFeatured,
      } = req.body;

      // Parse images if passed as JSON string
      let imageList: string[] = [];
      if (typeof images === 'string') {
        try {
          const parsed = JSON.parse(images);
          if (Array.isArray(parsed)) imageList = parsed;
        } catch {
          if (images.trim()) imageList = [images.trim()];
        }
      } else if (Array.isArray(images)) {
        imageList = images.filter((x: any) => typeof x === 'string' && x.trim());
      }

      // Handle direct file uploads via multipart/form-data
      const uploadedFiles: Express.Multer.File[] = [];
      if (req.file) {
        uploadedFiles.push(req.file);
      } else if (Array.isArray(req.files)) {
        uploadedFiles.push(...(req.files as Express.Multer.File[]));
      } else if (req.files && typeof req.files === 'object') {
        Object.values(req.files).forEach(fArr => uploadedFiles.push(...fArr));
      }

      if (uploadedFiles.length > 0) {
        const uploadResults = await Promise.all(
          uploadedFiles.map(file => ImageService.uploadImage(file, 'lakhalaj_marble/products'))
        );
        uploadResults.forEach(res => {
          imageList.push(res.url);
          if (!cloudinaryPublicId) cloudinaryPublicId = res.publicId;
        });
      }

      if (imageUrl && !imageList.includes(imageUrl.trim())) {
        imageList.unshift(imageUrl.trim());
      }

      if (imageList.length > 0 && !imageUrl) {
        imageUrl = imageList[0];
      }

      if (!title || !title.trim()) {
        return sendError(res, 'Product title is required', 400);
      }
      if (!imageUrl || !imageUrl.trim()) {
        return sendError(res, 'Product image URL is required', 400);
      }
      if (!category && !categoryName) {
        return sendError(res, 'Category is required', 400);
      }

      const created = await DataService.createProduct({
        title: title.trim(),
        description: description?.trim() || '',
        category: category || categoryName,
        categoryName: categoryName || category,
        imageUrl: imageUrl.trim(),
        images: imageList,
        cloudinaryPublicId: cloudinaryPublicId || '',
        finish: finish || 'Polished',
        thickness: thickness || '18mm',
        origin: origin || 'Bistan Yard',
        inStock: inStock !== undefined ? (inStock === 'true' || inStock === true) : true,
        isFeatured: isFeatured !== undefined ? (isFeatured === 'true' || isFeatured === true) : false,
      });

      return sendSuccess(res, created, 'Product listing created successfully', 201);
    } catch (error: any) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const existing = await DataService.getProductById(id);
      if (!existing) {
        return sendError(res, 'Product listing not found', 404);
      }

      const updateData = { ...req.body };

      // Parse images if passed as JSON string
      let imageList: string[] = [];
      if (typeof updateData.images === 'string') {
        try {
          const parsed = JSON.parse(updateData.images);
          if (Array.isArray(parsed)) imageList = parsed;
        } catch {
          if (updateData.images.trim()) imageList = [updateData.images.trim()];
        }
      } else if (Array.isArray(updateData.images)) {
        imageList = updateData.images.filter((x: any) => typeof x === 'string' && x.trim());
      } else if (existing.images && Array.isArray(existing.images)) {
        imageList = [...existing.images];
      } else if (existing.imageUrl) {
        imageList = [existing.imageUrl];
      }

      // If new image files were uploaded
      const uploadedFiles: Express.Multer.File[] = [];
      if (req.file) {
        uploadedFiles.push(req.file);
      } else if (Array.isArray(req.files)) {
        uploadedFiles.push(...(req.files as Express.Multer.File[]));
      } else if (req.files && typeof req.files === 'object') {
        Object.values(req.files).forEach(fArr => uploadedFiles.push(...fArr));
      }

      if (uploadedFiles.length > 0) {
        const uploadResults = await Promise.all(
          uploadedFiles.map(file => ImageService.uploadImage(file, 'lakhalaj_marble/products'))
        );
        uploadResults.forEach(res => {
          imageList.push(res.url);
          if (!updateData.cloudinaryPublicId) updateData.cloudinaryPublicId = res.publicId;
        });
      }

      if (updateData.imageUrl && !imageList.includes(updateData.imageUrl)) {
        imageList.unshift(updateData.imageUrl);
      }

      if (imageList.length > 0) {
        updateData.images = imageList;
        updateData.imageUrl = imageList[0];
      } else if (!updateData.imageUrl) {
        updateData.imageUrl = existing.imageUrl;
        updateData.images = existing.images || (existing.imageUrl ? [existing.imageUrl] : []);
      }

      if (updateData.inStock !== undefined) {
        updateData.inStock = updateData.inStock === 'true' || updateData.inStock === true;
      }
      if (updateData.isFeatured !== undefined) {
        updateData.isFeatured = updateData.isFeatured === 'true' || updateData.isFeatured === true;
      }

      const updated = await DataService.updateProduct(id, updateData);
      return sendSuccess(res, updated, 'Product listing updated successfully');
    } catch (error: any) {
      next(error);
    }
  }

  static async replaceImage(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const existing = await DataService.getProductById(id);
      if (!existing) {
        return sendError(res, 'Product listing not found', 404);
      }

      let newImageUrl = req.body.imageUrl;
      let newPublicId = req.body.cloudinaryPublicId;

      if (req.file) {
        const uploadResult = await ImageService.uploadImage(req.file, 'lakhalaj_marble/products');
        newImageUrl = uploadResult.url;
        newPublicId = uploadResult.publicId;
      }

      if (!newImageUrl) {
        return sendError(res, 'No replacement image provided', 400);
      }

      const oldPublicId = existing.cloudinaryPublicId;
      const oldUrl = existing.imageUrl;

      const updated = await DataService.updateProduct(id, {
        imageUrl: newImageUrl,
        cloudinaryPublicId: newPublicId || '',
      });

      // Cleanup old asset if unique
      if (oldPublicId || oldUrl) {
        const allProductsRes = await DataService.getProducts({ limit: 10000 });
        const isShared = allProductsRes.products.some(
          p => p.id !== id && (p.cloudinaryPublicId === oldPublicId || p.imageUrl === oldUrl)
        );
        if (!isShared) {
          await ImageService.deleteImage(oldPublicId, oldUrl);
        }
      }

      return sendSuccess(res, updated, 'Product image replaced successfully');
    } catch (error: any) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const existing = await DataService.getProductById(id);
      if (!existing) {
        return sendError(res, 'Product listing not found', 404);
      }

      const deleted = await DataService.deleteProduct(id);

      // Safe image deletion: check if any other product shares this image
      if (existing.cloudinaryPublicId || existing.imageUrl) {
        const allProductsRes = await DataService.getProducts({ limit: 10000 });
        const isShared = allProductsRes.products.some(
          p => p.id !== id && (p.cloudinaryPublicId === existing.cloudinaryPublicId || p.imageUrl === existing.imageUrl)
        );
        if (!isShared) {
          await ImageService.deleteImage(existing.cloudinaryPublicId, existing.imageUrl);
        }
      }

      return sendSuccess(res, deleted, 'Product listing deleted successfully');
    } catch (error: any) {
      next(error);
    }
  }

  static async upload(req: Request, res: Response, next: NextFunction) {
    try {
      const files: Express.Multer.File[] = [];

      if (req.file) {
        files.push(req.file);
      } else if (Array.isArray(req.files)) {
        files.push(...(req.files as Express.Multer.File[]));
      } else if (req.files && typeof req.files === 'object') {
        Object.values(req.files).forEach(fileArray => {
          files.push(...fileArray);
        });
      }

      if (files.length === 0) {
        return sendError(res, 'No image file uploaded', 400);
      }

      const results = await Promise.all(
        files.map(file => ImageService.uploadImage(file, 'lakhalaj_marble/products'))
      );

      if (results.length === 1) {
        return sendSuccess(res, results[0], 'Image uploaded successfully');
      }

      return sendSuccess(res, results, `${results.length} images uploaded successfully`);
    } catch (error: any) {
      next(error);
    }
  }
}

export default ProductController;
