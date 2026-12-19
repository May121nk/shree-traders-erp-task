const AppError = require('../utils/AppError');

function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      const firstMessage = errors[0]?.message || 'Validation failed';
      return next(new AppError(firstMessage, 400, errors));
    }
    req[source] = result.data;
    next();
  };
}

module.exports = validate;
