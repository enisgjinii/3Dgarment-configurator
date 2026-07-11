'use client';

import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Check,
  ShoppingBag,
  Loader2,
  ExternalLink,
  ArrowRight,
  Package,
  Palette,
  Ruler,
  Scissors,
  Mail,
  MapPin,
} from 'lucide-react';
import { GarmentConfig } from '@/lib/types/garment';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { parseModelFilename } from '@/lib/garment-models';
import { captureCanvasPreview } from '@/lib/image-utils';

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

export function CheckoutModal({
  isOpen,
  onClose,
  config,
  totalPrice,
  selectedModel,
  productId = 1,
}: CheckoutModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutResult, setCheckoutResult] = useState<CheckoutResult | null>(null);
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [referralCode, setReferralCode] = useState('');

  // Shipping address fields
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postcode, setPostcode] = useState('');
  const [country, setCountry] = useState('AE'); // Default to UAE

  // Parse the model filename to get design details
  const designDetails = useMemo(() => {
    return parseModelFilename(selectedModel);
  }, [selectedModel]);

  // Add to WooCommerce cart via API
  const handleAddToCart = async () => {
    if (!email || !email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    if (!firstName || !lastName) {
      toast.error('Please enter your full name');
      return;
    }

    setIsProcessing(true);
    setCheckoutResult(null);

    try {
      const screenshot = captureCanvasPreview({
        maxDimension: 960,
        mimeType: 'image/jpeg',
        quality: 0.82,
        maxDataUrlLength: 900_000,
      });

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
            designDetails, // Include parsed details in the payload
          },
          customer: {
            email: email,
            firstName: firstName,
            lastName: lastName,
            phone: phone,
            address: address,
            city: city,
            state: state,
            postcode: postcode,
            country: country,
          },
          price: totalPrice,
          screenshot: screenshot,
          referralCode: referralCode.trim() || undefined,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await response.json().catch(() => null)
        : null;

      if (!response.ok) {
        throw new Error(data?.error || `Failed to submit quote (${response.status})`);
      }

      if (data?.success) {
        setCheckoutResult({
          success: true,
          orderId: data.orderId,
          checkoutUrl: data.checkoutUrl,
        });
        toast.success('Added to cart successfully!');
      } else {
        const failureMessage = data?.error || 'Failed to add to cart';
        setCheckoutResult({
          success: false,
          error: failureMessage,
        });
        toast.error(failureMessage);
      }
    } catch (error) {
      console.error('Checkout error:', error);
      const rawErrorMessage = error instanceof Error ? error.message : '';
      const errorMessage =
        error instanceof TypeError ||
        /failed to fetch|network|load failed|too large|body/i.test(rawErrorMessage)
          ? 'We couldn’t submit your quote right now. Please try again.'
          : rawErrorMessage || 'We couldn’t submit your quote right now. Please try again.';

      setCheckoutResult({
        success: false,
        error: errorMessage,
      });
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  // handleGoToCheckout removed as redirect is disabled for quotation mode
  // const handleGoToCheckout = () => { ... }

  const handleClose = () => {
    setCheckoutResult(null);
    onClose();
  };

  // Helper to render color preview
  const ColorPreview = ({ color, label }: { color: string; label: string }) => (
    <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg border border-slate-100 dark:border-slate-700/50">
      <div
        className="w-8 h-8 rounded-full border-2 border-white shadow-sm ring-1 ring-slate-100 dark:ring-slate-700"
        style={{ backgroundColor: color }}
      />
      <div>
        <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{label}</p>
        <p className="text-xs font-semibold text-slate-900 dark:text-white uppercase">{color}</p>
      </div>
    </div>
  );

  // Helper for Detail Row
  const DetailRow = ({
    label,
    value,
    icon: Icon,
  }: {
    label: string;
    value: string;
    icon?: any;
  }) => (
    <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 shrink-0">
        {Icon && <Icon className="w-4 h-4" />}
        <span className="text-sm">{label}</span>
      </div>
      <span
        className="text-sm font-semibold text-slate-900 dark:text-white capitalize truncate max-w-[180px]"
        title={value}
      >
        {value}
      </span>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="h-[100dvh] max-h-[100dvh] w-screen max-w-none rounded-none border-none bg-white p-0 shadow-2xl overflow-y-auto sm:overflow-hidden dark:bg-slate-950 sm:h-auto sm:max-h-[90dvh] sm:w-[calc(100vw-2rem)] sm:max-w-[425px] sm:rounded-3xl md:max-w-[600px] lg:max-w-[900px]">
        <div className="flex flex-col lg:flex-row h-full max-h-full min-h-0 sm:max-h-[90vh]">
          {/* Visual Side */}
          <div
            className={`relative hidden lg:flex w-2/5 bg-slate-50 dark:bg-slate-900 items-center justify-center p-8 overflow-hidden transition-all duration-500 ${checkoutResult?.success ? 'bg-green-50 dark:bg-green-950/20' : ''}`}
          >
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-500 via-pink-500 to-transparent" />

            <div className="relative z-10 w-full max-w-sm text-center">
              {checkoutResult?.success ? (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="w-32 h-32 mx-auto bg-green-500 rounded-full flex items-center justify-center shadow-lg shadow-green-500/30 mb-6"
                >
                  <Check className="w-16 h-16 text-white" />
                </motion.div>
              ) : (
                <div className="space-y-6">
                  <div className="w-40 h-40 mx-auto bg-white dark:bg-slate-800 rounded-3xl shadow-xl flex items-center justify-center transform rotate-3 transition-transform hover:rotate-0 duration-300">
                    <Package className="w-20 h-20 text-purple-500" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-600">
                      Almost Yours!
                    </h3>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed px-4">
                      Review your custom design details. We've captured every choice you made.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Content Side */}
          <div className="relative flex w-full flex-1 min-h-0 flex-col p-4 sm:p-6 md:p-8 lg:w-3/5 lg:p-10">
            <DialogHeader className="mb-6 z-10">
              {checkoutResult?.success ? (
                <div className="text-center lg:text-left space-y-2">
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center justify-center lg:justify-start gap-2 px-3 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-sm font-medium mb-2"
                  >
                    <Check className="w-4 h-4" /> Success
                  </motion.div>
                  <DialogTitle className="text-3xl font-bold text-slate-900 dark:text-white">
                    Request Quote Sent
                  </DialogTitle>
                  <p className="text-slate-500 dark:text-slate-400">
                    Your design and contact details have been received. We will contact you shortly.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <DialogTitle className="text-2xl font-bold text-slate-900 dark:text-white">
                    Request Quote
                  </DialogTitle>
                  <p className="text-slate-500 dark:text-slate-400">
                    Enter your contact details and we'll send you a personalized quote.
                  </p>
                </div>
              )}
            </DialogHeader>

            <div className="flex-1 min-h-0 space-y-6 overflow-y-auto overscroll-y-contain pr-1 sm:-mr-2 sm:pr-2 [-webkit-overflow-scrolling:touch] custom-scrollbar">
              {checkoutResult?.success ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 }}
                  className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 relative overflow-hidden"
                >
                  {/* Ticket/Receipt styling */}
                  <div className="absolute top-0 right-0 p-4 opacity-5">
                    <ShoppingBag className="w-32 h-32 -mr-8 -mt-8" />
                  </div>

                  <div className="relative z-10 text-center space-y-4">
                    <div className="flex flex-col items-center justify-center space-y-1">
                      <p className="text-sm font-medium text-slate-500 uppercase tracking-widest">
                        Order Reference
                      </p>
                      <p className="text-4xl font-mono font-bold text-slate-900 dark:text-white tracking-tight">
                        #{checkoutResult.orderId}
                      </p>
                    </div>

                    <div className="h-px w-full bg-gradient-to-r from-transparent via-slate-300 dark:via-slate-700 to-transparent my-4" />

                    <div className="grid grid-cols-1 gap-4 text-left">
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Status</p>
                        <p className="font-semibold text-green-600">Quote Requested</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Sent to</p>
                        <p className="font-medium text-slate-900 dark:text-white">{email}</p>
                      </div>
                      {referralCode.trim() && (
                        <div>
                          <p className="text-xs text-slate-500 mb-1">Referral Code</p>
                          <p className="font-medium text-slate-900 dark:text-white">{referralCode.trim()}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Perforated edge effect */}
                  <div className="absolute bottom-0 left-0 w-full h-4 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCIgdmlld0JveD0iMCAwIDIwIDIwIiBmaWxsPSJub25lIj48Y2lyY2xlIGN4PSIxMCIgY3k9IjIwIiByPSI2IiBmaWxsPSIjZmZmIi8+PC9zdmc+')] bg-repeat-x opacity-100 dark:opacity-0" />
                  <div className="absolute bottom-0 left-0 w-full h-4 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCIgdmlld0JveD0iMCAwIDIwIDIwIiBmaWxsPSJub25lIj48Y2lyY2xlIGN4PSIxMCIgY3k9IjIwIiByPSI2IiBmaWxsPSIjMDIwNjE3Ii8+PC9zdmc+')] bg-repeat-x opacity-0 dark:opacity-100" />
                </motion.div>
              ) : checkoutResult?.error ? (
                <div className="text-center py-10">
                  <div className="w-16 h-16 mx-auto bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4">
                    <ExternalLink className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-red-600 mb-2">Something went wrong</h3>
                  <p className="text-slate-600 mb-6">{checkoutResult.error}</p>
                  <Button variant="outline" onClick={() => setCheckoutResult(null)}>
                    Try Again
                  </Button>
                </div>
              ) : (
                <div className="grid gap-6">
                  {/* 1. Design Configuration */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <Scissors className="w-4 h-4 text-purple-500" /> Design Configuration
                    </h3>
                    <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
                      {designDetails ? (
                        <div className="space-y-1">
                          {designDetails.neck && (
                            <DetailRow
                              label="Neck Style"
                              value={designDetails.neck.replace(/-/g, ' ')}
                            />
                          )}
                          {designDetails.sleeve && (
                            <DetailRow
                              label="Sleeve Style"
                              value={designDetails.sleeve.replace(/-/g, ' ')}
                            />
                          )}
                          {designDetails.skirt && (
                            <DetailRow
                              label="Skirt Style"
                              value={designDetails.skirt.replace(/-/g, ' ')}
                            />
                          )}
                        </div>
                      ) : (
                        <DetailRow
                          label="Base Model"
                          value={selectedModel
                            .replace('.glb', '')
                            .replace('.gltf', '')
                            .replace(/-/g, ' ')}
                        />
                      )}

                      {(config.pocketOptionName || config.pocketOptionId || config.addPocket) && (
                        <DetailRow
                          label="Pockets"
                          value={
                            config.pocketOptionName ||
                            (config.pocketOptionId || config.addPocket ? 'Included' : 'Not selected')
                          }
                        />
                      )}

                      {config.body?.texture && (
                        <DetailRow
                          label="Pattern"
                          value={
                            config.body.texture.includes('http')
                              ? config.body.texture
                                  .split('/')
                                  .pop()
                                  ?.split('?')[0]
                                  ?.replace(/\.[^/.]+$/, '')
                                  .replace(/-/g, ' ') || 'Custom Pattern'
                              : config.body.texture.replace(/-/g, ' ')
                          }
                        />
                      )}

                      {config.additionalNotes && (
                        <DetailRow label="Additional Requirements" value={config.additionalNotes} />
                      )}
                    </div>
                  </div>

                  {/* 2. Color Selection */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <Palette className="w-4 h-4 text-purple-500" /> Colors & Materials
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {config.body?.color && (
                        <ColorPreview color={config.body.color} label="Body Color" />
                      )}
                      {config.sleeves?.color && (
                        <ColorPreview color={config.sleeves.color} label="Sleeve Color" />
                      )}
                      {config.neckTrim?.color && (
                        <ColorPreview color={config.neckTrim.color} label="Trim Color" />
                      )}
                    </div>
                  </div>

                  {/* 3. Sizing Info */}
                  {(config.size || config.measurements) && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        <Ruler className="w-4 h-4 text-pink-500" /> Size & Fit
                      </h3>
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 rounded-xl flex items-center justify-between shadow-sm">
                        <span className="text-slate-500 text-sm">Selected Size</span>
                        <span className="font-bold text-lg bg-slate-100 dark:bg-slate-800 px-4 py-1 rounded-lg min-w-[3rem] text-center">
                          {config.size || 'Custom measurements'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* 4. Contact Information */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <Mail className="w-4 h-4 text-blue-500" /> Contact Information
                    </h3>
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-xs text-slate-500">
                        Email Address (for order confirmation)
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-11 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-purple-500/20"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="firstName" className="text-xs text-slate-500">
                          First Name
                        </Label>
                        <Input
                          id="firstName"
                          type="text"
                          placeholder="First Name"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="h-11 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-purple-500/20"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName" className="text-xs text-slate-500">
                          Last Name
                        </Label>
                        <Input
                          id="lastName"
                          type="text"
                          placeholder="Last Name"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="h-11 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-purple-500/20"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-xs text-slate-500">
                        Phone Number (Optional)
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="Enter phone number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="h-11 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-purple-500/20"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="referralCode" className="text-xs text-slate-500">
                        Referral Code (Optional)
                      </Label>
                      <Input
                        id="referralCode"
                        type="text"
                        placeholder="Enter referral code if you have one"
                        value={referralCode}
                        onChange={(e) => setReferralCode(e.target.value)}
                        maxLength={64}
                        autoComplete="off"
                        className="h-11 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-purple-500/20"
                      />
                      <p className="text-xs text-slate-400">
                        Letters, numbers, hyphens, and underscores only. Max 64 characters.
                      </p>
                    </div>
                  </div>

                  {/* 5. Shipping Address */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-green-500" /> Shipping Address
                    </h3>
                    <p className="text-xs text-slate-500 -mt-2">
                      Required for accurate shipping cost calculation
                    </p>
                    <div className="space-y-2">
                      <Label htmlFor="address" className="text-xs text-slate-500">
                        Street Address
                      </Label>
                      <Input
                        id="address"
                        type="text"
                        placeholder="Enter your street address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="h-11 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-purple-500/20"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="city" className="text-xs text-slate-500">
                          City
                        </Label>
                        <Input
                          id="city"
                          type="text"
                          placeholder="City"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="h-11 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-purple-500/20"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="state" className="text-xs text-slate-500">
                          State / Emirate
                        </Label>
                        <Input
                          id="state"
                          type="text"
                          placeholder="State"
                          value={state}
                          onChange={(e) => setState(e.target.value)}
                          className="h-11 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-purple-500/20"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="postcode" className="text-xs text-slate-500">
                          Postal / ZIP Code
                        </Label>
                        <Input
                          id="postcode"
                          type="text"
                          placeholder="Postal code"
                          value={postcode}
                          onChange={(e) => setPostcode(e.target.value)}
                          className="h-11 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-purple-500/20"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="country" className="text-xs text-slate-500">
                          Country
                        </Label>
                        <select
                          id="country"
                          aria-label="Country"
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-sm focus:ring-2 focus:ring-purple-500/20 focus:outline-none"
                        >
                          <option value="AE">United Arab Emirates</option>
                          <option value="SA">Saudi Arabia</option>
                          <option value="QA">Qatar</option>
                          <option value="KW">Kuwait</option>
                          <option value="BH">Bahrain</option>
                          <option value="OM">Oman</option>
                          <option value="US">United States</option>
                          <option value="GB">United Kingdom</option>
                          <option value="IN">India</option>
                          <option value="PK">Pakistan</option>
                          <option value="PH">Philippines</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>
                    </div>
                  </div>


                </div>
              )}
            </div>

            <div className="mt-auto pt-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:pt-6 sm:pb-0">
              {!checkoutResult?.success && !checkoutResult?.error && (
                <div className="flex flex-col-reverse sm:flex-row gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClose}
                    disabled={isProcessing}
                    className="h-12 rounded-xl border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900"
                  >
                    Back to Design
                  </Button>
                  <Button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={isProcessing}
                    className="h-12 flex-1 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg shadow-purple-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        Request Quote <ArrowRight className="ml-2 h-5 w-5" />
                      </>
                    )}
                  </Button>
                </div>
              )}

              {checkoutResult?.success && (
                <div className="space-y-3">
                  {/* Payment flow removed as per request - Quotation Mode Only */}
                  {/* 
                  {checkoutResult.checkoutUrl && (
                    <Button
                      onClick={handleGoToCheckout}
                      className="w-full h-14 text-lg rounded-xl bg-black dark:bg-white text-white dark:text-black hover:bg-slate-900 dark:hover:bg-slate-100 shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98]"
                    >
                      Check Out Now
                    </Button>
                  )} 
                  */}
                  <Button
                    type="button"
                    onClick={handleClose}
                    className="w-full h-14 text-lg rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Close & Continue Designing
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
