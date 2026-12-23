import { env } from '../config/environment.js'

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal server error'

  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400
    message = 'Uploaded file is too large (max 5 MB)'
  } else if (err.code === 'LIMIT_FILE_COUNT') {
    statusCode = 400
    message = 'Too many files uploaded at once (max 6)'
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400
    message = 'Invalid JSON payload'
  } else if (err.name === 'ValidationError') {
    statusCode = 400
    message = Object.values(err.errors || {})
      .map((item) => item.message)
      .join(', ') || 'Validation error'
  } else if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid ${err.path}: ${err.value}`
  } else if (err.code === 11000) {
    statusCode = 409
    const field = Object.keys(err.keyPattern || {})[0] || 'field'
    message = `Duplicate value for ${field}`
  }

  if (statusCode >= 500) {
    console.error(`[error] ${err.stack || err.message}`)
  }

  const payload = {
    status: 'error',
    message: statusCode >= 500 && env.isProduction ? 'Internal server error' : message,
  }

  if (err.details) {
    payload.details = err.details
  }

  if (!env.isProduction && statusCode >= 500 && err.stack) {
    payload.stack = err.stack
  }

  res.status(statusCode).json(payload)
}
