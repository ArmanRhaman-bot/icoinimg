const express = require('express');
const { registerFont, createCanvas, loadImage } = require('pureimage');
const app = express();
const port = process.env.PORT || 3000;

// Health Check Route (Render-এর জন্য)
app.get('/health', (req, res) => {
    res.status(200).send('OK');
});

app.get('/api/generate', async (req, res) => {
    try {
        let amount = parseFloat(req.query.amount) || 100;
        let fiat = req.query.fiat || 'USD';
        
        // 1 CGATE = 0.25 USD
        let rate = 0.25;
        let fiatAmount = (amount * rate).toFixed(2);

        let currencySymbol = '$';
        if (fiat === 'EUR') currencySymbol = '€';
        else if (fiat === 'BDT') currencySymbol = '৳';
        else if (fiat === 'INR') currencySymbol = '₹';

        // ক্যানভাস তৈরি (800x450)
        const width = 800;
        const height = 450;
        const canvas = createCanvas(width, height);
        const ctx = canvas.getContext('2d');

        // ১. কালো ব্যাকগ্রাউন্ড
        ctx.fillStyle = '#0a0a0c';
        ctx.fillRect(0, 0, width, height);

        // ২. অনলাইন থেকে সরাসরি লোগো লোড করা (তোমাকে ডাউনলোড করতে হবে না)
        // নোট: এখানে একটা ডামি লোগো লিঙ্ক দেওয়া আছে। তুমি চাইলে তোমার আসল CGATE লোগোর ডিরেক্ট লিঙ্ক এখানে বসাতে পারো।
        const logoUrl = 'https://i.ibb.co/6PZ8Z8v/cgate-logo-placeholder.png'; // <-- এখানে তোমার আসল লোগোর লিঙ্ক দিও
        try {
            const logo = await loadImage(logoUrl);
            // লোগোটি বাম পাশে বসানো হচ্ছে
            ctx.drawImage(logo, 150, 160, 120, 120); 
        } catch (e) {
            console.log("Logo load failed, drawing circle instead");
            ctx.beginPath();
            ctx.arc(200, 220, 60, 0, Math.PI * 2, true);
            ctx.fillStyle = '#333333';
            ctx.fill();
        }

        // ৩. Amount লেখা (100)
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 130pt Sans'; // ডিফল্ট ফন্ট, তবে বড় এবং মোটা
        ctx.fillText(amount.toString(), 300, 220);

        // ৪. Fiat Amount লেখা ($24.80)
        ctx.font = 'bold 55pt Sans';
        ctx.fillText(`${currencySymbol}${fiatAmount}`, 300, 320);

        // ৫. ইমেজ রেসপন্স পাঠানো
        res.set('Content-Type', 'image/png');
        const stream = canvas.encodeSync('png');
        res.send(stream);

    } catch (error) {
        console.error(error);
        res.status(500).send('Error generating image: ' + error.message);
    }
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});