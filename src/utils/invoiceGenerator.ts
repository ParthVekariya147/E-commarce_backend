import PDFDocument from 'pdfkit';
import { formatCurrency } from './formatters.js';

export const generateInvoicePDF = (order: any, user: any): Promise<Buffer> => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 40 });
            const buffers: Buffer[] = [];

            doc.on('data', buffers.push.bind(buffers));
            doc.on('end', () => {
                const pdfData = Buffer.concat(buffers);
                resolve(pdfData);
            });

            doc.on('error', (err) => {
                reject(err);
            });

            // Colors
            const primaryColor = '#2563eb';
            const darkText = '#1f2937';
            const lightText = '#6b7280';
            const borderColor = '#e5e7eb';

            // --- HEADER SECTION ---
            doc
                .fillColor(primaryColor)
                .fontSize(24)
                .font('Helvetica-Bold')
                .text('E-COMMERCE', 40, 40)
                .fontSize(10)
                .font('Helvetica')
                .fillColor(lightText)
                .text('Premium Shopping Experience', 40, 68);

            // Company Details (Right)
            doc
                .fontSize(9)
                .fillColor(darkText)
                .text('E-Commerce Pvt. Ltd.', 400, 40, { align: 'right' })
                .fillColor(lightText)
                .text('123 Business Park, Tech Hub', 400, 52, { align: 'right' })
                .text('Ahmedabad, Gujarat - 380015', 400, 64, { align: 'right' })
                .text('GSTIN: 24XXXXX1234X1ZX', 400, 76, { align: 'right' })
                .text('Email: support@ecommerce.com', 400, 88, { align: 'right' });

            // Divider
            doc
                .moveTo(40, 110)
                .lineTo(555, 110)
                .strokeColor(primaryColor)
                .lineWidth(2)
                .stroke();

            // --- INVOICE TITLE ---
            doc
                .fillColor(darkText)
                .fontSize(20)
                .font('Helvetica-Bold')
                .text('TAX INVOICE', 40, 130);

            // Invoice Details
            const invoiceDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric'
            });

            doc
                .fontSize(10)
                .font('Helvetica')
                .fillColor(lightText)
                .text('Invoice No:', 400, 130)
                .text('Date:', 400, 145)
                .text('Order Status:', 400, 160)
                .text('Payment:', 400, 175)
                .fillColor(darkText)
                .font('Helvetica-Bold')
                .text(`INV-${order._id.toString().slice(-8).toUpperCase()}`, 470, 130)
                .font('Helvetica')
                .text(invoiceDate, 470, 145)
                .text(order.orderStatus, 470, 160)
                .text(order.paymentStatus, 470, 175);

            // --- BILLING & SHIPPING ---
            const boxY = 210;

            // Billing Box
            doc
                .rect(40, boxY, 240, 80)
                .strokeColor(borderColor)
                .lineWidth(1)
                .stroke();

            doc
                .fontSize(9)
                .font('Helvetica-Bold')
                .fillColor(primaryColor)
                .text('BILL TO', 50, boxY + 10);

            doc
                .fontSize(10)
                .font('Helvetica-Bold')
                .fillColor(darkText)
                .text(user.name, 50, boxY + 25)
                .font('Helvetica')
                .fontSize(9)
                .fillColor(lightText)
                .text(user.email, 50, boxY + 40)
                .text(user.phone || 'N/A', 50, boxY + 52);

            // Shipping Box
            doc
                .rect(315, boxY, 240, 80)
                .strokeColor(borderColor)
                .lineWidth(1)
                .stroke();

            doc
                .fontSize(9)
                .font('Helvetica-Bold')
                .fillColor(primaryColor)
                .text('SHIP TO', 325, boxY + 10);

            const addr = order.shippingAddress;
            doc
                .fontSize(9)
                .font('Helvetica')
                .fillColor(darkText)
                .text(addr.address, 325, boxY + 25, { width: 220 })
                .text(`${addr.city}, ${addr.postalCode}`, 325, boxY + 52)
                .text(addr.country, 325, boxY + 64);

            // --- PRODUCTS TABLE ---
            const tableTop = 310;
            const tableHeaders = ['#', 'Product Details', 'Price', 'Qty', 'Total'];
            const colWidths = [30, 260, 80, 50, 80];
            let xPos = 40;

            // Header Background
            doc
                .rect(40, tableTop, 515, 25)
                .fillColor(primaryColor)
                .fill();

            // Header Text
            doc.fontSize(9).font('Helvetica-Bold').fillColor('#ffffff');
            xPos = 40;
            tableHeaders.forEach((header, i) => {
                doc.text(header, xPos + 5, tableTop + 8, { width: colWidths[i], align: i > 1 ? 'right' : 'left' });
                xPos += colWidths[i];
            });

            // Table Rows
            let yPos = tableTop + 30;
            doc.font('Helvetica').fillColor(darkText).fontSize(9);

            order.products.forEach((item: any, index: number) => {
                // When populated, product data is in item.product
                // When not populated, item.product is just an ObjectId
                const product = item.product || {};
                const isPopulated = typeof product === 'object' && product.name;

                // Get product details from populated object
                const productName = isPopulated ? product.name : 'Product';
                const brand = isPopulated ? (product.brand || '') : '';
                const category = isPopulated ? (product.category || '') : '';
                const price = item.price || (isPopulated ? product.price : 0) || 0;
                const qty = item.quantity || 1;
                const lineTotal = price * qty;

                // Alternating row background
                if (index % 2 === 0) {
                    doc.rect(40, yPos - 5, 515, 35).fillColor('#f9fafb').fill();
                }

                xPos = 40;

                // Serial No
                doc.fillColor(darkText).text((index + 1).toString(), xPos + 5, yPos, { width: colWidths[0] });
                xPos += colWidths[0];

                // Product Details
                doc.font('Helvetica-Bold').text(productName.substring(0, 40), xPos + 5, yPos, { width: colWidths[1] - 10 });
                if (brand || category) {
                    doc.font('Helvetica').fontSize(8).fillColor(lightText)
                        .text(`${brand}${brand && category ? ' • ' : ''}${category}`, xPos + 5, yPos + 12, { width: colWidths[1] - 10 });
                }
                doc.fontSize(9).fillColor(darkText);
                xPos += colWidths[1];

                // Price
                doc.font('Helvetica').text(formatCurrency(price), xPos + 5, yPos, { width: colWidths[2] - 10, align: 'right' });
                xPos += colWidths[2];

                // Quantity
                doc.text(qty.toString(), xPos + 5, yPos, { width: colWidths[3] - 10, align: 'right' });
                xPos += colWidths[3];

                // Line Total
                doc.font('Helvetica-Bold').text(formatCurrency(lineTotal), xPos + 5, yPos, { width: colWidths[4] - 10, align: 'right' });

                yPos += 35;
            });

            // Table Bottom Line
            doc.moveTo(40, yPos + 5).lineTo(555, yPos + 5).strokeColor(borderColor).lineWidth(1).stroke();

            // --- TOTALS SECTION ---
            const totalsX = 380;
            let totalsY = yPos + 20;

            // Subtotal
            const subtotal = order.subtotal || order.totalAmount;
            doc.fontSize(10).font('Helvetica').fillColor(lightText)
                .text('Subtotal:', totalsX, totalsY)
                .fillColor(darkText)
                .text(formatCurrency(subtotal), totalsX + 90, totalsY, { align: 'right', width: 85 });
            totalsY += 18;

            // Discount (if any)
            if (order.discountAmount && order.discountAmount > 0) {
                doc.fillColor(lightText)
                    .text(`Discount${order.couponCode ? ` (${order.couponCode})` : ''}:`, totalsX, totalsY)
                    .fillColor('#16a34a')
                    .text(`-${formatCurrency(order.discountAmount)}`, totalsX + 90, totalsY, { align: 'right', width: 85 });
                totalsY += 18;
            }

            // Shipping
            doc.fillColor(lightText)
                .text('Shipping:', totalsX, totalsY)
                .fillColor(darkText)
                .text('FREE', totalsX + 90, totalsY, { align: 'right', width: 85 });
            totalsY += 25;

            // Grand Total Box
            doc.rect(totalsX - 10, totalsY - 5, 185, 30).fillColor(primaryColor).fill();
            doc.font('Helvetica-Bold').fontSize(11).fillColor('#ffffff')
                .text('GRAND TOTAL', totalsX, totalsY + 5, { width: 90 });
            doc.font('Helvetica-Bold').fontSize(11).fillColor('#ffffff')
                .text(formatCurrency(order.totalAmount), totalsX + 90, totalsY + 5, { align: 'right', width: 80 });

            // --- PAYMENT INFO ---
            const paymentY = totalsY + 50;
            doc.fontSize(10).font('Helvetica-Bold').fillColor(darkText).text('Payment Information', 40, paymentY);
            doc.fontSize(9).font('Helvetica').fillColor(lightText)
                .text(`Method: ${order.paymentMethod}`, 40, paymentY + 15)
                .text(`Status: ${order.paymentStatus}`, 40, paymentY + 28);

            if (order.paymentDetails?.transactionId && order.paymentDetails.transactionId !== 'COD') {
                doc.text(`Transaction ID: ${order.paymentDetails.transactionId}`, 40, paymentY + 41);
            }

            // --- FOOTER ---
            const footerY = 750;
            doc.moveTo(40, footerY).lineTo(555, footerY).strokeColor(borderColor).lineWidth(1).stroke();

            doc.fontSize(8).fillColor(lightText)
                .text('Thank you for shopping with us!', 40, footerY + 10, { align: 'center', width: 515 })
                .text('For queries, contact support@ecommerce.com | Terms & conditions apply.', 40, footerY + 22, { align: 'center', width: 515 });

            doc.end();

        } catch (error) {
            reject(error);
        }
    });
};
