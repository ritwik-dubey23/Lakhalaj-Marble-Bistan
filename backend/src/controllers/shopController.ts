import { Request, Response, NextFunction } from 'express';
import DataService from '../services/dataService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export class ShopController {
  static async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const settings = await DataService.getShopSettings();
      return sendSuccess(res, settings, 'Shop settings retrieved successfully');
    } catch (error: any) {
      next(error);
    }
  }

  static async updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await DataService.updateShopSettings(req.body);
      return sendSuccess(res, updated, 'Shop settings updated successfully');
    } catch (error: any) {
      next(error);
    }
  }
}

export default ShopController;
