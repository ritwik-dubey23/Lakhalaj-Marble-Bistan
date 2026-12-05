import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/apiResponse.js';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error('Unhandled Application Error:', err);

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e: any) => e.message);
    return sendError(res, messages.join(', '), 400, 'Validation Failed');
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return sendError(res, `A record with this ${field} already exists.`, 409, 'Duplicate Entry');
  }

  // Multer errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 'File size exceeds maximum 10MB limit.', 400, 'File Too Large');
    }
    return sendError(res, err.message, 400, 'File Upload Error');
  }

  // Standard or custom errors
  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  return sendError(res, err.message || 'An unexpected error occurred.', statusCode);
};

export default errorHandler;
