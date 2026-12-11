const mongoose = require('mongoose');

const expenseCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Expense category name is required'],
      trim: true,
      unique: true,
    },
    icon: {
      type: String,
      default: 'receipt_long',
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const ExpenseCategory = mongoose.model('ExpenseCategory', expenseCategorySchema);
module.exports = ExpenseCategory;
