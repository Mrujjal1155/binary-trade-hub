
# Williams %R, Momentum ক্যালকুলেশন + ড্রয়িং/চার্ট টাইপ UI ফিক্স

## পরিবর্তনসমূহ

### 1. Williams %R এবং Momentum ক্যালকুলেশন যোগ (useChartIndicators.ts)

- **Williams %R** ফাংশন যোগ: `calculateWilliamsR(highs, lows, closes, period=14)` -- ফর্মুলা: `((Highest High - Close) / (Highest High - Lowest Low)) * -100`, রেঞ্জ -100 থেকে 0
- **Momentum** ফাংশন যোগ: `calculateMomentum(data, period=10)` -- ফর্মুলা: `Close - Close[n periods ago]`
- `IndicatorData` ইন্টারফেসে `williams?: number[]` এবং `momentum?: number[]` যোগ
- `useChartIndicators` হুকে এই দুটি ইন্ডিকেটরের ক্যালকুলেশন কল যোগ

### 2. Williams %R এবং Momentum প্যানেল ভিজুয়ালাইজেশন (IndicatorPanel.tsx)

- **WilliamsRPanel** কম্পোনেন্ট তৈরি: RSIPanel এর মতো কিন্তু স্কেল -100 থেকে 0, ওভারবট -20, ওভারসোল্ড -80 লেভেল সহ
- **MomentumPanel** কম্পোনেন্ট তৈরি: জিরো লাইন সেন্টার্ড, পজিটিভ/নেগেটিভ কালার কোডিং

### 3. CandlestickChart.tsx আপডেট

- `availableIndicators` তালিকায় `williams` এবং `momentum` যোগ (panel: true হিসেবে)
- `hasWilliams` এবং `hasMomentum` ফ্ল্যাগ যোগ
- চার্টের নিচে Williams %R এবং Momentum প্যানেল রেন্ডার করা (RSI/MACD প্যানেলের মতো)

### 4. ড্রয়িং টুলস -- আগের মতো দেখানো (MobileChartMenu.tsx)

বর্তমানে Drawings ক্লিক করলে একটি ফুল-স্ক্রিন ড্রয়ার ওপেন হয় যেখানে শুধু নাম লিস্ট আছে -- এটি কাজ করে না কারণ প্রতিটি আইটেম ক্লিক করলে শুধু `onDrawingToolsToggle()` কল হয়। এটি ফিক্স করে **আগের ChartDrawingTools কম্পোনেন্টকেই** ড্রয়ার থেকে শো করা হবে, যাতে আসল ড্রয়িং টুলগুলো (Trend Line, Horizontal, Fibonacci ইত্যাদি) সিলেক্ট করা যায়।

### 5. চার্ট টাইপ সিলেকশন -- পপআপ স্টাইলে (MobileChartMenu.tsx)

চার্ট টাইপ ড্রয়ার বাদ দিয়ে **ফ্লোটিং পপআপ** স্টাইলে দেখানো হবে (টাইমফ্রেম পপআপের মতো), যাতে ছোট একটি কার্ডে Area, Candles, Line, Heiken Ashi অপশন থাকবে।

---

## টেকনিক্যাল ডিটেইলস

**ফাইলসমূহ:**
- `src/hooks/useChartIndicators.ts` -- Williams %R ও Momentum ক্যালকুলেশন ফাংশন এবং হুক আপডেট
- `src/components/trading/IndicatorPanel.tsx` -- WilliamsRPanel ও MomentumPanel কম্পোনেন্ট যোগ
- `src/components/trading/CandlestickChart.tsx` -- নতুন ইন্ডিকেটর প্যানেল রেন্ডারিং এবং availableIndicators আপডেট
- `src/components/trading/MobileChartMenu.tsx` -- Drawing টুল ড্রয়ারে আসল `ChartDrawingTools` শো করা + Chart Type কে popup এ কনভার্ট
