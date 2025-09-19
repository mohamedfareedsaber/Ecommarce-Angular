const mongoose = require("mongoose");
const authOrderModel = require("../../models/authOrder");
const CustomerOrderModel = require("../../models/customerOrder");
const myShopWallet = require("../../models/myShopWallet");
const sellerWallet = require("../../models/sellerWallet");
const Product = require("../../models/productModel");
const { responseReturn } = require("../../utiles/response");
const moment = require("moment");
const stripe = require("stripe")(process.env.stripe_key);
const Cart = require("../../models/cardModel");

class orderController {
    constructor() {
        this.statusCodes = {
            pending: "1",
            processing: "2",
            confirmed: "3",
            warehouse: "4",
            cancelled: "5",
            shipped: "6",
            delivered: "7",
        };
    }

    getCurrentStatus(statusHistory) {
        if (!statusHistory || statusHistory.length === 0) {
            return "unknown";
        }
        return statusHistory[statusHistory.length - 1].status;
    }

    async generateInvoiceNumber(prefix, currentStatus, isAuthOrder = false) {
        try {
            const statusCode = this.statusCodes[currentStatus] || "0";
            const Model = isAuthOrder ? authOrderModel : CustomerOrderModel;
            const orderCount = await Model.countDocuments({});
            const counter = String(orderCount + 1).padStart(5, "0");
            return `${prefix}-${statusCode}-${counter}`;
        } catch (error) {
            console.error("generateInvoiceNumber error:", error.message);
            return `${prefix}-${Date.now()}`;
        }
    }

    async paymentCheck(orderId) {
        try {
            const order = await CustomerOrderModel.findById(orderId);
            if (!order) return false;

            if (order.payment_status === "unpaid") {
                const cancelledStatus = { status: "cancelled", date: new Date() };
                await CustomerOrderModel.findByIdAndUpdate(
                    orderId,
                    {
                        $push: { statusHistory: cancelledStatus },
                        payment_status: "cancelled",
                        delivery_status: "cancelled"
                    },
                    { new: true }
                );

                await authOrderModel.updateMany(
                    { orderId: new mongoose.Types.ObjectId(orderId) },
                    { 
                        $push: { statusHistory: cancelledStatus }, 
                        payment_status: "cancelled",
                        delivery_status: "cancelled"
                    }
                );
            }
            return true;
        } catch (error) {
            console.error("paymentCheck error:", error);
            return false;
        }
    }

    async reduceProductQuantity(productId, quantity, colorName, size) {
        if (!productId) throw new Error("Product ID is required");

        const product = await Product.findById(productId);
        if (!product) throw new Error(`Product with ID ${productId} not found`);

        const colorStock = product.stock.find((v) => v.colorName === colorName);
        if (!colorStock)
            throw new Error(`Color ${colorName} not found for product ${productId}`);

        const sizeItem = colorStock.sizes.find((s) => s.size === size);
        if (!sizeItem)
            throw new Error(`Size ${size} not found for color ${colorName}`);

        if (sizeItem.quantity < quantity) {
            throw new Error(
                `Insufficient stock for ${colorName}/${size} (available: ${sizeItem.quantity})`
            );
        }

        sizeItem.quantity -= quantity;
        await product.save();
    }

async place_order(req, res) {
    const { price, products, shipping_fee, shippingInfo, userId } = req.body;
    const tempDate = moment().format("LLL");
    const initialStatus = "pending";
    const initialHistory = [{ status: initialStatus, date: new Date() }];

    try {
        // Flatten products for customer order
        const allProducts = products.flatMap(group => 
            group.products.map(p => ({
                productId: p._id || p.productId,
                quantity: p.quantity,
                color: p.color,
                size: p.size,
                price: p.price,
                discount: p.discount,
                name: p.name,
                image: p.image
            }))
        );

        const custInvoiceNumber = await this.generateInvoiceNumber(
            "CUST",
            initialStatus,
            false
        );

        // Create customer order with flattened products
        const order = await CustomerOrderModel.create({
            price,
            shipping_fee,
            shippingInfo,
            customerId: new mongoose.Types.ObjectId(userId),
            payment_status: "unpaid",
            products: allProducts,
            statusHistory: initialHistory,
            date: tempDate,
            invoiceNumber: custInvoiceNumber,
            delivery_status: initialStatus
        });

        const cartItemsToRemove = [];

        for (const productGroup of products) {
            const authInvoiceNumber = await this.generateInvoiceNumber(
                "AUTH",
                initialStatus,
                true
            );

            const sellerSubTotalPrice = productGroup.products.reduce((acc, item) => {
                const finalPrice = item.price - (item.price * (item.discount || 0) / 100);
                return acc + (finalPrice * item.quantity);
            }, 0);

            // Create auth order with product group
            await authOrderModel.create({
                orderId: order._id,
                sellerId: new mongoose.Types.ObjectId(productGroup.sellerId),
                products: productGroup.products.map(p => ({
                    productId: p._id || p.productId,
                    quantity: p.quantity,
                    color: p.color,
                    size: p.size,
                    price: p.price,
                    discount: p.discount,
                    name: p.name,
                    image: p.image
                })),
                price: sellerSubTotalPrice,
                payment_status: "unpaid",
                shippingInfo: shippingInfo,
                statusHistory: initialHistory,
                date: tempDate,
                invoiceNumber: authInvoiceNumber,
                delivery_status: initialStatus
            });

            for (const productInfo of productGroup.products) {
                const productId = productInfo._id || productInfo.productId;
                
                if (!productId) {
                    console.error("❌ Missing product ID:", productInfo);
                    continue;
                }

                await this.reduceProductQuantity(
                    productId,
                    productInfo.quantity,
                    productInfo.color,
                    productInfo.size
                );

                cartItemsToRemove.push({
                    productId: new mongoose.Types.ObjectId(productId),
                    color: productInfo.color,
                    size: productInfo.size
                });
            }
        }

        // Remove ordered items from cart - FIXED
        if (cartItemsToRemove.length > 0) {
            const userCart = await Cart.findOne({ userId: new mongoose.Types.ObjectId(userId) });
            
            if (userCart) {
                // Create a map for efficient lookup
                const itemsToRemoveMap = new Map();
                cartItemsToRemove.forEach(item => {
                    const key = `${item.productId.toString()}-${item.color}-${item.size}`;
                    itemsToRemoveMap.set(key, true);
                });

                // Filter out items that were ordered
                userCart.items = userCart.items.filter(item => {
                    const key = `${item.productId.toString()}-${item.color}-${item.size}`;
                    return !itemsToRemoveMap.has(key);
                });

                await userCart.save();
            }
        }

        return responseReturn(res, 201, {
            message: "Order placed successfully",
            orderId: order._id,
            invoiceNumber: custInvoiceNumber,
        });
    } catch (err) {
        console.error("❌ place_order error:", err);
        return responseReturn(res, 500, { message: "Order placement failed" });
    }
}

    async get_customer_dashboard_data(req, res) {
        const { userId } = req.params;
        try {
            const recentOrders = await CustomerOrderModel
                .find({ customerId: new mongoose.Types.ObjectId(userId) })
                .sort({ createdAt: -1 })
                .limit(5);

            const allOrders = await CustomerOrderModel.find({
                customerId: new mongoose.Types.ObjectId(userId),
            });

            let pendingOrder = 0;
            let cancelledOrder = 0;

            allOrders.forEach((order) => {
                const currentStatus = this.getCurrentStatus(order.statusHistory);
                if (currentStatus === "pending") pendingOrder++;
                if (currentStatus === "cancelled") cancelledOrder++;
            });

            return responseReturn(res, 200, {
                recentOrders,
                pendingOrder,
                cancelledOrder,
                totalOrder: allOrders.length,
            });
        } catch (error) {
            console.error("get_customer_dashboard_data error:", error.message);
            return responseReturn(res, 500, { message: "Internal server error" });
        }
    }

    async cash_payment(req, res) {
        const { orderId } = req.body;

        if (!orderId) {
            return responseReturn(res, 400, { message: "Order ID is required." });
        }

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return responseReturn(res, 400, { message: "Invalid Order ID format." });
        }

        try {
            const order = await CustomerOrderModel.findById(orderId);
            if (!order) {
                return responseReturn(res, 404, { message: "Order not found." });
            }

            const statusUpdate = { status: 'pending', date: new Date() };

            // Update customer order
            const updatedCustomerOrder = await CustomerOrderModel.findByIdAndUpdate(
                orderId,
                {
                    payment_status: 'cash',
                    payment_method: 'cash',
                    $push: { statusHistory: statusUpdate },
                },
                { new: true }
            );

            // Update all related seller orders
            await authOrderModel.updateMany(
                { orderId: new mongoose.Types.ObjectId(orderId) },
                {
                    payment_status: 'cash',
                    $push: { statusHistory: statusUpdate }
                }
            );

            return responseReturn(res, 200, {
                message: "Cash payment processed successfully.",
                order: updatedCustomerOrder
            });

        } catch (error) {
            console.error("cash_payment error:", error);
            return responseReturn(res, 500, { 
                message: "Failed to process cash payment due to server error." 
            });
        }
    }

  // Current get_orders method in orderController.js
async get_orders(req, res) {
        const { customerId, status } = req.params;

        if (!mongoose.Types.ObjectId.isValid(customerId)) {
            return responseReturn(res, 400, { message: "Invalid Customer ID" });
        }

        try {
            const pipeline = [
                // 1. Match by customerId first for efficiency
                { $match: { customerId: new mongoose.Types.ObjectId(customerId) } },
                
                // 2. Unwind the statusHistory array
                { $unwind: "$statusHistory" },

                // 3. Sort by date within each order's history to get the latest status on top
                { $sort: { "statusHistory.date": -1 } },

                // 4. Group by order _id to get the first (latest) statusHistory entry
                {
                    $group: {
                        _id: "$_id",
                        // Keep all fields from the original order
                        // This uses $first to pick the values from the first (latest) document after sorting
                        price: { $first: "$price" },
                        shipping_fee: { $first: "$shipping_fee" },
                        shippingInfo: { $first: "$shippingInfo" },
                        customerId: { $first: "$customerId" },
                        payment_status: { $first: "$payment_status" },
                        products: { $first: "$products" },
                        statusHistory: { $push: "$statusHistory" }, 
                        latestStatus: { $first: "$statusHistory.status" },
                        date: { $first: "$date" },
                        invoiceNumber: { $first: "$invoiceNumber" },

                        createdAt: { $first: "$createdAt" }, 
                        updatedAt: { $first: "$updatedAt" }
                    },
                },
                {
                    $match: status === "all" ? {} : { latestStatus: status }
                },
                { $sort: { createdAt: -1 } },
                {
                    $project: {
                        _id: 1,
                        price: 1,
                        shipping_fee: 1,
                        shippingInfo: 1,
                        customerId: 1,
                        payment_status: 1,
                        products: 1,
                        statusHistory: 1,
                        delivery_status: "$latestStatus", // Use latestStatus as the primary status display
                        date: 1,
                        invoiceNumber: 1,
                        createdAt: 1,
                        updatedAt: 1
                    }
                }
            ];

            const orders = await CustomerOrderModel.aggregate(pipeline);
           
            return responseReturn(res, 200, { orders });
        } catch (error) {
            console.error("get_orders error:", error.message);
            return responseReturn(res, 500, { message: "Internal server error" });
        }
    }

    async get_order(req, res) {
        const { orderId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return responseReturn(res, 400, { message: "Invalid Order ID" });
        }

        try {
            const order = await CustomerOrderModel.findById(orderId);
            if (!order) {
                return responseReturn(res, 404, { message: "Order not found" });
            }
            return responseReturn(res, 200, { order });
        } catch (error) {
            console.error("get_order error:", error.message);
            return responseReturn(res, 500, { message: "Internal server error" });
        }
    }

 async seller_update_payment_status(req, res) {
    const { orderId } = req.params;
    const { payment_status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        return responseReturn(res, 400, { message: "Invalid Order ID" });
    }

    try {
        const session = await mongoose.startSession();
        session.startTransaction();
        
        try {
            // 1. Update seller's authOrder
            const authOrder = await authOrderModel.findById(orderId).session(session);
            if (!authOrder) {
                throw new Error("Seller order not found");
            }

            const previousPaymentStatus = authOrder.payment_status;
            authOrder.payment_status = payment_status;
    
            await authOrder.save({ session });

            // 2. Update corresponding customer order
            const customerOrder = await CustomerOrderModel.findById(authOrder.orderId).session(session);
            if (!customerOrder) {
                throw new Error("Main customer order not found");
            }

            // Update customer order payment status if all seller orders are paid
            const allSellerOrders = await authOrderModel.find({ 
                orderId: customerOrder._id 
            }).session(session);

            const allPaid = allSellerOrders.every(order => 
                order.payment_status === 'paid' || 
                (order._id.equals(authOrder._id) && payment_status === 'paid')
            );

            if (allPaid) {
                customerOrder.payment_status = 'paid';
                await customerOrder.save({ session });
            }

            // 3. Credit wallets if status changed to paid
            if (previousPaymentStatus !== 'paid' && payment_status === 'paid') {
                const now = moment();
                const manth = now.format("M");
                const year = now.format("YYYY");

                // Credit seller's wallet
                await sellerWallet.create([{
                    sellerId: authOrder.sellerId.toString(),
                    amount: authOrder.price,
                    manth,
                    year,
                    orderId: authOrder._id
                }], { session });

                // Credit admin wallet if all orders are paid
                if (allPaid) {
                    await myShopWallet.create([{
                        amount: customerOrder.price,
                        manth,
                        year,
                        orderId: customerOrder._id
                    }], { session });
                }
            }

            await session.commitTransaction();
            return responseReturn(res, 200, {
                message: "Payment status updated",
                authOrder,
            });
        } catch (error) {
            await session.abortTransaction();
            throw error;
        } finally {
            session.endSession();
        }
    } catch (err) {
        console.error("seller_update_payment_status error:", err.message);
        return responseReturn(res, 500, { 
            message: err.message || "Internal server error" 
        });
    }
}

   async get_admin_orders(req, res) {
        let { page, parPage, searchValue } = req.query;
        page = parseInt(page) || 1;
        parPage = parseInt(parPage) || 10;
        const skipPage = parPage * (page - 1);

        try {
            let matchStage = {};
            if (searchValue && searchValue.trim() !== "") {
                matchStage = {
                    $or: [
                        { invoiceNumber: { $regex: searchValue, $options: "i" } },
                        { "shippingInfo.name": { $regex: searchValue, $options: "i" } },
                    ],
                };
            }

            const orders = await CustomerOrderModel.aggregate([
                { $match: matchStage },
                {
                    $lookup: {
                        from: "authororders",
                        localField: "_id",
                        foreignField: "orderId",
                        as: "suborders",
                    },
                },
                { $sort: { createdAt: -1 } },
                { $skip: skipPage },
                { $limit: parPage },
            ]);

            const totalOrder = await CustomerOrderModel.countDocuments(matchStage);

            return responseReturn(res, 200, { orders, totalOrder });
        } catch (error) {
            console.error("get_admin_orders error:", error.message);
            return responseReturn(res, 500, { message: "Internal server error" });
        }
    }


async get_admin_order(req, res) {
    const { orderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        return responseReturn(res, 400, { message: "Invalid Order ID" });
    }

    try {
        const order = await CustomerOrderModel.findById(orderId)
            .populate('products.productId', 'name price discount images brand') 
            .lean(); 

        if (!order) {
            return responseReturn(res, 404, { message: "Main Customer Order not found" });
        }


        const suborders = await authOrderModel.find({ orderId: order._id })
            .populate('products.productId', 'name price discount images brand') 
            .populate('sellerId', 'shopName') 
            .lean(); 

        
        order.suborders = suborders;

        return responseReturn(res, 200, { order });
    } catch (error) {
        console.error("get_admin_order error:", error.message);
        return responseReturn(res, 500, { message: "Internal server error" });
    }
}

    async admin_order_status_update(req, res) {
        const { orderId } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return responseReturn(res, 400, { message: "Invalid Order ID" });
        }

        try {
            const currentCustomerOrder = await CustomerOrderModel.findById(orderId)
            if (!currentCustomerOrder) {
                return responseReturn(res, 404, { message: "Main Order not found" });
            }

            const statusUpdate = { status, date: new Date() };

            let newInvoiceNumber = currentCustomerOrder.invoiceNumber;
            if (newInvoiceNumber && this.statusCodes) {
                const parts = newInvoiceNumber.split("-");
                const newCode = this.statusCodes[status] || (parts[1] ? parts[1] : 'UNK');
                parts[1] = newCode;
                newInvoiceNumber = parts.join("-");
            }

            const updatedCustomerOrder = await CustomerOrderModel.findByIdAndUpdate(
                orderId,
                {
                    $push: { statusHistory: statusUpdate },
                    invoiceNumber: newInvoiceNumber,
                    delivery_status: status
                },
                { new: true }
            );

            return responseReturn(res, 200, {
                message: "Main order status and invoice number updated successfully",
                order: updatedCustomerOrder,
            });
        } catch (error) {
            console.error("admin_order_status_update error:", error.message);
            return responseReturn(res, 500, {
                message: "Failed to update main order status or invoice number",
            });
        }
    }

       async get_seller_orders(req, res) {
        const { sellerId } = req.params;
        let { page, parPage, searchValue } = req.query;

        page = parseInt(page) || 1;
        parPage = parseInt(parPage) || 10;
        const skipPage = parPage * (page - 1);

        if (!mongoose.Types.ObjectId.isValid(sellerId)) {
            return responseReturn(res, 400, { message: "Invalid Seller ID" });
        }

        try {
            const sellerObjectId = new mongoose.Types.ObjectId(sellerId);

            let matchStage = { sellerId: sellerObjectId };

            if (searchValue && searchValue.trim() !== "") {
                matchStage.$or = [
                    { invoiceNumber: { $regex: searchValue, $options: "i" } },
                    { "products.productInfo.name": { $regex: searchValue, $options: "i" } }, // this depends on schema structure
                ];
            }

            const orders = await authOrderModel.find(matchStage)
                .sort({ createdAt: -1 })
                .skip(skipPage)
                .limit(parPage)
                .populate({
                    path: 'products.productId',
                    select: 'name price discount images brand',
                })
                .populate({
                    path: 'orderId',
                    select: 'invoiceNumber shippingInfo userId', // Optional: add more if needed
                })
                .exec();

            const totalOrder = await authOrderModel.countDocuments(matchStage);

            return responseReturn(res, 200, { orders, totalOrder });
        } catch (error) {
            console.error("get_seller_orders error:", error.message);
            return responseReturn(res, 500, { message: "Internal server error" });
        }
    }

      async get_seller_order(req, res) {
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return responseReturn(res, 400, { message: "Invalid Order ID" });
        }

        try {
            const order = await authOrderModel.findById(orderId)
                .populate({
                    path: 'products.productId',
                    select: 'name price discount images brand',
                })
                .populate({
                    path: 'orderId',
                    select: 'invoiceNumber shippingInfo userId',
                })
                .exec();

            if (!order) {
                return responseReturn(res, 404, { message: "Order not found" });
            }

            return responseReturn(res, 200, { order });
        } catch (error) {
            console.error("get_seller_order error:", error.message);
            return responseReturn(res, 500, { message: "Internal server error" });
        }
    }

    async seller_order_status_update(req, res) {
        const { orderId } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return responseReturn(res, 400, { message: "Invalid Order ID" });
        }

        try {
            const currentOrder = await authOrderModel.findById(orderId);
            if (!currentOrder) {
                return responseReturn(res, 404, { message: "Order not found" });
            }

            const statusUpdate = { status, date: new Date() };

            const parts = currentOrder.invoiceNumber.split("-");
            const newCode = this.statusCodes[status] || parts[1];
            parts[1] = newCode;
            const newInvoiceNumber = parts.join("-");

            const updated = await authOrderModel.findByIdAndUpdate(
                orderId,
                {
                    $push: { statusHistory: statusUpdate },
                    invoiceNumber: newInvoiceNumber,
                    delivery_status: status
                },
                { new: true }
            );

            return responseReturn(res, 200, {
                message: "Order status change successful",
                authOrder: updated,
            });
        } catch (error) {
            console.error("seller_order_status_update error:", error.message);
            return responseReturn(res, 500, { message: "Internal server error" });
        }
    }

    async create_payment(req, res) {
        const { price } = req.body;
        if (typeof price !== "number" || price <= 0) {
            return responseReturn(res, 400, { message: "Invalid price amount" });
        }

        try {
            const payment = await stripe.paymentIntents.create({
                amount: Math.round(price * 100),
                currency: "usd",
                automatic_payment_methods: { enabled: true },
            });
            return responseReturn(res, 200, { clientSecret: payment.client_secret });
        } catch (error) {
            console.error("create_payment error:", error.message);
            return responseReturn(res, 500, { message: "Payment creation failed" });
        }
    }

async order_confirm(req, res) {
    const { orderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        return responseReturn(res, 400, { message: "Invalid Order ID" });
    }

    try {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            const objectId = new mongoose.Types.ObjectId(orderId);
            const customerOrderRecord = await CustomerOrderModel.findById(objectId).session(session);

            if (!customerOrderRecord) {
                throw new Error("Order not found");
            }

            const previousPaymentStatus = customerOrderRecord.payment_status;
            const confirmedStatusUpdate = { status: "pending", date: new Date() };

            // Update customer order
            await CustomerOrderModel.findByIdAndUpdate(
                orderId,
                {
                    payment_status: "paid",
                    $push: { statusHistory: confirmedStatusUpdate },
                },
                { new: true, session }
            );

            // Update all seller orders
            await authOrderModel.updateMany(
                { orderId: objectId },
                {
                    payment_status: "paid",
                    $push: { statusHistory: confirmedStatusUpdate },
                },
                { session }
            );

            // Only credit wallets if status changed from unpaid to paid
            if (previousPaymentStatus !== "paid") {
                await this.creditWallets(orderId, session);
            }

            await session.commitTransaction();
            return responseReturn(res, 200, {
                message: "Order confirmed successfully",
            });
        } catch (error) {
            await session.abortTransaction();
            throw error;
        } finally {
            session.endSession();
        }
    } catch (error) {
        console.error("order_confirm error:", error.message);
        return responseReturn(res, 500, { message: "Internal server error" });
    }
}

  async creditWallets(orderId) {
    try {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            const cuOrder = await CustomerOrderModel.findById(orderId).session(session);
            if (!cuOrder) {
                throw new Error(`Customer order with ID ${orderId} not found`);
            }

            // Credit admin wallet (myShopWallet)
            const now = moment();
            const manth = now.format("M");
            const year = now.format("YYYY");
            
            await myShopWallet.create([{
                amount: cuOrder.price,
                manth,
                year,
                orderId: cuOrder._id
            }], { session });

            // Credit seller wallets
            const auOrders = await authOrderModel.find({
                orderId: new mongoose.Types.ObjectId(orderId)
            }).session(session);

            for (const sub of auOrders) {
                await sellerWallet.create([{
                    sellerId: sub.sellerId,
                    amount: sub.price,
                    manth,
                    year,
                    orderId: sub._id
                }], { session });
            }

            await session.commitTransaction();
        } catch (error) {
            await session.abortTransaction();
            throw error;
        } finally {
            session.endSession();
        }
    } catch (error) {
        console.error("creditWallets error:", error.message);
        throw error;
    }
}
}

module.exports = new orderController();