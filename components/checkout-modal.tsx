'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Check, ShoppingBag, Loader2, ExternalLink } from 'lucide-react';
import { GarmentConfig } from '@/lib/types/garment';
import toast from 'react-hot-toast';

interface CheckoutModalProps {
    isOpen: boolean;
    onClose: () => void;
    config: GarmentConfig;
    totalPrice: number | null;
    selectedModel: string;
    productId?: number; // WooCommerce product ID
}

interface CheckoutResult {
    success: boolean;
    orderId?: number;
    checkoutUrl?: string;
    error?: string;
}

export function CheckoutModal({ isOpen, onClose, config, totalPrice, selectedModel, productId = 1 }: CheckoutModalProps) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [checkoutResult, setCheckoutResult] = useState<CheckoutResult | null>(null);

    // Add to WooCommerce cart via API
    const handleAddToCart = async () => {
        setIsProcessing(true);
        setCheckoutResult(null);

        try {
            const response = await fetch('/api/woocommerce/add-to-cart', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    productId,
                    quantity: 1,
                    config: {
                        ...config,
                        model: selectedModel,
                    },
                    price: totalPrice,
                }),
            });

            const data = await response.json();

            if (data.success) {
                setCheckoutResult({
                    success: true,
                    orderId: data.orderId,
                    checkoutUrl: data.checkoutUrl,
                });
                toast.success('Added to cart successfully!');
            } else {
                setCheckoutResult({
                    success: false,
                    error: data.error || 'Failed to add to cart',
                });
                toast.error(data.error || 'Failed to add to cart');
            }
        } catch (error) {
            console.error('Checkout error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Network error';
            setCheckoutResult({
                success: false,
                error: errorMessage,
            });
            toast.error(errorMessage);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleGoToCheckout = () => {
        if (checkoutResult?.checkoutUrl) {
            // Open in new tab or redirect based on context
            if (window.parent !== window) {
                // Embedded - open in parent window
                window.parent.location.href = checkoutResult.checkoutUrl;
            } else {
                // Standalone - open in new tab
                window.open(checkoutResult.checkoutUrl, '_blank');
            }
        }
    };

    const handleClose = () => {
        setCheckoutResult(null);
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[425px] md:max-w-[600px] bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                <DialogHeader>
                    <DialogTitle className="text-xl md:text-2xl font-bold text-center">
                        {checkoutResult?.success ? 'Added to Cart!' : 'Review Your Design'}
                    </DialogTitle>
                </DialogHeader>

                {checkoutResult?.success ? (
                    <div className="flex flex-col items-center justify-center py-8 space-y-4">
                        <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center text-green-600 dark:text-green-400">
                            <Check className="w-8 h-8" />
                        </div>
                        <p className="text-center text-slate-600 dark:text-slate-300">
                            Your custom garment has been added to the cart.
                        </p>
                        {checkoutResult.orderId && (
                            <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg w-full text-center">
                                <p className="text-sm font-medium text-slate-500">Order Reference</p>
                                <p className="text-lg font-mono font-bold">#{checkoutResult.orderId}</p>
                            </div>
                        )}

                        {checkoutResult.checkoutUrl && (
                            <Button
                                onClick={handleGoToCheckout}
                                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white"
                            >
                                <ExternalLink className="mr-2 h-4 w-4" />
                                Proceed to Checkout
                            </Button>
                        )}
                    </div>
                ) : checkoutResult?.error ? (
                    <div className="flex flex-col items-center justify-center py-8 space-y-4">
                        <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center text-red-600 dark:text-red-400">
                            <span className="text-2xl">!</span>
                        </div>
                        <p className="text-center text-red-600 dark:text-red-400">
                            {checkoutResult.error}
                        </p>
                        <Button variant="outline" onClick={() => setCheckoutResult(null)}>
                            Try Again
                        </Button>
                    </div>
                ) : (
                    <div className="grid gap-6 py-4">
                        {/* Design Summary */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between border-b pb-2">
                                <span className="font-medium text-slate-500">Base Model</span>
                                <span className="font-semibold">{selectedModel.replace('.glb', '').replace('.gltf', '')}</span>
                            </div>
                            {config.body?.color && (
                                <div className="flex items-center justify-between border-b pb-2">
                                    <span className="font-medium text-slate-500">Body Color</span>
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: config.body.color }} />
                                        <span>{config.body.color}</span>
                                    </div>
                                </div>
                            )}
                            {config.sleeves?.color && (
                                <div className="flex items-center justify-between border-b pb-2">
                                    <span className="font-medium text-slate-500">Sleeves Color</span>
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: config.sleeves.color }} />
                                        <span>{config.sleeves.color}</span>
                                    </div>
                                </div>
                            )}
                            {config.body?.texture && (
                                <div className="flex items-center justify-between border-b pb-2">
                                    <span className="font-medium text-slate-500">Pattern</span>
                                    <span className="text-sm truncate max-w-[200px]">{config.body.texture}</span>
                                </div>
                            )}
                            {config.size && (
                                <div className="flex items-center justify-between border-b pb-2">
                                    <span className="font-medium text-slate-500">Size</span>
                                    <span className="font-semibold">{config.size}</span>
                                </div>
                            )}
                        </div>

                        {/* Price Summary */}
                        <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-slate-600 dark:text-slate-400">Subtotal</span>
                                <span>{totalPrice ? totalPrice.toFixed(2) : '0.00'} AED</span>
                            </div>
                            <div className="flex items-center justify-between font-bold text-lg mt-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                                <span>Total</span>
                                <span className="text-purple-600 dark:text-purple-400">{totalPrice ? totalPrice.toFixed(2) : '0.00'} AED</span>
                            </div>
                        </div>
                    </div>
                )}

                <DialogFooter className="sm:justify-between gap-4">
                    {!checkoutResult?.success && (
                        <>
                            <Button variant="outline" onClick={handleClose} disabled={isProcessing}>
                                Continue Designing
                            </Button>
                            <Button
                                onClick={handleAddToCart}
                                disabled={isProcessing}
                                className="bg-gradient-to-r from-purple-600 to-pink-600 text-white min-w-[150px]"
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <ShoppingBag className="mr-2 h-4 w-4" />
                                        Add to Cart
                                    </>
                                )}
                            </Button>
                        </>
                    )}
                    {checkoutResult?.success && (
                        <Button onClick={handleClose} className="w-full">
                            Continue Shopping
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
