const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const BusinessSettings = require('../models/BusinessSettings');
const Order = require('../models/Order');
const Expense = require('../models/Expense');
const ExpenseCategory = require('../models/ExpenseCategory');
const Category = require('../models/Category');
const MenuItem = require('../models/MenuItem');
const MonthlyBudget = require('../models/MonthlyBudget');
const SyncReceipt = require('../models/SyncReceipt');
const SyncTombstone = require('../models/SyncTombstone');
const recordSyncDeletion = require('../utils/recordSyncDeletion');

const ENTITY_MODELS = {
  order: Order,
  customer: Customer,
  settings: BusinessSettings,
  expense: Expense,
  expenseCategory: ExpenseCategory,
  category: Category,
  menuItem: MenuItem,
  monthlyBudget: MonthlyBudget,
};

class SyncService {
  /**
   * Parse client timestamps reliably:
   * - Explicit UTC/offset strings ('...Z', '...+05:30') are parsed directly.
   * - Timezone-naive ISO timestamps from older clients ('2026-12-11T16:38:07')
   *   are interpreted in IST (+05:30) rather than UTC server local time so bill
   *   timings never drift by 5h30m on cloud hosts.
   */
  _parseClientDate(raw) {
    if (!raw) return undefined;
    if (raw instanceof Date) {
      return Number.isNaN(raw.getTime()) ? undefined : raw;
    }
    const s = raw.toString().trim();
    if (!s) return undefined;

    let normalized = s;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      normalized = `${s}T00:00:00+05:30`;
    } else if (!/([zZ]|[+-]\d{2}:?\d{2})$/.test(s) && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s)) {
      normalized = `${s.replace(' ', 'T')}+05:30`;
    }

    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
  }

  _normalizeTimestampFields(payload) {
    if (!payload || typeof payload !== 'object') return payload;

    if (payload.createdAt !== undefined) {
      const d = this._parseClientDate(payload.createdAt);
      if (d) payload.createdAt = d;
      else delete payload.createdAt;
    }
    if (payload.updatedAt !== undefined) {
      const d = this._parseClientDate(payload.updatedAt);
      if (d) payload.updatedAt = d;
      else delete payload.updatedAt;
    }
    if (payload.date !== undefined) {
      const d = this._parseClientDate(payload.date);
      if (d) payload.date = d;
      else delete payload.date;
    }
    if (payload.birthday !== undefined) {
      const d = this._parseClientDate(payload.birthday);
      if (d) payload.birthday = d;
      else delete payload.birthday;
    }

    return payload;
  }

  /**
   * Pull all records updated after `sinceDate` across every synchronized collection.
   */
  async pullChanges(sinceDate) {
    const syncStartedAt = new Date();
    const filter = sinceDate
      ? { updatedAt: { $gt: new Date(sinceDate), $lte: syncStartedAt } }
      : { updatedAt: { $lte: syncStartedAt } };

    const entityTypes = Object.keys(ENTITY_MODELS);
    const tombstoneFilter = sinceDate
      ? {
          deletedAt: { $gt: new Date(sinceDate), $lte: syncStartedAt },
          entityType: { $in: entityTypes },
        }
      : {
          deletedAt: { $lte: syncStartedAt },
          entityType: { $in: entityTypes },
        };

    const [
      customers,
      orders,
      expenses,
      expenseCategories,
      categories,
      menuItems,
      monthlyBudgets,
      settings,
      tombstones,
    ] = await Promise.all([
      Customer.find(filter),
      Order.find(filter),
      Expense.find(filter),
      ExpenseCategory.find(filter),
      Category.find(filter),
      MenuItem.find(filter),
      MonthlyBudget.find(filter),
      BusinessSettings.findOne(),
      SyncTombstone.find(tombstoneFilter),
    ]);

    return {
      customers,
      orders,
      expenses,
      expenseCategories,
      categories,
      menuItems,
      monthlyBudgets,
      settings,
      tombstones,
      timestamp: syncStartedAt.toISOString(),
    };
  }

  /**
   * Normalize order payment/status/items so legacy or imported rows satisfy Order schema.
   */
  _sanitizeOrderPayload(payload) {
    if (!payload || typeof payload !== 'object') return payload;

    const rawPay = (payload.paymentMethod || 'cash').toString().toLowerCase().trim();
    if (['cash', 'upi', 'card', 'wallet'].includes(rawPay)) {
      payload.paymentMethod = rawPay;
    } else if (/upi|gpay|phonepe|paytm|qr|online|bank/.test(rawPay)) {
      payload.paymentMethod = 'upi';
    } else if (/card|credit|debit/.test(rawPay)) {
      payload.paymentMethod = 'card';
    } else if (/wallet/.test(rawPay)) {
      payload.paymentMethod = 'wallet';
    } else {
      payload.paymentMethod = 'cash';
    }

    const rawStatus = (payload.orderStatus || 'completed').toString().toLowerCase().trim();
    payload.orderStatus = ['completed', 'edited', 'refunded'].includes(rawStatus)
      ? rawStatus
      : 'completed';

    const rawPayStatus = (payload.paymentStatus || 'paid').toString().toLowerCase().trim();
    payload.paymentStatus = ['paid', 'pending'].includes(rawPayStatus) ? rawPayStatus : 'paid';

    if (Array.isArray(payload.items)) {
      payload.items = payload.items.map((item) => {
        const price = Number(item?.price) || 0;
        const rawQty = Number(item?.quantity) || 1;
        const quantity = rawQty >= 1 ? Math.floor(rawQty) : 1;
        const subtotal = Number(item?.subtotal);
        return {
          ...item,
          name: (item?.name || 'Item').toString().trim() || 'Item',
          price,
          quantity,
          gstPercentage: Number(item?.gstPercentage) || 0,
          subtotal: Number.isFinite(subtotal) ? subtotal : price * quantity,
          notes: (item?.notes || '').toString(),
        };
      });
    }

    return payload;
  }

  _sanitizeExpensePayload(payload) {
    if (!payload || typeof payload !== 'object') return payload;
    payload.category = (payload.category || 'Miscellaneous').toString().trim() || 'Miscellaneous';
    payload.title = (payload.title || payload.category || 'Expense').toString().trim() || 'Expense';
    payload.amount = Math.max(0, Number(payload.amount) || 0);
    payload.notes = (payload.notes || '').toString();
    return payload;
  }

  /**
   * Process a batch of push operations sent by the mobile app across ALL entities:
   * Orders, Customers, Expenses, ExpenseCategories, Categories, MenuItems, MonthlyBudgets & Settings.
   */
  async pushBatch(operations = []) {
    const results = [];

    const opIds = operations.map((o) => o?.operationId).filter(Boolean);
    const localIdsFromOps = operations
      .filter((o) => o?.localId != null)
      .map((o) => o.localId.toString());
    const referencedCustomerIds = operations
      .filter((o) => o?.entityType === 'order' && o?.payload)
      .map((o) => o.payload.customer || o.payload.customerId)
      .filter((id) => id && !mongoose.Types.ObjectId.isValid(id))
      .map((id) => id.toString());
    const referencedCategoryIds = operations
      .filter((o) => o?.entityType === 'menuItem' && o?.payload)
      .map((o) => o.payload.category || o.payload.categoryId)
      .filter((id) => id && !mongoose.Types.ObjectId.isValid(id))
      .map((id) => id.toString());

    const allLocalIds = [...new Set([...localIdsFromOps, ...referencedCustomerIds, ...referencedCategoryIds])];

    const [opReceipts, localReceipts] = await Promise.all([
      opIds.length > 0 ? SyncReceipt.find({ operationId: { $in: opIds } }).lean() : [],
      allLocalIds.length > 0 ? SyncReceipt.find({ localId: { $in: allLocalIds } }).lean() : [],
    ]);

    const receiptByOpId = new Map(opReceipts.map((r) => [r.operationId, r]));
    const receiptByEntityLocal = new Map(
      localReceipts.map((r) => [`${r.entityType}:${r.localId}`, r])
    );

    for (const op of operations) {
      const { operationId, entityType, operationType, localId, serverId } = op;
      const payload = op?.payload && typeof op.payload === 'object' ? { ...op.payload } : op?.payload;
      const model = ENTITY_MODELS[entityType];

      if (!model) {
        results.push({
          operationId,
          entityType,
          operationType,
          localId,
          serverId: serverId || localId || 'skipped',
          status: 'success',
        });
        continue;
      }

      try {
        let receipt = operationId ? receiptByOpId.get(operationId) : null;
        if (!receipt && localId != null && operationType === 'create') {
          receipt = receiptByEntityLocal.get(`${entityType}:${localId.toString()}`);
        }
        if (receipt) {
          results.push({
            operationId,
            entityType,
            operationType,
            localId,
            serverId: receipt.serverId,
            status: 'success',
          });
          continue;
        }

        let resultServerId = serverId || null;

        if (payload) {
          this._normalizeTimestampFields(payload);
        }

        // Foreign key resolution & sanitization per entity
        if (entityType === 'order' && payload) {
          const rawCust = payload.customer || payload.customerId;
          if (rawCust) {
            if (mongoose.Types.ObjectId.isValid(rawCust)) {
              payload.customer = new mongoose.Types.ObjectId(rawCust);
            } else {
              const custReceipt = receiptByEntityLocal.get(`customer:${rawCust.toString()}`);
              payload.customer = (custReceipt && mongoose.Types.ObjectId.isValid(custReceipt.serverId))
                ? new mongoose.Types.ObjectId(custReceipt.serverId)
                : null;
            }
          } else {
            payload.customer = null;
          }
          delete payload.customerId;
          this._sanitizeOrderPayload(payload);
        } else if (entityType === 'menuItem' && payload) {
          const rawCat = payload.category || payload.categoryId;
          if (rawCat) {
            if (mongoose.Types.ObjectId.isValid(rawCat)) {
              payload.category = new mongoose.Types.ObjectId(rawCat);
            } else {
              const catReceipt = receiptByEntityLocal.get(`category:${rawCat.toString()}`);
              payload.category = (catReceipt && mongoose.Types.ObjectId.isValid(catReceipt.serverId))
                ? new mongoose.Types.ObjectId(catReceipt.serverId)
                : rawCat.toString();
            }
          } else {
            payload.category = null;
          }
          delete payload.categoryId;
        } else if (entityType === 'customer' && payload && payload.loyaltyCardNumber === '') {
          payload.loyaltyCardNumber = null;
        } else if (entityType === 'expense' && payload) {
          this._sanitizeExpensePayload(payload);
        }

        // Resolve serverId via prior receipt or natural key when update arrives without serverId
        let effectiveOpType = operationType;
        if (operationType === 'update' && !resultServerId && entityType !== 'settings') {
          const knownReceipt = localId != null
            ? receiptByEntityLocal.get(`${entityType}:${localId.toString()}`)
            : null;
          if (knownReceipt?.serverId && mongoose.Types.ObjectId.isValid(knownReceipt.serverId)) {
            resultServerId = knownReceipt.serverId;
          } else {
            let existingDoc = null;
            if (entityType === 'order' && payload?.orderNumber) {
              existingDoc = await model.findOne({ orderNumber: payload.orderNumber }).select('_id').lean();
            } else if (entityType === 'customer' && payload?.phone) {
              existingDoc = await model.findOne({ phone: payload.phone }).select('_id').lean();
            } else if (entityType === 'expenseCategory' && payload?.name) {
              existingDoc = await model.findOne({ name: payload.name }).select('_id').lean();
            } else if (entityType === 'monthlyBudget' && payload?.month) {
              existingDoc = await model.findOne({ month: payload.month }).select('_id').lean();
            }
            if (existingDoc) {
              resultServerId = existingDoc._id.toString();
            } else {
              effectiveOpType = 'create';
            }
          }
        }

        // Handle delete without serverId via receipt lookup if previously created online
        if (effectiveOpType === 'delete' && !resultServerId && localId != null) {
          const knownReceipt = receiptByEntityLocal.get(`${entityType}:${localId.toString()}`);
          if (knownReceipt?.serverId && mongoose.Types.ObjectId.isValid(knownReceipt.serverId)) {
            resultServerId = knownReceipt.serverId;
          }
        }

        if (effectiveOpType === 'create') {
          let doc = null;
          if (entityType === 'order' && payload?.orderNumber) {
            doc = await model.findOne({ orderNumber: payload.orderNumber });
          } else if (entityType === 'customer' && payload?.phone) {
            doc = await model.findOne({ phone: payload.phone });
          } else if (entityType === 'expenseCategory' && payload?.name) {
            doc = await model.findOne({ name: payload.name });
          } else if (entityType === 'category' && payload?.name) {
            doc = await model.findOne({ name: payload.name });
          } else if (entityType === 'menuItem' && payload?.name) {
            doc = await model.findOne({ name: payload.name, category: payload.category ?? null });
          } else if (entityType === 'expense' && payload?.createdAt && payload?.title) {
            doc = await model.findOne({
              title: payload.title,
              category: payload.category,
              amount: payload.amount,
              createdAt: payload.createdAt,
            });
          } else if (entityType === 'monthlyBudget' && payload?.month) {
            doc = await model.findOne({ month: payload.month });
          } else if (entityType === 'settings') {
            doc = await model.findOne();
          }

          if (!doc) {
            doc = await model.create(payload);
          } else if (entityType === 'settings' || entityType === 'monthlyBudget') {
            Object.assign(doc, payload);
            await doc.save();
          }

          resultServerId = doc._id.toString();
          results.push({
            operationId,
            entityType,
            operationType,
            localId,
            serverId: resultServerId,
            status: 'success',
          });
        } else if (effectiveOpType === 'update' && (resultServerId || entityType === 'settings')) {
          if (entityType === 'settings' && !resultServerId) {
            let settings = await model.findOne();
            if (settings) {
              Object.assign(settings, payload);
              await settings.save();
            } else {
              settings = await model.create(payload);
            }
            resultServerId = settings._id.toString();
          } else {
            const updatePayload = { ...payload };
            // Never overwrite original creation timestamp on record edits
            delete updatePayload.createdAt;
            const updatedDoc = await model.findByIdAndUpdate(
              resultServerId,
              updatePayload,
              { new: true, runValidators: true }
            );
            if (!updatedDoc) {
              const createdDoc = await model.create(payload);
              resultServerId = createdDoc._id.toString();
            }
          }
          results.push({
            operationId,
            entityType,
            operationType,
            localId,
            serverId: resultServerId,
            status: 'success',
          });
        } else if (effectiveOpType === 'delete' && resultServerId) {
          await model.findByIdAndDelete(resultServerId);
          await recordSyncDeletion(entityType, resultServerId);
          results.push({
            operationId,
            entityType,
            operationType,
            localId,
            serverId: resultServerId,
            status: 'success',
          });
        } else if (effectiveOpType === 'delete' && !resultServerId) {
          results.push({
            operationId,
            entityType,
            operationType,
            localId,
            serverId: 'deleted-local',
            status: 'success',
          });
        } else {
          results.push({
            operationId,
            entityType,
            operationType,
            localId,
            serverId: resultServerId,
            status: 'error',
            error: 'Operation is missing a required serverId',
          });
          continue;
        }

        if (operationId) {
          const receiptDoc = { operationId, entityType, localId, serverId: resultServerId };
          await SyncReceipt.updateOne(
            { operationId },
            { $setOnInsert: receiptDoc },
            { upsert: true }
          );
          receiptByOpId.set(operationId, receiptDoc);
          if (localId != null && resultServerId) {
            receiptByEntityLocal.set(`${entityType}:${localId.toString()}`, receiptDoc);
          }
        }
      } catch (err) {
        results.push({
          operationId,
          entityType,
          operationType,
          localId,
          serverId,
          status: 'error',
          error: err.message,
        });
      }
    }

    return results;
  }

  /**
   * Export ALL cloud data stored in MongoDB for complete backup.
   */
  async exportAllData() {
    const exportedAt = new Date();
    const [
      customers,
      orders,
      expenses,
      expenseCategories,
      categories,
      menuItems,
      monthlyBudgets,
      settings,
    ] = await Promise.all([
      Customer.find().lean(),
      Order.find().lean(),
      Expense.find().sort({ date: -1 }).lean(),
      ExpenseCategory.find().sort({ name: 1 }).lean(),
      Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
      MenuItem.find().sort({ sortOrder: 1, name: 1 }).lean(),
      MonthlyBudget.find().sort({ month: -1 }).lean(),
      BusinessSettings.findOne().lean(),
    ]);

    const totalRecords =
      customers.length +
      orders.length +
      expenses.length +
      expenseCategories.length +
      categories.length +
      menuItems.length +
      monthlyBudgets.length;

    return {
      version: '2.0',
      exportedAt: exportedAt.toISOString(),
      database: 'HMB Bills Cloud Backup',
      summary: {
        totalCustomers: customers.length,
        totalOrders: orders.length,
        totalExpenses: expenses.length,
        totalExpenseCategories: expenseCategories.length,
        totalCategories: categories.length,
        totalMenuItems: menuItems.length,
        totalMonthlyBudgets: monthlyBudgets.length,
        totalRecords,
      },
      data: {
        businessSettings: settings,
        customers,
        orders,
        expenses,
        expenseCategories,
        categories,
        menuItems,
        monthlyBudgets,
      },
    };
  }

  /**
   * Get sync and cloud backup status including record counts across all collections.
   */
  async getSyncStatus() {
    const [
      customersCount,
      ordersCount,
      expensesCount,
      expenseCategoriesCount,
      categoriesCount,
      menuItemsCount,
      monthlyBudgetsCount,
      latestOrder,
      latestExpense,
      latestReceipt,
    ] = await Promise.all([
      Customer.countDocuments(),
      Order.countDocuments(),
      Expense.countDocuments(),
      ExpenseCategory.countDocuments(),
      Category.countDocuments(),
      MenuItem.countDocuments(),
      MonthlyBudget.countDocuments(),
      Order.findOne().sort({ updatedAt: -1 }).select('updatedAt').lean(),
      Expense.findOne().sort({ updatedAt: -1 }).select('updatedAt').lean(),
      SyncReceipt.findOne().sort({ createdAt: -1 }).select('createdAt').lean(),
    ]);

    const dates = [
      latestReceipt?.createdAt,
      latestOrder?.updatedAt,
      latestExpense?.updatedAt,
    ].filter(Boolean);

    const latestSyncTime = dates.length > 0
      ? new Date(Math.max(...dates.map((d) => new Date(d).getTime()))).toISOString()
      : null;

    const totalRecords =
      customersCount +
      ordersCount +
      expensesCount +
      expenseCategoriesCount +
      categoriesCount +
      menuItemsCount +
      monthlyBudgetsCount;

    return {
      databaseStatus: 'Connected',
      lastSyncedAt: latestSyncTime,
      totalRecords,
      counts: {
        orders: ordersCount,
        customers: customersCount,
        expenses: expensesCount,
        menuItems: menuItemsCount,
        categories: categoriesCount,
        expenseCategories: expenseCategoriesCount,
        monthlyBudgets: monthlyBudgetsCount,
      },
    };
  }
}

module.exports = new SyncService();
