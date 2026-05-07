
"use client";

import React, { useState, useEffect } from 'react';
import { LabelData, LabelSize, LABEL_PRESETS, LabelInstance } from '@/types/label';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { translateProductName } from '@/ai/flows/translate-product-name';
import { Languages, RotateCcw, Save, Trash2, Calculator, Printer, CloudUpload, Smartphone, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore, setDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';

interface LabelEditorProps {
  initialData: LabelData;
  onChange: (data: LabelData) => void;
  onPrint: (data: LabelData) => void;
  onSaveLocal?: (data: LabelData) => void;
}

export function LabelEditor({ initialData, onChange, onPrint, onSaveLocal }: LabelEditorProps) {
  const [data, setData] = useState<LabelData>(initialData);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const db = useFirestore();

  // Sync internal state when external initialData changes
  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  useEffect(() => {
    const amount = data.weight * data.rate;
    if (Math.abs(amount - data.amount) > 0.001) {
      handleChange('amount', amount);
    }
  }, [data.weight, data.rate]);

  const handleChange = (field: keyof LabelData | 'size', value: any) => {
    const newData = { ...data, [field]: value };
    setData(newData);
    onChange(newData);
  };

  const handleTranslate = async () => {
    if (!data.productNameEn) {
      toast({ title: "Product name required", description: "Please enter an English name to translate." });
      return;
    }

    setIsTranslating(true);
    try {
      const result = await translateProductName({
        productName: data.productNameEn,
        targetLanguage: 'Arabic'
      });
      handleChange('productNameAr', result.translatedProductName);
      toast({ title: "Translation complete", description: "Arabic name updated successfully." });
    } catch (error) {
      toast({ variant: "destructive", title: "Translation failed", description: "Could not connect to AI service." });
    } finally {
      setIsTranslating(false);
    }
  };

  const handleSaveCloud = () => {
    if (!user || !db) {
      toast({ variant: "destructive", title: "Not authenticated", description: "Please wait for connection..." });
      return;
    }

    setIsSaving(true);
    const storeId = 'default-store';
    const labelId = doc(collection(db, 'placeholder')).id;
    const labelRef = doc(db, 'stores', storeId, 'labelInstances', labelId);

    const labelInstance: Partial<LabelInstance> = {
      ...data,
      storeId,
      createdAt: Date.now(),
      storeMembers: { [user.uid]: 'owner' }
    };

    setDocumentNonBlocking(labelRef, labelInstance, { merge: true });
    
    toast({ title: "Label Saved to Cloud", description: "Configuration stored in your cloud library." });
    setIsSaving(false);
  };

  return (
    <Card className="shadow-lg border-primary/10 overflow-hidden">
      <CardHeader className="bg-primary/5 pb-4 border-b">
        <div className="flex justify-between items-center">
          <CardTitle className="text-xl font-headline flex items-center gap-2">
            <Calculator className="w-5 h-5 text-primary" />
            Label Configuration
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">
        {/* TOTAL AMOUNT - MOVED UP */}
        <div className="w-full bg-accent/5 p-6 rounded-2xl border border-accent/10 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-[10px] text-muted-foreground uppercase font-black tracking-widest mb-1">Calculated Total</div>
            <div className="text-5xl font-black text-accent flex items-baseline gap-2">
              {data.amount.toFixed(2)} 
              <span className="text-xl font-bold opacity-60">QR</span>
            </div>
          </div>
          <div className="text-right space-y-1">
            <Badge variant="outline" className="bg-white border-accent/20 text-accent font-bold px-3 py-1">
              <Sparkles className="w-3 h-3 mr-1" /> LIVE
            </Badge>
            <div className="text-[10px] text-muted-foreground uppercase font-medium">
              {data.rate.toFixed(2)} QR × {data.weight.toFixed(3)} {data.weightUnit}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-muted-foreground">Store Name</Label>
              <Input
                className="font-medium"
                value={data.storeName}
                onChange={(e) => handleChange('storeName', e.target.value)}
                placeholder="Enter store name..."
              />
            </div>
            
            <div className="space-y-2">
              <Label className="flex justify-between text-xs font-bold uppercase text-muted-foreground">
                <span>Product (English)</span>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-6 px-2 text-[10px] text-primary hover:bg-primary/10"
                  onClick={handleTranslate}
                  disabled={isTranslating}
                >
                  <Languages className="w-3 h-3 mr-1" />
                  {isTranslating ? 'Translating...' : 'Auto-Translate'}
                </Button>
              </Label>
              <Input
                className="font-bold"
                value={data.productNameEn}
                onChange={(e) => handleChange('productNameEn', e.target.value)}
                placeholder="APPLE GALA FRANCE"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-muted-foreground">Product (Arabic)</Label>
              <Input
                dir="rtl"
                className="font-bold text-lg"
                value={data.productNameAr}
                onChange={(e) => handleChange('productNameAr', e.target.value)}
                placeholder="تفاح غالا فرنسا"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Weight ({data.weightUnit})</Label>
                <Input
                  type="number"
                  step="0.001"
                  className="font-bold"
                  value={data.weight}
                  onChange={(e) => handleChange('weight', parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Rate (Price/{data.weightUnit})</Label>
                <Input
                  type="number"
                  step="0.01"
                  className="font-bold"
                  value={data.rate}
                  onChange={(e) => handleChange('rate', parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Packed On</Label>
                <Input
                  type="text"
                  className="font-medium"
                  value={data.packedOn}
                  onChange={(e) => handleChange('packedOn', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Expiry</Label>
                <Input
                  type="text"
                  className="font-medium"
                  value={data.expiry}
                  onChange={(e) => handleChange('expiry', e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-muted-foreground">Label Size Preset</Label>
              <Select
                value={data.size.id}
                onValueChange={(id) => {
                  const preset = LABEL_PRESETS.find(p => p.id === id);
                  if (preset) handleChange('size', preset);
                }}
              >
                <SelectTrigger className="w-full bg-white">
                  <SelectValue placeholder="Select size" />
                </SelectTrigger>
                <SelectContent>
                  {LABEL_PRESETS.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex flex-wrap gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => setData(initialData)} className="text-muted-foreground">
                <RotateCcw className="w-4 h-4 mr-2" /> Reset
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => onSaveLocal?.(data)}
                className="border-blue-200 text-blue-600 hover:bg-blue-50"
              >
                <Smartphone className="w-4 h-4 mr-2" /> 
                Save to Phone
              </Button>
              <Button 
                variant="default" 
                size="sm" 
                onClick={handleSaveCloud}
                disabled={isSaving}
                className="bg-accent hover:bg-accent/90"
              >
                <CloudUpload className="w-4 h-4 mr-2" /> 
                {isSaving ? 'Saving...' : 'Save to Cloud'}
              </Button>
            </div>
          </div>
          
          <div className="flex justify-center pt-2">
            <Button size="lg" className="w-full h-16 text-xl font-bold shadow-md hover:shadow-lg transition-all" onClick={() => onPrint(data)}>
              <Printer className="w-6 h-6 mr-2" /> Print Final Label
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
