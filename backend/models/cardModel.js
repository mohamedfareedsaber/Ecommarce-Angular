const mongoose = require('mongoose');
const Schema = mongoose.Schema; 


const cartProductItemSchema = new Schema({
    productId: {
        type: Schema.Types.ObjectId,
        ref: 'Product', 
        required: true,
    },
    quantity: {
        type: Number,
        default: 1,
        min: 1 
    },
    color: {
        type: String,
        required: true 
    },
    size: {
        type: String,
        required: true 
    },

    name: { type: String, required: true },
    price: { type: Number, required: true },
    image: { type: String }, 
    brand: { type: String },
    discount: { type: Number, default: 0 },
  
    shopName: { type: String },
    sellerId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, { _id: true }); 

const cartSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true, 
        unique: true 
    },
    items: [cartProductItemSchema] 
}, {
    timestamps: true, 
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

module.exports = mongoose.model('Cart', cartSchema);