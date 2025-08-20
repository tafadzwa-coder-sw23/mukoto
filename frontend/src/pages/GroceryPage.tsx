import React, { useState } from 'react';
import { ShoppingListManager } from '../components/grocery/ShoppingListManager';
import { LoyaltyIntegration } from '../components/grocery/LoyaltyIntegration';

const GroceryPage: React.FC = () => {
  const [currentList, setCurrentList] = useState(null);
  const [basketTotal, setBasketTotal] = useState(0);

  const handleListUpdate = (listData: any) => {
    setCurrentList(listData);
    setBasketTotal(listData.totalEstimatedCost || 0);
  };

  const handleApplyCoupon = (couponId: string) => {
    console.log('Applying coupon:', couponId);
    // Implementation for coupon application
  };

  const handleLoyaltyUpdate = (loyaltyData: any) => {
    console.log('Loyalty update:', loyaltyData);
    // Implementation for loyalty updates
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Smart Grocery Shopping</h1>
          <p className="text-gray-600 mt-2">
            Create your shopping list, compare prices, and save money with Afoda's intelligent grocery features
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Main Shopping List */}
          <div className="xl:col-span-2">
            <ShoppingListManager
              onListUpdate={handleListUpdate}
              className="mb-6"
            />
          </div>

          {/* Loyalty & Rewards Sidebar */}
          <div className="xl:col-span-1">
            <LoyaltyIntegration
              userId="user_1" // Replace with actual user ID
              currentBasketTotal={basketTotal}
              onApplyCoupon={handleApplyCoupon}
              onLoyaltyUpdate={handleLoyaltyUpdate}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default GroceryPage;