const router = require('express').Router()
const chatController = require('../controllers/chat/ChatController')
const { authMiddleware } = require('../middlewares/authMiddleware')

/**
 * @swagger
 * tags:
 *   name: Chat
 *   description: Chat management endpoints
 */

/**
 * @swagger
 * /chat/customer/add-customer-friend:
 *   post:
 *     summary: Add customer as friend
 *     tags: [Chat]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - customerId
 *               - sellerId
 *             properties:
 *               customerId:
 *                 type: string
 *                 example: "60d21b4667d0d8992e610c85"
 *               sellerId:
 *                 type: string
 *                 example: "60d21b4667d0d8992e610c86"
 *     responses:
 *       200:
 *         description: Customer added as friend successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/chat/customer/add-customer-friend', chatController.add_customer_friend)

/**
 * @swagger
 * /chat/customer/send-message-to-seller:
 *   post:
 *     summary: Send message to seller
 *     tags: [Chat]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - senderId
 *               - receverId
 *               - message
 *             properties:
 *               senderId:
 *                 type: string
 *                 example: "60d21b4667d0d8992e610c85"
 *               receverId:
 *                 type: string
 *                 example: "60d21b4667d0d8992e610c86"
 *               message:
 *                 type: string
 *                 example: "Hello, I have a question about my order"
 *     responses:
 *       200:
 *         description: Message sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/chat/customer/send-message-to-seller', chatController.customer_message_add)

/**
 * @swagger
 * /chat/seller/get-customers/{sellerId}:
 *   get:
 *     summary: Get customers for a seller
 *     tags: [Chat]
 *     parameters:
 *       - in: path
 *         name: sellerId
 *         required: true
 *         schema:
 *           type: string
 *         description: Seller ID
 *     responses:
 *       200:
 *         description: Customers retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 customers:
 *                   type: array
 *                   items:
 *                     type: object
 *       404:
 *         description: Seller not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/chat/seller/get-customers/:sellerId', chatController.get_customers)

/**
 * @swagger
 * /chat/seller/get-customer-message/{customerId}:
 *   get:
 *     summary: Get messages with a customer
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: customerId
 *         required: true
 *         schema:
 *           type: string
 *         description: Customer ID
 *     responses:
 *       200:
 *         description: Messages retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 messages:
 *                   type: array
 *                   items:
 *                     type: object
 *       404:
 *         description: Customer not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/chat/seller/get-customer-message/:customerId', authMiddleware, chatController.get_customer_seller_message)

/**
 * @swagger
 * /chat/seller/send-message-to-customer:
 *   post:
 *     summary: Send message to customer
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - senderId
 *               - receverId
 *               - message
 *             properties:
 *               senderId:
 *                 type: string
 *                 example: "60d21b4667d0d8992e610c86"
 *               receverId:
 *                 type: string
 *                 example: "60d21b4667d0d8992e610c85"
 *               message:
 *                 type: string
 *                 example: "Hello, how can I help you?"
 *     responses:
 *       200:
 *         description: Message sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/chat/seller/send-message-to-customer', authMiddleware, chatController.seller_message_add)

/**
 * @swagger
 * /chat/admin/get-sellers:
 *   get:
 *     summary: Get all sellers for admin
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sellers retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sellers:
 *                   type: array
 *                   items:
 *                     type: object
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/chat/admin/get-sellers', authMiddleware, chatController.get_sellers)

/**
 * @swagger
 * /chat/message-send-seller-admin:
 *   post:
 *     summary: Send message from seller to admin
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - senderId
 *               - message
 *             properties:
 *               senderId:
 *                 type: string
 *                 example: "60d21b4667d0d8992e610c86"
 *               message:
 *                 type: string
 *                 example: "Need assistance with an order"
 *     responses:
 *       200:
 *         description: Message sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/chat/message-send-seller-admin', authMiddleware, chatController.seller_admin_message_insert)

/**
 * @swagger
 * /chat/get-admin-messages/{receverId}:
 *   get:
 *     summary: Get admin messages
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: receverId
 *         required: true
 *         schema:
 *           type: string
 *         description: Receiver ID
 *     responses:
 *       200:
 *         description: Messages retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 messages:
 *                   type: array
 *                   items:
 *                     type: object
 *       404:
 *         description: No messages found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/chat/get-admin-messages/:receverId', authMiddleware, chatController.get_admin_messages)

/**
 * @swagger
 * /chat/get-seller-messages:
 *   get:
 *     summary: Get seller messages
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Messages retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 messages:
 *                   type: array
 *                   items:
 *                     type: object
 *       404:
 *         description: No messages found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/chat/get-seller-messages', authMiddleware, chatController.get_seller_messages)

module.exports = router