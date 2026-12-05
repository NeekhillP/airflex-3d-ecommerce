import mongoose from 'mongoose';

const nonNegativeInteger = {
    type: Number,
    cast: false,
    required: true,
    min: 0,
    validate: {
        validator: Number.isSafeInteger,
        message: '{PATH} must be a safe integer.'
    }
};

const variantSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true,
        index: true
    },
    sku: { type: String, required: true, trim: true, uppercase: true, unique: true },
    options: {
        type: Map,
        of: { type: String, trim: true, required: true },
        required: true,
        default: () => ({})
    },
    priceMinor: nonNegativeInteger,
    currency: { type: String, required: true, trim: true, uppercase: true, match: /^[A-Z]{3}$/ },
    stock: { ...nonNegativeInteger, default: 0 }
}, { timestamps: true });

export default mongoose.model('Variant', variantSchema);
