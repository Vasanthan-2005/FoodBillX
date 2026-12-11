const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema(
  {
    category: {
      type: mongoose.Schema.Types.Mixed,
      ref: 'Category',
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Menu item name is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0.0,
      min: 0,
    },
    gstPercentage: {
      type: Number,
      default: 0.0,
      min: 0,
      max: 100,
    },
    image: {
      type: String,
      default: '',
    },
    isVeg: {
      type: Boolean,
      default: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

menuItemSchema.index({ category: 1, sortOrder: 1, name: 1 });

const MenuItem = mongoose.model('MenuItem', menuItemSchema);
module.exports = MenuItem;
