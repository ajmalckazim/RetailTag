
"use client";

import React, { useState, useEffect } from 'react';
import { LabelData, Product, LABEL_PRESETS, LabelInstance } from '@/types/label';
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
  Sparkles,
  Cloud,
  Loader2,
  Smartphone,
  Trash2,
  CheckCircle2
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  useAuth, 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  initiateAnonymousSignIn 
} from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import placeholderImages from '@/app/lib/placeholder-images.json';

const DEFAULT_LABEL: LabelData = {
  storeName: "SAUDIA HYPERMARKET",
  logoUrl: placeholderImages.placeholderImages.find(img => img.id === 'store-logo')?.imageUrl,
  productNameEn: "APPLE GALA FRANCE",
  productNameAr: "تفاح غالا فرنسا",
  productNameFontSize: 1.1,
  weight: 0.985,
  weightUnit: "kg",
  packedOn: "--:--",
  expiry: "--/--/----",
  rate: 9.50,
  amount: 9.36,
  size: LABEL_PRESETS[1],
};

const MOCK_PRODUCTS: Product[] = [
  { id: '1', nameEn: 'APPLE GALA FRANCE', nameAr: 'تفاح غالا فرنسا', rate: 9.50 },
  { id: '2', nameEn: 'ORANGE NAVEL EGYPT', nameAr: 'برتقال أبو صرة مصر', rate: 4.75 },
  { id: '3', nameEn: 'BANANA PHILIPPINES', nameAr: 'موز الفلبين', rate: 5.50 },
  { id: '4', nameEn: 'TOMATO QATAR', nameAr: 'طماطم قطر', rate: 3.25 },
  { id: '5', nameEn: 'ONION INDIA', nameAr: 'بصل الهند', rate: 2.50 },
];

export default function Home() {
  const { auth, user, isUserLoading } = useAuth();
  const db = useFirestore();
  const { toast } = useToast();
  const [currentLabel, setCurrentLabel] = useState<LabelData>(DEFAULT_LABEL);
  const [searchQuery, setSearchQuery] = useState('');
  const [localLabels, setLocalLabels] = useState<LabelInstance[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Auth initialization
  useEffect(() => {
    if (auth && !user && !isUserLoading) {
      initiateAnonymousSignIn(auth);
    }
  }, [auth, user, isUserLoading]);

  // Load local labels from phone storage
  useEffect(() => {
    const stored = localStorage.getItem('rt_local_labels');
    if (stored) {
      try {
        setLocalLabels(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse local labels", e);
      }
    }
  }, []);

  // Save local labels to phone storage whenever they change
  const saveLocalLabels = (labels: LabelInstance[]) => {
    setLocalLabels(labels);
    localStorage.setItem('rt_local_labels', JSON.stringify(labels));
  };

  // Firestore Saved Labels Subscription
  const savedLabelsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, 'stores', 'default-store', 'labelInstances'),
      orderBy('createdAt', 'desc'),
      limit(10)
    );
  }, [db, user]);

  const { data: cloudLabels, isLoading: isLabelsLoading } = useCollection<LabelInstance>(savedLabelsQuery);

  // Defer date/time calculation until after hydration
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
    setSelectedId(null);
    setCurrentLabel({
      ...currentLabel,
      productNameEn: product.nameEn,
      productNameAr: product.nameAr,
      rate: product.rate,
      packedOn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  };

  const selectSavedLabel = (label: LabelInstance) => {
    setSelectedId(label.id);
    setCurrentLabel({
      ...label,
      packedOn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    toast({
      title: "Label Loaded",
      description: `Loaded configuration for ${label.productNameEn}`,
    });
  };

  const handlePrint = (data: LabelData) => {
    window.print();
  };

  const handleSaveLocal = (data: LabelData) => {
    const newInstance: LabelInstance = {
      ...data,
      id: `local_${Date.now()}`,
      storeId: 'local',
      createdAt: Date.now(),
      storeMembers: {}
    };
    saveLocalLabels([newInstance, ...localLabels].slice(0, 20));
    toast({
      title: "Saved to Phone",
      description: "This label is now stored locally on your device.",
    });
  };

  const deleteLocalLabel = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedId === id) setSelectedId(null);
    saveLocalLabels(localLabels.filter(l => l.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col">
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
            <Badge variant="secondary" className="font-normal text-xs px-2 py-0.5 flex items-center gap-1">
              {isUserLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Cloud className="w-3 h-3" />}
              Cloud Sync {user ? 'Connected' : 'Connecting...'}
            </Badge>
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <span className="text-xs font-bold text-primary">
                {user ? user.uid.slice(0, 2).toUpperCase() : 'RT'}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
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
            <ScrollArea className="h-[180px] pr-4">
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

          <section className="space-y-4 pt-4 border-t">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Smartphone className="w-4 h-4" />
              Phone Storage
            </h3>
            <ScrollArea className="h-[200px] pr-4">
              <div className="space-y-2">
                {localLabels.length > 0 ? (
                  localLabels.map((label) => (
                    <div
                      key={label.id}
                      onClick={() => selectSavedLabel(label)}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-xs cursor-pointer group ${selectedId === label.id ? 'bg-blue-100 border-blue-300 ring-1 ring-blue-300' : 'bg-blue-50/50 hover:bg-blue-50 border-blue-100 hover:border-blue-200'}`}
                    >
                      <div className="flex-1 truncate text-left">
                        <div className="font-bold flex items-center gap-1">
                          {label.productNameEn}
                          {selectedId === label.id && <CheckCircle2 className="w-3 h-3 text-blue-600" />}
                        </div>
                        <div className="text-[10px] text-muted-foreground">{label.amount.toFixed(2)} QR</div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-primary hover:bg-primary/10 opacity-0 group-hover:opacity-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectSavedLabel(label);
                            handlePrint(label);
                          }}
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10"
                          onClick={(e) => deleteLocalLabel(label.id, e)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-muted-foreground italic p-4 text-center border rounded-lg bg-white/50">
                    No phone labels yet.
                  </div>
                )}
              </div>
            </ScrollArea>
          </section>

          <section className="space-y-4 pt-4 border-t">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Cloud className="w-4 h-4" />
              Cloud Library
            </h3>
            <ScrollArea className="h-[200px] pr-4">
              <div className="space-y-2">
                {isLabelsLoading ? (
                  <div className="flex items-center justify-center p-4">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : cloudLabels && cloudLabels.length > 0 ? (
                  cloudLabels.map((label) => (
                    <button
                      key={label.id}
                      onClick={() => selectSavedLabel(label)}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-xs group ${selectedId === label.id ? 'bg-accent/20 border-accent/40 ring-1 ring-accent/40' : 'bg-accent/5 hover:bg-accent/10 border-accent/10 hover:border-accent/20'}`}
                    >
                      <div className="flex-1 truncate text-left">
                        <div className="font-bold flex items-center gap-1">
                          {label.productNameEn}
                          {selectedId === label.id && <CheckCircle2 className="w-3 h-3 text-accent" />}
                        </div>
                        <div className="text-[10px] text-muted-foreground">{label.amount.toFixed(2)} QR</div>
                      </div>
                      <Printer className="w-4 h-4 text-accent/40 group-hover:text-accent" />
                    </button>
                  ))
                ) : (
                  <div className="text-xs text-muted-foreground italic p-4 text-center border rounded-lg bg-white/50">
                    No cloud labels yet.
                  </div>
                )}
              </div>
            </ScrollArea>
          </section>
        </aside>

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
            onPrint={handlePrint}
            onSaveLocal={handleSaveLocal}
          />

          <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl flex items-start gap-4">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Smartphone className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-blue-700">Phone Storage & Quick Print</h4>
              <p className="text-xs text-blue-600 mt-1 leading-relaxed">
                Save configurations to your phone for instant retrieval. Use the <Printer className="w-3 h-3 inline mx-0.5" /> icon in the sidebar for rapid printing of saved items.
              </p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-4 no-print">
          <div className="sticky top-24 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2 px-1">
              <ArrowRight className="w-4 h-4" />
              Live Output Preview
            </h3>
            <div className="bg-neutral-200/50 rounded-2xl p-8 flex items-center justify-center min-h-[400px] border-2 border-dashed border-neutral-300 shadow-inner overflow-auto">
              <LabelPreview data={currentLabel} scale={1.2} />
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">
                Actual print size: {currentLabel.size.width}mm x {currentLabel.size.height}mm
              </p>
            </div>
          </div>
        </section>

        <div className="hidden print:block print-only">
          <div className="flex items-center justify-center min-h-screen">
             <LabelPreview data={currentLabel} className="border-none shadow-none" />
          </div>
        </div>

      </main>

      <footer className="border-t py-6 bg-white no-print mt-auto">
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
