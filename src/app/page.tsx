
"use client";

import React, { useState, useEffect } from 'react';
import { LabelData, Product, LABEL_PRESETS, LabelInstance } from '@/types/label';
import { LabelPreview } from '@/components/label/LabelPreview';
import { LabelEditor } from '@/components/label/LabelEditor';
import { Toaster } from '@/components/ui/toaster';
import { 
  Package, 
  Search, 
  Cloud, 
  Loader2, 
  Smartphone, 
  Trash2, 
  CheckCircle2,
  Tag,
  LayoutDashboard,
  Sparkles,
  ArrowRight,
  Plus,
  Printer,
  History
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  useAuth, 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  initiateAnonymousSignIn,
  addDocumentNonBlocking,
  deleteDocumentNonBlocking
} from '@/firebase';
import { collection, query, orderBy, limit, doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import placeholderImages from '@/app/lib/placeholder-images.json';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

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

export default function Home() {
  const { auth, user, isUserLoading } = useAuth();
  const db = useFirestore();
  const { toast } = useToast();
  const [currentLabel, setCurrentLabel] = useState<LabelData>(DEFAULT_LABEL);
  const [searchQuery, setSearchQuery] = useState('');
  const [localLabels, setLocalLabels] = useState<LabelInstance[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  
  // New Product Form State
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({ nameEn: '', nameAr: '', rate: '' });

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

  const saveLocalLabels = (labels: LabelInstance[]) => {
    setLocalLabels(labels);
    localStorage.setItem('rt_local_labels', JSON.stringify(labels));
  };

  // Firestore Products Subscription
  const productsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, 'stores', 'default-store', 'products'),
      orderBy('nameEn', 'asc')
    );
  }, [db, user]);

  const { data: cloudProducts, isLoading: isProductsLoading } = useCollection<Product>(productsQuery);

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

  useEffect(() => {
    const now = new Date();
    setCurrentLabel(prev => ({
      ...prev,
      packedOn: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      expiry: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString(),
    }));
  }, []);

  const filteredProducts = (cloudProducts || []).filter(p => 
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

  const handleAddProduct = () => {
    if (!db || !user) return;
    if (!newProduct.nameEn || !newProduct.nameAr || !newProduct.rate) {
      toast({ title: "Validation Error", description: "Please fill all product fields." });
      return;
    }

    const colRef = collection(db, 'stores', 'default-store', 'products');
    addDocumentNonBlocking(colRef, {
      nameEn: newProduct.nameEn,
      nameAr: newProduct.nameAr,
      rate: parseFloat(newProduct.rate),
      storeId: 'default-store',
      storeMembers: { [user.uid]: 'owner' }
    });

    toast({ title: "Product Added", description: `${newProduct.nameEn} added to catalog.` });
    setNewProduct({ nameEn: '', nameAr: '', rate: '' });
    setIsAddProductOpen(false);
  };

  const deleteProduct = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!db) return;
    const docRef = doc(db, 'stores', 'default-store', 'products', id);
    deleteDocumentNonBlocking(docRef);
    toast({ title: "Product Deleted", description: "Product removed from catalog." });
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
    toast({ title: "Local Label Deleted" });
  };

  const deleteCloudLabel = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!db) return;
    const docRef = doc(db, 'stores', 'default-store', 'labelInstances', id);
    deleteDocumentNonBlocking(docRef);
    toast({ title: "Cloud Label Deleted" });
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
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Package className="w-4 h-4" />
                Product Catalog
              </h3>
              <Dialog open={isAddProductOpen} onOpenChange={setIsAddProductOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-primary">
                    <Plus className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Product to Catalog</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Product Name (English)</Label>
                      <Input 
                        value={newProduct.nameEn} 
                        onChange={(e) => setNewProduct({ ...newProduct, nameEn: e.target.value })}
                        placeholder="e.g. APPLE GALA FRANCE"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Product Name (Arabic)</Label>
                      <Input 
                        dir="rtl"
                        value={newProduct.nameAr} 
                        onChange={(e) => setNewProduct({ ...newProduct, nameAr: e.target.value })}
                        placeholder="تفاح غالا فرنسا"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Rate (Price per kg)</Label>
                      <Input 
                        type="number"
                        step="0.01"
                        value={newProduct.rate} 
                        onChange={(e) => setNewProduct({ ...newProduct, rate: e.target.value })}
                        placeholder="9.50"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button onClick={handleAddProduct}>Save to Catalog</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
            
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                className="pl-9 bg-white" 
                placeholder="Search products..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <ScrollArea className="h-[200px] pr-4">
              <div className="space-y-2">
                {isProductsLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : filteredProducts.length > 0 ? (
                  filteredProducts.map(product => (
                    <div
                      key={product.id}
                      onClick={() => selectProduct(product)}
                      className="w-full text-left p-3 rounded-lg border bg-white hover:border-primary hover:shadow-sm transition-all group cursor-pointer relative"
                    >
                      <div className="text-sm font-semibold group-hover:text-primary transition-colors">{product.nameEn}</div>
                      <div className="text-xs text-muted-foreground" dir="rtl">{product.nameAr}</div>
                      <div className="flex justify-between items-center mt-2">
                        <Badge variant="outline" className="text-[10px] uppercase font-bold text-accent">{product.rate.toFixed(2)} QR/kg</Badge>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10"
                          onClick={(e) => deleteProduct(product.id, e)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-muted-foreground italic p-4 text-center border rounded-lg bg-white/50">
                    {searchQuery ? 'No matching products.' : 'No products in catalog.'}
                  </div>
                )}
              </div>
            </ScrollArea>
          </section>

          <section className="space-y-4 pt-4 border-t">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Smartphone className="w-4 h-4" />
              Phone Storage
            </h3>
            <ScrollArea className="h-[180px] pr-4">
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
            <ScrollArea className="h-[180px] pr-4">
              <div className="space-y-2">
                {isLabelsLoading ? (
                  <div className="flex items-center justify-center p-4">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : cloudLabels && cloudLabels.length > 0 ? (
                  cloudLabels.map((label) => (
                    <div
                      key={label.id}
                      onClick={() => selectSavedLabel(label)}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-xs cursor-pointer group ${selectedId === label.id ? 'bg-accent/20 border-accent/40 ring-1 ring-accent/40' : 'bg-accent/5 hover:bg-accent/10 border-accent/10 hover:border-accent/20'}`}
                    >
                      <div className="flex-1 truncate text-left">
                        <div className="font-bold flex items-center gap-1">
                          {label.productNameEn}
                          {selectedId === label.id && <CheckCircle2 className="w-3 h-3 text-accent" />}
                        </div>
                        <div className="text-[10px] text-muted-foreground">{label.amount.toFixed(2)} QR</div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-accent hover:bg-accent/10 opacity-0 group-hover:opacity-100"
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
                          onClick={(e) => deleteCloudLabel(label.id, e)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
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
              <h4 className="text-sm font-bold text-blue-700">Quick Recall & Printing</h4>
              <p className="text-xs text-blue-600 mt-1 leading-relaxed">
                Click a label in the sidebar to load it. Use the <Printer className="w-3 h-3 inline mx-0.5" /> icon for one-click printing without changing your current editor session.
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
