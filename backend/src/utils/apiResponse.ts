import { Response } from 'express';

export interface ApiResponseData<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const sendSuccess = <T>(
  res: Response,
  data?: T,
  message: string = 'Success',
  statusCode: number = 200,
  pagination?: ApiResponseData['pagination']
): Response => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    ...(pagination ? { pagination } : {})
  });
};

export const sendError = (
  res: Response,
  error: string = 'Internal Server Error',
  statusCode: number = 500,
  message?: string
): Response => {
  return res.status(statusCode).json({
    success: false,
    message: message || error,
    error
  });
};
