import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    slug: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        unique: true
    },
    description: { type: String, required: true, trim: true },
    images: [{ type: String, trim: true, required: true }],
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: true,
        index: true
    },
    status: { type: String, enum: ['draft', 'published'], required: true, default: 'draft' },
    model3dRef: { type: String, trim: true }
}, { timestamps: true });

export default mongoose.model('Product', productSchema);
