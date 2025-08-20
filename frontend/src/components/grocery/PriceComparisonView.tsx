import React, { useState, useEffect, useMemo } from 'react';
import { MapPin, Clock, Star, TrendingDown, TrendingUp, DollarSign } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { LoadingSpinner } from '../common/LoadingSpinner';

interface ShoppingItem {
  id: string;
  productId?: string;
  name: string;
  quantity: number;
  unit: string;
  priority: 'low' | 'medium' | 'high';
  estimatedPrice?: number;
  notes?: string;
}

interface Store {
  id: string;
  name: string;
  logo?: string;
  rating: number;
  distance: number; // in km
  estimatedTravelTime: number; // in minutes
  isOpen: boolean;
  address: string;
  loyaltyProgram?: {
    name: string;
    pointsMultiplier: number;
    hasActiveCoupons: boolean;
  };
  deliveryOptions: {
    available: boolean;
    fee: number;
    minOrder: number;
    estimatedTime: number;
  };
}

interface PriceData {
  storeId: string;
  productId: string;
  price: number;
  originalPrice?: number;
  isOnSale: boolean;
  inStock: boolean;
  lastUpdated: Date;
  loyaltyPrice?: number;
}

interface StoreComparison {
  store: Store;
  totalCost: number;
  availableItems: number;
  unavailableItems: string[];
  totalSavings: number;
  loyaltyPoints: number;
  priceBreakdown: {
    productId: string;
    name: string;
    price: number;
    originalPrice?: number;
    inStock: boolean;
    isOnSale: boolean;
  }[];
}

interface PriceComparisonViewProps {
  items: ShoppingItem[];
  onStoreSelect: (storeId: string) => void;
  className?: string;
}

export const PriceComparisonView: React.FC<PriceComparisonViewProps> = ({
  items,
  onStoreSelect,
  className = '',
}) => {
  const [storeComparisons, setStoreComparisons] = useState<StoreComparison[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedStore, setSelectedStore] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'price' | 'distance' | 'rating'>('price');

  // Mock data - replace with actual API calls
  const mockStores: Store[] = [
    {
      id: 'store_1',
      name: 'SuperSave Grocery',
      rating: 4.5,
      distance: 2.3,
      estimatedTravelTime: 8,
      isOpen: true,
      address: '123 Main Street, Harare',
      loyaltyProgram: {
        name: 'SuperSave Rewards',
        pointsMultiplier: 2,
        hasActiveCoupons: true,
      },
      deliveryOptions: {
        available: true,
        fee: 3.99,
        minOrder: 25,
        estimatedTime: 45,
      },
    },
    {
      id: 'store_2',
      name: 'Fresh Market',
      rating: 4.2,
      distance: 1.8,
      estimatedTravelTime: 6,
      isOpen: true,
      address: '456 Oak Avenue, Harare',
      loyaltyProgram: {
        name: 'Fresh Rewards',
        pointsMultiplier: 1.5,
        hasActiveCoupons: false,
      },
      deliveryOptions: {
        available: false,
        fee: 0,
        minOrder: 0,
        estimatedTime: 0,
      },
    },
    {
      id: 'store_3',
      name: 'QuickMart Express',
      rating: 3.8,
      distance: 0.9,
      estimatedTravelTime: 4,
      isOpen: true,
      address: '789 Pine Road, Harare',
      deliveryOptions: {
        available: true,
        fee: 2.99,
        minOrder: 15,
        estimatedTime: 30,
      },
    },
  ];

  // Fetch price comparisons
  useEffect(() => {
    const fetchPriceComparisons = async () => {
      setIsLoading(true);
      
      try {
        // Mock API call - replace with actual implementation
        const comparisons = await mockCalculateStoreComparisons(items, mockStores);
        setStoreComparisons(comparisons);
      } catch (error) {
        console.error('Failed to fetch price comparisons:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (items.length > 0) {
      fetchPriceComparisons();
    }
  }, [items]);

  // Sort store comparisons
  const sortedComparisons = useMemo(() => {
    const sorted = [...storeComparisons];
    
    switch (sortBy) {
      case 'price':
        return sorted.sort((a, b) => a.totalCost - b.totalCost);
      case 'distance':
        return sorted.sort((a, b) => a.store.distance - b.store.distance);
      case 'rating':
        return sorted.sort((a, b) => b.store.rating - a.store.rating);
      default:
        return sorted;
    }
  }, [storeComparisons, sortBy]);

  const handleStoreSelect = (storeId: string) => {
    setSelectedStore(storeId);
    onStoreSelect(storeId);
  };

  const getBestValueStore = () => {
    if (storeComparisons.length === 0) return null;
    return sortedComparisons[0];
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  if (isLoading) {
    return (
      <div className={`bg-white rounded-lg p-6 ${className}`}>
        <div className="flex items-center justify-center py-8">
          <LoadingSpinner size="lg" />
          <span className="ml-3 text-gray-600">Comparing prices across stores...</span>
        </div>
      </div>
    );
  }

  if (storeComparisons.length === 0) {
    return (
      <div className={`bg-white rounded-lg p-6 ${className}`}>
        <div className="text-center py-8 text-gray-500">
          <DollarSign className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <p>No price comparisons available</p>
          <p className="text-sm">Try adding more items to your list</p>
        </div>
      </div>
    );
  }

  const bestValueStore = getBestValueStore();

  return (
    <div className={`bg-white rounded-lg shadow-lg ${className}`}>
      <div className="p-6 border-b">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Price Comparison</h2>
          
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-500">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'price' | 'distance' | 'rating')}
              className="text-sm border border-gray-300 rounded px-2 py-1"
            >
              <option value="price">Best Price</option>
              <option value="distance">Closest</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        {bestValueStore && (
          <div className="mt-4 p-4 bg-green-50 rounded-lg">
            <div className="flex items-center space-x-2">
              <Badge className="bg-green-100 text-green-800">Best Value</Badge>
              <span className="font-medium text-green-900">{bestValueStore.store.name}</span>
            </div>
            <p className="text-sm text-green-700 mt-1">
              Save {formatCurrency(storeComparisons[1]?.totalCost - bestValueStore.totalCost || 0)} 
              compared to the next best option
            </p>
          </div>
        )}
      </div>

      <div className="divide-y">
        {sortedComparisons.map((comparison, index) => (
          <motion.div
            key={comparison.store.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`p-6 hover:bg-gray-50 cursor-pointer transition-colors ${
              selectedStore === comparison.store.id ? 'bg-blue-50 border-l-4 border-blue-500' : ''
            }`}
            onClick={() => handleStoreSelect(comparison.store.id)}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">
                      {comparison.store.name}
                    </h3>
                    <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                      <div className="flex items-center space-x-1">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        <span>{comparison.store.rating}</span>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <MapPin className="h-4 w-4" />
                        <span>{comparison.store.distance}km away</span>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <Clock className="h-4 w-4" />
                        <span>{comparison.store.estimatedTravelTime} min</span>
                      </div>
                      
                      {!comparison.store.isOpen && (
                        <Badge className="bg-red-100 text-red-800">Closed</Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Total Cost</p>
                    <p className="text-xl font-bold text-gray-900">
                      {formatCurrency(comparison.totalCost)}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-gray-500">Available Items</p>
                    <p className="text-lg font-medium text-green-600">
                      {comparison.availableItems}/{items.length}
                    </p>
                  </div>
                  
                  {comparison.totalSavings > 0 && (
                    <div>
                      <p className="text-sm text-gray-500">Total Savings</p>
                      <p className="text-lg font-medium text-green-600 flex items-center">
                        <TrendingDown className="h-4 w-4 mr-1" />
                        {formatCurrency(comparison.totalSavings)}
                      </p>
                    </div>
                  )}
                  
                  {comparison.store.loyaltyProgram && (
                    <div>
                      <p className="text-sm text-gray-500">Loyalty Points</p>
                      <p className="text-lg font-medium text-purple-600">
                        +{comparison.loyaltyPoints} pts
                      </p>
                    </div>
                  )}
                </div>

                {comparison.unavailableItems.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm text-red-600">
                      Unavailable: {comparison.unavailableItems.join(', ')}
                    </p>
                  </div>
                )}

                {comparison.store.loyaltyProgram?.hasActiveCoupons && (
                  <div className="mt-2">
                    <Badge className="bg-purple-100 text-purple-800">
                      Active Coupons Available
                    </Badge>
                  </div>
                )}

                {comparison.store.deliveryOptions.available && (
                  <div className="mt-2 text-sm text-gray-600">
                    <p>
                      Delivery: {formatCurrency(comparison.store.deliveryOptions.fee)} 
                      (min order: {formatCurrency(comparison.store.deliveryOptions.minOrder)})
                      • {comparison.store.deliveryOptions.estimatedTime} min
                    </p>
                  </div>
                )}
              </div>

              <div className="text-right">
                {index === 0 && (
                  <Badge className="bg-green-100 text-green-800 mb-2">
                    Best Price
                  </Badge>
                )}
                
                <Button
                  variant={selectedStore === comparison.store.id ? 'default' : 'outline'}
                  size="sm"
                  className="mt-2"
                >
                  {selectedStore === comparison.store.id ? 'Selected' : 'Select Store'}
                </Button>
              </div>
            </div>

            {/* Expandable price breakdown */}
            {selectedStore === comparison.store.id && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-4 pt-4 border-t"
              >
                <h4 className="font-medium text-gray-900 mb-3">Price Breakdown</h4>
                <div className="space-y-2">
                  {comparison.priceBreakdown.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center space-x-2">
                        <span className={item.inStock ? 'text-gray-900' : 'text-red-500'}>
                          {item.name}
                        </span>
                        {item.isOnSale && (
                          <Badge className="bg-red-100 text-red-800 text-xs">Sale</Badge>
                        )}
                        {!item.inStock && (
                          <Badge className="bg-gray-100 text-gray-800 text-xs">Out of Stock</Badge>
                        )}
                      </div>
                      
                      <div className="text-right">
                        {item.originalPrice && item.originalPrice !== item.price && (
                          <span className="text-gray-400 line-through text-xs mr-2">
                            {formatCurrency(item.originalPrice)}
                          </span>
                        )}
                        <span className={item.inStock ? 'text-gray-900' : 'text-gray-400'}>
                          {formatCurrency(item.price)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// Mock function to calculate store comparisons
async function mockCalculateStoreComparisons(
  items: ShoppingItem[],
  stores: Store[]
): Promise<StoreComparison[]> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1500));

  // Mock price database
  const mockPrices: Record<string, Record<string, PriceData>> = {
    store_1: {
      'Coca Cola 500ml': {
        storeId: 'store_1',
        productId: 'prod_1',
        price: 1.99,
        originalPrice: 2.29,
        isOnSale: true,
        inStock: true,
        lastUpdated: new Date(),
        loyaltyPrice: 1.79,
      },
      'White Bread Loaf': {
        storeId: 'store_1',
        productId: 'prod_2',
        price: 2.49,
        isOnSale: false,
        inStock: true,
        lastUpdated: new Date(),
      },
    },
    store_2: {
      'Coca Cola 500ml': {
        storeId: 'store_2',
        productId: 'prod_1',
        price: 2.09,
        isOnSale: false,
        inStock: true,
        lastUpdated: new Date(),
      },
      'White Bread Loaf': {
        storeId: 'store_2',
        productId: 'prod_2',
        price: 2.29,
        isOnSale: false,
        inStock: false,
        lastUpdated: new Date(),
      },
    },
    store_3: {
      'Coca Cola 500ml': {
        storeId: 'store_3',
        productId: 'prod_1',
        price: 2.19,
        isOnSale: false,
        inStock: true,
        lastUpdated: new Date(),
      },
      'White Bread Loaf': {
        storeId: 'store_3',
        productId: 'prod_2',
        price: 2.39,
        isOnSale: false,
        inStock: true,
        lastUpdated: new Date(),
      },
    },
  };

  return stores.map(store => {
    const storeId = store.id;
    const storePrices = mockPrices[storeId] || {};
    
    let totalCost = 0;
    let availableItems = 0;
    let totalSavings = 0;
    const unavailableItems: string[] = [];
    const priceBreakdown: StoreComparison['priceBreakdown'] = [];

    items.forEach(item => {
      const priceData = storePrices[item.name];
      
      if (priceData && priceData.inStock) {
        const itemCost = priceData.price * item.quantity;
        totalCost += itemCost;
        availableItems++;
        
        if (priceData.originalPrice && priceData.originalPrice > priceData.price) {
          totalSavings += (priceData.originalPrice - priceData.price) * item.quantity;
        }
        
        priceBreakdown.push({
          productId: priceData.productId,
          name: item.name,
          price: priceData.price,
          originalPrice: priceData.originalPrice,
          inStock: true,
          isOnSale: priceData.isOnSale,
        });
      } else {
        unavailableItems.push(item.name);
        priceBreakdown.push({
          productId: item.id,
          name: item.name,
          price: item.estimatedPrice || 0,
          inStock: false,
          isOnSale: false,
        });
      }
    });

    const loyaltyPoints = store.loyaltyProgram 
      ? Math.floor(totalCost * store.loyaltyProgram.pointsMultiplier)
      : 0;

    return {
      store,
      totalCost,
      availableItems,
      unavailableItems,
      totalSavings,
      loyaltyPoints,
      priceBreakdown,
    };
  });
}