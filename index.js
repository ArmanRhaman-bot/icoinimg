const express = require('express');
const sharp = require('sharp');
const axios = require('axios');
const app = express();
const port = process.env.PORT || 3000;

app.get('/health', (req, res) => {
    res.status(200).send('OK');
});

app.get('/api/generate', async (req, res) => {
    try {
        // ১. কুয়েরি প্যারামিটার রিসিভ করা
        let amountStr = req.query.amount || "100";
        let amount = parseFloat(amountStr);
        let fiat = (req.query.fiat || 'USD').toUpperCase();
        
        // Fiat Amount: লিঙ্কে দেওয়া থাকলে সেটাই নিবে, না থাকলে 0.25 দিয়ে গুণ করবে
        let fiatAmount;
        if (req.query.fiat_amount) {
            fiatAmount = parseFloat(req.query.fiat_amount).toFixed(2);
        } else {
            fiatAmount = (amount * 0.25).toFixed(2);
        }

        // ২. কারেন্সি সিম্বল ডিটেকশন
        let currencySymbol = '$';
        if (fiat === 'EUR' || fiat === 'EURU') currencySymbol = '€';
        else if (fiat === 'BDT') currencySymbol = '৳';
        else if (fiat === 'INR') currencySymbol = '₹';

        const width = 800;
        const height = 450;

        // ৩. তোর দেওয়া লোগো এবং ব্যাকগ্রাউন্ডের ডিরেক্ট লিঙ্ক
        const logoUrl = 'https://i.ibb.co.com/5gyNhmZ8/cgate-logo.png'; // লোগোর ডিরেক্ট লিঙ্ক
        const bgUrl = 'https://i.ibb.co.com/hRSxPYJG/black-bg.jpg'; // ব্যাকগ্রাউন্ডের ডিরেক্ট লিঙ্ক

        // লোগো ডাউনলোড
        let logoBuffer;
        try {
            const response = await axios.get(logoUrl, { responseType: 'arraybuffer' });
            logoBuffer = Buffer.from(response.data, 'binary');
            logoBuffer = await sharp(logoBuffer).resize(100, 100).toBuffer();
        } catch (err) {
            // লোগো লোড না হলে ডামি সার্কেল
            logoBuffer = await sharp({
                create: { width: 100, height: 100, channels: 4, background: { r: 51, g: 51, b: 51, alpha: 1 } }
            }).png().toBuffer();
        }

        // ব্যাকগ্রাউন্ড ইমেজ ডাউনলোড
        let bgBuffer;
        try {
            const bgResponse = await axios.get(bgUrl, { responseType: 'arraybuffer' });
            bgBuffer = Buffer.from(bgResponse.data, 'binary');
            bgBuffer = await sharp(bgBuffer).resize(width, height, { fit: 'cover' }).toBuffer();
        } catch (err) {
            // ব্যাকগ্রাউন্ড লোড না হলে কালো রঙ
            bgBuffer = await sharp({
                create: { width: width, height: height, channels: 4, background: { r: 10, g: 10, b: 12, alpha: 1 } }
            }).png().toBuffer();
        }

        // ৪. অটো পজিশন (অ্যামাউন্ট বড় হলে টেক্সট বামে সরবে এবং ছোট হবে)
        let amountFontSize = 130;
        let textX = 320; 
        
        if (amountStr.length > 5) {
            amountFontSize = 100;
            textX = 270; 
        } else if (amountStr.length > 7) {
            amountFontSize = 80;
            textX = 240;
        }

        // রোবোটো ফন্টের লাইভ লিঙ্ক
        const fontStyle = `@import url('https://fonts.googleapis.com/css2?family=Roboto:wght@700&display=swap'); text { font-family: 'Roboto', Arial, sans-serif; font-weight: 700; }`;

        // ৫. SVG তৈরি 
        const svgImage = `
        <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
            <style>${fontStyle}</style>
            
            <!-- অ্যামাউন্ট টেক্সট -->
            <text x="${textX}" y="240" font-size="${amountFontSize}" fill="#ffffff" text-anchor="start">${amountStr}</text>
            
            <!-- ফিয়াট অ্যামাউন্ট টেক্সট -->
            <text x="${textX}" y="315" font-size="55" fill="#ffffff" text-anchor="start">${currencySymbol}${fiatAmount}</text>
        </svg>
        `;

        const svgBuffer = Buffer.from(svgImage);
        
        // ৬. লোগোর পজিশন ডাইনামিক করা (যাতে বড় অ্যামাউন্টের সাথে না লাগে)
        let logoX = 150;
        if (amountStr.length > 5) logoX = 120;
        if (amountStr.length > 7) logoX = 90;

        // ৭. ব্যাকগ্রাউন্ড + টেক্সট + লোগো কম্পোজ করা
        const finalImage = await sharp(bgBuffer)
            .composite([
                { input: svgBuffer, top: 0, left: 0 }, // টেক্সট বসানো
                { input: logoBuffer, top: 175, left: logoX } // লোগো বসানো
            ])
            .png()
            .toBuffer();

        // ৮. ইমেজ রেসপন্স পাঠানো
        res.set('Content-Type', 'image/png');
        res.send(finalImage);

    } catch (error) {
        console.error(error);
        res.status(500).send('Error generating image: ' + error.message);
    }
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});