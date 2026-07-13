import { NextRequest, NextResponse } from 'next/server';
import {
  createOrder,
  isWooCommerceConfigured,
  formatGarmentMetaData,
  getCheckoutUrl,
} from '@/lib/woocommerce-client';
import { sendOrderConfirmationEmail, sendAdminNewOrderNotificationEmail } from '@/lib/email-sender';
import { normalizeReferralCode } from '@/lib/referral-code';
import type { CreateOrderRequest } from '@/lib/types/woocommerce';

export async function POST(request: NextRequest) {
  try {
    // Check if WooCommerce is configured
    const isWcConfigured = isWooCommerceConfigured();

    const body = await request.json();
    const { productId, quantity = 1, config, price, customer, screenshot, referralCode } = body;
    const normalizedReferralCode = normalizeReferralCode(referralCode);

    if (!productId) {
      return NextResponse.json(
        { success: false, error: 'Product ID is required' },
        { status: 400 },
      );
    }

    if (!config) {
      return NextResponse.json(
        { success: false, error: 'Garment configuration is required' },
        { status: 400 },
      );
    }

    // Format configuration as order meta data
    const metaData = formatGarmentMetaData(config);

    // Add custom price if provided
    if (price) {
      metaData.push({ key: '_custom_price', value: String(price) });
    }

    // Create order data
    const orderData: CreateOrderRequest = {
      payment_method: 'bacs',
      payment_method_title: 'Direct Bank Transfer',
      set_paid: false,
      billing: {
        first_name: customer?.firstName || 'Guest',
        last_name: customer?.lastName || 'Customer',
        email: customer?.email || 'guest@example.com',
        phone: customer?.phone || '',
        address_1: customer?.address || '',
        city: customer?.city || '',
        state: customer?.state || '',
        postcode: customer?.postcode || '',
        country: customer?.country || 'AE',
      },
      shipping: {
        first_name: customer?.firstName || 'Guest',
        last_name: customer?.lastName || 'Customer',
        address_1: customer?.address || '',
        city: customer?.city || '',
        state: customer?.state || '',
        postcode: customer?.postcode || '',
        country: customer?.country || 'AE',
      },
      line_items: [
        {
          product_id: productId,
          quantity: quantity,
          meta_data: metaData,
          // Force the custom price
          total: price ? String(price) : undefined,
        },
      ],
      meta_data: [
        { key: '_garment_configurator_order', value: 'yes' },
        { key: '_garment_config_full', value: JSON.stringify(config) },
        { key: '📍 Shipping Address', value: customer?.address ? `${customer.address}, ${customer.city || ''}, ${customer.state || ''} ${customer.postcode || ''}, ${customer.country || 'AE'}` : 'Not provided' },
        ...(normalizedReferralCode
          ? [
              { key: 'Referral Code', value: normalizedReferralCode },
              { key: '_thestitch_referral_code', value: normalizedReferralCode },
            ]
          : []),
      ],
    };
    let order: any = null;

    if (isWcConfigured) {
      try {
        // Create order in WooCommerce if configured
        order = await createOrder(orderData);
      } catch (wcError) {
        console.error('WooCommerce order creation failed:', wcError);
        // Fallback to email-only quote if WC fails
      }
    }

    // If no order created (WC down or not configured), create a pseudo-order for the quote
    if (!order) {
      const quoteId = Math.floor(100000 + Math.random() * 900000); // 6 digit ID
      order = {
        id: quoteId,
        order_key: `quote_${Date.now()}`,
        status: 'pending',
        total: String(price || 0),
        line_items: [
          {
            name: `Custom Garment Request`,
            quantity: quantity,
            total: String(price || 0),
            product_id: productId
          }
        ]
      };
      
      console.log(`Generated internal quote #${quoteId} (WooCommerce skipped)`);
    }

    // Send order/quote confirmation email if customer has email
    if (customer?.email && customer.email !== 'guest@example.com') {
      try {
        await sendOrderConfirmationEmail(customer.email, {
          orderId: order.id,
          orderKey: order.order_key,
          firstName: customer.firstName || '',
          lastName: customer.lastName || '',
          totalAmount: order.total ? parseFloat(order.total) : undefined,
          products: order.line_items?.map((item: any) => ({
            name: item.name || `Product #${item.product_id}`,
            quantity: item.quantity,
            price: item.total ? parseFloat(item.total) : undefined,
          })),
          checkoutUrl: undefined, 
          phone: customer.phone,
          config: config,
          pngBuffer: screenshot,
          referralCode: normalizedReferralCode || undefined,
        });
      } catch (emailError) {
        console.error('Failed to send email:', emailError);
      }
    }

    try {
      await sendAdminNewOrderNotificationEmail({
        orderId: order.id,
        orderKey: order.order_key,
        firstName: customer?.firstName || '',
        lastName: customer?.lastName || '',
        email: customer?.email || '',
        phone: customer?.phone || '',
        totalAmount: order.total ? parseFloat(order.total) : undefined,
        config,
        pngBuffer: screenshot,
        referralCode: normalizedReferralCode || undefined,
      });
    } catch (adminEmailError) {
      console.error('Failed to send admin notification:', adminEmailError);
    }

    return NextResponse.json({
      success: true,
      message: 'Quote request received successfully',
      orderId: order.id,
      orderKey: order.order_key,
      // No checkout URL for quotes
      checkoutUrl: undefined,
      status: 'pending',
    });
  } catch (error) {
    console.error('WooCommerce add-to-cart error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 },
    );
  }
}

export async function GET() {
  // Check WooCommerce configuration status
  const configured = isWooCommerceConfigured();

  return NextResponse.json({
    configured,
    checkoutUrl: configured ? getCheckoutUrl() : null,
  });
}
