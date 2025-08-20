const express = require('express');
const { body, param, query } = require('express-validator');
const groceryController = require('../controllers/groceryController');

const router = express.Router();

/**
 * Validation rules
 */
const shoppingListValidation = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('List name must be between 1 and 100 characters'),
  body('items')
    .optional()
    .isArray()
    .withMessage('Items must be an array'),
  body('items.*.name')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Item name must be between 1 and 200 characters'),
  body('items.*.quantity')
    .isFloat({ min: 0.1 })
    .withMessage('Quantity must be a positive number'),
  body('items.*.unit')
    .isIn(['pcs', 'kg', 'g', 'L', 'ml', 'bottle', 'pack', 'box', 'bunch', 'loaf', 'dozen'])
    .withMessage('Invalid unit'),
  body('items.*.priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be low, medium, or high'),
];

const itemValidation = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Item name must be between 1 and 200 characters'),
  body('quantity')
    .isFloat({ min: 0.1 })
    .withMessage('Quantity must be a positive number'),
  body('unit')
    .isIn(['pcs', 'kg', 'g', 'L', 'ml', 'bottle', 'pack', 'box', 'bunch', 'loaf', 'dozen'])
    .withMessage('Invalid unit'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be low, medium, or high'),
  body('estimatedPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Estimated price must be a positive number'),
];

const mongoIdValidation = [
  param('listId').isMongoId().withMessage('Invalid list ID'),
];

const itemIdValidation = [
  param('listId').isMongoId().withMessage('Invalid list ID'),
  param('itemId').isMongoId().withMessage('Invalid item ID'),
];

/**
 * Shopping List Routes
 */

// GET /api/grocery/lists - Get all shopping lists for authenticated user
router.get('/lists', groceryController.getShoppingLists);

// GET /api/grocery/lists/:listId - Get specific shopping list
router.get('/lists/:listId', mongoIdValidation, groceryController.getShoppingList);

// POST /api/grocery/lists - Create new shopping list
router.post('/lists', shoppingListValidation, groceryController.createShoppingList);

// PUT /api/grocery/lists/:listId - Update shopping list
router.put('/lists/:listId', [...mongoIdValidation, ...shoppingListValidation], groceryController.updateShoppingList);

// DELETE /api/grocery/lists/:listId - Delete shopping list
router.delete('/lists/:listId', mongoIdValidation, groceryController.deleteShoppingList);

/**
 * Shopping List Items Routes
 */

// POST /api/grocery/lists/:listId/items - Add item to shopping list
router.post('/lists/:listId/items', [...mongoIdValidation, ...itemValidation], groceryController.addItemToList);

// PUT /api/grocery/lists/:listId/items/:itemId - Update item in shopping list
router.put('/lists/:listId/items/:itemId', itemIdValidation, groceryController.updateListItem);

// DELETE /api/grocery/lists/:listId/items/:itemId - Remove item from shopping list
router.delete('/lists/:listId/items/:itemId', itemIdValidation, groceryController.removeItemFromList);

// POST /api/grocery/lists/:listId/items/:itemId/complete - Mark item as completed
router.post('/lists/:listId/items/:itemId/complete', [
  ...itemIdValidation,
  body('actualPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Actual price must be a positive number'),
], groceryController.markItemCompleted);

/**
 * Price Comparison Routes
 */

// GET /api/grocery/lists/:listId/compare-prices - Compare prices across stores
router.get('/lists/:listId/compare-prices', [
  ...mongoIdValidation,
  query('userLocation')
    .optional()
    .matches(/^-?\d+\.?\d*,-?\d+\.?\d*$/)
    .withMessage('User location must be in format "latitude,longitude"'),
  query('maxDistance')
    .optional()
    .isFloat({ min: 1, max: 100 })
    .withMessage('Max distance must be between 1 and 100 km'),
], groceryController.comparePrices);

// POST /api/grocery/prices/calculate-total - Calculate total basket cost for specific store
router.post('/prices/calculate-total', [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Items array is required and must not be empty'),
  body('storeId')
    .isMongoId()
    .withMessage('Valid store ID is required'),
], groceryController.calculateTotalCost);

/**
 * Smart Suggestions Routes
 */

// GET /api/grocery/lists/:listId/suggestions - Get smart suggestions for shopping list
router.get('/lists/:listId/suggestions', [
  ...mongoIdValidation,
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  query('categories')
    .optional()
    .isString()
    .withMessage('Categories must be a comma-separated string'),
], groceryController.getSmartSuggestions);

/**
 * Store Integration Routes
 */

// GET /api/grocery/stores/nearby - Get nearby stores
router.get('/stores/nearby', [
  query('latitude')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Valid latitude is required'),
  query('longitude')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Valid longitude is required'),
  query('radius')
    .optional()
    .isFloat({ min: 1, max: 100 })
    .withMessage('Radius must be between 1 and 100 km'),
  query('categories')
    .optional()
    .isString()
    .withMessage('Categories must be a comma-separated string'),
], groceryController.getNearbyStores);

// POST /api/grocery/stores/availability-check - Check item availability across stores
router.post('/stores/availability-check', [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Items array is required and must not be empty'),
  body('storeIds')
    .isArray({ min: 1 })
    .withMessage('Store IDs array is required and must not be empty'),
  body('storeIds.*')
    .isMongoId()
    .withMessage('Each store ID must be valid'),
], groceryController.checkAvailability);

/**
 * Analytics and Insights Routes
 */

// GET /api/grocery/analytics/spending - Get user spending analytics
router.get('/analytics/spending', async (req, res) => {
  try {
    const userId = req.user.id;
    const { period = '30' } = req.query;
    
    // Implementation for spending analytics
    const analytics = {
      totalSpent: 0,
      averageBasketSize: 0,
      topCategories: [],
      savingsAchieved: 0,
      period: `${period} days`,
    };
    
    res.json({
      success: true,
      data: analytics,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
    });
  }
});

// GET /api/grocery/analytics/trends - Get shopping trends
router.get('/analytics/trends', async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Implementation for trends analytics
    const trends = {
      frequentItems: [],
      seasonalTrends: [],
      priceAlerts: [],
    };
    
    res.json({
      success: true,
      data: trends,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch trends',
    });
  }
});

module.exports = router;