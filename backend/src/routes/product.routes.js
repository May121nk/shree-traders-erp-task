const express = require('express');
const productController = require('../controllers/product.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants/erp');
const {
  createProductSchema,
  updateProductSchema,
} = require('../validators/product.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', productController.listProducts);
router.get('/:id', productController.getProduct);
router.post(
  '/',
  authorize(ROLES.ADMIN),
  validate(createProductSchema),
  productController.createProduct
);
router.put(
  '/:id',
  authorize(ROLES.ADMIN),
  validate(updateProductSchema),
  productController.updateProduct
);
router.delete('/:id', authorize(ROLES.ADMIN), productController.deleteProduct);

module.exports = router;
