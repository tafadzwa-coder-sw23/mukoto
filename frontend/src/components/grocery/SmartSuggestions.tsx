import React, { useState, useEffect, useMemo } from 'react';
import { Plus, TrendingUp, Clock, Star, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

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

interface SuggestedItem {
  id: string;
  name: string;
  category: string;
  estimatedPrice: number;
  unit: string;
  reason: 'frequently_bought_together' | 'seasonal' | 'promotion' | 'running_low' | 'habit';
  confidence: number; // 0-1
  discount?: {
    percentage: number;
    originalPrice: number;
  };
  nutritionalInfo?: {
    isHealthy: boolean;
    tags: string[];
  };
  lastPurchased?: Date;
}

interface SmartSuggestionsProps {
  currentItems: ShoppingItem[];
  onAddItem: (item: Partial<ShoppingItem>) => void;
  userId?: string;
  className?: string;
}

export const SmartSuggestions: React.FC<SmartSuggestionsProps> = ({
  currentItems,
  onAddItem,
  userId = 'user_1',
  className = '',
}) => {
  const [suggestions, setSuggestions] = useState<SuggestedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('all');

  // Mock user purchase history and preferences
  const mockUserData = {
    frequentItems: [
      'milk', 'bread', 'eggs', 'bananas', 'chicken breast', 'rice', 'pasta', 'onions'
    ],
    dietaryPreferences: ['organic', 'low-sugar'],
    averageWeeklySpend: 75,
    lastShoppingDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
  };

  // Generate smart suggestions based on current list and user data
  useEffect(() => {
    const generateSuggestions = async () => {
      setIsLoading(true);
      
      try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 800));
        
        const generated = await mockGenerateSuggestions(currentItems, mockUserData);
        setSuggestions(generated);
      } catch (error) {
        console.error('Failed to generate suggestions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    generateSuggestions();
  }, [currentItems]);

  // Group suggestions by category
  const suggestionsByCategory = useMemo(() => {
    const grouped = suggestions.reduce((acc, suggestion) => {
      if (!acc[suggestion.category]) {
        acc[suggestion.category] = [];
      }
      acc[suggestion.category].push(suggestion);
      return acc;
    }, {} as Record<string, SuggestedItem[]>);

    // Sort each category by confidence
    Object.keys(grouped).forEach(category => {
      grouped[category].sort((a, b) => b.confidence - a.confidence);
    });

    return grouped;
  }, [suggestions]);

  const categories = ['all', ...Object.keys(suggestionsByCategory)];

  const filteredSuggestions = useMemo(() => {
    if (activeCategory === 'all') {
      return suggestions.sort((a, b) => b.confidence - a.confidence);
    }
    return suggestionsByCategory[activeCategory] || [];
  }, [suggestions, suggestionsByCategory, activeCategory]);

  const handleAddSuggestion = (suggestion: SuggestedItem) => {
    onAddItem({
      name: suggestion.name,
      quantity: 1,
      unit: suggestion.unit,
      estimatedPrice: suggestion.discount?.originalPrice || suggestion.estimatedPrice,
      priority: suggestion.confidence > 0.8 ? 'high' : 'medium',
    });
  };

  const getReasonIcon = (reason: SuggestedItem['reason']) => {
    switch (reason) {
      case 'frequently_bought_together':
        return <TrendingUp className="h-4 w-4" />;
      case 'seasonal':
        return <Star className="h-4 w-4" />;
      case 'promotion':
        return <Zap className="h-4 w-4" />;
      case 'running_low':
        return <Clock className="h-4 w-4" />;
      case 'habit':
        return <Clock className="h-4 w-4" />;
      default:
        return <Plus className="h-4 w-4" />;
    }
  };

  const getReasonText = (reason: SuggestedItem['reason']) => {
    switch (reason) {
      case 'frequently_bought_together':
        return 'Often bought together';
      case 'seasonal':
        return 'Seasonal favorite';
      case 'promotion':
        return 'On sale now';
      case 'running_low':
        return 'Usually restocked by now';
      case 'habit':
        return 'Regular purchase';
      default:
        return 'Suggested';
    }
  };

  const getReasonColor = (reason: SuggestedItem['reason']) => {
    switch (reason) {
      case 'frequently_bought_together':
        return 'bg-blue-100 text-blue-800';
      case 'seasonal':
        return 'bg-purple-100 text-purple-800';
      case 'promotion':
        return 'bg-red-100 text-red-800';
      case 'running_low':
        return 'bg-orange-100 text-orange-800';
      case 'habit':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className={`bg-white rounded-lg p-4 ${className}`}>
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-3 w-1/3"></div>
          <div className="space-y-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center space-x-3">
                <div className="h-12 w-12 bg-gray-200 rounded"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded mb-1"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </div>
                <div className="h-8 w-16 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (suggestions.length === 0) {
    return (
      <div className={`bg-white rounded-lg p-4 ${className}`}>
        <h3 className="text-lg font-medium text-gray-900 mb-3">Smart Suggestions</h3>
        <div className="text-center py-4 text-gray-500">
          <Plus className="h-8 w-8 mx-auto mb-2 text-gray-300" />
          <p>No suggestions available</p>
          <p className="text-sm">Add more items to get personalized recommendations</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg border ${className}`}>
      <div className="p-4 border-b">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">Smart Suggestions</h3>
          <Badge className="bg-blue-100 text-blue-800">
            {suggestions.length} items
          </Badge>
        </div>

        {/* Category filters */}
        <div className="flex space-x-2 mt-3 overflow-x-auto">
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`px-3 py-1 rounded-full text-sm font-medium whitespace-nowrap ${
                activeCategory === category
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {category === 'all' ? 'All' : category.charAt(0).toUpperCase() + category.slice(1)}
              {category !== 'all' && suggestionsByCategory[category] && (
                <span className="ml-1 text-xs">
                  ({suggestionsByCategory[category].length})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4">
        <div className="space-y-3 max-h-80 overflow-y-auto">
          {filteredSuggestions.map((suggestion, index) => (
            <motion.div
              key={suggestion.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <h4 className="font-medium text-gray-900">{suggestion.name}</h4>
                  
                  {suggestion.discount && (
                    <Badge className="bg-red-100 text-red-800">
                      {suggestion.discount.percentage}% OFF
                    </Badge>
                  )}
                  
                  {suggestion.nutritionalInfo?.isHealthy && (
                    <Badge className="bg-green-100 text-green-800">
                      Healthy Choice
                    </Badge>
                  )}
                </div>

                <div className="flex items-center space-x-4 mt-1">
                  <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs ${getReasonColor(suggestion.reason)}`}>
                    {getReasonIcon(suggestion.reason)}
                    <span>{getReasonText(suggestion.reason)}</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    {suggestion.discount ? (
                      <>
                        <span className="text-sm text-gray-400 line-through">
                          ${suggestion.discount.originalPrice.toFixed(2)}
                        </span>
                        <span className="text-sm font-medium text-green-600">
                          ${suggestion.estimatedPrice.toFixed(2)}
                        </span>
                      </>
                    ) : (
                      <span className="text-sm font-medium text-gray-900">
                        ${suggestion.estimatedPrice.toFixed(2)}
                      </span>
                    )}
                    <span className="text-xs text-gray-500">per {suggestion.unit}</span>
                  </div>
                </div>

                {suggestion.nutritionalInfo?.tags && (
                  <div className="flex space-x-1 mt-2">
                    {suggestion.nutritionalInfo.tags.map(tag => (
                      <Badge key={tag} className="bg-gray-100 text-gray-600 text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <div className="text-right">
                  <div className="text-xs text-gray-500">Confidence</div>
                  <div className="text-sm font-medium">
                    {(suggestion.confidence * 100).toFixed(0)}%
                  </div>
                </div>

                <Button
                  size="sm"
                  onClick={() => handleAddSuggestion(suggestion)}
                  className="flex items-center space-x-1"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add</span>
                </Button>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredSuggestions.length === 0 && activeCategory !== 'all' && (
          <div className="text-center py-4 text-gray-500">
            <p>No suggestions in this category</p>
            <button
              onClick={() => setActiveCategory('all')}
              className="text-blue-600 hover:text-blue-700 text-sm mt-1"
            >
              View all suggestions
            </button>
          </div>
        )}
      </div>

      {/* Quick add frequently bought items */}
      <div className="p-4 border-t bg-gray-50">
        <h4 className="text-sm font-medium text-gray-700 mb-2">Quick Add</h4>
        <div className="flex flex-wrap gap-2">
          {mockUserData.frequentItems.slice(0, 6).map(item => (
            <button
              key={item}
              onClick={() => onAddItem({ name: item, quantity: 1, unit: 'pcs' })}
              className="px-3 py-1 bg-white border border-gray-200 rounded-full text-sm text-gray-700 hover:bg-gray-100 transition-colors"
            >
              + {item}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// Mock function to generate suggestions
async function mockGenerateSuggestions(
  currentItems: ShoppingItem[],
  userData: any
): Promise<SuggestedItem[]> {
  // Simulate API processing time
  await new Promise(resolve => setTimeout(resolve, 500));

  const suggestions: SuggestedItem[] = [];

  // Mock suggestion generation logic
  const mockSuggestions = [
    {
      id: 'sug_1',
      name: 'Organic Milk 1L',
      category: 'dairy',
      estimatedPrice: 3.49,
      unit: 'bottle',
      reason: 'habit' as const,
      confidence: 0.92,
      nutritionalInfo: {
        isHealthy: true,
        tags: ['organic', 'protein-rich'],
      },
      lastPurchased: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    },
    {
      id: 'sug_2',
      name: 'Fresh Bananas',
      category: 'fruits',
      estimatedPrice: 1.99,
      unit: 'bunch',
      reason: 'frequently_bought_together' as const,
      confidence: 0.85,
      nutritionalInfo: {
        isHealthy: true,
        tags: ['potassium', 'natural-sugar'],
      },
    },
    {
      id: 'sug_3',
      name: 'Whole Grain Bread',
      category: 'bakery',
      estimatedPrice: 2.29,
      unit: 'loaf',
      reason: 'promotion' as const,
      confidence: 0.78,
      discount: {
        percentage: 15,
        originalPrice: 2.69,
      },
      nutritionalInfo: {
        isHealthy: true,
        tags: ['whole-grain', 'fiber'],
      },
    },
    {
      id: 'sug_4',
      name: 'Free Range Eggs',
      category: 'dairy',
      estimatedPrice: 4.99,
      unit: 'dozen',
      reason: 'running_low' as const,
      confidence: 0.88,
      nutritionalInfo: {
        isHealthy: true,
        tags: ['protein', 'free-range'],
      },
    },
    {
      id: 'sug_5',
      name: 'Seasonal Strawberries',
      category: 'fruits',
      estimatedPrice: 3.99,
      unit: 'punnet',
      reason: 'seasonal' as const,
      confidence: 0.72,
      nutritionalInfo: {
        isHealthy: true,
        tags: ['vitamin-c', 'seasonal'],
      },
    },
  ];

  // Filter out items already in the current list
  const currentItemNames = currentItems.map(item => item.name.toLowerCase());
  
  return mockSuggestions.filter(suggestion => 
    !currentItemNames.includes(suggestion.name.toLowerCase())
  );
}

export default SmartSuggestions;