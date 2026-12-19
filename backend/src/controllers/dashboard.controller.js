const dashboardService = require('../services/dashboard.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const getSummary = asyncHandler(async (_req, res) => {
  const summary = await dashboardService.getDashboardSummary();
  return sendSuccess(res, {
    message: 'Dashboard summary fetched',
    data: summary,
  });
});

module.exports = {
  getSummary,
};
