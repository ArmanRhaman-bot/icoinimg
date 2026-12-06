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
        let amount = parseFloat(req.query.amount) || 100;
        let fiat = req.query.fiat || 'USD';
        
        let rate = 0.25;
        let fiatAmount = (amount * rate).toFixed(2);

        let currencySymbol = '$';
        if (fiat === 'EUR') currencySymbol = '€';
        else if (fiat === 'BDT') currencySymbol = '৳';
        else if (fiat === 'INR') currencySymbol = '₹';

        const width = 800;
        const height = 450;

        // ১. অনলাইন থেকে লোগো ডাউনলোড করা (তোর লিঙ্ক)
        const logoUrl = 'https://i.ibb.co.com/HmdNS1W/cgate.png';
        let logoBuffer;
        try {
            const response = await axios.get(logoUrl, { responseType: 'arraybuffer' });
            logoBuffer = Buffer.from(response.data, 'binary');
            
            // লোগোর সাইজ ছোট করে নিচ্ছি যাতে সুন্দরভাবে বসে
            logoBuffer = await sharp(logoBuffer).resize(100, 100).toBuffer();
        } catch (err) {
            console.log("Logo download failed");
            // লোগো না পেলে একটা ডামি সার্কেল তৈরি করব
            logoBuffer = await sharp({
                create: {
                    width: 100, height: 100, channels: 4,
                    background: { r: 51, g: 51, b: 51, alpha: 1 }
                }
            }).png().toBuffer();
        }

        // ২. SVG দিয়ে টেক্সট এবং ব্যাকগ্রাউন্ড ডিজাইন তৈরি করা
        const svgImage = `
        <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
            <!-- কালো ব্যাকগ্রাউন্ড -->
            <rect width="100%" height="100%" fill="#0a0a0c"/>
            
            <!-- লোগোর জায়গা (এখানে লোগোটা বসবে) -->
            <rect x="150" y="175" width="100" height="100" fill="transparent" />
            
            <!-- Amount টেক্সট -->
            <text x="280" y="250" font-family="Arial, sans-serif" font-weight="bold" font-size="130" fill="#ffffff">${amount}</text>
            
            <!-- Fiat Amount টেক্সট -->
            <text x="280" y="320" font-family="Arial, sans-serif" font-weight="bold" font-size="55" fill="#ffffff">${currencySymbol}${fiatAmount}</text>
        </svg>
        `;

        // ৩. SVG কে ব্যাকগ্রাউন্ড হিসেবে নেওয়া
        const svgBuffer = Buffer.from(svgImage);
        
        // ৪. লোগো এবং ব্যাকগ্রাউন্ড একসাথে করা
        const finalImage = await sharp(svgBuffer)
            .composite([
                { input: logoBuffer, top: 175, left: 150 } // লোগোটি এখানে বসছে
            ])
            .png()
            .toBuffer();

        // ৫. ইমেজ পাঠিয়ে দেওয়া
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