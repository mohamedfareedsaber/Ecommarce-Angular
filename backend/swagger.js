const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'E-commerce API Documentation',
      version: '1.0.0',
      description: 'Comprehensive API documentation for the E-commerce 1.0.0 platform.',
      contact: {
        name: 'API Support',
        email: 'support@falconbold.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:5000/api',
        description: 'Development server',
      },
      {
        url: 'https://your-production-url.com/api',
        description: 'Production server',
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        }
      },
      schemas: {
        // User schemas
        User: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'User ID'
            },
            name: {
              type: 'string',
              description: 'User name'
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'User email'
            }
          }
        },
        
        Admin: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Admin ID'
            },
            name: {
              type: 'string',
              description: 'Admin name'
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Admin email'
            },
            password: {
              type: 'string',
              description: 'Admin password (hashed)'
            },
            image: {
              type: 'string',
              description: 'Admin profile image URL'
            },
            role: {
              type: 'string',
              description: 'User role',
              enum: ['admin']
            }
          }
        },
        
        Customer: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Customer ID'
            },
            name: {
              type: 'string',
              description: 'Customer name'
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Customer email'
            },
            password: {
              type: 'string',
              description: 'Customer password (hashed)'
            },
            method: {
              type: 'string',
              description: 'Authentication method'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        Seller: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Seller ID'
            },
            name: {
              type: 'string',
              description: 'Seller name'
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Seller email'
            },
            password: {
              type: 'string',
              description: 'Seller password (hashed)'
            },
            role: {
              type: 'string',
              description: 'User role',
              enum: ['seller']
            },
            status: {
              type: 'string',
              description: 'Seller status',
              enum: ['pending', 'active', 'deactive']
            },
            payment: {
              type: 'string',
              description: 'Payment status',
              enum: ['inactive', 'active']
            },
            method: {
              type: 'string',
              description: 'Authentication method'
            },
            image: {
              type: 'string',
              description: 'Seller profile image URL'
            },
            shopInfo: {
              type: 'object',
              description: 'Shop information'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        // Product schemas
        Product: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Product ID'
            },
            sellerId: {
              type: 'string',
              description: 'Seller ID'
            },
            name: {
              type: 'string',
              description: 'Product name'
            },
            slug: {
              type: 'string',
              description: 'Product slug'
            },
            category: {
              type: 'string',
              description: 'Product category'
            },
            brand: {
              type: 'string',
              description: 'Product brand'
            },
            price: {
              type: 'number',
              description: 'Product price'
            },
            stock: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  color: { type: 'string' },
                  colorName: { type: 'string' },
                  sizes: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        size: { type: 'string' },
                        quantity: { type: 'number' }
                      }
                    }
                  }
                }
              }
            },
            isActive: {
              type: 'boolean',
              description: 'Product active status'
            },
            discount: {
              type: 'number',
              description: 'Product discount percentage'
            },
            description: {
              type: 'string',
              description: 'Product description'
            },
            shopName: {
              type: 'string',
              description: 'Shop name'
            },
            images: {
              type: 'array',
              items: {
                type: 'string',
                description: 'Product image URL'
              }
            },
            rating: {
              type: 'number',
              description: 'Product rating'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        Category: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Category ID'
            },
            name: {
              type: 'string',
              description: 'Category name'
            },
            image: {
              type: 'string',
              description: 'Category image URL'
            },
            slug: {
              type: 'string',
              description: 'Category slug'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        // Order schemas
        CustomerOrder: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Order ID'
            },
            customerId: {
              type: 'string',
              description: 'Customer ID'
            },
            products: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productId: { type: 'string' },
                  quantity: { type: 'number' },
                  color: { type: 'string' },
                  size: { type: 'string' },
                  price: { type: 'number' },
                  discount: { type: 'number' },
                  name: { type: 'string' },
                  image: { type: 'string' }
                }
              }
            },
            price: {
              type: 'number',
              description: 'Order total price'
            },
            shipping_fee: {
              type: 'number',
              description: 'Shipping fee'
            },
            payment_status: {
              type: 'string',
              description: 'Payment status',
              enum: ['pending', 'paid', 'failed']
            },
            shippingInfo: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                address: { type: 'string' },
                phone: { type: 'string' },
                post: { type: 'string' },
                province: { type: 'string' },
                city: { type: 'string' },
                area: { type: 'string' }
              }
            },
            invoiceNumber: {
              type: 'string',
              description: 'Invoice number'
            },
            statusHistory: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  status: { type: 'string' },
                  date: { type: 'string', format: 'date-time' }
                }
              }
            },
            date: {
              type: 'string',
              description: 'Order date'
            },
            delivery_status: {
              type: 'string',
              description: 'Delivery status',
              enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled']
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        AuthorOrder: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Author Order ID'
            },
            orderId: {
              type: 'string',
              description: 'Customer Order ID'
            },
            sellerId: {
              type: 'string',
              description: 'Seller ID'
            },
            products: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productId: { type: 'string' },
                  quantity: { type: 'number' },
                  color: { type: 'string' },
                  size: { type: 'string' },
                  price: { type: 'number' },
                  discount: { type: 'number' },
                  name: { type: 'string' },
                  image: { type: 'string' }
                }
              }
            },
            price: {
              type: 'number',
              description: 'Order total price'
            },
            payment_status: {
              type: 'string',
              description: 'Payment status',
              enum: ['pending', 'paid', 'failed']
            },
            shippingInfo: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                address: { type: 'string' },
                phone: { type: 'string' },
                post: { type: 'string' },
                province: { type: 'string' },
                city: { type: 'string' },
                area: { type: 'string' }
              }
            },
            statusHistory: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  status: { type: 'string' },
                  date: { type: 'string', format: 'date-time' }
                }
              }
            },
            invoiceNumber: {
              type: 'string',
              description: 'Invoice number'
            },
            date: {
              type: 'string',
              description: 'Order date'
            },
            delivery_status: {
              type: 'string',
              description: 'Delivery status',
              enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled']
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        // Cart and Wishlist schemas
        Cart: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Cart ID'
            },
            userId: {
              type: 'string',
              description: 'User ID'
            },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productId: { type: 'string' },
                  quantity: { type: 'number' },
                  color: { type: 'string' },
                  size: { type: 'string' },
                  name: { type: 'string' },
                  price: { type: 'number' },
                  image: { type: 'string' },
                  brand: { type: 'string' },
                  discount: { type: 'number' },
                  shopName: { type: 'string' },
                  sellerId: { type: 'string' }
                }
              }
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        Wishlist: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Wishlist ID'
            },
            userId: {
              type: 'string',
              description: 'User ID'
            },
            productId: {
              type: 'string',
              description: 'Product ID'
            },
            name: {
              type: 'string',
              description: 'Product name'
            },
            slug: {
              type: 'string',
              description: 'Product slug'
            },
            price: {
              type: 'number',
              description: 'Product price'
            },
            discount: {
              type: 'number',
              description: 'Product discount'
            },
            image: {
              type: 'string',
              description: 'Product image URL'
            },
            rating: {
              type: 'number',
              description: 'Product rating'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        // Review schema
        Review: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Review ID'
            },
            productId: {
              type: 'string',
              description: 'Product ID'
            },
            name: {
              type: 'string',
              description: 'Reviewer name'
            },
            rating: {
              type: 'number',
              description: 'Rating (0-5)'
            },
            review: {
              type: 'string',
              description: 'Review text'
            },
            date: {
              type: 'string',
              description: 'Review date'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        // Banner schema
        Banner: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Banner ID'
            },
            productId: {
              type: 'string',
              description: 'Product ID'
            },
            banner: {
              type: 'string',
              description: 'Banner image URL'
            },
            link: {
              type: 'string',
              description: 'Banner link'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        // Chat schemas
        AdminSellerMessage: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Message ID'
            },
            senderName: {
              type: 'string',
              description: 'Sender name'
            },
            senderId: {
              type: 'string',
              description: 'Sender ID'
            },
            receverId: {
              type: 'string',
              description: 'Receiver ID'
            },
            message: {
              type: 'string',
              description: 'Message content'
            },
            status: {
              type: 'string',
              description: 'Message status',
              enum: ['unseen', 'seen']
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        SellerCustomerMessage: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Message ID'
            },
            senderName: {
              type: 'string',
              description: 'Sender name'
            },
            senderId: {
              type: 'string',
              description: 'Sender ID'
            },
            receverId: {
              type: 'string',
              description: 'Receiver ID'
            },
            message: {
              type: 'string',
              description: 'Message content'
            },
            status: {
              type: 'string',
              description: 'Message status',
              enum: ['unseen', 'seen']
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        SellerCustomer: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Relationship ID'
            },
            myId: {
              type: 'string',
              description: 'Seller ID'
            },
            myFriends: {
              type: 'array',
              items: {
                type: 'string',
                description: 'Customer IDs'
              }
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        // Payment and Wallet schemas
        Stripe: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Stripe connection ID'
            },
            sellerId: {
              type: 'string',
              description: 'Seller ID'
            },
            stripeId: {
              type: 'string',
              description: 'Stripe account ID'
            },
            code: {
              type: 'string',
              description: 'Activation code'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        SellerWallet: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Wallet ID'
            },
            sellerId: {
              type: 'string',
              description: 'Seller ID'
            },
            amount: {
              type: 'number',
              description: 'Wallet amount'
            },
            manth: {
              type: 'number',
              description: 'Month'
            },
            year: {
              type: 'number',
              description: 'Year'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        MyShopWallet: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Wallet ID'
            },
            amount: {
              type: 'number',
              description: 'Wallet amount'
            },
            manth: {
              type: 'number',
              description: 'Month'
            },
            year: {
              type: 'number',
              description: 'Year'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        WithdrawalRequest: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Withdrawal request ID'
            },
            sellerId: {
              type: 'string',
              description: 'Seller ID'
            },
            amount: {
              type: 'number',
              description: 'Withdrawal amount'
            },
            status: {
              type: 'string',
              description: 'Request status',
              enum: ['pending', 'approved', 'rejected']
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Update timestamp'
            }
          }
        },
        
        Counter: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Counter ID'
            },
            name: {
              type: 'string',
              description: 'Counter name'
            },
            value: {
              type: 'number',
              description: 'Counter value'
            }
          }
        },
        
        // Error schema
        Error: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              description: 'Error message'
            },
            error: {
              type: 'string',
              description: 'Error details'
            }
          }
        }
      }
    },
    security: [{
      bearerAuth: []
    }]
  },
  apis: [
    './routes/*.js',
    './routes/**/*.js'
  ],
};

const specs = swaggerJsdoc(options);
module.exports = specs;