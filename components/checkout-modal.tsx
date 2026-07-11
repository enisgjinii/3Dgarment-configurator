'use client';

import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Check,
  Loader2,
  AlertCircle,
  ArrowRight,
  Palette,
  Ruler,
  Scissors,
  Mail,
  MapPin,
} from 'lucide-react';
import { GarmentConfig } from '@/lib/types/garment';
import toast from 'react-hot-toast';
import { parseModelFilename } from '@/lib/garment-models';
import { captureCanvasPreview } from '@/lib/image-utils';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: GarmentConfig;
  totalPrice: number | null;
  selectedModel: string;
  productId?: number;
}

interface CheckoutResult {
  success: boolean;
  orderId?: number;
  checkoutUrl?: string;
  error?: string;
}

const inputClassName =
  'h-11 rounded-lg border-[#E5E5E5] bg-white text-[#111111] placeholder:text-[#999999] focus-visible:ring-2 focus-visible:ring-[#111111]/15 focus-visible:border-[#111111]';

const primaryButtonClassName =
  'h-12 rounded-full bg-[#111111] hover:bg-[#000000] text-white border border-[#111111]';

const secondaryButtonClassName =
  'h-12 rounded-full bg-white text-[#111111] border border-[#E5E5E5] hover:bg-[#F5F5F5]';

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
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postcode, setPostcode] = useState('');
  const [country, setCountry] = useState('AE');

  const designDetails = useMemo(() => parseModelFilename(selectedModel), [selectedModel]);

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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          quantity: 1,
          config: {
            ...config,
            model: selectedModel,
            designDetails,
          },
          customer: {
            email,
            firstName,
            lastName,
            phone,
            address,
            city,
            state,
            postcode,
            country,
          },
          price: totalPrice,
          screenshot,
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
        toast.success('Quote request submitted.');
      } else {
        const failureMessage = data?.error || 'Failed to add to cart';
        setCheckoutResult({ success: false, error: failureMessage });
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

      setCheckoutResult({ success: false, error: errorMessage });
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setCheckoutResult(null);
    onClose();
  };

  const ColorPreview = ({ color, label }: { color: string; label: string }) => (
    <div className="flex items-center gap-3 rounded-lg border border-[#E5E5E5] bg-[#F5F5F5] p-2.5">
      <div
        className="h-8 w-8 rounded-full border-2 border-white shadow-sm ring-1 ring-[#E5E5E5]"
        style={{ backgroundColor: color }}
      />
      <div>
        <p className="text-[10px] font-medium uppercase tracking-wider text-[#666666]">{label}</p>
        <p className="text-xs font-semibold uppercase text-[#111111]">{color}</p>
      </div>
    </div>
  );

  const DetailRow = ({
    label,
    value,
    icon: Icon,
  }: {
    label: string;
    value: string;
    icon?: React.ComponentType<{ className?: string }>;
  }) => (
    <div className="flex items-center justify-between gap-2 border-b border-[#E5E5E5] py-2 last:border-0">
      <div className="flex shrink-0 items-center gap-2 text-[#666666]">
        {Icon && <Icon className="h-4 w-4" />}
        <span className="text-sm">{label}</span>
      </div>
      <span
        className="max-w-[180px] truncate text-sm font-semibold capitalize text-[#111111]"
        title={value}
      >
        {value}
      </span>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="flex h-[100dvh] max-h-[100dvh] w-screen max-w-none flex-col overflow-hidden rounded-none border-none bg-white p-0 shadow-2xl sm:h-auto sm:max-h-[90dvh] sm:w-[calc(100vw-2rem)] sm:max-w-[600px] sm:rounded-2xl md:max-w-[720px] lg:max-w-[860px]">
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="hidden border-r border-[#E5E5E5] bg-[#F5F5F5] lg:flex lg:w-[34%] lg:flex-col lg:justify-between lg:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#666666]">
                The Stitch
              </p>
              <h2 className="mt-3 text-2xl font-semibold text-[#111111]">Request a Quote</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#666666]">
                Share your contact details and we will review your design configuration.
              </p>
            </div>
            {checkoutResult?.success && (
              <div className="mt-8 flex items-center gap-3 rounded-xl border border-[#E5E5E5] bg-white p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#111111]">
                  <Check className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#111111]">Request received</p>
                  <p className="text-xs text-[#666666]">Reference #{checkoutResult.orderId}</p>
                </div>
              </div>
            )}
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            <DialogHeader className="shrink-0 border-b border-[#E5E5E5] px-4 pb-4 pt-4 sm:px-6 md:px-8">
              {checkoutResult?.success ? (
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#666666]">
                    Confirmation
                  </p>
                  <DialogTitle className="text-2xl font-semibold text-[#111111]">
                    Quote request submitted
                  </DialogTitle>
                  <p className="text-sm text-[#666666]">
                    We received your design and contact details. Our team will follow up shortly.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <DialogTitle className="text-2xl font-semibold text-[#111111]">
                    Request a Quote
                  </DialogTitle>
                  <p className="text-sm text-[#666666]">
                    Enter your contact details and we&apos;ll send you a personalized quote.
                  </p>
                </div>
              )}
            </DialogHeader>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-5 sm:px-6 md:px-8 [-webkit-overflow-scrolling:touch]">
              {checkoutResult?.success ? (
                <div className="rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-6">
                  <div className="space-y-5">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-[#666666]">
                        Order reference
                      </p>
                      <p className="mt-1 font-mono text-3xl font-semibold text-[#111111]">
                        #{checkoutResult.orderId}
                      </p>
                    </div>
                    <div className="grid gap-4 border-t border-[#E5E5E5] pt-4">
                      <div>
                        <p className="text-xs text-[#666666]">Status</p>
                        <p className="font-medium text-[#111111]">Quote requested</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#666666]">Sent to</p>
                        <p className="font-medium text-[#111111]">{email}</p>
                      </div>
                      {referralCode.trim() && (
                        <div>
                          <p className="text-xs text-[#666666]">Referral code</p>
                          <p className="font-medium text-[#111111]">{referralCode.trim()}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : checkoutResult?.error ? (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-5 py-8 text-center">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#DC2626]">
                    <AlertCircle className="h-6 w-6" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold text-[#111111]">
                    Unable to submit request
                  </h3>
                  <p className="mb-6 text-sm text-[#666666]">{checkoutResult.error}</p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCheckoutResult(null)}
                    className={secondaryButtonClassName}
                  >
                    Try again
                  </Button>
                </div>
              ) : (
                <div className="grid gap-6 pb-2">
                  <section className="space-y-3">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
                      <Scissors className="h-4 w-4" /> Design configuration
                    </h3>
                    <div className="rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-4">
                      {designDetails ? (
                        <div className="space-y-1">
                          {designDetails.neck && (
                            <DetailRow label="Neck style" value={designDetails.neck.replace(/-/g, ' ')} />
                          )}
                          {designDetails.sleeve && (
                            <DetailRow label="Sleeve style" value={designDetails.sleeve.replace(/-/g, ' ')} />
                          )}
                          {designDetails.skirt && (
                            <DetailRow label="Skirt style" value={designDetails.skirt.replace(/-/g, ' ')} />
                          )}
                        </div>
                      ) : (
                        <DetailRow
                          label="Base model"
                          value={selectedModel.replace('.glb', '').replace('.gltf', '').replace(/-/g, ' ')}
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
                                  .replace(/-/g, ' ') || 'Custom pattern'
                              : config.body.texture.replace(/-/g, ' ')
                          }
                        />
                      )}
                      {config.additionalNotes && (
                        <DetailRow label="Additional requirements" value={config.additionalNotes} />
                      )}
                    </div>
                  </section>

                  <section className="space-y-3">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
                      <Palette className="h-4 w-4" /> Colors &amp; materials
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {config.body?.color && <ColorPreview color={config.body.color} label="Body color" />}
                      {config.sleeves?.color && (
                        <ColorPreview color={config.sleeves.color} label="Sleeve color" />
                      )}
                      {config.neckTrim?.color && (
                        <ColorPreview color={config.neckTrim.color} label="Trim color" />
                      )}
                    </div>
                  </section>

                  {(config.size || config.measurements) && (
                    <section className="space-y-3">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
                        <Ruler className="h-4 w-4" /> Size &amp; fit
                      </h3>
                      <div className="flex items-center justify-between rounded-xl border border-[#E5E5E5] bg-white p-3">
                        <span className="text-sm text-[#666666]">Selected size</span>
                        <span className="rounded-lg bg-[#F5F5F5] px-4 py-1 text-lg font-semibold text-[#111111]">
                          {config.size || 'Custom measurements'}
                        </span>
                      </div>
                    </section>
                  )}

                  <section className="space-y-3">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
                      <Mail className="h-4 w-4" /> Contact information
                    </h3>
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-xs text-[#666666]">
                        Email address
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={inputClassName}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="firstName" className="text-xs text-[#666666]">
                          First name
                        </Label>
                        <Input
                          id="firstName"
                          type="text"
                          placeholder="First name"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className={inputClassName}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName" className="text-xs text-[#666666]">
                          Last name
                        </Label>
                        <Input
                          id="lastName"
                          type="text"
                          placeholder="Last name"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className={inputClassName}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-xs text-[#666666]">
                        Phone number (optional)
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="Enter phone number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className={inputClassName}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="referralCode" className="text-xs text-[#666666]">
                        Referral code (optional)
                      </Label>
                      <Input
                        id="referralCode"
                        type="text"
                        placeholder="Enter referral code if you have one"
                        value={referralCode}
                        onChange={(e) => setReferralCode(e.target.value)}
                        maxLength={64}
                        autoComplete="off"
                        className={inputClassName}
                      />
                      <p className="text-xs text-[#666666]">
                        Letters, numbers, hyphens, and underscores only. Max 64 characters.
                      </p>
                    </div>
                  </section>

                  <section className="space-y-3">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
                      <MapPin className="h-4 w-4" /> Shipping address
                    </h3>
                    <p className="text-xs text-[#666666]">
                      Required for accurate shipping cost calculation
                    </p>
                    <div className="space-y-2">
                      <Label htmlFor="address" className="text-xs text-[#666666]">
                        Street address
                      </Label>
                      <Input
                        id="address"
                        type="text"
                        placeholder="Enter your street address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className={inputClassName}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="city" className="text-xs text-[#666666]">
                          City
                        </Label>
                        <Input
                          id="city"
                          type="text"
                          placeholder="City"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className={inputClassName}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="state" className="text-xs text-[#666666]">
                          State / Emirate
                        </Label>
                        <Input
                          id="state"
                          type="text"
                          placeholder="State"
                          value={state}
                          onChange={(e) => setState(e.target.value)}
                          className={inputClassName}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="postcode" className="text-xs text-[#666666]">
                          Postal / ZIP code
                        </Label>
                        <Input
                          id="postcode"
                          type="text"
                          placeholder="Postal code"
                          value={postcode}
                          onChange={(e) => setPostcode(e.target.value)}
                          className={inputClassName}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="country" className="text-xs text-[#666666]">
                          Country
                        </Label>
                        <select
                          id="country"
                          aria-label="Country"
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          className={`${inputClassName} w-full px-3 text-sm focus:outline-none`}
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
                  </section>
                </div>
              )}
            </div>

            <div className="sticky bottom-0 shrink-0 border-t border-[#E5E5E5] bg-white px-4 py-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] sm:px-6 md:px-8">
              {!checkoutResult?.success && !checkoutResult?.error && (
                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClose}
                    disabled={isProcessing}
                    className={`${secondaryButtonClassName} flex-1`}
                  >
                    Back to design
                  </Button>
                  <Button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={isProcessing}
                    className={`${primaryButtonClassName} flex-1`}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        Request a Quote
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </>
                    )}
                  </Button>
                </div>
              )}

              {checkoutResult?.success && (
                <Button type="button" onClick={handleClose} className={`${primaryButtonClassName} w-full`}>
                  Close
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
