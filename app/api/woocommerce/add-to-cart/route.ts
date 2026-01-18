import { NextRequest, NextResponse } from 'next/server';
import {
    createOrder,
    isWooCommerceConfigured,
    formatGarmentMetaData,
    getCheckoutUrl
} from '@/lib/woocommerce-client';
import { sendOrderConfirmationEmail } from '@/lib/email-sender';
import type { CreateOrderRequest } from '@/lib/types/woocommerce';

export async function POST(request: NextRequest) {
    try {
        // Check if WooCommerce is configured
        if (!isWooCommerceConfigured()) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'WooCommerce is not configured. Please set environment variables.'
                },
                { status: 500 }
            );
        }

        const body = await request.json();
        const {
            productId,
            quantity = 1,
            config,
            price,
            customer
        } = body;

        if (!productId) {
            return NextResponse.json(
                { success: false, error: 'Product ID is required' },
                { status: 400 }
            );
        }

        if (!config) {
            return NextResponse.json(
                { success: false, error: 'Garment configuration is required' },
                { status: 400 }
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
            payment_method: 'pending',
            payment_method_title: 'Pending Payment',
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
            line_items: [
                {
                    product_id: productId,
                    quantity: quantity,
                    meta_data: metaData,
                    // Note: WooCommerce may not allow price override via API without plugin
                    // The price stored in meta_data can be used for reference
                },
            ],
            meta_data: [
                { key: '_garment_configurator_order', value: 'yes' },
                { key: '_garment_config_full', value: JSON.stringify(config) },
            ],
        };

        // Create order in WooCommerce
        const order = await createOrder(orderData);

        // Send order confirmation email if customer has email
        if (customer?.email && customer.email !== 'guest@example.com') {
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
                checkoutUrl: order.payment_url || `${getCheckoutUrl()}/order-pay/${order.id}/?key=${order.order_key}`,
            });
        }

        return NextResponse.json({
            success: true,
            message: 'Order created successfully',
            orderId: order.id,
            orderKey: order.order_key,
            checkoutUrl: order.payment_url || `${getCheckoutUrl()}/order-pay/${order.id}/?key=${order.order_key}`,
            status: order.status,
        });
    } catch (error) {
        console.error('WooCommerce add-to-cart error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            },
            { status: 500 }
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
