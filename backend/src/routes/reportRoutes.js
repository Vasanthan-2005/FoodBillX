const express = require('express');
const reportController = require('../controllers/reportController');

const router = express.Router();

// Analytics & Summary
router.get('/dashboard', reportController.getDashboard);
router.get('/analytics', reportController.getAnalytics);

// Orders & POS Billing
router.get('/orders', reportController.getOrders);
router.post('/orders', reportController.createOrder);
router.patch('/orders/:id', reportController.updateOrder);
router.delete('/orders/:id', reportController.deleteOrder);

// Expenses, Expense Categories & Monthly Budgets
router.get('/expenses', reportController.getExpenses);
router.post('/expenses', reportController.createExpense);
router.put('/expenses/:id', reportController.updateExpense);
router.delete('/expenses/:id', reportController.deleteExpense);
router.post('/expense-categories', reportController.createExpenseCategory);
router.delete('/expense-categories/:id', reportController.deleteExpenseCategory);
router.put('/budgets', reportController.upsertMonthlyBudget);

// Menu & Food Categories
router.get('/menu', reportController.getMenu);
router.post('/categories', reportController.createCategory);
router.put('/categories/:id', reportController.updateCategory);
router.delete('/categories/:id', reportController.deleteCategory);
router.post('/menu', reportController.createMenuItem);
router.put('/menu/:id', reportController.updateMenuItem);
router.patch('/menu/:id/availability', reportController.toggleMenuItemAvailability);
router.delete('/menu/:id', reportController.deleteMenuItem);

// Customers & Loyalty CRM
router.get('/customers', reportController.getCustomers);
router.post('/customers', reportController.createCustomer);
router.put('/customers/:id', reportController.updateCustomer);
router.delete('/customers/:id', reportController.deleteCustomer);

module.exports = router;
