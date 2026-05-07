"use client";

import React, { useState, useEffect } from 'react';
import { LabelData, LabelSize, LABEL_PRESETS, LabelInstance, WEIGHT_UNITS } from '@/types/label';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { translateProductName } from '@/ai/flows/translate-product-name';
import { Languages, RotateCcw, Save, Trash2, Calculator, Printer, CloudUpload, Smartphone, Sparkles, ArrowRight, Image as ImageIcon, Type, Scale } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore, setDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';

interface LabelEditorProps {
  initialData: LabelData;
  onChange: (data: LabelData) => void;
  onPrint: (data: LabelData) => void;
  onSaveLocal?: (data: LabelData) => void;
}

export function LabelEditor({ initialData, onChange, onPrint, onSaveLocal }: LabelEditorProps) {
  // Ensure we have a default font size if missing from initialData
  const [data, setData] = useState<LabelData>({
    ...initialData,
    productNameFontSize: initialData.productNameFontSize || 1.1
  });
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const db = useFirestore();

  // Sync internal state when external initialData changes
  useEffect(() => {
    setData({
      ...initialData,
      productNameFontSize: initialData.productNameFontSize || 1.1
    });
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
    <Card className="shadow-xl border-primary/10 overflow-hidden">
      <CardHeader className="bg-primary/5 pb-4 border-b">
        <div className="flex justify-between items-center">
          <CardTitle className="text-xl font-headline flex items-center gap-2">
            <Calculator className="w-5 h-5 text-primary" />
            Active Session
          </CardTitle>
          <Badge variant="outline" className="bg-white border-accent/20 text-accent font-bold px-3 py-1">
            <Sparkles className="w-3 h-3 mr-1" /> LIVE SYNC
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6 pt-6">
        {/* INPUT FIELDS AREA */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Store Header</Label>
                <Input
                  className="font-medium h-9"
                  value={data.storeName}
                  onChange={(e) => handleChange('storeName', e.target.value)}
                  placeholder="Store name..."
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-2">
                  <ImageIcon className="w-3 h-3" />
                  Logo URL
                </Label>
                <Input
                  className="text-[10px] h-9"
                  value={data.logoUrl || ''}
                  onChange={(e) => handleChange('logoUrl', e.target.value)}
                  placeholder="Logo URL..."
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label className="flex justify-between text-xs font-bold uppercase text-muted-foreground">
                <span>Product (EN)</span>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-5 px-2 text-[10px] text-primary hover:bg-primary/10"
                  onClick={handleTranslate}
                  disabled={isTranslating}
                >
                  <Languages className="w-3 h-3 mr-1" />
                  {isTranslating ? '...' : 'Auto'}
                </Button>
              </Label>
              <Input
                className="font-bold h-9"
                value={data.productNameEn}
                onChange={(e) => handleChange('productNameEn', e.target.value)}
                placeholder="Product Name"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-muted-foreground">Product (AR)</Label>
              <Input
                dir="rtl"
                className="font-bold text-lg h-9"
                value={data.productNameAr}
                onChange={(e) => handleChange('productNameAr', e.target.value)}
                placeholder="اسم المنتج"
              />
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex justify-between items-center">
                <Label className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-2">
                  <Type className="w-3 h-3" />
                  Product Font Size
                </Label>
                <span className="text-[10px] font-mono text-muted-foreground">{(data.productNameFontSize || 1.1).toFixed(1)}x</span>
              </div>
              <Slider
                value={[data.productNameFontSize || 1.1]}
                min={0.5}
                max={2.5}
                step={0.1}
                onValueChange={([val]) => handleChange('productNameFontSize', val)}
                className="py-2"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-2">
                  <Scale className="w-3 h-3" />
                  Unit Of Measure
                </Label>
                <Select
                  value={data.weightUnit}
                  onValueChange={(val) => handleChange('weightUnit', val)}
                >
                  <SelectTrigger className="h-9 bg-white">
                    <SelectValue placeholder="Select Unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {WEIGHT_UNITS.map((u) => (
                      <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Quantity ({data.weightUnit})</Label>
                <Input
                  type="number"
                  step="0.001"
                  className="font-bold h-9"
                  value={data.weight}
                  onChange={(e) => handleChange('weight', parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Rate (/{data.weightUnit})</Label>
                <Input
                  type="number"
                  step="0.01"
                  className="font-bold h-9"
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
                  className="font-medium h-9"
                  value={data.packedOn}
                  onChange={(e) => handleChange('packedOn', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Expiry</Label>
                <Input
                  type="text"
                  className="font-medium h-9"
                  value={data.expiry}
                  onChange={(e) => handleChange('expiry', e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM COMMAND BAR: TOTAL, SIZE, AND NEXT BUTTON */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-accent/5 p-4 rounded-2xl border border-accent/10 shadow-inner">
          <div className="md:col-span-5 flex flex-col justify-center">
            <div className="text-[10px] text-muted-foreground uppercase font-black tracking-widest mb-1">Estimated Total</div>
            <div className="text-4xl font-black text-accent flex items-baseline gap-2">
              {data.amount.toFixed(2)} 
              <span className="text-sm font-bold opacity-60">QR</span>
            </div>
            <div className="text-[10px] text-muted-foreground uppercase mt-1">
              {data.rate.toFixed(2)} × {data.weight.toFixed(3)} {data.weightUnit}
            </div>
          </div>
          
          <div className="md:col-span-3 flex flex-col justify-center border-l border-accent/10 pl-4">
            <Label className="text-[10px] font-black uppercase text-muted-foreground mb-2">Label Size</Label>
            <Select
              value={data.size.id}
              onValueChange={(id) => {
                const preset = LABEL_PRESETS.find(p => p.id === id);
                if (preset) handleChange('size', preset);
              }}
            >
              <SelectTrigger className="h-9 bg-white border-accent/20 text-xs">
                <SelectValue placeholder="Size" />
              </SelectTrigger>
              <SelectContent>
                {LABEL_PRESETS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-4 flex items-center pl-2">
            <Button 
              size="lg" 
              className="w-full h-full bg-primary hover:bg-primary/90 text-white font-black shadow-lg transition-all group"
              onClick={() => onPrint(data)}
            >
              <Printer className="w-5 h-5 mr-2" />
              NEXT: PRINT
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>
        </div>

        {/* BOTTOM ACTION BUTTONS */}
        <div className="pt-6 border-t flex flex-wrap gap-2 justify-end">
          <Button variant="outline" size="sm" onClick={() => setData({ ...initialData, productNameFontSize: initialData.productNameFontSize || 1.1 })} className="text-muted-foreground hover:bg-muted/50">
            <RotateCcw className="w-4 h-4 mr-2" /> Reset
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => onSaveLocal?.(data)}
            className="border-blue-200 text-blue-600 hover:bg-blue-50"
          >
            <Smartphone className="w-4 h-4 mr-2" /> 
            Phone Save
          </Button>
          <Button 
            variant="default" 
            size="sm" 
            onClick={handleSaveCloud}
            disabled={isSaving}
            className="bg-accent hover:bg-accent/90"
          >
            <CloudUpload className="w-4 h-4 mr-2" /> 
            {isSaving ? 'Saving...' : 'Cloud Save'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}