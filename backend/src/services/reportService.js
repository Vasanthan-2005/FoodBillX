const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Expense = require('../models/Expense');
const ExpenseCategory = require('../models/ExpenseCategory');
const Category = require('../models/Category');
const MenuItem = require('../models/MenuItem');
const MonthlyBudget = require('../models/MonthlyBudget');
const BusinessSettings = require('../models/BusinessSettings');
const recordSyncDeletion = require('../utils/recordSyncDeletion');

const TZ_OFFSET_MS = 5.5 * 3600 * 1000;

class ReportService {
  _getIstYmd(date = new Date()) {
    const tz = process.env.TZ || 'Asia/Kolkata';
    const parts = date.toLocaleDateString('en-CA', { timeZone: tz }).split('-').map(Number);
    return { y: parts[0], m: parts[1], d: parts[2] };
  }

  _istStartOfDay(y, m, d) {
    return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0) - TZ_OFFSET_MS);
  }

  _istEndOfDay(y, m, d) {
    return new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999) - TZ_OFFSET_MS);
  }

  _resolveDateRange(query = {}) {
    const { period = 'today', startDate, endDate, refDate } = query;
    const baseDate = refDate ? new Date(refDate) : new Date();
    const { y, m, d } = this._getIstYmd(Number.isNaN(baseDate.getTime()) ? new Date() : baseDate);

    const todayStart = this._istStartOfDay(y, m, d);
    const todayEnd = this._istEndOfDay(y, m, d);

    let start;
    let end;
    let prevStart;
    let prevEnd;

    if (period === 'today' || period === 'daily') {
      start = todayStart;
      end = todayEnd;
      prevStart = new Date(start.getTime() - 24 * 3600 * 1000);
      prevEnd = new Date(end.getTime() - 24 * 3600 * 1000);
    } else if (period === 'yesterday') {
      start = new Date(todayStart.getTime() - 24 * 3600 * 1000);
      end = new Date(todayEnd.getTime() - 24 * 3600 * 1000);
      prevStart = new Date(start.getTime() - 24 * 3600 * 1000);
      prevEnd = new Date(end.getTime() - 24 * 3600 * 1000);
    } else if (period === 'weekly') {
      const istMid = new Date(todayStart.getTime() + TZ_OFFSET_MS);
      const dayOfWeek = istMid.getUTCDay();
      const daysSinceMon = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      start = new Date(todayStart.getTime() - daysSinceMon * 24 * 3600 * 1000);
      end = new Date(start.getTime() + 7 * 24 * 3600 * 1000 - 1);
      prevStart = new Date(start.getTime() - 7 * 24 * 3600 * 1000);
      prevEnd = new Date(start.getTime() - 1);
    } else if (period === 'last7') {
      end = todayEnd;
      start = new Date(todayStart.getTime() - 6 * 24 * 3600 * 1000);
      prevEnd = new Date(start.getTime() - 1);
      prevStart = new Date(prevEnd.getTime() - (end.getTime() - start.getTime()));
    } else if (period === 'last30') {
      end = todayEnd;
      start = new Date(todayStart.getTime() - 29 * 24 * 3600 * 1000);
      prevEnd = new Date(start.getTime() - 1);
      prevStart = new Date(prevEnd.getTime() - (end.getTime() - start.getTime()));
    } else if (period === 'thisMonth' || period === 'monthly') {
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      start = this._istStartOfDay(y, m, 1);
      end = this._istEndOfDay(y, m, lastDay);
      const pm = m === 1 ? 12 : m - 1;
      const py = m === 1 ? y - 1 : y;
      const pLastDay = new Date(Date.UTC(py, pm, 0)).getUTCDate();
      prevStart = this._istStartOfDay(py, pm, 1);
      prevEnd = this._istEndOfDay(py, pm, pLastDay);
    } else if (period === 'lastMonth') {
      const pm = m === 1 ? 12 : m - 1;
      const py = m === 1 ? y - 1 : y;
      const pLastDay = new Date(Date.UTC(py, pm, 0)).getUTCDate();
      start = this._istStartOfDay(py, pm, 1);
      end = this._istEndOfDay(py, pm, pLastDay);
      const pm2 = pm === 1 ? 12 : pm - 1;
      const py2 = pm === 1 ? py - 1 : py;
      const p2LastDay = new Date(Date.UTC(py2, pm2, 0)).getUTCDate();
      prevStart = this._istStartOfDay(py2, pm2, 1);
      prevEnd = this._istEndOfDay(py2, pm2, p2LastDay);
    } else if (period === 'yearly') {
      start = this._istStartOfDay(y, 1, 1);
      end = this._istEndOfDay(y, 12, 31);
      prevStart = this._istStartOfDay(y - 1, 1, 1);
      prevEnd = this._istEndOfDay(y - 1, 12, 31);
    } else if (period === 'allTime') {
      start = new Date(0);
      end = new Date();
      prevStart = new Date(0);
      prevEnd = new Date(0);
    } else if (period === 'custom' && startDate && endDate) {
      const sParsed = /^\d{4}-\d{2}-\d{2}$/.test(startDate)
        ? (() => {
            const [sy, sm, sd] = startDate.split('-').map(Number);
            return this._istStartOfDay(sy, sm, sd);
          })()
        : new Date(startDate);
      const eParsed = /^\d{4}-\d{2}-\d{2}$/.test(endDate)
        ? (() => {
            const [ey, em, ed] = endDate.split('-').map(Number);
            return this._istEndOfDay(ey, em, ed);
          })()
        : new Date(endDate);
      start = sParsed <= eParsed ? sParsed : eParsed;
      end = sParsed <= eParsed ? eParsed : sParsed;
      const diffMs = Math.max(end.getTime() - start.getTime(), 1);
      prevEnd = new Date(start.getTime() - 1);
      prevStart = new Date(prevEnd.getTime() - diffMs);
    } else {
      start = todayStart;
      end = todayEnd;
      prevStart = new Date(start.getTime() - 24 * 3600 * 1000);
      prevEnd = new Date(end.getTime() - 24 * 3600 * 1000);
    }

    return { start, end, prevStart, prevEnd, period, refY: y, refM: m };
  }

  async getDashboardSummary() {
    const now = new Date();
    const { y, m, d } = this._getIstYmd(now);

    const startOfDay = this._istStartOfDay(y, m, d);
    const endOfDay = this._istEndOfDay(y, m, d);
    const startOfYesterday = new Date(startOfDay.getTime() - 24 * 3600 * 1000);
    const endOfYesterday = new Date(endOfDay.getTime() - 24 * 3600 * 1000);
    const startOfWeek = new Date(startOfDay.getTime() - 6 * 24 * 3600 * 1000);
    const startOfMonth = this._istStartOfDay(y, m, 1);

    const validOrderMatch = { orderStatus: { $ne: 'refunded' } };

    const [
      todayOrders,
      yesterdayOrders,
      weekOrders,
      monthOrders,
      overallOrders,
      todayExpenses,
      weekExpenses,
      monthExpenses,
      overallExpenses,
      expBreakdownAgg,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { ...validOrderMatch, createdAt: { $gte: startOfDay, $lte: endOfDay } } },
        { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { ...validOrderMatch, createdAt: { $gte: startOfYesterday, $lte: endOfYesterday } } },
        { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { ...validOrderMatch, createdAt: { $gte: startOfWeek, $lte: endOfDay } } },
        { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { ...validOrderMatch, createdAt: { $gte: startOfMonth, $lte: endOfDay } } },
        { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: validOrderMatch },
        { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: { date: { $gte: startOfDay, $lte: endOfDay } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Expense.aggregate([
        { $match: { date: { $gte: startOfWeek, $lte: endOfDay } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Expense.aggregate([
        { $match: { date: { $gte: startOfMonth, $lte: endOfDay } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Expense.aggregate([
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Expense.aggregate([
        { $match: { date: { $gte: startOfMonth, $lte: endOfDay } } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
    ]);

    const todayRevenue = todayOrders[0]?.totalRevenue || 0;
    const todayOrderCount = todayOrders[0]?.count || 0;
    const yesterdayRevenue = yesterdayOrders[0]?.totalRevenue || 0;
    const weekRevenue = weekOrders[0]?.totalRevenue || 0;
    const weekOrderCount = weekOrders[0]?.count || 0;
    const monthRevenue = monthOrders[0]?.totalRevenue || 0;
    const monthOrderCount = monthOrders[0]?.count || 0;
    const overallRevenue = overallOrders[0]?.totalRevenue || 0;
    const overallOrderCount = overallOrders[0]?.count || 0;

    const todayExpenseTotal = todayExpenses[0]?.total || 0;
    const weekExpenseTotal = weekExpenses[0]?.total || 0;
    const monthExpenseTotal = monthExpenses[0]?.total || 0;
    const overallExpenseTotal = overallExpenses[0]?.total || 0;

    const averageBillValue = overallOrderCount > 0 ? Math.round(overallRevenue / overallOrderCount) : 0;

    const tz = process.env.TZ || 'Asia/Kolkata';
    const [peakHourAgg, itemPerformance, totalCustomers, loyaltyMembers, returningCustomers, rewardsRedeemed, paymentAgg] = await Promise.all([
      Order.aggregate([
        { $match: validOrderMatch },
        { $project: { hour: { $hour: { date: '$createdAt', timezone: tz } } } },
        { $group: { _id: '$hour', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 1 },
      ]),
      Order.aggregate([
        { $match: validOrderMatch },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.name',
            totalQuantity: { $sum: '$items.quantity' },
            totalSales: { $sum: '$items.subtotal' },
          },
        },
        { $sort: { totalQuantity: -1 } },
      ]),
      Customer.countDocuments(),
      Customer.countDocuments({ loyaltyCardNumber: { $exists: true, $nin: ['', null] } }),
      Customer.countDocuments({ totalVisits: { $gt: 1 } }),
      Order.countDocuments({ rewardStatus: { $regex: 'Reward Available', $options: 'i' } }),
      Order.aggregate([
        { $match: validOrderMatch },
        { $group: { _id: '$paymentMethod', total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
    ]);

    const peakHourInt = peakHourAgg[0]?._id ?? 13;
    const peakSellingHour = `${peakHourInt % 12 || 12}:00 ${peakHourInt >= 12 ? 'PM' : 'AM'}`;

    const paymentAnalytics = { cash: 0, upi: 0, card: 0, wallet: 0 };
    paymentAgg.forEach((p) => {
      const key = (p._id || 'cash').toLowerCase();
      paymentAnalytics[key] = (paymentAnalytics[key] || 0) + (p.total || 0);
    });

    const hourlyRevenueToday = [];
    for (const [startHour, endHour] of [[0, 3], [4, 7], [8, 11], [12, 15], [16, 19], [20, 23]]) {
      const slotStart = new Date(Date.UTC(y, m - 1, d, startHour, 0, 0, 0) - TZ_OFFSET_MS);
      const slotEnd = new Date(Date.UTC(y, m - 1, d, endHour, 59, 59, 999) - TZ_OFFSET_MS);
      const slotOrder = await Order.aggregate([
        { $match: { ...validOrderMatch, createdAt: { $gte: slotStart, $lte: slotEnd } } },
        { $group: { _id: null, total: { $sum: '$grandTotal' } } },
      ]);
      hourlyRevenueToday.push(slotOrder[0]?.total || 0.0);
    }

    const recentDailyRevenue = [];
    const currentDayOfWeek = new Date(now.getTime() + TZ_OFFSET_MS).getUTCDay();
    const daysSinceMon = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;
    const monOfWeek = new Date(startOfDay.getTime() - daysSinceMon * 24 * 3600 * 1000);
    for (let i = 0; i < 7; i++) {
      const dayStart = new Date(monOfWeek.getTime() + i * 24 * 3600 * 1000);
      const dayEnd = new Date(dayStart.getTime() + 24 * 3600 * 1000 - 1);
      const dayOrder = await Order.aggregate([
        { $match: { ...validOrderMatch, createdAt: { $gte: dayStart, $lte: dayEnd } } },
        { $group: { _id: null, total: { $sum: '$grandTotal' } } },
      ]);
      recentDailyRevenue.push(dayOrder[0]?.total || 0.0);
    }

    return {
      todayRevenue,
      todayOrderCount,
      todayExpenseTotal,
      netProfitToday: todayRevenue - todayExpenseTotal,
      yesterdayRevenue,
      weekRevenue,
      weekOrderCount,
      weekExpenseTotal,
      weeklyProfit: weekRevenue - weekExpenseTotal,
      monthRevenue,
      monthOrderCount,
      monthExpenseTotal,
      monthlyProfit: monthRevenue - monthExpenseTotal,
      overallRevenue,
      overallOrderCount,
      overallExpenseTotal,
      overallProfit: overallRevenue - overallExpenseTotal,
      averageBillValue,
      peakSellingHour,
      topSellingItems: itemPerformance.slice(0, 5),
      leastSellingItems: itemPerformance.slice(-5).reverse(),
      revenueByItem: itemPerformance,
      customerAnalytics: {
        totalCustomers,
        newCustomers: Math.max(0, totalCustomers - returningCustomers),
        returningCustomers,
        loyaltyMembers,
        rewardsRedeemed,
      },
      paymentAnalytics,
      expenseBreakdown: expBreakdownAgg,
      hourlyRevenueToday,
      recentDailyRevenue,
      monthlyWeeklyRevenue: [],
    };
  }

  async getFilteredAnalytics(query = {}) {
    const tz = process.env.TZ || 'Asia/Kolkata';
    const { start, end, prevStart, prevEnd, period, refY, refM } = this._resolveDateRange(query);

    const validOrderMatch = { orderStatus: { $ne: 'refunded' }, createdAt: { $gte: start, $lte: end } };
    const prevOrderMatch = { orderStatus: { $ne: 'refunded' }, createdAt: { $gte: prevStart, $lte: prevEnd } };
    const validExpenseMatch = { date: { $gte: start, $lte: end } };
    const prevExpenseMatch = { date: { $gte: prevStart, $lte: prevEnd } };

    const spanDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (24 * 3600 * 1000)));
    const useMonthlyBuckets = period === 'yearly' || period === 'allTime' || spanDays > 45;
    const trendFormat = useMonthlyBuckets ? '%Y-%m' : '%Y-%m-%d';
    const activeMonthKey = `${refY}-${String(refM).padStart(2, '0')}`;

    const realNowYmd = this._getIstYmd(new Date());
    const realTodayStart = this._istStartOfDay(realNowYmd.y, realNowYmd.m, realNowYmd.d);
    const realTodayEnd = this._istEndOfDay(realNowYmd.y, realNowYmd.m, realNowYmd.d);
    const realMonthStart = this._istStartOfDay(realNowYmd.y, realNowYmd.m, 1);

    const [
      currOrdersAgg,
      prevOrdersAgg,
      todayOrdersAgg,
      monthOrdersAgg,
      pendingBillsAgg,
      currExpensesAgg,
      prevExpensesAgg,
      expenseBreakdownAgg,
      expenseTrendAgg,
      recentExpenses,
      monthlyBudgetDoc,
      settingsDoc,
      paymentAgg,
      topItemsAgg,
      recentOrders,
      totalCustCount,
      returningCustCount,
      loyaltyMembersCount,
      topSpenderAgg,
      mostFreqAgg,
      hourlyAgg,
      trendAgg,
      availableOrderMonthsAgg,
      availableExpenseMonthsAgg,
    ] = await Promise.all([
      Order.aggregate([
        { $match: validOrderMatch },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$grandTotal' },
            count: { $sum: 1 },
            pendingCount: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', 'pending'] }, 1, 0] },
            },
            completedCount: {
              $sum: { $cond: [{ $ne: ['$paymentStatus', 'pending'] }, 1, 0] },
            },
            totalDiscount: { $sum: '$discountAmount' },
            totalServiceCharge: { $sum: '$serviceChargeAmount' },
            itemsSoldTotal: {
              $sum: {
                $reduce: {
                  input: { $ifNull: ['$items', []] },
                  initialValue: 0,
                  in: { $add: ['$$value', { $ifNull: ['$$this.quantity', 0] }] },
                },
              },
            },
          },
        },
      ]),
      period === 'allTime'
        ? Promise.resolve([])
        : Order.aggregate([
            { $match: prevOrderMatch },
            { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
          ]),
      Order.aggregate([
        {
          $match: {
            orderStatus: { $ne: 'refunded' },
            createdAt: { $gte: realTodayStart, $lte: realTodayEnd },
          },
        },
        { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        {
          $match: {
            orderStatus: { $ne: 'refunded' },
            createdAt: { $gte: realMonthStart, $lte: realTodayEnd },
          },
        },
        { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        {
          $match: {
            orderStatus: { $ne: 'refunded' },
            paymentStatus: 'pending',
          },
        },
        { $group: { _id: null, totalAmount: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: validExpenseMatch },
        { $group: { _id: null, totalExpenses: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      period === 'allTime'
        ? Promise.resolve([])
        : Expense.aggregate([
            { $match: prevExpenseMatch },
            { $group: { _id: null, totalExpenses: { $sum: '$amount' }, count: { $sum: 1 } } },
          ]),
      Expense.aggregate([
        { $match: validExpenseMatch },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Expense.aggregate([
        { $match: validExpenseMatch },
        {
          $group: {
            _id: { $dateToString: { format: trendFormat, date: '$date', timezone: tz } },
            expenses: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Expense.find(validExpenseMatch).sort({ date: -1, createdAt: -1 }).limit(100).lean(),
      MonthlyBudget.findOne({ month: activeMonthKey }).lean(),
      BusinessSettings.findOne().select('monthlyExpenseBudget').lean(),
      Order.aggregate([
        { $match: validOrderMatch },
        { $group: { _id: '$paymentMethod', total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: validOrderMatch },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.name',
            qtySold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.subtotal' },
          },
        },
        { $sort: { qtySold: -1 } },
        { $limit: 15 },
      ]),
      Order.find(validOrderMatch).sort({ createdAt: -1 }).limit(100).lean(),
      Customer.countDocuments(),
      Customer.countDocuments({ totalVisits: { $gt: 1 } }),
      Customer.countDocuments({ loyaltyCardNumber: { $exists: true, $nin: ['', null] } }),
      Customer.find().sort({ totalSpent: -1 }).limit(1).lean(),
      Customer.find().sort({ totalVisits: -1 }).limit(1).lean(),
      Order.aggregate([
        { $match: validOrderMatch },
        { $project: { hour: { $hour: { date: '$createdAt', timezone: tz } }, grandTotal: 1 } },
        { $group: { _id: '$hour', total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: validOrderMatch },
        {
          $group: {
            _id: { $dateToString: { format: trendFormat, date: '$createdAt', timezone: tz } },
            revenue: { $sum: '$grandTotal' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'refunded' } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: tz } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Expense.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$date', timezone: tz } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const revenue = currOrdersAgg[0]?.totalRevenue || 0;
    const ordersCount = currOrdersAgg[0]?.count || 0;
    const completedOrdersCount = currOrdersAgg[0]?.completedCount || 0;
    const periodPendingCount = currOrdersAgg[0]?.pendingCount || 0;
    const totalDiscount = currOrdersAgg[0]?.totalDiscount || 0;
    const totalServiceCharge = currOrdersAgg[0]?.totalServiceCharge || 0;
    const itemsSoldTotal = currOrdersAgg[0]?.itemsSoldTotal || 0;
    const prevRevenue = prevOrdersAgg[0]?.totalRevenue || 0;
    const prevOrdersCount = prevOrdersAgg[0]?.count || 0;

    const todayRevenue = todayOrdersAgg[0]?.totalRevenue || 0;
    const todayOrderCount = todayOrdersAgg[0]?.count || 0;
    const monthRevenue = monthOrdersAgg[0]?.totalRevenue || 0;
    const monthOrderCount = monthOrdersAgg[0]?.count || 0;
    const pendingBillsCount = pendingBillsAgg[0]?.count || 0;
    const pendingBillsAmount = pendingBillsAgg[0]?.totalAmount || 0;

    const expensesTotal = currExpensesAgg[0]?.totalExpenses || 0;
    const expensesCount = currExpensesAgg[0]?.count || 0;
    const prevExpenses = prevExpensesAgg[0]?.totalExpenses || 0;

    const netProfit = revenue - expensesTotal;
    const profitMargin = revenue > 0 ? parseFloat(((netProfit / revenue) * 100).toFixed(1)) : 0;
    const monthlyBudget = monthlyBudgetDoc?.budgetAmount ?? settingsDoc?.monthlyExpenseBudget ?? 0;

    const aov = ordersCount > 0 ? Math.round(revenue / ordersCount) : 0;
    const revenueGrowth =
      prevRevenue > 0 ? parseFloat((((revenue - prevRevenue) / prevRevenue) * 100).toFixed(1)) : 0;
    const ordersGrowth =
      prevOrdersCount > 0 ? parseFloat((((ordersCount - prevOrdersCount) / prevOrdersCount) * 100).toFixed(1)) : 0;
    const expensesGrowth =
      prevExpenses > 0 ? parseFloat((((expensesTotal - prevExpenses) / prevExpenses) * 100).toFixed(1)) : 0;
    const returningPercent =
      totalCustCount > 0 ? Math.round((returningCustCount / totalCustCount) * 100) : 0;
    const avgDailyRevenue = spanDays > 0 ? Math.round(revenue / spanDays) : revenue;

    const monthSet = new Set([
      ...availableOrderMonthsAgg.map((m) => m._id).filter(Boolean),
      ...availableExpenseMonthsAgg.map((m) => m._id).filter(Boolean),
    ]);
    const availableMonths = Array.from(monthSet).sort();

    const hourlyData = Array.from({ length: 24 }, (_, h) => {
      const ampm = h >= 12 ? 'PM' : 'AM';
      const displayHour = h % 12 === 0 ? 12 : h % 12;
      return { hour: `${displayHour} ${ampm}`, hourNum: h, revenue: 0, count: 0 };
    });

    hourlyAgg.forEach((item) => {
      if (item._id >= 0 && item._id < 24) {
        hourlyData[item._id].revenue = item.total;
        hourlyData[item._id].count = item.count;
      }
    });

    const trendMap = new Map(trendAgg.map((t) => [t._id, t]));
    const expTrendMap = new Map(expenseTrendAgg.map((e) => [e._id, e]));
    const dailyTrend = [];

    if (spanDays === 1 && period !== 'allTime') {
      const slotLabels = ['12-4 AM', '4-8 AM', '8-12 PM', '12-4 PM', '4-8 PM', '8-12 AM'];
      const slotExpenseAvg = expensesTotal > 0 ? Math.round((expensesTotal / 6) * 100) / 100 : 0;
      for (let b = 0; b < 6; b++) {
        let rev = 0;
        let cnt = 0;
        for (let h = b * 4; h < (b + 1) * 4; h++) {
          rev += hourlyData[h].revenue;
          cnt += hourlyData[h].count;
        }
        dailyTrend.push({
          date: slotLabels[b],
          label: slotLabels[b],
          revenue: rev,
          orders: cnt,
          expenses: b === 0 ? expensesTotal : 0,
          profit: rev - (b === 0 ? slotExpenseAvg : 0),
        });
      }
    } else if (useMonthlyBuckets) {
      const allBucketKeys = Array.from(
        new Set([...trendMap.keys(), ...expTrendMap.keys()])
      )
        .sort()
        .slice(-12);
      for (const bucketKey of allBucketKeys) {
        const ordRow = trendMap.get(bucketKey);
        const expRow = expTrendMap.get(bucketKey);
        const [yy, mm] = bucketKey.split('-').map(Number);
        const dt = new Date(Date.UTC(yy, mm - 1, 1));
        const label = dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
        const rev = ordRow?.revenue || 0;
        const exp = expRow?.expenses || 0;
        dailyTrend.push({
          date: bucketKey,
          label,
          revenue: rev,
          orders: ordRow?.orders || 0,
          expenses: exp,
          profit: rev - exp,
        });
      }
    } else {
      const cursor = new Date(start.getTime() + TZ_OFFSET_MS);
      const endCursor = new Date(end.getTime() + TZ_OFFSET_MS);
      while (cursor <= endCursor) {
        const key = cursor.toISOString().slice(0, 10);
        const found = trendMap.get(key);
        const foundExp = expTrendMap.get(key);
        const label = cursor.toLocaleDateString('en-IN', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        });
        const rev = found?.revenue || 0;
        const exp = foundExp?.expenses || 0;
        dailyTrend.push({
          date: key,
          label,
          revenue: rev,
          orders: found?.orders || 0,
          expenses: exp,
          profit: rev - exp,
        });
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
    }

    const paymentBreakdown = { cash: 0, upi: 0, card: 0, wallet: 0 };
    paymentAgg.forEach((p) => {
      const method = (p._id || 'cash').toLowerCase();
      paymentBreakdown[method] = (paymentBreakdown[method] || 0) + (p.total || 0);
    });

    const expenseBreakdown = expenseBreakdownAgg.map((e) => ({
      category: e._id || 'Miscellaneous',
      total: e.total || 0,
      count: e.count || 0,
    }));

    return {
      period,
      rangeStart: start.toISOString(),
      rangeEnd: end.toISOString(),
      kpis: {
        revenue,
        ordersCount,
        completedOrdersCount,
        periodPendingCount,
        todayRevenue,
        todayOrderCount,
        monthRevenue,
        monthOrderCount,
        pendingBillsCount,
        pendingBillsAmount,
        aov,
        expensesTotal,
        expensesCount,
        netProfit,
        profitMargin,
        monthlyBudget,
        totalDiscount,
        totalServiceCharge,
        itemsSoldTotal,
        revenueGrowth,
        ordersGrowth,
        expensesGrowth,
        avgDailyRevenue,
        returningPercent,
        loyaltyMembers: loyaltyMembersCount,
        totalCustomers: totalCustCount,
      },
      availableMonths,
      dailyTrend,
      hourlyData: hourlyData.filter((h) => h.hourNum >= 8 && h.hourNum <= 23),
      paymentBreakdown,
      expenseBreakdown,
      topSellingItems: topItemsAgg.map((i) => ({
        name: i._id,
        qtySold: i.qtySold,
        revenue: i.revenue,
      })),
      customerInsights: {
        totalCustomers: totalCustCount,
        newCustomers: Math.max(0, totalCustCount - returningCustCount),
        returningCustomers: returningCustCount,
        loyaltyMembers: loyaltyMembersCount,
        returningPercent,
        highestSpender: topSpenderAgg[0]
          ? { name: topSpenderAgg[0].name, amount: topSpenderAgg[0].totalSpent || 0 }
          : null,
        mostFrequent: mostFreqAgg[0]
          ? { name: mostFreqAgg[0].name, visits: mostFreqAgg[0].totalVisits || 0 }
          : null,
      },
      recentOrders,
      recentExpenses,
    };
  }

  async getOrdersList(query = {}) {
    const {
      period = 'allTime',
      startDate,
      endDate,
      refDate,
      search = '',
      paymentMethod = 'ALL',
      paymentStatus = 'ALL',
      page = 1,
      limit = 50,
    } = query;

    const filter = {};
    if (period !== 'allTime' || (startDate && endDate)) {
      const { start, end } = this._resolveDateRange({ period, startDate, endDate, refDate });
      filter.createdAt = { $gte: start, $lte: end };
    }
    if (paymentMethod && paymentMethod.toUpperCase() !== 'ALL') {
      filter.paymentMethod = paymentMethod.toLowerCase();
    }
    if (paymentStatus && paymentStatus.toUpperCase() !== 'ALL') {
      filter.paymentStatus = paymentStatus.toLowerCase();
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { orderNumber: regex },
        { customerName: regex },
        { customerPhone: regex },
      ];
    }

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (safePage - 1) * safeLimit;

    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
      Order.countDocuments(filter),
    ]);

    return {
      orders,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    };
  }

  async _generateNextOrderNumber(prefix = 'B') {
    const { y, m, d } = this._getIstYmd(new Date());
    const dateStr = `${y}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`;
    const rawPrefix = (prefix || 'B').toString().trim().replace(/-+$/, '');
    const cleanPrefix = rawPrefix || 'B';
    const regex = new RegExp(`^${cleanPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-${dateStr}-`);
    const existing = await Order.find({ orderNumber: regex }).select('orderNumber').lean();

    let maxSeq = 0;
    for (const row of existing) {
      const parts = (row.orderNumber || '').split('-');
      const seq = parseInt(parts[parts.length - 1], 10);
      if (!Number.isNaN(seq) && seq > maxSeq) maxSeq = seq;
    }

    let candidateNum = maxSeq + 1;
    let candidate = `${cleanPrefix}-${dateStr}-${String(candidateNum).padStart(3, '0')}`;
    while (await Order.exists({ orderNumber: candidate })) {
      candidateNum += 1;
      candidate = `${cleanPrefix}-${dateStr}-${String(candidateNum).padStart(3, '0')}`;
    }
    return candidate;
  }

  async createOrder(payload = {}) {
    const settings = await BusinessSettings.findOne().lean();
    const rawItems = Array.isArray(payload.items) ? payload.items : [];
    if (rawItems.length === 0) {
      throw new Error('At least one menu item is required to create an order');
    }

    let subtotal = 0;
    let itemDiscountTotal = 0;
    const normalizedItems = rawItems.map((item) => {
      const price = Math.max(0, Number(item.price) || 0);
      const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
      const itemDisc = Math.max(0, Number(item.discount) || 0);
      const lineGross = price * quantity;
      const lineDisc = Math.min(lineGross, itemDisc * quantity);
      const lineSubtotal = Math.max(0, lineGross - lineDisc);

      subtotal += lineGross;
      itemDiscountTotal += lineDisc;

      return {
        menuItem: item.menuItem || item.menuItemId || null,
        name: (item.name || 'Dish').toString().trim(),
        price,
        quantity,
        gstPercentage: Math.max(0, Number(item.gstPercentage) || 0),
        subtotal: lineSubtotal,
        notes: (item.notes || '').toString(),
      };
    });

    const extraDiscount = Math.max(0, Number(payload.discountAmount) || 0);
    const totalDiscount = Math.min(subtotal, itemDiscountTotal + extraDiscount);
    const subtotalAfterDiscount = Math.max(0, subtotal - totalDiscount);

    const svcPct =
      payload.serviceChargePercentage !== undefined
        ? Math.max(0, Number(payload.serviceChargePercentage) || 0)
        : (settings?.serviceChargePercentage || 0);
    const taxPct =
      payload.taxPercentage !== undefined
        ? Math.max(0, Number(payload.taxPercentage) || 0)
        : (settings?.taxPercentage || 0);

    const serviceChargeAmount = Number(((subtotalAfterDiscount * svcPct) / 100).toFixed(2));
    const gstAmount = Number(((subtotalAfterDiscount * taxPct) / 100).toFixed(2));
    const grandTotal = Math.round(subtotalAfterDiscount + serviceChargeAmount + gstAmount);

    const prefix = payload.prefix || settings?.invoicePrefix || 'B';
    const orderNumber = payload.orderNumber?.trim() || await this._generateNextOrderNumber(prefix);
    const cleanPhone = (payload.customerPhone || '').toString().trim();

    let customerDoc = null;
    if (payload.customer) {
      customerDoc = await Customer.findById(payload.customer);
    } else if (cleanPhone) {
      customerDoc = await Customer.findOne({ phone: cleanPhone });
    }

    let visitCount = 1;
    let rewardStatus = '';
    const loyaltyTarget = settings?.loyaltyTargetVisits || 6;
    const rewardType = settings?.loyaltyRewardType || 'Free Dish';

    if (customerDoc) {
      visitCount = (customerDoc.totalVisits || 0) + 1;
      const isReward = loyaltyTarget > 0 && visitCount % loyaltyTarget === 0;
      rewardStatus = isReward
        ? `Loyalty Reward Available: ${rewardType}`
        : `Visit #${visitCount} (${loyaltyTarget - (visitCount % loyaltyTarget)} more for ${rewardType})`;

      customerDoc.totalVisits = visitCount;
      customerDoc.totalSpent = Math.max(0, (customerDoc.totalSpent || 0) + grandTotal);
      customerDoc.loyaltyPoints = (customerDoc.loyaltyPoints || 0) + Math.floor(grandTotal / 100);
      await customerDoc.save();
    }

    const orderDate = payload.createdAt ? new Date(payload.createdAt) : new Date();
    const validCreatedAt = Number.isNaN(orderDate.getTime()) ? new Date() : orderDate;

    const orderDoc = await Order.create({
      orderNumber,
      customer: customerDoc?._id || null,
      customerName:
        customerDoc?.name ||
        (payload.customerName || '').toString().trim() ||
        'Walk-in Customer',
      customerPhone: customerDoc?.phone || cleanPhone,
      loyaltyCardNumber: customerDoc?.loyaltyCardNumber || (payload.loyaltyCardNumber || '').toString().trim(),
      visitCount,
      rewardStatus,
      orderStatus: ['completed', 'edited', 'refunded'].includes(payload.orderStatus)
        ? payload.orderStatus
        : 'completed',
      items: normalizedItems,
      subtotal,
      discountAmount: totalDiscount,
      gstAmount,
      serviceChargeAmount,
      grandTotal,
      paymentMethod: ['cash', 'upi', 'card', 'wallet'].includes((payload.paymentMethod || '').toLowerCase())
        ? payload.paymentMethod.toLowerCase()
        : 'cash',
      paymentStatus: payload.paymentStatus === 'pending' ? 'pending' : 'paid',
      notes: (payload.notes || '').toString(),
      createdAt: validCreatedAt,
      updatedAt: validCreatedAt,
    });

    return orderDoc.toObject();
  }

  async updateOrderById(id, updates = {}) {
    const allowed = {};
    if (updates.paymentStatus && ['paid', 'pending'].includes(updates.paymentStatus)) {
      allowed.paymentStatus = updates.paymentStatus;
    }
    if (updates.paymentMethod && ['cash', 'upi', 'card', 'wallet'].includes(updates.paymentMethod.toLowerCase())) {
      allowed.paymentMethod = updates.paymentMethod.toLowerCase();
    }
    if (updates.orderStatus && ['completed', 'edited', 'refunded'].includes(updates.orderStatus)) {
      allowed.orderStatus = updates.orderStatus;
    }
    if (updates.notes !== undefined) {
      allowed.notes = updates.notes.toString();
    }

    const order = await Order.findByIdAndUpdate(id, allowed, { new: true, runValidators: true }).lean();
    return order;
  }

  async deleteOrderById(id) {
    const order = await Order.findByIdAndDelete(id);
    if (!order) return null;

    await recordSyncDeletion('order', id);

    if (order.orderStatus !== 'refunded' && order.customerPhone) {
      const cust = await Customer.findOne({ phone: order.customerPhone });
      if (cust) {
        cust.totalVisits = Math.max(0, (cust.totalVisits || 0) - 1);
        cust.totalSpent = Math.max(0, (cust.totalSpent || 0) - (order.grandTotal || 0));
        await cust.save();
      }
    }

    return { deletedId: id };
  }

  async getExpensesList(query = {}) {
    const {
      period = 'allTime',
      startDate,
      endDate,
      refDate,
      category = 'ALL',
      search = '',
      page = 1,
      limit = 50,
    } = query;

    const filter = {};
    if (period !== 'allTime' || (startDate && endDate)) {
      const { start, end } = this._resolveDateRange({ period, startDate, endDate, refDate });
      filter.date = { $gte: start, $lte: end };
    }
    if (category && category !== 'ALL') {
      filter.category = category;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { title: regex },
        { category: regex },
        { notes: regex },
      ];
    }

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (safePage - 1) * safeLimit;

    const [expenses, total, totalAmountAgg, categories] = await Promise.all([
      Expense.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
      Expense.countDocuments(filter),
      Expense.aggregate([
        { $match: filter },
        { $group: { _id: null, totalAmount: { $sum: '$amount' } } },
      ]),
      ExpenseCategory.find().sort({ name: 1 }).lean(),
    ]);

    return {
      expenses,
      total,
      totalAmount: totalAmountAgg[0]?.totalAmount || 0,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      categories,
    };
  }

  async deleteExpenseById(id) {
    const expense = await Expense.findByIdAndDelete(id);
    if (!expense) return null;
    await recordSyncDeletion('expense', id);
    return { deletedId: id };
  }

  async getMenuOverview() {
    const [categories, items] = await Promise.all([
      Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
      MenuItem.find().sort({ sortOrder: 1, name: 1 }).lean(),
    ]);

    const catMap = new Map(categories.map((c) => [c._id.toString(), c.name]));
    const enrichedItems = items.map((item) => ({
      ...item,
      categoryName: item.category ? (catMap.get(item.category.toString()) || 'Uncategorized') : 'Uncategorized',
    }));

    return {
      categories,
      items: enrichedItems,
      totalCategories: categories.length,
      totalItems: items.length,
    };
  }

  async getCustomersList(query = {}) {
    const { search = '', page = 1, limit = 50 } = query;
    const filter = {};
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: regex },
        { phone: regex },
        { loyaltyCardNumber: regex },
      ];
    }

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (safePage - 1) * safeLimit;

    const [customers, total] = await Promise.all([
      Customer.find(filter).sort({ totalVisits: -1, createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
      Customer.countDocuments(filter),
    ]);

    return {
      customers,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    };
  }

  // ==========================================
  // WEB MANAGEMENT CRUD (Syncs seamlessly with Mobile via updatedAt & Tombstones)
  // ==========================================

  async createCategory(data = {}) {
    const name = (data.name || '').toString().trim();
    if (!name) throw new Error('Category name is required');
    const doc = await Category.create({
      name,
      icon: data.icon || 'fastfood',
      sortOrder: Number(data.sortOrder) || 0,
      isActive: data.isActive !== false,
    });
    return doc.toObject();
  }

  async updateCategory(id, data = {}) {
    const updates = {};
    if (data.name !== undefined) updates.name = data.name.toString().trim();
    if (data.icon !== undefined) updates.icon = data.icon;
    if (data.sortOrder !== undefined) updates.sortOrder = Number(data.sortOrder) || 0;
    if (data.isActive !== undefined) updates.isActive = Boolean(data.isActive);
    return await Category.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
  }

  async deleteCategoryById(id) {
    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) return null;
    await recordSyncDeletion('category', id);
    return { deletedId: id };
  }

  async createMenuItem(data = {}) {
    const name = (data.name || '').toString().trim();
    if (!name) throw new Error('Dish name is required');
    const doc = await MenuItem.create({
      category: data.category || data.categoryId || null,
      name,
      description: (data.description || '').toString().trim(),
      price: Math.max(0, Number(data.price) || 0),
      discount: Math.max(0, Number(data.discount) || 0),
      gstPercentage: Math.max(0, Math.min(100, Number(data.gstPercentage) || 0)),
      image: (data.image || '').toString(),
      isVeg: data.isVeg !== false,
      isAvailable: data.isAvailable !== false,
      sortOrder: Number(data.sortOrder) || 0,
    });
    return doc.toObject();
  }

  async updateMenuItem(id, data = {}) {
    const updates = {};
    if (data.category !== undefined || data.categoryId !== undefined) {
      updates.category = data.category || data.categoryId || null;
    }
    if (data.name !== undefined) updates.name = data.name.toString().trim();
    if (data.description !== undefined) updates.description = data.description.toString().trim();
    if (data.price !== undefined) updates.price = Math.max(0, Number(data.price) || 0);
    if (data.discount !== undefined) updates.discount = Math.max(0, Number(data.discount) || 0);
    if (data.gstPercentage !== undefined) {
      updates.gstPercentage = Math.max(0, Math.min(100, Number(data.gstPercentage) || 0));
    }
    if (data.image !== undefined) updates.image = data.image.toString();
    if (data.isVeg !== undefined) updates.isVeg = Boolean(data.isVeg);
    if (data.isAvailable !== undefined) updates.isAvailable = Boolean(data.isAvailable);
    if (data.sortOrder !== undefined) updates.sortOrder = Number(data.sortOrder) || 0;
    return await MenuItem.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
  }

  async toggleMenuItemAvailability(id) {
    const item = await MenuItem.findById(id);
    if (!item) return null;
    item.isAvailable = !item.isAvailable;
    await item.save();
    return item.toObject();
  }

  async deleteMenuItemById(id) {
    const deleted = await MenuItem.findByIdAndDelete(id);
    if (!deleted) return null;
    await recordSyncDeletion('menuItem', id);
    return { deletedId: id };
  }

  async createExpense(data = {}) {
    const category = (data.category || 'Miscellaneous').toString().trim() || 'Miscellaneous';
    const title = (data.title || category).toString().trim();
    const rawDate = data.date ? new Date(data.date) : new Date();
    const validDate = Number.isNaN(rawDate.getTime()) ? new Date() : rawDate;
    const doc = await Expense.create({
      category,
      title,
      amount: Math.max(0, Number(data.amount) || 0),
      date: validDate,
      notes: (data.notes || '').toString().trim(),
    });
    return doc.toObject();
  }

  async updateExpenseById(id, data = {}) {
    const updates = {};
    if (data.category !== undefined) updates.category = data.category.toString().trim() || 'Miscellaneous';
    if (data.title !== undefined) updates.title = data.title.toString().trim();
    if (data.amount !== undefined) updates.amount = Math.max(0, Number(data.amount) || 0);
    if (data.date !== undefined) {
      const d = new Date(data.date);
      if (!Number.isNaN(d.getTime())) updates.date = d;
    }
    if (data.notes !== undefined) updates.notes = data.notes.toString().trim();
    return await Expense.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
  }

  async createExpenseCategory(data = {}) {
    const name = (data.name || '').toString().trim();
    if (!name) throw new Error('Expense category name is required');
    const existing = await ExpenseCategory.findOne({ name });
    if (existing) return existing.toObject();
    const doc = await ExpenseCategory.create({
      name,
      icon: data.icon || 'receipt_long',
      isActive: true,
    });
    return doc.toObject();
  }

  async deleteExpenseCategoryById(id) {
    const deleted = await ExpenseCategory.findByIdAndDelete(id);
    if (!deleted) return null;
    await recordSyncDeletion('expenseCategory', id);
    return { deletedId: id };
  }

  async upsertMonthlyBudget(data = {}) {
    const { y, m } = this._getIstYmd(new Date());
    const month = (data.month || `${y}-${String(m).padStart(2, '0')}`).toString().trim();
    const budgetAmount = Math.max(0, Number(data.budgetAmount) || 0);
    const notes = (data.notes || '').toString().trim();

    const doc = await MonthlyBudget.findOneAndUpdate(
      { month },
      { month, budgetAmount, notes },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    await BusinessSettings.updateOne({}, { $set: { monthlyExpenseBudget: budgetAmount } });
    return doc;
  }

  async createCustomer(data = {}) {
    const name = (data.name || '').toString().trim();
    const phone = (data.phone || '').toString().trim();
    if (!name || !phone) throw new Error('Customer name and phone are required');

    const card = (data.loyaltyCardNumber || '').toString().trim() || null;
    const doc = await Customer.create({
      name,
      phone,
      address: (data.address || '').toString().trim(),
      notes: (data.notes || '').toString().trim(),
      loyaltyCardNumber: card,
      totalVisits: Number(data.totalVisits) || 0,
      totalSpent: Number(data.totalSpent) || 0,
      loyaltyPoints: Number(data.loyaltyPoints) || 0,
    });
    return doc.toObject();
  }

  async updateCustomerById(id, data = {}) {
    const updates = {};
    if (data.name !== undefined) updates.name = data.name.toString().trim();
    if (data.phone !== undefined) updates.phone = data.phone.toString().trim();
    if (data.address !== undefined) updates.address = data.address.toString().trim();
    if (data.notes !== undefined) updates.notes = data.notes.toString().trim();
    if (data.loyaltyCardNumber !== undefined) {
      const c = data.loyaltyCardNumber.toString().trim();
      updates.loyaltyCardNumber = c || null;
    }
    return await Customer.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
  }

  async deleteCustomerById(id) {
    const deleted = await Customer.findByIdAndDelete(id);
    if (!deleted) return null;
    await recordSyncDeletion('customer', id);
    return { deletedId: id };
  }
}

module.exports = new ReportService();
