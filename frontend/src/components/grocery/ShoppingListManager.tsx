import React, { useState, useCallback, useEffect } from 'react';
import { Plus, Mic, Camera, ShoppingCart, Trash2, Edit3 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';

import { BarcodeScanner } from './BarcodeScanner';
import { VoiceInput } from './VoiceInput';
import { SmartSuggestions } from './SmartSuggestions';
import { PriceComparisonView } from './PriceComparisonView';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Badge } from '../common/Badge';

// Types and Schemas
const shoppingItemSchema = z.object({
  id: z.string(),
  productId: z.string().optional(),
  name: z.string().min(1, 'Item name is required'),
  quantity: z.number().min(0.1, 'Quantity must be positive'),
  unit: z.string().default('pcs'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  estimatedPrice: z.number().optional(),
  notes: z.string().optional(),
});

const shoppingListSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'List name is required'),
  items: z.array(shoppingItemSchema),
  totalEstimatedCost: z.number().default(0),
  preferredStores: z.array(z.string()).default([]),
});

type ShoppingItem = z.infer<typeof shoppingItemSchema>;
type ShoppingList = z.infer<typeof shoppingListSchema>;

interface ShoppingListManagerProps {
  listId?: string;
  onListUpdate?: (list: ShoppingList) => void;
  className?: string;
}

export const ShoppingListManager: React.FC<ShoppingListManagerProps> = ({
  listId,
  onListUpdate,
  className = '',
}) => {
  const [activeInput, setActiveInput] = useState<'none' | 'voice' | 'barcode'>('none');
  const [showPriceComparison, setShowPriceComparison] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ShoppingList>({
    resolver: zodResolver(shoppingListSchema),
    defaultValues: {
      id: listId || `list_${Date.now()}`,
      name: 'My Shopping List',
      items: [],
      totalEstimatedCost: 0,
      preferredStores: [],
    },
  });

  const { fields, append, remove, update } = useFieldArray({
    control,
    name: 'items',
  });

  const watchedItems = watch('items');

  // Calculate total estimated cost
  useEffect(() => {
    const total = watchedItems.reduce((sum, item) => {
      return sum + (item.estimatedPrice || 0) * item.quantity;
    }, 0);
    setValue('totalEstimatedCost', total);
  }, [watchedItems, setValue]);

  const handleAddItem = useCallback((itemData: Partial<ShoppingItem>) => {
    const newItem: ShoppingItem = {
      id: `item_${Date.now()}`,
      name: itemData.name || '',
      quantity: itemData.quantity || 1,
      unit: itemData.unit || 'pcs',
      priority: itemData.priority || 'medium',
      estimatedPrice: itemData.estimatedPrice,
      notes: itemData.notes,
      productId: itemData.productId,
    };

    append(newItem);
    toast.success(`Added ${newItem.name} to your list`);
  }, [append]);

  const handleVoiceInput = useCallback((transcript: string) => {
    // Simple parsing - can be enhanced with NLP
    const items = transcript.split(',').map(item => item.trim());
    
    items.forEach(itemName => {
      if (itemName) {
        handleAddItem({ name: itemName });
      }
    });
    
    setActiveInput('none');
  }, [handleAddItem]);

  const handleBarcodeDetected = useCallback(async (barcode: string) => {
    setIsLoading(true);
    try {
      // Mock API call - replace with actual product lookup
      const productData = await mockProductLookup(barcode);
      handleAddItem({
        name: productData.name,
        productId: productData.id,
        estimatedPrice: productData.price,
        unit: productData.unit,
      });
    } catch (error) {
      toast.error('Product not found. Please add manually.');
    } finally {
      setIsLoading(false);
      setActiveInput('none');
    }
  }, [handleAddItem]);

  const handleRemoveItem = useCallback((index: number) => {
    remove(index);
    toast.success('Item removed from list');
  }, [remove]);

  const handleUpdateQuantity = useCallback((index: number, quantity: number) => {
    update(index, { ...fields[index], quantity });
  }, [fields, update]);

  const onSubmit = useCallback((data: ShoppingList) => {
    onListUpdate?.(data);
    toast.success('Shopping list updated!');
  }, [onListUpdate]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-lg p-6 ${className}`}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <ShoppingCart className="h-6 w-6 text-blue-600" />
            <Input
              placeholder="My Shopping List"
              className="text-xl font-semibold border-none p-0 focus:ring-0"
              {...control.register('name')}
            />
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Estimated Total</p>
            <p className="text-2xl font-bold text-green-600">
              ${watch('totalEstimatedCost').toFixed(2)}
            </p>
          </div>
        </div>

        {/* Quick Add Controls */}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setActiveInput('voice')}
            className="flex items-center space-x-2"
          >
            <Mic className="h-4 w-4" />
            <span>Voice Add</span>
          </Button>
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setActiveInput('barcode')}
            className="flex items-center space-x-2"
          >
            <Camera className="h-4 w-4" />
            <span>Scan Barcode</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPriceComparison(!showPriceComparison)}
            className="flex items-center space-x-2"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Compare Prices</span>
          </Button>
        </div>

        {/* Active Input Components */}
        <AnimatePresence>
          {activeInput === 'voice' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <VoiceInput
                onTranscript={handleVoiceInput}
                onClose={() => setActiveInput('none')}
              />
            </motion.div>
          )}

          {activeInput === 'barcode' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <BarcodeScanner
                onDetected={handleBarcodeDetected}
                onClose={() => setActiveInput('none')}
                isLoading={isLoading}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Smart Suggestions */}
        <SmartSuggestions
          currentItems={watchedItems}
          onAddItem={handleAddItem}
        />

        {/* Shopping List Items */}
        <div className="space-y-3">
          <h3 className="text-lg font-medium text-gray-900">
            Items ({fields.length})
          </h3>
          
          <AnimatePresence>
            {fields.map((field, index) => (
              <motion.div
                key={field.id}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h4 className="font-medium text-gray-900">{field.name}</h4>
                    <Badge className={getPriorityColor(field.priority)}>
                      {field.priority}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center space-x-4 mt-1">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(index, Math.max(0.1, field.quantity - 1))}
                        className="w-8 h-8 rounded-full bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                      >
                        -
                      </button>
                      <span className="text-sm font-medium w-12 text-center">
                        {field.quantity} {field.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(index, field.quantity + 1)}
                        className="w-8 h-8 rounded-full bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                      >
                        +
                      </button>
                    </div>
                    
                    {field.estimatedPrice && (
                      <p className="text-sm text-green-600 font-medium">
                        ${(field.estimatedPrice * field.quantity).toFixed(2)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {/* Edit functionality */}}
                  >
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveItem(index)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {fields.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <ShoppingCart className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p>Your shopping list is empty</p>
              <p className="text-sm">Add items using voice, barcode scan, or manual entry</p>
            </div>
          )}
        </div>

        {/* Price Comparison */}
        {showPriceComparison && fields.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="border-t pt-6"
          >
            <PriceComparisonView
              items={watchedItems}
              onStoreSelect={(storeId) => {
                const currentStores = watch('preferredStores');
                if (!currentStores.includes(storeId)) {
                  setValue('preferredStores', [...currentStores, storeId]);
                }
              }}
            />
          </motion.div>
        )}

        {/* Actions */}
        <div className="flex justify-between pt-4 border-t">
          <Button type="button" variant="outline">
            Save as Template
          </Button>
          
          <div className="space-x-3">
            <Button type="button" variant="outline">
              Share List
            </Button>
            <Button type="submit">
              Update List
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

// Mock function - replace with actual API call
async function mockProductLookup(barcode: string) {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Mock product data
  const mockProducts: Record<string, any> = {
    '123456789': {
      id: 'prod_1',
      name: 'Coca Cola 500ml',
      price: 1.99,
      unit: 'bottle',
    },
    '987654321': {
      id: 'prod_2',
      name: 'White Bread Loaf',
      price: 2.49,
      unit: 'loaf',
    },
  };

  if (mockProducts[barcode]) {
    return mockProducts[barcode];
  }
  
  throw new Error('Product not found');
}