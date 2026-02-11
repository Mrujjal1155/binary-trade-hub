
# Drawing Tools কে ফ্লোটিং পপআপে কনভার্ট

## পরিবর্তন

**ফাইল: `src/components/trading/MobileChartMenu.tsx`**

- Drawing Tools এর জন্য `Drawer` কম্পোনেন্ট সম্পূর্ণ বাদ দেওয়া হবে
- এর বদলে Timeframe এবং Chart Type পপআপের মতো একটি **ফ্লোটিং পপআপ** যোগ হবে যেটা Drawing বাটনের পাশে (left-12) দেখাবে
- `drawingDrawerOpen` স্টেট বাদ দিয়ে `activeSubmenu` তে `'drawing'` ভ্যালু ব্যবহার করা হবে
- পপআপের ভেতরে `ChartDrawingTools` কম্পোনেন্ট রেন্ডার হবে -- একই ফাংশনালিটি, শুধু প্রেজেন্টেশন পরিবর্তন
- `handleMenuItemClick('drawing')` আপডেট করে `activeSubmenu` টগল করা হবে (আর `setTimeout` দিয়ে ড্রয়ার ওপেন করার দরকার নেই)

## টেকনিক্যাল ডিটেইলস

পপআপ পজিশন: `absolute left-12 top-[56px]` (Drawing বাটনের সাথে অ্যালাইন), `bg-card/95 backdrop-blur-md border rounded-xl shadow-2xl z-40` স্টাইলিং। টুল সিলেক্ট করলে পপআপ বন্ধ হবে এবং `setActiveTool` কল হবে।
