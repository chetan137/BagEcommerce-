const twilio = require('twilio');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const nodemailer = require('nodemailer');

const accountSid = process.env.SID;
const authToken = process.env.TWILIOTOKEN;
const client = new twilio(accountSid, authToken);
const path = require('path');
const rupeeSymbol = '&#x20B9;${String.fromCharCode(0x20B9)}';


const generateInvoice = (order, user, companyLogoPath) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const invoiceDir = path.join(__dirname, '../invoices');
    if (!fs.existsSync(invoiceDir)) {
      fs.mkdirSync(invoiceDir, { recursive: true });
    }
    const filePath = path.join(invoiceDir, `invoice-${order._id}.pdf`);
    const stream = fs.createWriteStream(filePath);

    doc.pipe(stream);

    // Check if the logo file exists before attempting to use it
    if (fs.existsSync(companyLogoPath)) {
      doc.image(companyLogoPath, 50, 45, { width: 50 }).moveDown();
    } else {
      console.error('Logo file does not exist at path:', companyLogoPath);
    }

    doc.fontSize(20).text('Invoice', { align: 'center' }).moveDown();
    doc.fontSize(14).text(`Order ID: ${order._id}`, { align: 'left' });
    doc.text(`Date: ${new Date().toLocaleDateString()}`, { align: 'left' }).moveDown();
    doc.text(`Customer: ${user.username}`, { align: 'left' });
    doc.text(`Email: ${user.email}`, { align: 'left' }).moveDown();

    order.items.forEach(item => {
      doc.text(`${item.productId.title} - ${item.quantity} x $ ${item.productId.price}`, { align: 'left' });
    });

    doc.moveDown();
    doc.text(`Total Final_Amount: $ ${order.totalAmount}`, { align: 'left' }).moveDown();
    doc.text(`Delivery Address: ${order.deliveryAddress}`, { align: 'left' }).moveDown();
    doc.text(`Payment Method: ${order.paymentMethod}`, { align: 'left' });

    doc.end();

    stream.on('finish', () => resolve(filePath));
    stream.on('error', (err) => reject(err));
  });
};












const AdminInvoice = (order, user, companyLogoPath) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const invoiceDir = path.join(__dirname, '../invoices');

    if (!fs.existsSync(invoiceDir)) {
      fs.mkdirSync(invoiceDir, { recursive: true });
    }

    const filePath = path.join(invoiceDir, `invoice-${order._id}.pdf`);
    const stream = fs.createWriteStream(filePath);

    // Pipe the document to the file
    doc.pipe(stream);

    // Add company logo if available
    if (fs.existsSync(companyLogoPath)) {
      doc.image(companyLogoPath, 50, 45, { width: 50 }).moveDown();
    }

    // Invoice Header
    doc.fontSize(20).text('Invoice', { align: 'center' }).moveDown();
    doc.fontSize(14).text(`Order ID: ${order._id}`, { align: 'left' });
    doc.text(`Date: ${new Date().toLocaleDateString()}`, { align: 'left' }).moveDown();

    // Customer details
    doc.text(`Customer: ${user.username}`, { align: 'left' });
    doc.text(`Email: ${user.email}`, { align: 'left' }).moveDown();

    // Order items details
    doc.fontSize(14).text('Order Items:');
    order.items.forEach(item => {
      const product = item.productId; // Assuming populated item with product details
      doc.text(`- ${product.title} | SKU: ${product.sku}`, { align: 'left' });
      doc.text(`Quantity: ${item.quantity} x ₹${product.price}`, { align: 'left' });
    });

    // Total, delivery, and address
    doc.moveDown();
    doc.text(`Total Amount: ₹${order.totalAmount}`, { align: 'left' });
    doc.text(`Delivery Charge: ₹${order.deliveryCharge}`, { align: 'left' }).moveDown();
    doc.text(`Delivery Address: ${order.deliveryAddress}`, { align: 'left' }).moveDown();

    // Payment and status
    doc.text(`Payment Method: ${order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online'}`, { align: 'left' });
    doc.text(`Delivery Charge Paid: ${order.deliveryChargePaid ? 'Yes' : 'No'}`, { align: 'left' }).moveDown();
    doc.text(`Order Status: ${order.status}`, { align: 'left' });

    // End and generate PDF
    doc.end();

    stream.on('finish', () => resolve(filePath));
    stream.on('error', (err) => reject(err));
  });
};




const sendInvoiceWhatsApp = (user, order, filePath) => {
  const whatsappNumber = `whatsapp:+${order.WhatsApp}`;
  const message = `Dear ${user.username},\n\nYour order invoice is ready. You can download it from the following link:\n${filePath}\n\nThank you for shopping with us !`;

  return client.messages.create({
    from: `whatsapp:${process.env.WHATSAPP}`,
    to: whatsappNumber,
    body: message
  });
};

const sendInvoiceEmail = async (user, order, filePath) => {
  const transporter = nodemailer.createTransport({
    service: 'Gmail',
    auth: {
      user: process.env.EMAIL,
      pass: process.env.EMAIL_PASSWORD,
    }
  });

const mailOptions = {
    from: process.env.EMAIL,
    to: user.email,
    subject: `Your Invoice from KAZWA – Order #${order._id}`,
    text: `Dear ${user.username},

Thank you for choosing KAZWA for your lighting needs!

Attached, you ll find the invoice for your recent order. We are thrilled to have had the opportunity to serve you and are confident that our products will light up your space with the perfect blend of style and functionality.

If you have any questions about your order or need assistance, please don’t hesitate to reach out. Our team is always here to help.

Thank you once again for shopping with us. We truly value your trust in KAZWA and look forward to serving you again soon!

Warm regards,
The KAZWA Team` ,
    attachments: [
        {
            filename: `invoice-${order._id}.pdf`,
            path: filePath
        }
    ]
};


  return transporter.sendMail(mailOptions);
};
const sendInvoiceEmailToAdmin = async (admin, order, user, filePath) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'Gmail',
      auth: {
        user: process.env.EMAIL,
        pass: process.env.EMAIL_PASSWORD,
      }
    });

    const mailOptions = {
      from: process.env.EMAIL,
      to:admin,
      subject: `New Order Invoice - Order #${order._id}`,
      text: `
        Dear Admin,

        A new order has been placed. Please find the attached invoice for Order #${order._id}.

        Order Details:
        - Customer: ${user.username}
        - Email: ${user.email}
        - Total Amount: ₹${order.totalAmount}
        - Payment Method: ${order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online'}
        - Delivery Address: ${order.deliveryAddress}
        - Delivery Charge: ₹${order.deliveryCharge}

        Please review the attached invoice for further details.

        Thank you,
        Your Store Team
      `,
      attachments: [
        {
          filename: `invoice-${order._id}.pdf`,
          path: filePath // Path to the invoice file generated earlier
        }
      ]
    };

    // Send the email
    await transporter.sendMail(mailOptions);
    console.log(`Invoice email sent to admin at ${adminEmail} for order ${order._id}`);
  } catch (error) {
    console.error('Error sending email to admin:', error);
  }
};
module.exports = {
  generateInvoice,
  AdminInvoice,
  sendInvoiceWhatsApp,
  sendInvoiceEmail,
  sendInvoiceEmailToAdmin
};
