import { Request, Response, NextFunction } from 'express';
import DataService from '../services/dataService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export class DashboardController {
  static async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await DataService.getDashboardStats();
      return sendSuccess(res, stats, 'Dashboard statistics calculated dynamically');
    } catch (error: any) {
      next(error);
    }
  }

  static async getRecentUploads(req: Request, res: Response, next: NextFunction) {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 8;
      const recent = await DataService.getRecentUploads(limit);
      return sendSuccess(res, recent, 'Recent uploads retrieved successfully');
    } catch (error: any) {
      next(error);
    }
  }
}

export default DashboardController;
