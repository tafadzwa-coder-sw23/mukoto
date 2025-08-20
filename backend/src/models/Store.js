const mongoose = require('mongoose');

const operatingHoursSchema = new mongoose.Schema({
  dayOfWeek: {
    type: Number,
    required: true,
    min: 0,
    max: 6, // 0 = Sunday, 6 = Saturday
  },
  openTime: {
    type: String,
    required: true,
    match: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, // HH:MM format
  },
  closeTime: {
    type: String,
    required: true,
    match: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, // HH:MM format
  },
  isClosed: {
    type: Boolean,
    default: false,
  },
}, { _id: false });

const loyaltyProgramSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  pointsMultiplier: {
    type: Number,
    default: 1,
    min: 0,
  },
  redemptionRate: {
    type: Number,
    default: 100, // points needed for $1
    min: 1,
  },
  hasActiveCoupons: {
    type: Boolean,
    default: false,
  },
  memberBenefits: [{
    type: String,
    trim: true,
  }],
}, { _id: false });

const deliveryOptionSchema = new mongoose.Schema({
  available: {
    type: Boolean,
    default: false,
  },
  fee: {
    type: Number,
    default: 0,
    min: 0,
  },
  freeDeliveryThreshold: {
    type: Number,
    min: 0,
  },
  minOrder: {
    type: Number,
    default: 0,
    min: 0,
  },
  maxOrder: {
    type: Number,
    min: 0,
  },
  estimatedTimeMin: {
    type: Number,
    default: 30,
    min: 5,
  },
  estimatedTimeMax: {
    type: Number,
    default: 60,
    min: 10,
  },
  coverageRadius: {
    type: Number,
    default: 10, // km
    min: 1,
  },
  specialInstructions: {
    type: String,
    trim: true,
  },
}, { _id: false });

const contactInfoSchema = new mongoose.Schema({
  phone: {
    type: String,
    trim: true,
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
  },
  website: {
    type: String,
    trim: true,
  },
  socialMedia: {
    facebook: { type: String, trim: true },
    twitter: { type: String, trim: true },
    instagram: { type: String, trim: true },
  },
}, { _id: false });

const storeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
    index: true,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000,
  },
  logo: {
    type: String,
    trim: true,
  },
  images: [{
    url: { type: String, trim: true },
    alt: { type: String, trim: true },
    isPrimary: { type: Boolean, default: false },
  }],
  location: {
    address: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    region: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    country: {
      type: String,
      required: true,
      default: 'Zimbabwe',
      trim: true,
    },
    postalCode: {
      type: String,
      trim: true,
    },
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
  },
  operatingHours: [operatingHoursSchema],
  contactInfo: contactInfoSchema,
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    count: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  categories: [{
    type: String,
    enum: [
      'grocery', 'supermarket', 'convenience', 'organic', 'wholesale',
      'pharmacy', 'bakery', 'butchery', 'fruits-vegetables', 'frozen-foods'
    ],
    index: true,
  }],
  features: [{
    type: String,
    enum: [
      'parking', 'wheelchair-accessible', '24-hours', 'self-checkout',
      'pharmacy', 'bakery', 'deli', 'organic-section', 'wifi',
      'atm', 'restrooms', 'shopping-carts'
    ],
  }],
  paymentMethods: [{
    type: String,
    enum: [
      'cash', 'ecocash', 'onemoney', 'telecash', 'visa', 'mastercard',
      'debit-card', 'bank-transfer', 'zipit'
    ],
  }],
  loyaltyProgram: loyaltyProgramSchema,
  deliveryOptions: deliveryOptionSchema,
  status: {
    type: String,
    enum: ['active', 'inactive', 'pending', 'suspended'],
    default: 'pending',
    index: true,
  },
  verified: {
    type: Boolean,
    default: false,
    index: true,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  staff: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    role: {
      type: String,
      enum: ['manager', 'cashier', 'stock-clerk', 'delivery'],
    },
    permissions: [{
      type: String,
      enum: ['inventory', 'pricing', 'orders', 'customers', 'reports'],
    }],
    addedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  integrations: {
    posSystem: {
      provider: { type: String, trim: true },
      apiKey: { type: String, select: false },
      lastSync: { type: Date },
      isConnected: { type: Boolean, default: false },
    },
    inventorySystem: {
      provider: { type: String, trim: true },
      apiKey: { type: String, select: false },
      lastSync: { type: Date },
      isConnected: { type: Boolean, default: false },
    },
  },
  metrics: {
    totalOrders: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    averageOrderValue: { type: Number, default: 0 },
    repeatCustomerRate: { type: Number, default: 0 },
    inventoryTurnover: { type: Number, default: 0 },
    lastUpdated: { type: Date, default: Date.now },
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'premium', 'enterprise'],
      default: 'free',
    },
    expiresAt: { type: Date },
    features: [{ type: String }],
    paymentStatus: {
      type: String,
      enum: ['active', 'overdue', 'suspended'],
      default: 'active',
    },
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes for better query performance
storeSchema.index({ 'location.coordinates': '2dsphere' });
storeSchema.index({ name: 'text', description: 'text' });
storeSchema.index({ categories: 1, status: 1 });
storeSchema.index({ 'rating.average': -1 });
storeSchema.index({ verified: 1, status: 1 });

// Virtual for current operating status
storeSchema.virtual('isCurrentlyOpen').get(function() {
  const now = new Date();
  const currentDay = now.getDay();
  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  
  const todayHours = this.operatingHours.find(hours => hours.dayOfWeek === currentDay);
  
  if (!todayHours || todayHours.isClosed) {
    return false;
  }
  
  return currentTime >= todayHours.openTime && currentTime <= todayHours.closeTime;
});

// Virtual for distance (set by query)
storeSchema.virtual('distance');

// Pre-save middleware
storeSchema.pre('save', function(next) {
  if (!this.slug) {
    this.slug = this.name.toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }
  
  // Ensure at least one category
  if (!this.categories || this.categories.length === 0) {
    this.categories = ['grocery'];
  }
  
  next();
});

// Instance methods
storeSchema.methods.updateRating = async function(newRating) {
  const totalRating = (this.rating.average * this.rating.count) + newRating;
  this.rating.count += 1;
  this.rating.average = totalRating / this.rating.count;
  return this.save();
};

storeSchema.methods.isDeliveryAvailable = function(customerLocation, orderValue = 0) {
  if (!this.deliveryOptions.available) {
    return { available: false, reason: 'Delivery not offered' };
  }
  
  if (orderValue < this.deliveryOptions.minOrder) {
    return { 
      available: false, 
      reason: `Minimum order is $${this.deliveryOptions.minOrder}`,
      minOrder: this.deliveryOptions.minOrder,
    };
  }
  
  if (this.deliveryOptions.maxOrder && orderValue > this.deliveryOptions.maxOrder) {
    return { 
      available: false, 
      reason: `Maximum order is $${this.deliveryOptions.maxOrder}`,
      maxOrder: this.deliveryOptions.maxOrder,
    };
  }
  
  // Calculate distance (simplified - in production, use proper distance calculation)
  if (customerLocation) {
    const distance = this.calculateDistance(customerLocation);
    if (distance > this.deliveryOptions.coverageRadius) {
      return { 
        available: false, 
        reason: 'Outside delivery area',
        maxDistance: this.deliveryOptions.coverageRadius,
      };
    }
  }
  
  const fee = orderValue >= (this.deliveryOptions.freeDeliveryThreshold || Infinity) 
    ? 0 
    : this.deliveryOptions.fee;
  
  return {
    available: true,
    fee,
    estimatedTime: {
      min: this.deliveryOptions.estimatedTimeMin,
      max: this.deliveryOptions.estimatedTimeMax,
    },
  };
};

storeSchema.methods.calculateDistance = function(targetLocation) {
  // Simplified distance calculation - in production, use proper geospatial calculations
  const [storeLng, storeLat] = this.location.coordinates.coordinates;
  const [targetLng, targetLat] = targetLocation;
  
  const R = 6371; // Earth's radius in km
  const dLat = (targetLat - storeLat) * Math.PI / 180;
  const dLng = (targetLng - storeLng) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(storeLat * Math.PI / 180) * Math.cos(targetLat * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Static methods
storeSchema.statics.findNearby = function(coordinates, maxDistance = 10, options = {}) {
  const query = {
    'location.coordinates': {
      $near: {
        $geometry: { type: 'Point', coordinates },
        $maxDistance: maxDistance * 1000, // Convert km to meters
      },
    },
    status: 'active',
    verified: true,
  };
  
  if (options.categories) {
    query.categories = { $in: options.categories };
  }
  
  if (options.features) {
    query.features = { $in: options.features };
  }
  
  return this.find(query)
    .limit(options.limit || 20)
    .select('name logo rating location deliveryOptions categories features')
    .lean();
};

storeSchema.statics.searchStores = function(searchTerm, filters = {}) {
  const query = { $and: [{ status: 'active' }] };
  
  if (searchTerm) {
    query.$and.push({
      $text: { $search: searchTerm }
    });
  }
  
  if (filters.categories) {
    query.$and.push({ categories: { $in: filters.categories } });
  }
  
  if (filters.location && filters.radius) {
    query.$and.push({
      'location.coordinates': {
        $near: {
          $geometry: { type: 'Point', coordinates: filters.location },
          $maxDistance: filters.radius * 1000,
        },
      },
    });
  }
  
  if (filters.rating) {
    query.$and.push({ 'rating.average': { $gte: filters.rating } });
  }
  
  return this.find(query)
    .sort({ 'rating.average': -1 })
    .limit(filters.limit || 20);
};

module.exports = mongoose.model('Store', storeSchema);