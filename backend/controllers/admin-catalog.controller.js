import mongoose from 'mongoose';
import categoryModel from '../models/category.model.js';
import productModel from '../models/product.model.js';
import variantModel from '../models/variant.model.js';

const categoryFields = ['name', 'slug'];
const productFields = ['name', 'slug', 'description', 'images', 'category', 'model3dRef'];
const variantFields = ['sku', 'options', 'priceMinor', 'currency', 'stock'];

// Apply schema validation to every partial update and return the updated document.
const updateOptions = { returnDocument: 'after', runValidators: true };

class CatalogInputError extends Error {}

function readFields(body, allowedFields) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new CatalogInputError('Send a request body with catalog fields.');
    }

    const fields = Object.keys(body);
    if (!fields.length || fields.some(field => !allowedFields.includes(field))) {
        throw new CatalogInputError(`Provide one or more of these fields: ${allowedFields.join(', ')}.`);
    }

    return body;
}

function readVariantFields(body) {
    const fields = readFields(body, variantFields);
    if (Object.hasOwn(fields, 'options')) {
        const { options } = fields;
        // Mongoose update validation can miss invalid values inside a replacement options map.
        if (!options || typeof options !== 'object' || Array.isArray(options) ||
            Object.values(options).some(value => typeof value !== 'string' || !value.trim())) {
            throw new CatalogInputError('Options must be an object with non-empty text values.');
        }
    }

    return fields;
}

async function checkCategory(categoryId) {
    // An ObjectId can be valid even when it points to a category that does not exist.
    if (!mongoose.isObjectIdOrHexString(categoryId) || !await categoryModel.exists({ _id: categoryId })) {
        throw new CatalogInputError('Choose an existing category.');
    }
}

// Send an HTTP response for each database or input error.
function sendCatalogError(res, error) {
    if (error instanceof CatalogInputError || error.name === 'ValidationError') {
        return res.status(400).json({ success: false, message: error.message });
    }
    if (error.name === 'CastError') {
        return res.status(400).json({ success: false, message: `Invalid ${error.path}.` });
    }
    if (error.code === 11000) {
        const [field] = Object.keys(error.keyPattern ?? {});
        return res.status(409).json({
            success: false,
            message: field ? `A record with that ${field} already exists.` : 'That record already exists.'
        });
    }

    console.error(error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
}

export async function createProductController(req, res) {
    try {
        // Accept Product fields, including slug, and use the schema's draft default.
        const fields = readFields(req.body, productFields);
        await checkCategory(fields.category);
        const product = await productModel.create(fields);
        return res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: product
        });
    } catch (error) {
        return sendCatalogError(res, error);
    }
}

export async function getAllProductsController(req, res) {
    try {
        // Product stores the category reference. Variants are fetched on the detail route.
        const products = await productModel.find().populate('category');
        return res.status(200).json({
            success: true,
            message: 'Products retrieved successfully',
            data: products
        });
    } catch (error) {
        return sendCatalogError(res, error);
    }
}

export async function getProductByIdController(req, res) {
    try {
        const product = await productModel.findById(req.params.productId).populate('category');
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        // Variant.product owns the relationship and is indexed for this lookup.
        const variants = await variantModel.find({ product: product._id });
        return res.status(200).json({
            success: true,
            message: 'Product retrieved successfully',
            data: { ...product.toJSON(), variants }
        });
    } catch (error) {
        return sendCatalogError(res, error);
    }
}

export async function createCategoryController(req, res) {
    try {
        const fields = readFields(req.body, categoryFields);
        const category = await categoryModel.create(fields);
        return res.status(201).json({
            success: true,
            message: 'Category created successfully',
            data: category
        });
    } catch (error) {
        return sendCatalogError(res, error);
    }
}

export async function updateProductController(req, res) {
    try {
        // PATCH also accepts publication status and leaves omitted fields intact.
        const fields = readFields(req.body, [...productFields, 'status']);
        if (Object.hasOwn(fields, 'category')) {
            await checkCategory(fields.category);
        }
        const product = await productModel.findByIdAndUpdate(req.params.productId, { $set: fields }, updateOptions);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        return res.status(200).json({
            success: true,
            message: 'Product updated successfully',
            data: product
        });
    } catch (error) {
        return sendCatalogError(res, error);
    }
}

export async function getAllCategoriesController(req, res) {
    try {
        const categories = await categoryModel.find();
        return res.status(200).json({
            success: true,
            message: 'Categories retrieved successfully',
            data: categories
        });
    } catch (error) {
        return sendCatalogError(res, error);
    }
}

export async function updateCategoryController(req, res) {
    try {
        const fields = readFields(req.body, categoryFields);
        const category = await categoryModel.findByIdAndUpdate(req.params.categoryId, { $set: fields }, updateOptions);
        if (!category) {
            return res.status(404).json({ success: false, message: 'Category not found' });
        }

        return res.status(200).json({
            success: true,
            message: 'Category updated successfully',
            data: category
        });
    } catch (error) {
        return sendCatalogError(res, error);
    }
}

export async function createVariantController(req, res) {
    try {
        // Validate the parent before inserting a variant that references it.
        const { productId } = req.params;
        if (!await productModel.exists({ _id: productId })) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        // Use integer minor units and let the schema accept zero stock and zero prices.
        const fields = readVariantFields(req.body);
        const variant = await variantModel.create({ ...fields, product: productId });
        return res.status(201).json({
            success: true,
            message: 'Variant created successfully',
            data: variant
        });
    } catch (error) {
        return sendCatalogError(res, error);
    }
}

export async function updateVariantController(req, res) {
    try {
        const { productId, variantId } = req.params;
        const fields = readVariantFields(req.body);
        // Match both IDs so this route can only edit variants of the specified product.
        const variant = await variantModel.findOneAndUpdate(
            { _id: variantId, product: productId },
            { $set: fields },
            updateOptions
        );
        if (!variant) {
            return res.status(404).json({ success: false, message: 'Variant not found' });
        }

        return res.status(200).json({
            success: true,
            message: 'Variant updated successfully',
            data: variant
        });
    } catch (error) {
        return sendCatalogError(res, error);
    }
}
