import { StatusCodes } from 'http-status-codes';

export const errorHandler = (err, req, res, next) => {
  let customError = {
    statusCode: err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR,
    msg: err.message || 'Something went wrong try again later',
  };

  if (err?.code === 'ER_DUP_ENTRY') {
    const duplicateKey = err.sqlMessage?.match(
      /for key ['`]?([^'`]+)['`]?/i,
    )?.[1];
    console.error('Database unique constraint conflict', {
      method: req.method,
      path: req.originalUrl,
      key: duplicateKey || 'unknown',
    });
    customError.statusCode = StatusCodes.CONFLICT;
    customError.msg =
      'This request conflicts with an existing record. Please try again.';
  }

  return res.status(customError.statusCode).json({ msg: customError.msg });
};
