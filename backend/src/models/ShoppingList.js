const mongoose = require('mongoose');

const shoppingItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: false,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  quantity: {
    type: Number,
    required: true,
    min: 0.1,
    default: 1,
  },
  unit: {
    type: String,
    required: true,
    enum: ['pcs', 'kg', 'g', 'L', 'ml', 'bottle', 'pack', 'box', 'bunch', 'loaf', 'dozen'],
    default: 'pcs',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium',
  },
  estimatedPrice: {
    type: Number,
    min: 0,
  },
  notes: {
    type: String,
    maxlength: 500,
  },
  addedAt: {
    type: Date,
    default: Date.now,
  },
  completed: {
    type: Boolean,
    default: false,
  },
  actualPrice: {
    type: Number,
    min: 0,
  },
  purchasedAt: {
    type: Date,
  },
}, { _id: true });

const shoppingListSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
    default: 'My Shopping List',
  },
  items: [shoppingItemSchema],
  totalEstimatedCost: {
    type: Number,
    default: 0,
    min: 0,
  },
  totalActualCost: {
    type: Number,
    default: 0,
    min: 0,
  },
  preferredStores: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
  }],
  status: {
    type: String,
    enum: ['active', 'completed', 'archived', 'template'],
    default: 'active',
    index: true,
  },
  isTemplate: {
    type: Boolean,
    default: false,
    index: true,
  },
  templateName: {
    type: String,
    trim: true,
    maxlength: 100,
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
  }],
  sharedWith: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    permissions: {
      type: String,
      enum: ['view', 'edit'],
      default: 'view',
    },
    sharedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  metadata: {
    completedItemsCount: {
      type: Number,
      default: 0,
    },
    totalItemsCount: {
      type: Number,
      default: 0,
    },
    averageItemPrice: {
      type: Number,
      default: 0,
    },
    lastPriceUpdateAt: {
      type: Date,
    },
    estimatedShoppingTime: {
      type: Number, // in minutes
      default: 30,
    },
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes for better query performance
shoppingListSchema.index({ userId: 1, status: 1 });
shoppingListSchema.index({ userId: 1, isTemplate: 1 });
shoppingListSchema.index({ createdAt: -1 });
shoppingListSchema.index({ 'items.name': 'text' });

// Virtual for completion percentage
shoppingListSchema.virtual('completionPercentage').get(function() {
  if (this.items.length === 0) return 0;
  const completedItems = this.items.filter(item => item.completed).length;
  return Math.round((completedItems / this.items.length) * 100);
});

// Virtual for total savings
shoppingListSchema.virtual('totalSavings').get(function() {
  if (!this.totalEstimatedCost || !this.totalActualCost) return 0;
  return Math.max(0, this.totalEstimatedCost - this.totalActualCost);
});

// Pre-save middleware to calculate totals
shoppingListSchema.pre('save', function(next) {
  // Calculate total estimated cost
  this.totalEstimatedCost = this.items.reduce((total, item) => {
    return total + (item.estimatedPrice || 0) * item.quantity;
  }, 0);

  // Calculate total actual cost
  this.totalActualCost = this.items.reduce((total, item) => {
    return total + (item.actualPrice || 0) * item.quantity;
  }, 0);

  // Update metadata
  this.metadata.totalItemsCount = this.items.length;
  this.metadata.completedItemsCount = this.items.filter(item => item.completed).length;
  
  if (this.items.length > 0) {
    const itemsWithPrices = this.items.filter(item => item.estimatedPrice);
    if (itemsWithPrices.length > 0) {
      this.metadata.averageItemPrice = itemsWithPrices.reduce((sum, item) => 
        sum + item.estimatedPrice, 0) / itemsWithPrices.length;
    }
  }

  next();
});

// Instance methods
shoppingListSchema.methods.addItem = function(itemData) {
  this.items.push(itemData);
  return this.save();
};

shoppingListSchema.methods.removeItem = function(itemId) {
  this.items = this.items.filter(item => item._id.toString() !== itemId);
  return this.save();
};

shoppingListSchema.methods.updateItem = function(itemId, updateData) {
  const item = this.items.id(itemId);
  if (item) {
    Object.assign(item, updateData);
    return this.save();
  }
  throw new Error('Item not found');
};

shoppingListSchema.methods.markItemCompleted = function(itemId, actualPrice) {
  const item = this.items.id(itemId);
  if (item) {
    item.completed = true;
    item.purchasedAt = new Date();
    if (actualPrice !== undefined) {
      item.actualPrice = actualPrice;
    }
    return this.save();
  }
  throw new Error('Item not found');
};

shoppingListSchema.methods.duplicateAsTemplate = function(templateName) {
  const template = new this.constructor({
    userId: this.userId,
    name: templateName || `${this.name} Template`,
    items: this.items.map(item => ({
      ...item.toObject(),
      _id: undefined,
      completed: false,
      actualPrice: undefined,
      purchasedAt: undefined,
    })),
    preferredStores: this.preferredStores,
    isTemplate: true,
    templateName: templateName || `${this.name} Template`,
    status: 'template',
  });
  
  return template.save();
};

// Static methods
shoppingListSchema.statics.findActiveByUser = function(userId) {
  return this.find({ userId, status: 'active' })
    .populate('preferredStores', 'name logo rating')
    .sort({ updatedAt: -1 });
};

shoppingListSchema.statics.findTemplatesByUser = function(userId) {
  return this.find({ userId, isTemplate: true })
    .select('name templateName items.length totalEstimatedCost createdAt')
    .sort({ createdAt: -1 });
};

shoppingListSchema.statics.getShoppingHistory = function(userId, limit = 10) {
  return this.find({ userId, status: 'completed' })
    .select('name totalActualCost completedAt items.length')
    .sort({ completedAt: -1 })
    .limit(limit);
};

shoppingListSchema.statics.getUserShoppingStats = function(userId) {
  return this.aggregate([
    { $match: { userId: mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        totalLists: { $sum: 1 },
        completedLists: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        totalSpent: { $sum: '$totalActualCost' },
        totalSavings: {
          $sum: { $subtract: ['$totalEstimatedCost', '$totalActualCost'] }
        },
        averageListSize: { $avg: '$metadata.totalItemsCount' },
      }
    }
  ]);
};

module.exports = mongoose.model('ShoppingList', shoppingListSchema);