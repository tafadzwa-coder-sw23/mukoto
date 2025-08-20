import React, { useState, useEffect } from 'react';
import { Gift, CreditCard, Star, Percent, Clock, Check, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface LoyaltyProgram {
  id: string;
  storeId: string;
  storeName: string;
  name: string;
  pointsBalance: number;
  pointsMultiplier: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  nextTierRequirement?: number;
  activeCoupons: Coupon[];
  recentActivity: LoyaltyActivity[];
}

interface Coupon {
  id: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'fixed' | 'bogo';
  discountValue: number;
  minSpend?: number;
  expiryDate: Date;
  category?: string;
  usageLimit: number;
  used: boolean;
}

interface LoyaltyActivity {
  id: string;
  type: 'earned' | 'redeemed' | 'expired';
  points: number;
  description: string;
  date: Date;
  orderId?: string;
}

interface LoyaltyIntegrationProps {
  userId: string;
  currentBasketTotal?: number;
  onApplyCoupon: (couponId: string) => void;
  onLoyaltyUpdate: (loyaltyData: any) => void;
  className?: string;
}

export const LoyaltyIntegration: React.FC<LoyaltyIntegrationProps> = ({
  userId,
  currentBasketTotal = 0,
  onApplyCoupon,
  onLoyaltyUpdate,
  className = '',
}) => {
  const [loyaltyPrograms, setLoyaltyPrograms] = useState<LoyaltyProgram[]>([]);
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAllCoupons, setShowAllCoupons] = useState(false);

  useEffect(() => {
    fetchLoyaltyPrograms();
  }, [userId]);

  const fetchLoyaltyPrograms = async () => {
    setIsLoading(true);
    try {
      // Mock API call - replace with actual implementation
      const programs = await mockFetchLoyaltyPrograms(userId);
      setLoyaltyPrograms(programs);
      if (programs.length > 0) {
        setSelectedProgram(programs[0].id);
      }
    } catch (error) {
      console.error('Failed to fetch loyalty programs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedLoyalty = loyaltyPrograms.find(p => p.id === selectedProgram);

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'bronze': return 'text-orange-700 bg-orange-100';
      case 'silver': return 'text-gray-700 bg-gray-100';
      case 'gold': return 'text-yellow-700 bg-yellow-100';
      case 'platinum': return 'text-purple-700 bg-purple-100';
      default: return 'text-gray-700 bg-gray-100';
    }
  };

  const getPointsToNextTier = (program: LoyaltyProgram) => {
    if (!program.nextTierRequirement) return null;
    return program.nextTierRequirement - program.pointsBalance;
  };

  const getApplicableCoupons = (program: LoyaltyProgram) => {
    return program.activeCoupons.filter(coupon => 
      !coupon.used && 
      new Date(coupon.expiryDate) > new Date() &&
      (!coupon.minSpend || currentBasketTotal >= coupon.minSpend)
    );
  };

  const formatCouponDiscount = (coupon: Coupon) => {
    switch (coupon.discountType) {
      case 'percentage':
        return `${coupon.discountValue}% OFF`;
      case 'fixed':
        return `$${coupon.discountValue} OFF`;
      case 'bogo':
        return 'Buy 1 Get 1';
      default:
        return 'Discount';
    }
  };

  const calculatePotentialEarnings = (basketTotal: number, multiplier: number) => {
    return Math.floor(basketTotal * multiplier);
  };

  if (isLoading) {
    return (
      <div className={`bg-white rounded-lg p-4 ${className}`}>
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-3 w-1/2"></div>
          <div className="space-y-3">
            <div className="h-16 bg-gray-200 rounded"></div>
            <div className="h-12 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (loyaltyPrograms.length === 0) {
    return (
      <div className={`bg-white rounded-lg border p-6 text-center ${className}`}>
        <Gift className="h-12 w-12 mx-auto mb-3 text-gray-300" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Loyalty Programs</h3>
        <p className="text-gray-600 mb-4">
          Join loyalty programs from your favorite stores to earn points and get exclusive offers.
        </p>
        <Button size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Browse Stores
        </Button>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg border ${className}`}>
      <div className="p-4 border-b">
        <h3 className="text-lg font-medium text-gray-900 flex items-center">
          <Gift className="h-5 w-5 mr-2 text-purple-600" />
          Loyalty & Rewards
        </h3>
        
        {loyaltyPrograms.length > 1 && (
          <div className="mt-3">
            <select
              value={selectedProgram || ''}
              onChange={(e) => setSelectedProgram(e.target.value)}
              className="text-sm border border-gray-300 rounded px-3 py-1.5"
            >
              {loyaltyPrograms.map(program => (
                <option key={program.id} value={program.id}>
                  {program.storeName} - {program.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {selectedLoyalty && (
        <div className="p-4 space-y-4">
          {/* Points Balance & Tier Status */}
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h4 className="font-medium text-gray-900">{selectedLoyalty.storeName}</h4>
                <p className="text-sm text-gray-600">{selectedLoyalty.name}</p>
              </div>
              <Badge className={getTierColor(selectedLoyalty.tier)}>
                {selectedLoyalty.tier.toUpperCase()}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-3">
              <div>
                <p className="text-2xl font-bold text-purple-600">
                  {selectedLoyalty.pointsBalance.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Available Points</p>
              </div>
              
              {currentBasketTotal > 0 && (
                <div>
                  <p className="text-lg font-semibold text-green-600">
                    +{calculatePotentialEarnings(currentBasketTotal, selectedLoyalty.pointsMultiplier)}
                  </p>
                  <p className="text-sm text-gray-600">Points from this order</p>
                </div>
              )}
            </div>

            {/* Progress to next tier */}
            {getPointsToNextTier(selectedLoyalty) && (
              <div className="mt-3">
                <div className="flex justify-between text-sm mb-1">
                  <span>Progress to next tier</span>
                  <span>{getPointsToNextTier(selectedLoyalty)} points needed</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full"
                    style={{
                      width: `${(selectedLoyalty.pointsBalance / (selectedLoyalty.nextTierRequirement || 1)) * 100}%`
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Available Coupons */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-gray-900">Available Offers</h4>
              {selectedLoyalty.activeCoupons.length > 3 && (
                <button
                  onClick={() => setShowAllCoupons(!showAllCoupons)}
                  className="text-sm text-purple-600 hover:text-purple-700"
                >
                  {showAllCoupons ? 'Show Less' : `View All (${selectedLoyalty.activeCoupons.length})`}
                </button>
              )}
            </div>

            <div className="space-y-2">
              <AnimatePresence>
                {(showAllCoupons ? selectedLoyalty.activeCoupons : selectedLoyalty.activeCoupons.slice(0, 3))
                  .map((coupon, index) => {
                    const isApplicable = getApplicableCoupons(selectedLoyalty).includes(coupon);
                    
                    return (
                      <motion.div
                        key={coupon.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ delay: index * 0.05 }}
                        className={`p-3 border rounded-lg ${
                          isApplicable 
                            ? 'border-green-200 bg-green-50' 
                            : coupon.used 
                            ? 'border-gray-200 bg-gray-50 opacity-60'
                            : 'border-orange-200 bg-orange-50'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <Percent className="h-4 w-4 text-purple-600" />
                              <h5 className="font-medium text-gray-900">{coupon.title}</h5>
                              <Badge 
                                size="sm" 
                                className={
                                  coupon.used 
                                    ? 'bg-gray-100 text-gray-600'
                                    : isApplicable
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-orange-100 text-orange-800'
                                }
                              >
                                {formatCouponDiscount(coupon)}
                              </Badge>
                            </div>
                            
                            <p className="text-sm text-gray-600 mt-1">
                              {coupon.description}
                            </p>
                            
                            <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                              {coupon.minSpend && (
                                <span>Min spend: ${coupon.minSpend}</span>
                              )}
                              <span className="flex items-center">
                                <Clock className="h-3 w-3 mr-1" />
                                Expires {new Date(coupon.expiryDate).toLocaleDateString()}
                              </span>
                            </div>
                          </div>

                          <div className="ml-3">
                            {coupon.used ? (
                              <Badge size="sm" className="bg-gray-100 text-gray-600">
                                <Check className="h-3 w-3 mr-1" />
                                Used
                              </Badge>
                            ) : isApplicable ? (
                              <Button
                                size="sm"
                                onClick={() => onApplyCoupon(coupon.id)}
                              >
                                Apply
                              </Button>
                            ) : (
                              <div className="text-xs text-gray-500 text-center">
                                {coupon.minSpend && currentBasketTotal < coupon.minSpend
                                  ? `Add $${(coupon.minSpend - currentBasketTotal).toFixed(2)} more`
                                  : 'Not applicable'
                                }
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
              </AnimatePresence>
            </div>

            {selectedLoyalty.activeCoupons.length === 0 && (
              <div className="text-center py-4 text-gray-500">
                <Gift className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                <p>No active offers available</p>
                <p className="text-sm">Check back later for new deals!</p>
              </div>
            )}
          </div>

          {/* Recent Activity */}
          {selectedLoyalty.recentActivity.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Recent Activity</h4>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {selectedLoyalty.recentActivity.slice(0, 5).map(activity => (
                  <div key={activity.id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${
                        activity.type === 'earned' ? 'bg-green-500' :
                        activity.type === 'redeemed' ? 'bg-blue-500' : 'bg-red-500'
                      }`} />
                      <span className="text-gray-900">{activity.description}</span>
                    </div>
                    <div className="text-right">
                      <span className={`font-medium ${
                        activity.type === 'earned' ? 'text-green-600' :
                        activity.type === 'redeemed' ? 'text-blue-600' : 'text-red-600'
                      }`}>
                        {activity.type === 'earned' ? '+' : activity.type === 'redeemed' ? '-' : '-'}
                        {activity.points}
                      </span>
                      <div className="text-xs text-gray-500">
                        {new Date(activity.date).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Mock function to fetch loyalty programs
async function mockFetchLoyaltyPrograms(userId: string): Promise<LoyaltyProgram[]> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  return [
    {
      id: 'loyalty_1',
      storeId: 'store_1',
      storeName: 'SuperSave Grocery',
      name: 'SuperSave Rewards',
      pointsBalance: 2450,
      pointsMultiplier: 2,
      tier: 'gold',
      nextTierRequirement: 3000,
      activeCoupons: [
        {
          id: 'coupon_1',
          title: '15% Off Entire Purchase',
          description: 'Get 15% off your entire grocery order',
          discountType: 'percentage',
          discountValue: 15,
          minSpend: 50,
          expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          usageLimit: 1,
          used: false,
        },
        {
          id: 'coupon_2',
          title: '$5 Off Fresh Produce',
          description: 'Save $5 on fresh fruits and vegetables',
          discountType: 'fixed',
          discountValue: 5,
          minSpend: 20,
          category: 'produce',
          expiryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
          usageLimit: 1,
          used: false,
        },
        {
          id: 'coupon_3',
          title: 'Buy 1 Get 1 Bread',
          description: 'Buy any bread loaf, get second one free',
          discountType: 'bogo',
          discountValue: 1,
          category: 'bakery',
          expiryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
          usageLimit: 2,
          used: false,
        },
      ],
      recentActivity: [
        {
          id: 'activity_1',
          type: 'earned',
          points: 145,
          description: 'Weekly shopping bonus',
          date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          orderId: 'order_123',
        },
        {
          id: 'activity_2',
          type: 'redeemed',
          points: 500,
          description: 'Redeemed $5 discount',
          date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        },
        {
          id: 'activity_3',
          type: 'earned',
          points: 89,
          description: 'Grocery purchase',
          date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          orderId: 'order_122',
        },
      ],
    },
    {
      id: 'loyalty_2',
      storeId: 'store_2',
      storeName: 'Fresh Market',
      name: 'Fresh Rewards',
      pointsBalance: 890,
      pointsMultiplier: 1.5,
      tier: 'silver',
      nextTierRequirement: 1500,
      activeCoupons: [
        {
          id: 'coupon_4',
          title: '10% Off Organic Products',
          description: 'Save on all organic items',
          discountType: 'percentage',
          discountValue: 10,
          category: 'organic',
          expiryDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
          usageLimit: 1,
          used: false,
        },
      ],
      recentActivity: [
        {
          id: 'activity_4',
          type: 'earned',
          points: 67,
          description: 'Organic produce purchase',
          date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        },
      ],
    },
  ];
}

export default LoyaltyIntegration;