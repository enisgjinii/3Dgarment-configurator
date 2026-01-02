'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Check, ShoppingBag, Loader2 } from 'lucide-react';
import { GarmentConfig } from '@/lib/types/garment';
import toast from 'react-hot-toast';

interface CheckoutModalProps {
    isOpen: boolean;
    onClose: () => void;
    config: GarmentConfig;
    totalPrice: number | null;
    selectedModel: string;
}

export function CheckoutModal({ isOpen, onClose, config, totalPrice, selectedModel }: CheckoutModalProps) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    // Mock checkout process
    const handleCheckout = async () => {
        setIsProcessing(true);
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 2000));
        setIsProcessing(false);
        setIsSuccess(true);
        toast.success('Order placed successfully!');
    };

    const handleClose = () => {
        if (isSuccess) {
            // Reset or redirect logic could go here
            setIsSuccess(false);
        }
        onClose();
    }

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[425px] md:max-w-[600px] bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                <DialogHeader>
                    <DialogTitle className="text-xl md:text-2xl font-bold text-center">
                        {isSuccess ? 'Order Confirmed!' : 'Review Your Design'}
                    </DialogTitle>
                </DialogHeader>

                {isSuccess ? (
                    <div className="flex flex-col items-center justify-center py-8 space-y-4">
                        <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center text-green-600 dark:text-green-400">
                            <Check className="w-8 h-8" />
                        </div>
                        <p className="text-center text-slate-600 dark:text-slate-300">
                            Thank you for your order. We have received your custom design request.
                        </p>
                        <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg w-full text-center">
                            <p className="text-sm font-medium text-slate-500">Order Reference</p>
                            <p className="text-lg font-mono font-bold">ORD-{Math.floor(Math.random() * 100000)}</p>
                        </div>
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
                                    <span className="font-medium text-slate-500">Color</span>
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: config.body.color }} />
                                        <span>{config.body.color}</span>
                                    </div>
                                </div>
                            )}
                            {config.body?.texture && (
                                <div className="flex items-center justify-between border-b pb-2">
                                    <span className="font-medium text-slate-500">Pattern</span>
                                    <span className="text-sm truncate max-w-[200px]">{config.body.texture}</span>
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
                    {!isSuccess && (
                        <>
                            <Button variant="outline" onClick={onClose} disabled={isProcessing}>
                                Continue Designing
                            </Button>
                            <Button
                                onClick={handleCheckout}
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
                                        Place Order
                                    </>
                                )}
                            </Button>
                        </>
                    )}
                    {isSuccess && (
                        <Button onClick={handleClose} className="w-full">
                            Done
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
