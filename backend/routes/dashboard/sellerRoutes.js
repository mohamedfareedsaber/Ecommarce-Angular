const router = require('express').Router()
const { authMiddleware } = require('../../middlewares/authMiddleware')
const sellerController = require('../../controllers/dashboard/sellerController')

/**
 * @swagger
 * tags:
 *   name: Dashboard - Sellers
 *   description: Seller management endpoints for dashboard
 */

/**
 * @swagger
 * /request-seller-get:
 *   get:
 *     summary: Get seller requests
 *     tags: [Dashboard - Sellers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Seller requests retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 requests:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/request-seller-get', authMiddleware, sellerController.get_seller_request)

/**
 * @swagger
 * /get-sellers:
 *   get:
 *     summary: Get active sellers
 *     tags: [Dashboard - Sellers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Active sellers retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sellers:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/get-sellers', authMiddleware, sellerController.get_active_sellers)

/**
 * @swagger
 * /get-deactive-sellers:
 *   get:
 *     summary: Get deactive sellers
 *     tags: [Dashboard - Sellers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Deactive sellers retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sellers:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/get-deactive-sellers', authMiddleware, sellerController.get_deactive_sellers)

/**
 * @swagger
 * /get-seller/{sellerId}:
 *   get:
 *     summary: Get seller by ID
 *     tags: [Dashboard - Sellers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sellerId
 *         required: true
 *         schema:
 *           type: string
 *         description: Seller ID
 *     responses:
 *       200:
 *         description: Seller retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 seller:
 *                   type: object
 *       404:
 *         description: Seller not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/get-seller/:sellerId', authMiddleware, sellerController.get_seller)

/**
 * @swagger
 * /seller-status-update:
 *   post:
 *     summary: Update seller status
 *     tags: [Dashboard - Sellers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sellerId
 *               - status
 *             properties:
 *               sellerId:
 *                 type: string
 *                 example: "60d21b4667d0d8992e610c85"
 *               status:
 *                 type: string
 *                 enum: [active, deactive, pending]
 *                 example: "active"
 *     responses:
 *       200:
 *         description: Seller status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Seller not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/seller-status-update', authMiddleware, sellerController.seller_status_update)

module.exports = router