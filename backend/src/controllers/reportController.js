const reportService = require('../services/reportService');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/appError');

function emitUpdate(req, source, extra = {}) {
  if (req.io) {
    req.io.emit('data_updated', {
      source,
      ...extra,
      timestamp: new Date().toISOString(),
    });
  }
}

class ReportController {
  async getDashboard(req, res, next) {
    try {
      const summary = await reportService.getDashboardSummary();
      return sendSuccess(res, 200, 'Dashboard summary retrieved', { summary });
    } catch (error) {
      next(error);
    }
  }

  async getAnalytics(req, res, next) {
    try {
      const analytics = await reportService.getFilteredAnalytics(req.query);
      return sendSuccess(res, 200, 'Analytics reports retrieved', { analytics });
    } catch (error) {
      next(error);
    }
  }

  async getOrders(req, res, next) {
    try {
      const ordersData = await reportService.getOrdersList(req.query);
      return sendSuccess(res, 200, 'Orders retrieved successfully', ordersData);
    } catch (error) {
      next(error);
    }
  }

  async createOrder(req, res, next) {
    try {
      const order = await reportService.createOrder(req.body);
      emitUpdate(req, 'web_pos_order', { orderId: order._id });
      return sendSuccess(res, 201, 'Order created successfully', { order });
    } catch (error) {
      next(new AppError(error.message || 'Unable to create order', 400));
    }
  }

  async updateOrder(req, res, next) {
    try {
      const { id } = req.params;
      const order = await reportService.updateOrderById(id, req.body);
      if (!order) throw new AppError('Order not found', 404);
      emitUpdate(req, 'order_updated', { orderId: id });
      return sendSuccess(res, 200, 'Order updated successfully', { order });
    } catch (error) {
      next(error);
    }
  }

  async deleteOrder(req, res, next) {
    try {
      const { id } = req.params;
      const result = await reportService.deleteOrderById(id);
      if (!result) throw new AppError('Order not found', 404);
      emitUpdate(req, 'order_deleted', { orderId: id });
      return sendSuccess(res, 200, 'Order deleted and customer totals recalculated', result);
    } catch (error) {
      next(error);
    }
  }

  async getExpenses(req, res, next) {
    try {
      const expensesData = await reportService.getExpensesList(req.query);
      return sendSuccess(res, 200, 'Expenses retrieved successfully', expensesData);
    } catch (error) {
      next(error);
    }
  }

  async createExpense(req, res, next) {
    try {
      const expense = await reportService.createExpense(req.body);
      emitUpdate(req, 'expense_created', { expenseId: expense._id });
      return sendSuccess(res, 201, 'Expense logged successfully', { expense });
    } catch (error) {
      next(new AppError(error.message || 'Unable to log expense', 400));
    }
  }

  async updateExpense(req, res, next) {
    try {
      const { id } = req.params;
      const expense = await reportService.updateExpenseById(id, req.body);
      if (!expense) throw new AppError('Expense not found', 404);
      emitUpdate(req, 'expense_updated', { expenseId: id });
      return sendSuccess(res, 200, 'Expense updated successfully', { expense });
    } catch (error) {
      next(error);
    }
  }

  async deleteExpense(req, res, next) {
    try {
      const { id } = req.params;
      const result = await reportService.deleteExpenseById(id);
      if (!result) throw new AppError('Expense not found', 404);
      emitUpdate(req, 'expense_deleted', { expenseId: id });
      return sendSuccess(res, 200, 'Expense deleted successfully', result);
    } catch (error) {
      next(error);
    }
  }

  async createExpenseCategory(req, res, next) {
    try {
      const category = await reportService.createExpenseCategory(req.body);
      emitUpdate(req, 'expense_category_created', { categoryId: category._id });
      return sendSuccess(res, 201, 'Expense category saved', { category });
    } catch (error) {
      next(new AppError(error.message || 'Unable to create expense category', 400));
    }
  }

  async deleteExpenseCategory(req, res, next) {
    try {
      const result = await reportService.deleteExpenseCategoryById(req.params.id);
      if (!result) throw new AppError('Expense category not found', 404);
      emitUpdate(req, 'expense_category_deleted', { categoryId: req.params.id });
      return sendSuccess(res, 200, 'Expense category deleted', result);
    } catch (error) {
      next(error);
    }
  }

  async upsertMonthlyBudget(req, res, next) {
    try {
      const budget = await reportService.upsertMonthlyBudget(req.body);
      emitUpdate(req, 'budget_updated', { month: budget.month });
      return sendSuccess(res, 200, 'Monthly budget updated', { budget });
    } catch (error) {
      next(error);
    }
  }

  async getMenu(req, res, next) {
    try {
      const menuData = await reportService.getMenuOverview();
      return sendSuccess(res, 200, 'Menu catalog retrieved successfully', menuData);
    } catch (error) {
      next(error);
    }
  }

  async createCategory(req, res, next) {
    try {
      const category = await reportService.createCategory(req.body);
      emitUpdate(req, 'category_created', { categoryId: category._id });
      return sendSuccess(res, 201, 'Food category created', { category });
    } catch (error) {
      next(new AppError(error.message || 'Unable to create category', 400));
    }
  }

  async updateCategory(req, res, next) {
    try {
      const category = await reportService.updateCategory(req.params.id, req.body);
      if (!category) throw new AppError('Category not found', 404);
      emitUpdate(req, 'category_updated', { categoryId: req.params.id });
      return sendSuccess(res, 200, 'Food category updated', { category });
    } catch (error) {
      next(error);
    }
  }

  async deleteCategory(req, res, next) {
    try {
      const result = await reportService.deleteCategoryById(req.params.id);
      if (!result) throw new AppError('Category not found', 404);
      emitUpdate(req, 'category_deleted', { categoryId: req.params.id });
      return sendSuccess(res, 200, 'Food category deleted', result);
    } catch (error) {
      next(error);
    }
  }

  async createMenuItem(req, res, next) {
    try {
      const item = await reportService.createMenuItem(req.body);
      emitUpdate(req, 'menu_item_created', { itemId: item._id });
      return sendSuccess(res, 201, 'Menu item created', { item });
    } catch (error) {
      next(new AppError(error.message || 'Unable to create menu item', 400));
    }
  }

  async updateMenuItem(req, res, next) {
    try {
      const item = await reportService.updateMenuItem(req.params.id, req.body);
      if (!item) throw new AppError('Menu item not found', 404);
      emitUpdate(req, 'menu_item_updated', { itemId: req.params.id });
      return sendSuccess(res, 200, 'Menu item updated', { item });
    } catch (error) {
      next(error);
    }
  }

  async toggleMenuItemAvailability(req, res, next) {
    try {
      const item = await reportService.toggleMenuItemAvailability(req.params.id);
      if (!item) throw new AppError('Menu item not found', 404);
      emitUpdate(req, 'menu_item_toggled', { itemId: req.params.id });
      return sendSuccess(res, 200, 'Menu availability updated', { item });
    } catch (error) {
      next(error);
    }
  }

  async deleteMenuItem(req, res, next) {
    try {
      const result = await reportService.deleteMenuItemById(req.params.id);
      if (!result) throw new AppError('Menu item not found', 404);
      emitUpdate(req, 'menu_item_deleted', { itemId: req.params.id });
      return sendSuccess(res, 200, 'Menu item deleted', result);
    } catch (error) {
      next(error);
    }
  }

  async getCustomers(req, res, next) {
    try {
      const customersData = await reportService.getCustomersList(req.query);
      return sendSuccess(res, 200, 'Customers retrieved successfully', customersData);
    } catch (error) {
      next(error);
    }
  }

  async createCustomer(req, res, next) {
    try {
      const customer = await reportService.createCustomer(req.body);
      emitUpdate(req, 'customer_created', { customerId: customer._id });
      return sendSuccess(res, 201, 'Customer saved', { customer });
    } catch (error) {
      next(new AppError(error.message || 'Unable to create customer', 400));
    }
  }

  async updateCustomer(req, res, next) {
    try {
      const customer = await reportService.updateCustomerById(req.params.id, req.body);
      if (!customer) throw new AppError('Customer not found', 404);
      emitUpdate(req, 'customer_updated', { customerId: req.params.id });
      return sendSuccess(res, 200, 'Customer updated', { customer });
    } catch (error) {
      next(error);
    }
  }

  async deleteCustomer(req, res, next) {
    try {
      const result = await reportService.deleteCustomerById(req.params.id);
      if (!result) throw new AppError('Customer not found', 404);
      emitUpdate(req, 'customer_deleted', { customerId: req.params.id });
      return sendSuccess(res, 200, 'Customer deleted', result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ReportController();
