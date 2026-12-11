const mongoose = require('mongoose');

const monthlyBudgetSchema = new mongoose.Schema(
  {
    month: {
      type: String,
      required: [true, 'Month key (YYYY-MM) is required'],
      unique: true,
      trim: true,
    },
    budgetAmount: {
      type: Number,
      required: true,
      default: 0.0,
      min: 0,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const MonthlyBudget = mongoose.model('MonthlyBudget', monthlyBudgetSchema);
module.exports = MonthlyBudget;
