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
 *     