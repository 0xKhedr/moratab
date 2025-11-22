import { Transaction, Payment, Contract } from '../models/index.js';
import { Types } from 'mongoose';

// Get statistics for a unit
export async function getUnitStatistics(req, res) {
    try {
        const { unitId } = req.params;
        const { compareTo } = req.query; // 'previous-period', 'previous-year', etc.

        if (!Types.ObjectId.isValid(unitId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid unit ID',
            });
        }

        const now = new Date();
        const currentYearStart = new Date(now.getFullYear(), 0, 1);
        const currentYearEnd = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
        const previousYearStart = new Date(now.getFullYear() - 1, 0, 1);
        const previousYearEnd = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59);

        // Calculate income: payments + extras + debit transactions
        const [currentPayments, previousPayments, currentTransactions, previousTransactions, contracts] = await Promise.all([
            // Current year payments
            Payment.aggregate([
                {
                    $lookup: {
                        from: 'contracts',
                        localField: 'contract',
                        foreignField: '_id',
                        as: 'contractData'
                    }
                },
                { $unwind: '$contractData' },
                {
                    $match: {
                        'contractData.unit': new Types.ObjectId(unitId),
                        'actual.date': { $gte: currentYearStart, $lte: currentYearEnd },
                        'actual': { $exists: true, $ne: null }
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalPayments: { $sum: '$actual.amount' },
                        count: { $sum: 1 }
                    }
                }
            ]),
            // Previous year payments
            Payment.aggregate([
                {
                    $lookup: {
                        from: 'contracts',
                        localField: 'contract',
                        foreignField: '_id',
                        as: 'contractData'
                    }
                },
                { $unwind: '$contractData' },
                {
                    $match: {
                        'contractData.unit': new Types.ObjectId(unitId),
                        'actual.date': { $gte: previousYearStart, $lte: previousYearEnd },
                        'actual': { $exists: true, $ne: null }
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalPayments: { $sum: '$actual.amount' },
                        count: { $sum: 1 }
                    }
                }
            ]),
            // Current year transactions
            Transaction.aggregate([
                {
                    $match: {
                        unit: new Types.ObjectId(unitId),
                        date: { $gte: currentYearStart, $lte: currentYearEnd }
                    }
                },
                {
                    $group: {
                        _id: '$type',
                        total: { $sum: '$amount' },
                        count: { $sum: 1 }
                    }
                }
            ]),
            // Previous year transactions
            Transaction.aggregate([
                {
                    $match: {
                        unit: new Types.ObjectId(unitId),
                        date: { $gte: previousYearStart, $lte: previousYearEnd }
                    }
                },
                {
                    $group: {
                        _id: '$type',
                        total: { $sum: '$amount' },
                        count: { $sum: 1 }
                    }
                }
            ]),
            // Get contracts for extras calculation
            Contract.aggregate([
                {
                    $match: {
                        unit: new Types.ObjectId(unitId),
                    }
                },
                {
                    $lookup: {
                        from: 'payments',
                        localField: '_id',
                        foreignField: 'contract',
                        as: 'payments'
                    }
                },
                {
                    $unwind: {
                        path: '$payments',
                        preserveNullAndEmptyArrays: false
                    }
                },
                {
                    $match: {
                        'payments.actual': { $exists: true, $ne: null }
                    }
                },
                {
                    $unwind: {
                        path: '$extras',
                        preserveNullAndEmptyArrays: true
                    }
                },
                {
                    $group: {
                        _id: {
                            year: { $year: '$payments.actual.date' },
                            client: '$client'
                        },
                        totalExtras: { 
                            $sum: { $ifNull: ['$extras.amount', 0] }
                        },
                        totalPayments: { $sum: '$payments.actual.amount' },
                        client: { $first: '$client' }
                    }
                }
            ])
        ]);

        // Calculate current year income and expenses
        const currentPaymentTotal = currentPayments[0]?.totalPayments || 0;
        const currentDebit = currentTransactions.find(t => t._id === 'debit')?.total || 0;
        const currentCredit = currentTransactions.find(t => t._id === 'credit')?.total || 0;
        
        // Calculate extras for current year
        const currentExtras = contracts
            .filter(c => c._id.year === now.getFullYear())
            .reduce((sum, c) => sum + (c.totalExtras || 0), 0);

        const currentIncome = currentPaymentTotal + currentExtras + currentDebit;
        const currentExpenses = currentCredit;

        // Calculate previous year income and expenses
        const previousPaymentTotal = previousPayments[0]?.totalPayments || 0;
        const previousDebit = previousTransactions.find(t => t._id === 'debit')?.total || 0;
        const previousCredit = previousTransactions.find(t => t._id === 'credit')?.total || 0;
        
        const previousExtras = contracts
            .filter(c => c._id.year === now.getFullYear() - 1)
            .reduce((sum, c) => sum + (c.totalExtras || 0), 0);

        const previousIncome = previousPaymentTotal + previousExtras + previousDebit;
        const previousExpenses = previousCredit;

        // Calculate Profit & Loss
        const currentProfit = currentIncome - currentExpenses;
        const previousProfit = previousIncome - previousExpenses;

        // Calculate Net Profit Margin
        const currentNetProfitMargin = currentIncome > 0 ? (currentProfit / currentIncome) * 100 : 0;
        const previousNetProfitMargin = previousIncome > 0 ? (previousProfit / previousIncome) * 100 : 0;

        // Calculate Business Growth (income growth)
        const businessGrowth = previousIncome > 0 
            ? ((currentIncome - previousIncome) / previousIncome) * 100 
            : currentIncome > 0 ? 100 : 0;

        // Top customers by sales (based on payments + extras)
        const topCustomers = contracts
            .filter(c => c._id.year === now.getFullYear())
            .map(c => ({
                client: c.client,
                totalSales: c.totalPayments + (c.totalExtras || 0)
            }))
            .sort((a, b) => b.totalSales - a.totalSales)
            .slice(0, 10);

        // Remove duplicates and sum by client
        const customerMap = new Map();
        topCustomers.forEach(customer => {
            if (customerMap.has(customer.client)) {
                customerMap.set(customer.client, customerMap.get(customer.client) + customer.totalSales);
            } else {
                customerMap.set(customer.client, customer.totalSales);
            }
        });

        const uniqueTopCustomers = Array.from(customerMap.entries())
            .map(([client, totalSales]) => ({ client, totalSales }))
            .sort((a, b) => b.totalSales - a.totalSales)
            .slice(0, 10);

        res.status(200).json({
            status: 'success',
            message: 'Statistics fetched successfully',
            data: {
                currentYear: now.getFullYear(),
                businessGrowth: {
                    value: businessGrowth.toFixed(2),
                    comparison: 'vs. previous year',
                    currentIncome,
                    previousIncome
                },
                profitAndLoss: {
                    current: {
                        income: currentIncome,
                        expenses: currentExpenses,
                        profit: currentProfit
                    },
                    previous: {
                        income: previousIncome,
                        expenses: previousExpenses,
                        profit: previousProfit
                    }
                },
                netProfitMargin: {
                    current: currentNetProfitMargin.toFixed(2),
                    previous: previousNetProfitMargin.toFixed(2),
                    change: (currentNetProfitMargin - previousNetProfitMargin).toFixed(2)
                },
                topCustomers: uniqueTopCustomers,
                yearComparison: {
                    currentYear: {
                        year: now.getFullYear(),
                        income: currentIncome,
                        expenses: currentExpenses,
                        profit: currentProfit
                    },
                    previousYear: {
                        year: now.getFullYear() - 1,
                        income: previousIncome,
                        expenses: previousExpenses,
                        profit: previousProfit
                    },
                    incomeChange: previousIncome > 0 
                        ? ((currentIncome - previousIncome) / previousIncome * 100).toFixed(2)
                        : currentIncome > 0 ? '100.00' : '0.00'
                }
            }
        });
    } catch (error) {
        console.error('Statistics error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch statistics',
            error: error.message,
        });
    }
}
