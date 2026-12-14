import { apiClient } from './api';

export const reportsService = {
  // Analytics & Telemetry
  getAnalytics: async (params = {}) => {
    const response = await apiClient.get('/reports/analytics', { params });
    return response.data?.analytics || response.analytics;
  },

  getDashboardSummary: async () => {
    const response = await apiClient.get('/reports/dashboard');
    return response.data?.summary || response.summary;
  },

  // Orders & POS Billing
  getOrders: async (params = {}) => {
    const response = await apiClient.get('/reports/orders', { params });
    return response.data || response;
  },

  createOrder: async (payload) => {
    const response = await apiClient.post('/reports/orders', payload);
    return response.data?.order || response.order;
  },

  updateOrder: async (orderId, payload) => {
    const response = await apiClient.patch(`/reports/orders/${orderId}`, payload);
    return response.data?.order || response.order;
  },

  deleteOrder: async (orderId) => {
    const response = await apiClient.delete(`/reports/orders/${orderId}`);
    return response.data || response;
  },

  // Expenses & Budgets
  getExpenses: async (params = {}) => {
    const response = await apiClient.get('/reports/expenses', { params });
    return response.data || response;
  },

  createExpense: async (payload) => {
    const response = await apiClient.post('/reports/expenses', payload);
    return response.data?.expense || response.expense;
  },

  updateExpense: async (id, payload) => {
    const response = await apiClient.put(`/reports/expenses/${id}`, payload);
    return response.data?.expense || response.expense;
  },

  deleteExpense: async (expenseId) => {
    const response = await apiClient.delete(`/reports/expenses/${expenseId}`);
    return response.data || response;
  },

  createExpenseCategory: async (payload) => {
    const response = await apiClient.post('/reports/expense-categories', payload);
    return response.data?.category || response.category;
  },

  deleteExpenseCategory: async (id) => {
    const response = await apiClient.delete(`/reports/expense-categories/${id}`);
    return response.data || response;
  },

  upsertBudget: async (payload) => {
    const response = await apiClient.put('/reports/budgets', payload);
    return response.data?.budget || response.budget;
  },

  // Menu & Food Categories
  getMenu: async () => {
    const response = await apiClient.get('/reports/menu');
    return response.data || response;
  },

  createCategory: async (payload) => {
    const response = await apiClient.post('/reports/categories', payload);
    return response.data?.category || response.category;
  },

  updateCategory: async (id, payload) => {
    const response = await apiClient.put(`/reports/categories/${id}`, payload);
    return response.data?.category || response.category;
  },

  deleteCategory: async (id) => {
    const response = await apiClient.delete(`/reports/categories/${id}`);
    return response.data || response;
  },

  createMenuItem: async (payload) => {
    const response = await apiClient.post('/reports/menu', payload);
    return response.data?.item || response.item;
  },

  updateMenuItem: async (id, payload) => {
    const response = await apiClient.put(`/reports/menu/${id}`, payload);
    return response.data?.item || response.item;
  },

  toggleMenuItemAvailability: async (id) => {
    const response = await apiClient.patch(`/reports/menu/${id}/availability`);
    return response.data?.item || response.item;
  },

  deleteMenuItem: async (id) => {
    const response = await apiClient.delete(`/reports/menu/${id}`);
    return response.data || response;
  },

  // Customers CRM
  getCustomers: async (params = {}) => {
    const response = await apiClient.get('/reports/customers', { params });
    return response.data || response;
  },

  createCustomer: async (payload) => {
    const response = await apiClient.post('/reports/customers', payload);
    return response.data?.customer || response.customer;
  },

  updateCustomer: async (id, payload) => {
    const response = await apiClient.put(`/reports/customers/${id}`, payload);
    return response.data?.customer || response.customer;
  },

  deleteCustomer: async (id) => {
    const response = await apiClient.delete(`/reports/customers/${id}`);
    return response.data || response;
  },

  // Settings & Auth
  getSettings: async () => {
    const response = await apiClient.get('/settings');
    return response.data?.settings || response.settings;
  },

  updateSettings: async (payload) => {
    const response = await apiClient.put('/settings', payload);
    return response.data?.settings || response.settings;
  },

  masterLogin: async ({ masterId, masterPassword }) => {
    const response = await apiClient.post('/auth/master-login', { masterId, masterPassword });
    return response.data || response;
  },

  verifyOwner: async (phone) => {
    const response = await apiClient.post('/auth/verify-owner', { phone });
    return response.data || response;
  },

  // Sync & Cloud Export
  getSyncStatus: async () => {
    const response = await apiClient.get('/sync/status');
    return response.data || response;
  },

  fetchCloudExport: async () => {
    const response = await apiClient.get('/sync/export');
    return response.data || response;
  },

  exportMongoDBBackup: async () => {
    const exportData = await reportsService.fetchCloudExport();
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    const timeStr = new Date().toTimeString().split(' ')[0].replace(/:/g, '-');
    downloadAnchor.href = url;
    downloadAnchor.download = `HoneymoonBriyani_Backup_${dateStr}_${timeStr}.json`;
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(url);
    return exportData;
  },
};
