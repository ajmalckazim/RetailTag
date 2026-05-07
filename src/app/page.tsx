"use client";

import React, { useState, useEffect } from 'react';
import { LabelData, Product, LABEL_PRESETS } from '@/types/label';
import { LabelPreview } from '@/components/label/LabelPreview';
import { LabelEditor } from '@/components/label/LabelEditor';
import { Toaster } from '@/components/ui/toaster';
import { 
  Package, 
  Search, 
  History, 
  LayoutDashboard, 
  Printer, 
  Tag, 
  Plus,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

// Mock Initial Data with static placeholders to avoid hydration mismatch
const DEFAULT_LABEL: LabelData = {
  storeName: "SAUDIA HYPERMARKET",
  productNameEn: "APPLE GALA FRANCE",
  productNameAr: "تفاح غالا فرنسا",
  weight: 0.985,
  weightUnit: "kg",
  packedOn: "--:--",
  expiry: "--/--/----",
  rate: 9.50,
  amount: 9.36,
  barcode: "2015090009362",
  size: LABEL_PRESETS[1], // Standard
};

const MOCK_PRODUCTS: Product[] = [
  { id: '1', nameEn: 'APPLE GALA FRANCE', nameAr: 'تفاح غالا فرنسا', rate: 9.50, barcode: '2015090009362' },
  { id: '2', nameEn: 'ORANGE NAVEL EGYPT', nameAr: 'برتقال أبو صرة مصر', rate: 4.75, barcode: '2015090004751' },
  { id: '3', nameEn: 'BANANA PHILIPPINES', nameAr: 'موز الفلبين', rate: 5.50, barcode: '2015090005503' },
  { id: '4', nameEn: 'TOMATO QATAR', nameAr: 'طماطم قطر', rate: 3.25, barcode: '2015090003254' },
  { id: '5', nameEn: 'ONION INDIA', nameAr: 'بصل الهند', rate: 2.50, barcode: '2015090002505' },
];

export default function Home() {
  const [currentLabel, setCurrentLabel] = useState<LabelData>(DEFAULT_LABEL);
  const [searchQuery, setSearchQuery] = useState('');
  const [history, setHistory] = useState<LabelData[]>([]);

  // Defer date/time calculation until after hydration to prevent mismatch
  useEffect(() => {
    setCurrentLabel(prev => ({
      ...prev,
      packedOn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      expiry: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString(),
    }));
  }, []);

  const filteredProducts = MOCK_PRODUCTS.filter(p => 
    p.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.nameAr.includes(searchQuery)
  );

  const selectProduct = (product: Product) => {
    setCurrentLabel({
      ...currentLabel,
      productNameEn: product.nameEn,
      productNameAr: product.nameAr,
      rate: product.rate,
      barcode: product.barcode,
      packedOn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  };

  const handlePrint = (data: LabelData) => {
    setHistory([data, ...history].slice(0, 5));
    window.print();
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation */}
      <header className="border-b bg-white/80 backdrop-blur-md sticky top-0 z-50 no-print">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-1.5 rounded-lg">
              <Tag className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-headline font-bold tracking-tight">
              RetailTag <span className="text-primary">Studio</span>
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="secondary" className="font-normal text-xs px-2 py-0.5">
              Cloud Sync Active
            </Badge>
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <span className="text-xs font-bold text-primary">JD</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Catalog & History */}
        <aside className="lg:col-span-3 space-y-6 no-print">
          <section className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Package className="w-4 h-4" />
              Product Catalog
            </h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                className="pl-9 bg-white" 
                placeholder="Search products..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <ScrollArea className="h-[300px] pr-4">
              <div className="space-y-2">
                {filteredProducts.map(product => (
                  <button
                    key={product.id}
                    onClick={() => selectProduct(product)}
                    className="w-full text-left p-3 rounded-lg border bg-white hover:border-primary hover:shadow-sm transition-all group"
                  >
                    <div className="text-sm font-semibold group-hover:text-primary transition-colors">{product.nameEn}</div>
                    <div className="text-xs text-muted-foreground" dir="rtl">{product.nameAr}</div>
                    <div className="flex justify-between items-center mt-2">
                      <Badge variant="outline" className="text-[10px] uppercase font-bold text-accent">{product.rate.toFixed(2)} QR/kg</Badge>
                      <Plus className="w-4 h-4 text-muted-foreground group-hover:text-primary" />
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </section>

          <section className="space-y-4 pt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <History className="w-4 h-4" />
              Recent Prints
            </h3>
            <div className="space-y-2">
              {history.length > 0 ? history.map((h, i) => (
                <div key={i} className="flex items-center gap-3 p-2 rounded-md bg-white border text-xs">
                  <Printer className="w-3 h-3 text-muted-foreground" />
                  <div className="flex-1 truncate">{h.productNameEn}</div>
                  <div className="text-muted-foreground">{h.amount.toFixed(2)} QR</div>
                </div>
              )) : (
                <div className="text-xs text-muted-foreground italic p-4 text-center border rounded-lg bg-white/50">
                  No print history yet.
                </div>
              )}
            </div>
          </section>
        </aside>

        {/* Center: Live Editor */}
        <section className="lg:col-span-5 space-y-6 no-print">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-headline font-bold flex items-center gap-2">
              <LayoutDashboard className="w-6 h-6 text-primary" />
              Label Editor
            </h2>
            <div className="flex gap-2">
              <Badge variant="outline" className="bg-primary/5 border-primary/20 text-primary flex items-center gap-1 py-1">
                <Sparkles className="w-3 h-3" />
                AI Assistant Active
              </Badge>
            </div>
          </div>
          
          <LabelEditor 
            initialData={currentLabel} 
            onChange={setCurrentLabel}
            onSave={(data) => {
              // In real app, save to Firestore
              alert('Saved to Product Library!');
            }}
            onPrint={handlePrint}
          />

          <div className="p-4 bg-accent/10 border border-accent/20 rounded-xl flex items-start gap-4">
            <div className="p-2 bg-accent/20 rounded-lg">
              <Sparkles className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-accent">Pro Tip: Auto-translation</h4>
              <p className="text-xs text-accent/80 mt-1 leading-relaxed">
                Type your product name in English and click the <strong>Auto-Translate</strong> button. Our AI will instantly generate the correct Arabic label text for you.
              </p>
            </div>
          </div>
        </section>

        {/* Right: Live Preview */}
        <section className="lg:col-span-4 no-print">
          <div className="sticky top-24 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2 px-1">
              <ArrowRight className="w-4 h-4" />
              Live Output Preview
            </h3>
            <div className="bg-neutral-200/50 rounded-2xl p-8 flex items-center justify-center min-h-[400px] border-2 border-dashed border-neutral-300 shadow-inner">
              <LabelPreview data={currentLabel} scale={1.2} />
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">
                Actual print size: {currentLabel.size.width}mm x {currentLabel.size.height}mm
              </p>
            </div>
          </div>
        </section>

        {/* Print Only Output */}
        <div className="hidden print:block print-only">
          <div className="flex items-center justify-center min-h-screen">
             <LabelPreview data={currentLabel} className="border-none shadow-none" />
          </div>
        </div>

      </main>

      <footer className="border-t py-6 bg-white no-print">
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center text-xs text-muted-foreground">
          <p>© 2024 RetailTag Studio. Powered by Google Gemini AI & Firebase.</p>
          <div className="flex gap-4">
            <button className="hover:text-primary">System Status</button>
            <button className="hover:text-primary">Help Center</button>
            <button className="hover:text-primary">API Docs</button>
          </div>
        </div>
      </footer>
      
      <Toaster />
    </div>
  );
}
