const express = require('express');
const PImage = require('pureimage');
const https = require('https');
const app = express();
const port = process.env.PORT || 3000;

// Health Check Route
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
        
        // pureimage এ ক্যানভাস তৈরি
        const canvas = PImage.make(width, height);
        const ctx = canvas.getContext('2d');

        // ১. কালো ব্যাকগ্রাউন্ড
        ctx.fillStyle = '#0a0a0c';
        ctx.fillRect(0, 0, width, height);

        // ২. লোগো ড্র করা (তোর দেওয়া ডিরেক্ট লিঙ্ক)
        try {
            const logoUrl = 'https://i.ibb.co.com/HmdNS1W/cgate.png'; // <-- তোর লোগো
            
            // অনলাইন থেকে লোগো ডাউনলোড করে ডিকোড করা
            const logo = await new Promise((resolve, reject) => {
                https.get(logoUrl, (res) => {
                    PImage.decodePNGFromStream(res).then(resolve).catch(reject);
                }).on('error', reject);
            });
            
            // লোগোটি বাম পাশে বসানো (x, y, width, height)
            ctx.drawImage(logo, 150, 160, 120, 120); 
        } catch (e) {
            console.log("Logo load failed, drawing fallback circle");
            ctx.beginPath();
            ctx.arc(210, 220, 60, 0, Math.PI * 2, true);
            ctx.fillStyle = '#333333';
            ctx.fill();
            ctx.strokeStyle = '#888888';
            ctx.lineWidth = 4;
            ctx.stroke();
        }

        // ৩. Amount লেখা 
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 130pt Sans'; 
        ctx.fillText(amount.toString(), 300, 220);

        // ৪. Fiat Amount লেখা
        ctx.font = 'bold 55pt Sans';
        ctx.fillText(`${currencySymbol}${fiatAmount}`, 300, 320);

        // ৫. ইমেজ এনকোড করে পাঠানো
        res.set('Content-Type', 'image/png');
        const buffer = await canvas.encode('png'); 
        res.send(buffer);

    } catch (error) {
        console.error(error);
        res.status(500).send('Error generating image: ' + error.message);
    }
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});