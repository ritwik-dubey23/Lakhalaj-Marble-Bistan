import { Request, Response, NextFunction } from 'express';
import DataService from '../services/dataService.js';
import ImageService from '../services/imageService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export class EnquiryController {
  static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.query;
      const enquiries = await DataService.getEnquiries({ status: status as string });
      return sendSuccess(res, enquiries, 'Enquiries retrieved successfully');
    } catch (error: any) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const enquiry = await DataService.getEnquiryById(id);
      if (!enquiry) {
        return sendError(res, 'Enquiry not found', 404);
      }
      return sendSuccess(res, enquiry, 'Enquiry retrieved successfully');
    } catch (error: any) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      let { customerName, customerPhone, message, imageUrl, cloudinaryPublicId, categoryInterest } = req.body;

      // Handle direct file upload via multipart/form-data
      if (req.file) {
        const uploadResult = await ImageService.uploadImage(req.file, 'lakhalaj_marble/enquiries');
        imageUrl = uploadResult.url;
        cloudinaryPublicId = uploadResult.publicId;
      }

      if (!imageUrl || !imageUrl.trim()) {
        return sendError(res, 'Please provide or select an image for your enquiry', 400);
      }

      const created = await DataService.createEnquiry({
        customerName: customerName ? customerName.trim() : 'Guest Customer',
        customerPhone: customerPhone ? customerPhone.trim() : '',
        message: message ? message.trim() : '',
        imageUrl: imageUrl.trim(),
        cloudinaryPublicId: cloudinaryPublicId || '',
        categoryInterest: categoryInterest || 'General',
        status: 'Pending',
        isRead: false,
      });

      // Broadcast real-time Socket.IO event to all connected owner dashboards
      const io = req.app.get('io');
      if (io) {
        io.emit('new_enquiry', created);
        io.to('owners').emit('new_enquiry', created);
      }

      return sendSuccess(res, created, 'Enquiry submitted successfully! Lakhalaj Marble owner has been notified.', 201);
    } catch (error: any) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const existing = await DataService.getEnquiryById(id);
      if (!existing) {
        return sendError(res, 'Enquiry not found', 404);
      }

      const { status, ownerReply, isRead } = req.body;
      const updatePayload: any = {};
      if (status !== undefined) updatePayload.status = status;
      if (ownerReply !== undefined) updatePayload.ownerReply = ownerReply;
      if (isRead !== undefined) updatePayload.isRead = isRead === 'true' || isRead === true;

      const updated = await DataService.updateEnquiry(id, updatePayload);

      // Broadcast real-time Socket.IO update so customer and other owners get the new status
      const io = req.app.get('io');
      if (io) {
        io.emit('enquiry_updated', updated);
        io.to(`enquiry_${id}`).emit('enquiry_updated', updated);
      }

      return sendSuccess(res, updated, 'Enquiry status updated successfully');
    } catch (error: any) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const existing = await DataService.getEnquiryById(id);
      if (!existing) {
        return sendError(res, 'Enquiry not found', 404);
      }

      const deleted = await DataService.deleteEnquiry(id);

      // Safe image deletion if stored locally or on Cloudinary
      if (existing.cloudinaryPublicId || existing.imageUrl) {
        await ImageService.deleteImage(existing.cloudinaryPublicId, existing.imageUrl);
      }

      const io = req.app.get('io');
      if (io) {
        io.emit('enquiry_deleted', { id });
      }

      return sendSuccess(res, deleted, 'Enquiry deleted successfully');
    } catch (error: any) {
      next(error);
    }
  }
}

export default EnquiryController;
