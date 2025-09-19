const formidable = require('formidable')
const cloudinary = require('cloudinary').v2
const productModel = require('../../models/productModel')
const { responseReturn } = require('../../utiles/response')

// ✅ Cloudinary config
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
})

class productController {
    // ------------------- ADD PRODUCT -------------------
    add_product = async (req, res) => {
        const { id } = req
        const form = formidable({ multiples: true })

        form.parse(req, async (err, fields, files) => {
            if (err) return responseReturn(res, 400, { error: err.message })

            try {
                let { name, category, description, stock, price, discount, shopName, brand } = fields
                const { images } = files

                if (!name || !category || !description || !price || !brand || !shopName) {
                    return responseReturn(res, 400, { error: 'All required fields must be filled' })
                }

                name = name.trim().replace(/[^a-zA-Z0-9\s-]/g, '')
                const slug = name.split(' ').join('-')

                let imgs = Array.isArray(images) ? images : images ? [images] : []
                let allImageUrl = []
                for (let fileObj of imgs) {
                    if (fileObj.filepath) {
                        const result = await cloudinary.uploader.upload(fileObj.filepath, { folder: 'products' })
                        allImageUrl.push(result.secure_url)
                    }
                }
                if (allImageUrl.length === 0) {
                    return responseReturn(res, 400, { error: 'At least one image is required' })
                }

                let stockData
                try {
                    stockData = typeof stock === 'string' ? JSON.parse(stock) : stock
                    if (!Array.isArray(stockData) || stockData.length === 0) {
                        return responseReturn(res, 400, { error: 'Invalid stock data' })
                    }
                    stockData.forEach(variant => {
                        if (!variant.sizes) throw new Error("Stock variant missing sizes")
                        variant.sizes.forEach(size => {
                            size.quantity = parseInt(size.quantity) || 0
                        })
                    })
                } catch (error) {
                    return responseReturn(res, 400, { error: 'Invalid stock format' })
                }

                await productModel.create({
                    sellerId: id,
                    name,
                    slug,
                    shopName,
                    category: category.trim(),
                    description: description.trim(),
                    stock: stockData,
                    price: parseFloat(price),
                    discount: parseInt(discount) || 0,
                    images: allImageUrl,
                    brand: brand.trim(),
                    isActive: true
                })

                responseReturn(res, 201, { message: "Product added successfully" })
            } catch (error) {
                console.error('Product add error:', error)
                responseReturn(res, 500, { error: 'Internal server error' })
            }
        })
    }

    // ------------------- GET PRODUCTS (only active) -------------------
products_get = async (req, res) => {
    const { page, searchValue, parPage, category, brand } = req.query;
    const { id } = req; // sellerId from auth middleware

    const skipPage = parseInt(parPage || 5) * (parseInt(page || 1) - 1);

    try {
        // ✅ المنتجات بتاعة الـ seller + لازم تكون active
        let query = { sellerId: id, isActive: true };

        // Search filter
        if (searchValue && searchValue.trim() !== '') {
            query.$text = { $search: searchValue.trim() };
        }

        // Category filter
        if (category && category.trim() !== '' && category.trim().toLowerCase() !== 'all categories') {
            query.category = category.trim();
        }

        // Brand filter
        if (brand && brand.trim() !== '' && brand.trim().toLowerCase() !== 'all brands') {
            query.brand = brand.trim();
        }

        const products = await productModel.find(query)
            .skip(skipPage)
            .limit(parseInt(parPage || 5))
            .sort({ createdAt: -1 })
            .lean();

        const transformedProducts = products.map(product => ({
            ...product,
            stock: typeof product.stock === 'string' ? JSON.parse(product.stock) : product.stock
        }));

        const totalProduct = await productModel.countDocuments(query);

        responseReturn(res, 200, { totalProduct, products: transformedProducts });

    } catch (error) {
        console.error('Error in products_get:', error.message);
        responseReturn(res, 500, { error: 'Internal server error: ' + error.message });
    }
};


    // ------------------- DEACTIVATE PRODUCT -------------------
  // controller/productController.js
deactivate_product = async (req, res) => {
  try {
    const { productId } = req.body;

    if (!productId) {
      return responseReturn(res, 400, { error: "Product ID is required" });
    }

    const product = await productModel.findByIdAndUpdate(
      productId,
      { isActive: false },
      { new: true }
    );

    if (!product) {
      return responseReturn(res, 404, { error: "Product not found" });
    }

    responseReturn(res, 200, {
      product,
      message: "✅ Product deactivated successfully",
    });
  } catch (error) {
    console.error("Deactivate product error:", error.message);
    responseReturn(res, 500, { error: error.message });
  }
};



    // ------------------- GET SINGLE PRODUCT -------------------
    product_get = async (req, res) => {
        try {
            const product = await productModel.findById(req.params.productId)
            if (!product) return responseReturn(res, 404, { error: "Product not found" })
            responseReturn(res, 200, { product })
        } catch (error) {
            console.log(error.message)
            responseReturn(res, 500, { error: "Internal server error" })
        }
    }

    // ------------------- UPDATE PRODUCT -------------------
    product_update = async (req, res) => {
        const form = new formidable.IncomingForm()
        form.parse(req, async (err, fields, files) => {
            if (err) return responseReturn(res, 500, { error: "Internal Server Error" })

            try {
                const { name, description, discount, price, brand, productId, stock, category, removedImages } = fields
                if (!name || !description || !price || !brand || !productId || !stock || !category) {
                    return responseReturn(res, 400, { error: "All required fields must be filled" })
                }

                const cleanedName = name.trim().replace(/[^a-zA-Z0-9\s-]/g, '')
                if (!cleanedName) return responseReturn(res, 400, { error: "Invalid product name" })
                const slug = cleanedName.split(' ').join('-')

                // Parse stock
                let stockData
                try {
                    stockData = typeof stock === 'string' ? JSON.parse(stock) : stock
                    stockData.forEach(variant => {
                        if (!variant.color || !Array.isArray(variant.sizes)) throw new Error("Invalid stock variant")
                        variant.sizes.forEach(size => {
                            size.quantity = parseInt(size.quantity) || 0
                        })
                    })
                } catch (error) {
                    return responseReturn(res, 400, { error: "Invalid stock format: " + error.message })
                }

                let product = await productModel.findById(productId)
                if (!product) return responseReturn(res, 404, { error: "Product not found" })

                let currentImages = [...product.images]
                if (removedImages) {
                    const removed = JSON.parse(removedImages)
                    if (Array.isArray(removed)) {
                        currentImages = currentImages.filter(img => !removed.includes(img))
                    }
                }

                let newImageFiles = files.newImages
                if (!Array.isArray(newImageFiles)) newImageFiles = newImageFiles ? [newImageFiles] : []

                for (let file of newImageFiles) {
                    if (file.filepath) {
                        const result = await cloudinary.uploader.upload(file.filepath, { folder: 'products' })
                        currentImages.push(result.secure_url)
                    }
                }

                if (currentImages.length === 0) {
                    return responseReturn(res, 400, { error: "At least one image is required" })
                }

                const updatedProduct = await productModel.findByIdAndUpdate(
                    productId,
                    {
                        name: cleanedName,
                        description: description.trim(),
                        discount: parseInt(discount) || 0,
                        price: parseFloat(price),
                        brand: brand.trim(),
                        stock: stockData,
                        slug,
                        category: category.trim(),
                        images: currentImages
                    },
                    { new: true, runValidators: true }
                )

                responseReturn(res, 200, { product: updatedProduct, message: 'Product updated successfully' })
            } catch (error) {
                console.error('Product update error:', error)
                responseReturn(res, 500, { error: error.message })
            }
        })
    }

    // ------------------- UPDATE SINGLE IMAGE -------------------
    product_image_update = async (req, res) => {
        const form = formidable({ multiples: true })
        form.parse(req, async (err, fields, files) => {
            if (err) return responseReturn(res, 400, { error: err.message })

            try {
                const { productId, oldImage } = fields
                const { newImage } = files
                if (!productId || !newImage) return responseReturn(res, 400, { error: 'Missing data' })

                const result = await cloudinary.uploader.upload(newImage.filepath, { folder: 'products' })
                if (!result) return responseReturn(res, 500, { error: 'Image upload failed' })

                let { images } = await productModel.findById(productId)
                const index = images.findIndex(img => img === oldImage)
                if (index !== -1) images[index] = result.secure_url

                await productModel.findByIdAndUpdate(productId, { images })
                const product = await productModel.findById(productId)

                responseReturn(res, 200, { product, message: 'Product image updated successfully' })
            } catch (error) {
                console.error(error)
                responseReturn(res, 500, { error: error.message })
            }
        })
    }
}

module.exports = new productController()
