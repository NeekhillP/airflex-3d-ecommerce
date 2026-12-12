import {Router } from 'express';
import * as adminCatalogController from '../controllers/admin-catalog.controller.js';


const router = Router();


/**
 * @route GET /api/admin/products
 * @desc List all products
 * @access Private
 */
router.get('/products', adminCatalogController.getAllProductsController);

/**
 * @route GET /api/admin/products/:productId
 * @desc Get a product by ID
 * @access Private
 */
router.get('/products/:productId', adminCatalogController.getProductByIdController);

/**
 * @route POST /api/admin/products
 * @desc Create a new product
 * @access Private
 */
router.post('/products', adminCatalogController.createProductController);

/**
 * @route PATCH /api/admin/products/:productId
 * @desc Update a product by ID
 * @access Private
 */
router.patch('/products/:productId',adminCatalogController.updateProductController);

/**
 * @route GET /api/admin/categories
 * @desc List all categories
 * @access Private
 */
router.get('/categories', adminCatalogController.getAllCategoriesController);

/**
 * @route POST /api/admin/categories
 * @desc Create a new category
 * @access Private
 */
router.post('/categories', adminCatalogController.createCategoryController);

/**
 * @route PATCH /api/admin/categories/:categoryId
 * @desc Update a category by ID
 * @access Private
 */
router.patch('/categories/:categoryId', adminCatalogController.updateCategoryController);

/**
 * @route POST /api/admin/products/:productID/variants
 * @desc Create a new variant for a product
 * @access Private
 */
router.post('/products/:productId/variants', adminCatalogController.createVariantController);

/**
 * @route PATCH /api/admin/products/:productId/variants/:variantId
 * @desc Update a variant for a product
 * @access Private
 */
router.patch('/products/:productId/variants/:variantId', adminCatalogController.updateVariantController);



export default router;