const ShoppingList = require('../models/ShoppingList');
const Store = require('../models/Store');
const Product = require('../models/Product');
const { validationResult } = require('express-validator');
const logger = require('../utils/logger');
const { calculatePriceComparisons } = require('../services/priceComparisonService');
const { generateSmartSuggestions } = require('../services/suggestionService');
const redisClient = require('../config/redis');

/**
 * Shopping List Management Controllers
 */

// Get all shopping lists for a user
exports.getShoppingLists = async (req, res) => {
  try {
    const { status = 'active', include_templates = false } = req.query;
    const userId = req.user.id;

    const query = { userId };
    
    if (status !== 'all') {
      query.status = status;
    }
    
    if (include_templates === 'true') {
      query.$or = [
        { status: query.status },
        { isTemplate: true }
      ];
      delete query.status;
    }

    const lists = await ShoppingList.find(query)
      .populate('preferredStores', 'name logo rating location.address')
      .sort({ updatedAt: -1 })
      .lean();

    res.json({
      success: true,
      data: lists,
      count: lists.length,
    });
  } catch (error) {
    logger.error('Error fetching shopping lists:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch shopping lists',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get a specific shopping list
exports.getShoppingList = async (req, res) => {
  try {
    const { listId } = req.params;
    const userId = req.user.id;

    const list = await ShoppingList.findOne({ _id: listId, userId })
      .populate('preferredStores', 'name logo rating location operatingHours deliveryOptions')
      .populate('items.productId', 'name category brand images nutritionalInfo');

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'Shopping list not found',
      });
    }

    res.json({
      success: true,
      data: list,
    });
  } catch (error) {
    logger.error('Error fetching shopping list:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch shopping list',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Create a new shopping list
exports.createShoppingList = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const userId = req.user.id;
    const { name, items = [], preferredStores = [], isTemplate = false } = req.body;

    const shoppingList = new ShoppingList({
      userId,
      name,
      items,
      preferredStores,
      isTemplate,
      templateName: isTemplate ? name : undefined,
      status: isTemplate ? 'template' : 'active',
    });

    await shoppingList.save();

    res.status(201).json({
      success: true,
      message: 'Shopping list created successfully',
      data: shoppingList,
    });
  } catch (error) {
    logger.error('Error creating shopping list:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create shopping list',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Update a shopping list
exports.updateShoppingList = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { listId } = req.params;
    const userId = req.user.id;
    const updateData = req.body;

    const list = await ShoppingList.findOneAndUpdate(
      { _id: listId, userId },
      updateData,
      { new: true, runValidators: true }
    ).populate('preferredStores', 'name logo rating');

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'Shopping list not found',
      });
    }

    res.json({
      success: true,
      message: 'Shopping list updated successfully',
      data: list,
    });
  } catch (error) {
    logger.error('Error updating shopping list:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update shopping list',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Delete a shopping list
exports.deleteShoppingList = async (req, res) => {
  try {
    const { listId } = req.params;
    const userId = req.user.id;

    const list = await ShoppingList.findOneAndDelete({ _id: listId, userId });

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'Shopping list not found',
      });
    }

    res.json({
      success: true,
      message: 'Shopping list deleted successfully',
    });
  } catch (error) {
    logger.error('Error deleting shopping list:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete shopping list',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Shopping List Items Management
 */

// Add item to shopping list
exports.addItemToList = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { listId } = req.params;
    const userId = req.user.id;
    const itemData = req.body;

    const list = await ShoppingList.findOne({ _id: listId, userId });

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'Shopping list not found',
      });
    }

    await list.addItem(itemData);

    res.json({
      success: true,
      message: 'Item added to shopping list',
      data: list,
    });
  } catch (error) {
    logger.error('Error adding item to shopping list:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add item to shopping list',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Update item in shopping list
exports.updateListItem = async (req, res) => {
  try {
    const { listId, itemId } = req.params;
    const userId = req.user.id;
    const updateData = req.body;

    const list = await ShoppingList.findOne({ _id: listId, userId });

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'Shopping list not found',
      });
    }

    await list.updateItem(itemId, updateData);

    res.json({
      success: true,
      message: 'Item updated successfully',
      data: list,
    });
  } catch (error) {
    logger.error('Error updating shopping list item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update item',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Remove item from shopping list
exports.removeItemFromList = async (req, res) => {
  try {
    const { listId, itemId } = req.params;
    const userId = req.user.id;

    const list = await ShoppingList.findOne({ _id: listId, userId });

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'Shopping list not found',
      });
    }

    await list.removeItem(itemId);

    res.json({
      success: true,
      message: 'Item removed from shopping list',
      data: list,
    });
  } catch (error) {
    logger.error('Error removing item from shopping list:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove item',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Mark item as completed
exports.markItemCompleted = async (req, res) => {
  try {
    const { listId, itemId } = req.params;
    const { actualPrice } = req.body;
    const userId = req.user.id;

    const list = await ShoppingList.findOne({ _id: listId, userId });

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'Shopping list not found',
      });
    }

    await list.markItemCompleted(itemId, actualPrice);

    res.json({
      success: true,
      message: 'Item marked as completed',
      data: list,
    });
  } catch (error) {
    logger.error('Error marking item as completed:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark item as completed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Price Comparison Controllers
 */

// Compare prices across stores
exports.comparePrices = async (req, res) => {
  try {
    const { listId } = req.params;
    const { userLocation, maxDistance = 10 } = req.query;
    const userId = req.user.id;

    // Check cache first
    const cacheKey = `price_comparison:${listId}:${userLocation}:${maxDistance}`;
    const cachedResult = await redisClient.get(cacheKey);
    
    if (cachedResult) {
      return res.json({
        success: true,
        data: JSON.parse(cachedResult),
        cached: true,
      });
    }

    const list = await ShoppingList.findOne({ _id: listId, userId });

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'Shopping list not found',
      });
    }

    if (list.items.length === 0) {
      return res.json({
        success: true,
        data: [],
        message: 'No items in shopping list to compare',
      });
    }

    // Get nearby stores
    let coordinates;
    if (userLocation) {
      coordinates = userLocation.split(',').map(coord => parseFloat(coord));
    }

    const stores = coordinates 
      ? await Store.findNearby(coordinates, maxDistance)
      : await Store.find({ status: 'active', verified: true }).limit(10);

    // Calculate price comparisons
    const comparisons = await calculatePriceComparisons(list.items, stores);

    // Cache the result for 5 minutes
    await redisClient.setex(cacheKey, 300, JSON.stringify(comparisons));

    res.json({
      success: true,
      data: comparisons,
      cached: false,
    });
  } catch (error) {
    logger.error('Error comparing prices:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to compare prices',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Calculate total basket cost
exports.calculateTotalCost = async (req, res) => {
  try {
    const { items, storeId } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Items array is required',
      });
    }

    const store = await Store.findById(storeId);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: 'Store not found',
      });
    }

    // Calculate total cost for the specific store
    // This would typically involve looking up current prices from the store's inventory
    const calculation = await calculateStoreTotal(items, store);

    res.json({
      success: true,
      data: {
        storeId,
        storeName: store.name,
        totalCost: calculation.totalCost,
        availableItems: calculation.availableItems,
        unavailableItems: calculation.unavailableItems,
        breakdown: calculation.breakdown,
        lastUpdated: new Date(),
      },
    });
  } catch (error) {
    logger.error('Error calculating total cost:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate total cost',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Smart Suggestions Controllers
 */

// Get smart suggestions for shopping list
exports.getSmartSuggestions = async (req, res) => {
  try {
    const { listId } = req.params;
    const { limit = 10, categories } = req.query;
    const userId = req.user.id;

    // Check cache first
    const cacheKey = `suggestions:${userId}:${listId}:${categories}`;
    const cachedSuggestions = await redisClient.get(cacheKey);
    
    if (cachedSuggestions) {
      return res.json({
        success: true,
        data: JSON.parse(cachedSuggestions),
        cached: true,
      });
    }

    const list = await ShoppingList.findOne({ _id: listId, userId });

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'Shopping list not found',
      });
    }

    // Generate smart suggestions based on current items and user history
    const suggestions = await generateSmartSuggestions(userId, list.items, {
      limit: parseInt(limit),
      categories: categories ? categories.split(',') : undefined,
    });

    // Cache suggestions for 10 minutes
    await redisClient.setex(cacheKey, 600, JSON.stringify(suggestions));

    res.json({
      success: true,
      data: suggestions,
      cached: false,
    });
  } catch (error) {
    logger.error('Error generating smart suggestions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate suggestions',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Store Integration Controllers
 */

// Get nearby stores
exports.getNearbyStores = async (req, res) => {
  try {
    const { latitude, longitude, radius = 10, categories } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required',
      });
    }

    const coordinates = [parseFloat(longitude), parseFloat(latitude)];
    const options = {
      maxDistance: parseFloat(radius),
      categories: categories ? categories.split(',') : undefined,
      limit: 20,
    };

    const stores = await Store.findNearby(coordinates, options.maxDistance, options);

    res.json({
      success: true,
      data: stores,
      count: stores.length,
    });
  } catch (error) {
    logger.error('Error fetching nearby stores:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch nearby stores',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Check item availability across stores
exports.checkAvailability = async (req, res) => {
  try {
    const { items, storeIds } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Items array is required',
      });
    }

    if (!storeIds || !Array.isArray(storeIds) || storeIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Store IDs array is required',
      });
    }

    const stores = await Store.find({ _id: { $in: storeIds } });
    
    // Check availability for each store
    const availability = await Promise.all(
      stores.map(store => checkStoreAvailability(items, store))
    );

    res.json({
      success: true,
      data: availability,
    });
  } catch (error) {
    logger.error('Error checking availability:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check availability',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Helper Functions
 */

async function calculateStoreTotal(items, store) {
  // Mock implementation - replace with actual price lookup logic
  let totalCost = 0;
  const availableItems = [];
  const unavailableItems = [];
  const breakdown = [];

  for (const item of items) {
    // Mock price lookup - in production, this would query the store's inventory
    const price = Math.random() * 10 + 1; // Random price between $1-$11
    const isAvailable = Math.random() > 0.1; // 90% availability rate

    if (isAvailable) {
      const itemTotal = price * item.quantity;
      totalCost += itemTotal;
      availableItems.push(item.name);
      breakdown.push({
        name: item.name,
        quantity: item.quantity,
        price,
        total: itemTotal,
        available: true,
      });
    } else {
      unavailableItems.push(item.name);
      breakdown.push({
        name: item.name,
        quantity: item.quantity,
        price: 0,
        total: 0,
        available: false,
      });
    }
  }

  return {
    totalCost: Math.round(totalCost * 100) / 100,
    availableItems,
    unavailableItems,
    breakdown,
  };
}

async function checkStoreAvailability(items, store) {
  // Mock implementation - replace with actual inventory check
  const availability = {
    storeId: store._id,
    storeName: store.name,
    items: {},
  };

  for (const item of items) {
    availability.items[item.name] = {
      available: Math.random() > 0.15, // 85% availability
      price: Math.random() * 10 + 1,
      lastUpdated: new Date(),
    };
  }

  return availability;
}