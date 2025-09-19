const Cart = require("../../models/cardModel"); 
const { responseReturn } = require('../../utiles/response');
const mongoose = require('mongoose');
const Product = require('../../models/productModel');
const wishlistModel = require('../../models/wishlistModel');
const { ObjectId } = require('mongodb'); // Add this at top

// Then use:

class CartController { 
    // Add product to cart
    add_to_cart = async (req, res) => { 
        const { userId, productId, quantity, color, size } = req.body;

        try {
            // 1. Input validation
            if (!userId || !productId || !quantity || !color || !size) {
                return responseReturn(res, 400, { error: 'Missing required fields: userId, productId, quantity, color, or size.' });
            }

            if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(productId)) {
                return responseReturn(res, 400, { error: 'Invalid userId or productId format.' });
            }

            const product = await Product.findById(productId);
            if (!product) {
                return responseReturn(res, 404, { error: 'Product not found.' });
            }

            // 2. Check product stock for the specific color and size
            const colorVariant = product.stock.find(v => v.colorName === color);
            if (!colorVariant) {
                return responseReturn(res, 400, { error: `Color variant '${color}' not found for this product.` });
            }

            const sizeVariant = colorVariant.sizes.find(s => s.size === size);
            if (!sizeVariant) {
                return responseReturn(res, 400, { error: `Size '${size}' not found for color '${color}'.` });
            }

            // Ensure requested quantity does not exceed available stock
            if (sizeVariant.quantity < quantity) {
                return responseReturn(res, 400, { error: `Insufficient stock for selected size '${size}' (Available: ${sizeVariant.quantity}).` });
            }

            let userCart = await Cart.findOne({ userId });

            if (!userCart) {
                // If user doesn't have a cart, create a new one
                userCart = await Cart.create({ userId, items: [] });
            }

            // Find if the exact product (productId, color, size) already exists in the cart
            const existingCartItemIndex = userCart.items.findIndex(item =>
                item.productId.equals(productId) && item.color === color && item.size === size
            );

            if (existingCartItemIndex > -1) {
                // If it exists, update the quantity
                const existingItem = userCart.items[existingCartItemIndex];
                const newQuantity = existingItem.quantity + quantity;

                if (newQuantity > sizeVariant.quantity) {
                    return responseReturn(res, 400, { error: `Adding this quantity exceeds available stock. Current in cart: ${existingItem.quantity}, Available: ${sizeVariant.quantity}.` });
                }
                existingItem.quantity = newQuantity;
                userCart.items[existingCartItemIndex] = existingItem; // Update the item in the array
                await userCart.save();
                return responseReturn(res, 200, { message: 'Product quantity updated in cart successfully', cart: userCart });
            } else {
                // If it does not exist, add a new item to the cart's items array
                const newCartItem = {
                    productId,
                    quantity,
                    color,
                    size,
                    name: product.name,
                    price: product.price,
                    image: product.images && product.images.length > 0 ? product.images[0] : null, // Assuming product.images is an array
                    brand: product.brand,
                    discount: product.discount,
                    shopName: product.shopName,
                    sellerId: product.sellerId
                };
                userCart.items.push(newCartItem);
                await userCart.save();
                return responseReturn(res, 201, { message: 'Product added to cart successfully', cart: userCart });
            }
        } catch (error) {
            console.error('Error adding to cart:', error);
            return responseReturn(res, 500, { error: 'Internal server error.' });
        }
    };                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          
get_card_products = async (req, res) => {
    const { userId } = req.params;
    try {
        // First find the user's cart
        const userCart = await Cart.findOne({ userId: new ObjectId(userId) });
        
        if (!userCart) {
            return responseReturn(res, 200, {
                card_products: [],
                price: 0,
                card_product_count: 0,
                shipping_fee: 0,
                outOfStockProduct: [],
                buy_product_item: 0
            });
        }

        // Get all product IDs from cart items
        const productIds = userCart.items.map(item => item.productId);

        // Fetch products with necessary fields
        const products = await Product.find(
            { _id: { $in: productIds } },
            { 
                name: 1,
                images: 1,
                price: 1,
                discount: 1,
                brand: 1,
                shopName: 1,
                sellerId: 1,
                stock: 1
            }
        );

        // Create product map for quick access
        const productMap = {};
        products.forEach(product => {
            productMap[product._id] = product;
        });

        // Process each cart item
        const processedCartItems = userCart.items.map(item => {
            const product = productMap[item.productId];
            let totalStock = 0;
            
            if (product) {
                // Calculate total stock for the product
                totalStock = product.stock.reduce((total, color) => {
                    return total + color.sizes.reduce((sum, size) => sum + size.quantity, 0);
                }, 0);
            }
            
            return {
                ...item.toObject(),
                productInfo: product ? {
                    ...product.toObject(),
                    totalStock
                } : null
            };
        });

        // Rest of your processing logic remains the same...
        let buy_product_item = 0;
        let calculatePrice = 0;
        let card_product_count = 0;

        const outOfStockProduct = [];
        const stockProduct = [];

        processedCartItems.forEach(item => {
            card_product_count += item.quantity;
            
            if (!item.productInfo) {
                outOfStockProduct.push(item);
                return;
            }

            // Check specific variant stock
            const colorVariant = item.productInfo.stock.find(v => v.colorName === item.color);
            const sizeVariant = colorVariant?.sizes.find(s => s.size === item.size);
            const variantStock = sizeVariant?.quantity || 0;

            if (variantStock < item.quantity) {
                outOfStockProduct.push(item);
            } else {
                stockProduct.push(item);
                buy_product_item += item.quantity;

                const { price, discount } = item.productInfo;
                const discountedPrice = discount !== 0 
                    ? price - Math.floor((price * discount) / 100)
                    : price;
                calculatePrice += item.quantity * discountedPrice;
            }
        });

        // Group by seller
        const sellerGroups = {};
        stockProduct.forEach(item => {
            const sellerId = item.productInfo.sellerId.toString();
            if (!sellerGroups[sellerId]) {
                sellerGroups[sellerId] = {
                    sellerId,
                    shopName: item.productInfo.shopName,
                    price: 0,
                    products: []
                };
            }

            const product = item.productInfo;
            const discountedPrice = product.discount !== 0 
                ? product.price - Math.floor((product.price * product.discount) / 100)
                : product.price;
            const commission = 5; // 5% commission
            const priceAfterCommission = discountedPrice - Math.floor((discountedPrice * commission) / 100);
            const totalPrice = priceAfterCommission * item.quantity;

            sellerGroups[sellerId].price += totalPrice;
            sellerGroups[sellerId].products.push({
                _id: item._id,
                quantity: item.quantity,
                color: item.color,
                size: item.size,
                productInfo: product
            });
        });

        const groupedProducts = Object.values(sellerGroups);

        responseReturn(res, 200, {
            card_products: groupedProducts,
            price: calculatePrice,
            card_product_count,
            shipping_fee: 85 * groupedProducts.length,
            outOfStockProduct,
            buy_product_item
        });

    } catch (error) {
        console.error('get_card_products error:', error.message);
        responseReturn(res, 500, { error: 'Internal server error' });
    }
}


    // Delete cart product
delete_cart_product = async (req, res) => {
    const { cartItemId } = req.params; // Only expect cartItemId from params
    const userId = req.user.id; // Get userId from the authenticated user (populated by middleware)

    try {
        // Input validation for cartItemId only
        if (!mongoose.Types.ObjectId.isValid(cartItemId)) {
            return responseReturn(res, 400, { error: 'Invalid cart item ID' }); // More specific error
        }
        if (!mongoose.Types.ObjectId.isValid(userId)) { // Validate userId obtained from token
            return responseReturn(res, 401, { error: 'Invalid user ID from token' });
        }

        // Find user's cart
        const userCart = await Cart.findOne({ userId });
        if (!userCart) {
            return responseReturn(res, 404, { message: 'Cart not found for this user' });
        }

        // Find item index
        const itemIndex = userCart.items.findIndex(item => 
            item._id.toString() === cartItemId
        );

        if (itemIndex === -1) {
            return responseReturn(res, 404, { message: 'Item not found in cart' });
        }

        // Remove item
        const [removedItem] = userCart.items.splice(itemIndex, 1);
        await userCart.save();

        // Restore stock (existing logic is fine)
        const product = await Product.findById(removedItem.productId);
        if (product) {
            const stockUpdate = product.stock.map(variant => {
                if (variant.colorName === removedItem.color) {
                    return {
                        ...variant,
                        sizes: variant.sizes.map(size => {
                            if (size.size === removedItem.size) {
                                return { 
                                    ...size, 
                                    quantity: size.quantity + removedItem.quantity 
                                };
                            }
                            return size;
                        })
                    };
                }
                return variant;
            });
            await Product.findByIdAndUpdate(product._id, { stock: stockUpdate });
        }

        return responseReturn(res, 200, { 
            message: 'Item removed', 
            cartItemId 
        });
    } catch (error) {
        console.error('Delete error:', error);
        return responseReturn(res, 500, { error: 'Server error' });
    }
};
    // Increase quantity
    quantity_inc = async (req, res) => {
        const { userId, cartItemId } = req.params; // Using cartItemId as the parameter name

        try {
            if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(cartItemId)) {
                return responseReturn(res, 400, { error: 'Invalid userId or cart item ID format.' });
            }

            const userCart = await Cart.findOne({ userId }).populate({
                path: 'items.productId',
                model: 'Product'
            });

            if (!userCart) {
                return responseReturn(res, 404, { error: 'User  cart not found.' });
            }

            const cartItemIndex = userCart.items.findIndex(item => item._id.equals(cartItemId));
            if (cartItemIndex === -1) {
                return responseReturn(res, 404, { error: 'Cart item not found.' });
            }

            const cartItem = userCart.items[cartItemIndex];
            if (!cartItem.productId) {
                return responseReturn(res, 404, { error: 'Associated product not found for this cart item.' });
            }
            const product = cartItem.productId;

            const colorVariant = product.stock.find(v => v.colorName === cartItem.color);
            const sizeVariant = colorVariant?.sizes.find(s => s.size === cartItem.size);

            if (!sizeVariant || sizeVariant.quantity <= cartItem.quantity) {
                return responseReturn(res, 400, { error: 'Cannot increase quantity, insufficient stock.' });
            }

            cartItem.quantity += 1;
            userCart.items[cartItemIndex] = cartItem; // Update the item in the array
            await userCart.save();

            // Decrease product stock
            const stockToUpdate = product.stock.map(v => {
                if (v.colorName === cartItem.color) {
                    return {
                        ...v,
                        sizes: v.sizes.map(s => {
                            if (s.size === cartItem.size) {
                                return { ...s, quantity: s.quantity - 1 };
                            }
                            return s;
                        })
                    };
                }
                return v;
            });
            await Product.findByIdAndUpdate(product._id, { stock: stockToUpdate });

            return responseReturn(res, 200, { message: 'Quantity increased successfully.', cartItem });
        } catch (error) {
            console.error('Error increasing quantity:', error);
            return responseReturn(res, 500, { error: 'Internal server error.' });
        }
    };

    // Decrease quantity
    quantity_dec = async (req, res) => {
        const { userId, cartItemId } = req.params; // Using cartItemId as the parameter name

        try {
            if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(cartItemId)) {
                return responseReturn(res, 400, { error: 'Invalid userId or cart item ID format.' });
            }

            const userCart = await Cart.findOne({ userId }).populate({
                path: 'items.productId',
                model: 'Product'
            });

            if (!userCart) {
                return responseReturn(res, 404, { error: 'User  cart not found.' });
            }

            const cartItemIndex = userCart.items.findIndex(item => item._id.equals(cartItemId));
            if (cartItemIndex === -1) {
                return responseReturn(res, 404, { error: 'Cart item not found.' });
            }

            const cartItem = userCart.items[cartItemIndex];
            if (!cartItem.productId) {
                return responseReturn(res, 404, { error: 'Associated product not found for this cart item.' });
            }

            if (cartItem.quantity <= 1) {
                return responseReturn(res, 400, { error: 'Quantity cannot be less than 1. Consider removing the item.' });
            }

            cartItem.quantity -= 1;
            userCart.items[cartItemIndex] = cartItem; // Update the item in the array
            await userCart.save();

            // Increase product stock (return to inventory)
            const product = cartItem.productId;
            const stockToUpdate = product.stock.map(v => {
                if (v.colorName === cartItem.color) {
                    return {
                        ...v,
                        sizes: v.sizes.map(s => {
                            if (s.size === cartItem.size) {
                                return { ...s, quantity: s.quantity + 1 };
                            }
                            return s;
                        })
                    };
                }
                return v;
            });
            await Product.findByIdAndUpdate(product._id, { stock: stockToUpdate });

            return responseReturn(res, 200, { message: 'Quantity decreased successfully.', cartItem });
        } catch (error) {
            console.error('Error decreasing quantity:', error);
            return responseReturn(res, 500, { error: 'Internal server error.' });
        }
    };

    // Wishlist methods
    add_to_wishlist = async (req, res) => {
        const { userId, productId, name, price, image, discount, rating, slug } = req.body;
        try {
            if (!userId || !productId) {
                return responseReturn(res, 400, { error: 'Missing userId or productId.' });
            }
            if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(productId)) {
                return responseReturn(res, 400, { error: 'Invalid userId or productId format.' });
            }

            const existingWishlist = await wishlistModel.findOne({ userId, productId });
            if (existingWishlist) {
                return responseReturn(res, 409, { message: 'Product already in wishlist.' });
            }

            const newWishlistItem = await wishlistModel.create({
                userId, productId, name, price, image, discount, rating, slug
            });
            return responseReturn(res, 201, { message: 'Product added to wishlist.', wishlistItem: newWishlistItem });
        } catch (error) {
            console.error('Error adding to wishlist:', error);
            return responseReturn(res, 500, { error: 'Internal server error.' });
        }
    };

    get_wishlist_products = async (req, res) => {
        const { userId } = req.params;
        try {
            if (!mongoose.Types.ObjectId.isValid(userId)) {
                return responseReturn(res, 400, { error: 'Invalid userId format.' });
            }
            const wishlists = await wishlistModel.find({ userId });
            return responseReturn(res, 200, { wishlists, wishlistCount: wishlists.length });
        } catch (error) {
            console.error('Error fetching wishlist products:', error);
            return responseReturn(res, 500, { error: 'Internal server error.' });
        }
    };

    remove_wishlist = async (req, res) => {
        const { wishlistId } = req.params;
        try {
            if (!mongoose.Types.ObjectId.isValid(wishlistId)) {
                return responseReturn(res, 400, { error: 'Invalid wishlistId format.' });
            }
            const deletedItem = await wishlistModel.findByIdAndDelete(wishlistId);
            if (!deletedItem) {
                return responseReturn(res, 404, { message: 'Wishlist item not found.' });
            }
            return responseReturn(res, 200, { message: 'Item removed from wishlist.' });
        } catch (error) {
            console.error('Error removing from wishlist:', error);
            return responseReturn(res, 500, { error: 'Internal server error.' });
        }
    };
}

module.exports = new CartController();
