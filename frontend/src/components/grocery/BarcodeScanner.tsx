import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
import { Camera, X, AlertCircle } from 'lucide-react';
import { Button } from '../common/Button';
import { LoadingSpinner } from '../common/LoadingSpinner';

interface BarcodeScannerProps {
  onDetected: (barcode: string) => void;
  onClose: () => void;
  isLoading?: boolean;
}

export const BarcodeScanner: React.FC<BarcodeScannerProps> = ({
  onDetected,
  onClose,
  isLoading = false,
}) => {
  const webcamRef = useRef<Webcam>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanActive, setScanActive] = useState(true);

  useEffect(() => {
    // Check camera permissions
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then(() => {
        setHasPermission(true);
        // Initialize barcode detection library here
        // For now, we'll use a mock implementation
        startBarcodeDetection();
      })
      .catch((err) => {
        setHasPermission(false);
        setError('Camera access denied. Please enable camera permissions and try again.');
      });

    return () => {
      setScanActive(false);
    };
  }, []);

  const startBarcodeDetection = () => {
    // Mock barcode detection - replace with actual barcode scanning library
    // You can use libraries like @zxing/library or quagga2
    const mockDetection = () => {
      if (!scanActive) return;
      
      // Simulate barcode detection after 3 seconds
      setTimeout(() => {
        if (scanActive) {
          // Mock detected barcode
          const mockBarcodes = ['123456789', '987654321', '456789123'];
          const randomBarcode = mockBarcodes[Math.floor(Math.random() * mockBarcodes.length)];
          onDetected(randomBarcode);
        }
      }, 3000);
    };

    mockDetection();
  };

  const handleManualEntry = () => {
    const barcode = prompt('Enter barcode manually:');
    if (barcode && barcode.trim()) {
      onDetected(barcode.trim());
    }
  };

  if (hasPermission === null) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingSpinner size="lg" />
        <span className="ml-3 text-gray-600">Requesting camera access...</span>
      </div>
    );
  }

  if (hasPermission === false) {
    return (
      <div className="bg-white rounded-lg border p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Barcode Scanner</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="text-center py-6">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-500" />
          <h4 className="text-lg font-medium text-gray-900 mb-2">Camera Access Required</h4>
          <p className="text-gray-600 mb-4">{error}</p>
          
          <div className="space-y-3">
            <Button
              onClick={() => window.location.reload()}
              className="w-full"
            >
              Try Again
            </Button>
            
            <Button
              variant="outline"
              onClick={handleManualEntry}
              className="w-full"
            >
              Enter Barcode Manually
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="text-lg font-medium text-gray-900">Scan Barcode</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          disabled={isLoading}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="relative">
        {isLoading && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-10">
            <div className="bg-white rounded-lg p-4 flex items-center space-x-3">
              <LoadingSpinner />
              <span className="text-gray-900">Looking up product...</span>
            </div>
          </div>
        )}

        <div className="relative aspect-video bg-gray-100">
          <Webcam
            ref={webcamRef}
            audio={false}
            videoConstraints={{
              width: 640,
              height: 480,
              facingMode: 'environment', // Use back camera if available
            }}
            className="w-full h-full object-cover"
          />
          
          {/* Scanning overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-64 h-32 border-2 border-white border-dashed rounded-lg flex items-center justify-center">
              <Camera className="h-8 w-8 text-white opacity-80" />
            </div>
          </div>
          
          {/* Scanning animation */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-64 h-32 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-0.5 bg-red-500 animate-pulse" />
              <div 
                className="absolute top-0 left-0 right-0 h-0.5 bg-red-400 opacity-50"
                style={{
                  animation: 'scan 2s linear infinite',
                }}
              />
            </div>
          </div>
        </div>

        <div className="p-4 bg-gray-50">
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-3">
              Position the barcode within the scanning area
            </p>
            
            <div className="flex justify-center space-x-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleManualEntry}
                disabled={isLoading}
              >
                Enter Manually
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes scan {
          0% { transform: translateY(0); }
          100% { transform: translateY(128px); }
        }
      `}</style>
    </div>
  );
};

export default BarcodeScanner;