const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  sellerId: {
    type: mongoose.Schema.ObjectId,
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    required: true,
    unique: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  brand: {
    type: String,
    required: true,
    trim: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  stock: {
    type: [{
      color: String,
      colorName: String,
      sizes: [{
        size: String,
        quantity: {
          type: Number,
          min: 0,
          default: 0
        }
      }]
    }],
    required: true,
    validate: {
      validator: function(stock) {
        return Array.isArray(stock) && stock.length > 0;
      },
      message: 'At least one stock variant is required'
    }
  },
  isActive: { type: Boolean, default: true },
  discount: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  shopName: {
    type: String,
    required: true,
    trim: true
  },
  images: {
    type: [String],
    required: true,
    validate: [arrayLimit, '{PATH} must have at least 1 image']
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  }
}, { 
  timestamps: true
});

// Validate at least 1 image
function arrayLimit(val) {
  return val.length >= 1;
}

// Text index for search
productSchema.index({
  name: 'text',
  category: 'text',
  brand: 'text',
  description: 'text'
}, {
  weights: {
    name: 5,
    category: 4,
    brand: 3,
    description: 2
  }
});

module.exports = mongoose.model('Product', productSchema);