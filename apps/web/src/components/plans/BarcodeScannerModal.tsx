'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, ScanBarcode, Search } from 'lucide-react';
import type { FoodItem } from '@fitpro/shared-types';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface BarcodeScannerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  onLogged: () => void;
}

export function BarcodeScannerModal({
  open,
  onOpenChange,
  date,
  onLogged,
}: BarcodeScannerModalProps) {
  const api = useApiClient();
  const scannerRef = useRef<any>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [searching, setSearching] = useState(false);
  const [foundFood, setFoundFood] = useState<FoodItem | null>(null);
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'snacks' | 'dinner'>('snacks');
  const [portion, setPortion] = useState('1');
  const [logging, setLogging] = useState(false);

  const stopCamera = async () => {
    try {
      if (scannerRef.current) {
        await scannerRef.current.stop().catch(() => {});
        await scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    } finally {
      setCameraActive(false);
    }
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setFoundFood(null);
      setBarcode('');
    }
    return () => {
      stopCamera();
    };
  }, [open]);

  const handleLookup = async (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    setSearching(true);
    setFoundFood(null);
    try {
      const res = await api.lookupFoodByBarcode(clean);
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Product not found');
      }
      setFoundFood(res.data);
      toast.success(`Found "${res.data.name}"`);
    } catch (err: any) {
      toast.error(err.message || 'Product not found for this barcode');
    } finally {
      setSearching(false);
    }
  };

  const startCamera = async () => {
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const instance = new Html5Qrcode('fitpro-barcode-reader');
      scannerRef.current = instance;
      setCameraActive(true);
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 140 } },
        async (decodedText: string) => {
          setBarcode(decodedText);
          await stopCamera();
          handleLookup(decodedText);
        },
        () => {}
      );
    } catch (err: any) {
      setCameraActive(false);
      toast.error(
        err?.message || 'Camera access unavailable. Enter the barcode manually below.'
      );
    }
  };

  const handleLog = async () => {
    if (!foundFood) return;
    setLogging(true);
    try {
      await api.logFoodItem({
        date,
        mealType,
        foodId: foundFood._id || foundFood.id,
        name: foundFood.name,
        servingSize: foundFood.servingSize,
        portionMultiplier: Math.max(0.25, Number(portion) || 1),
        calories: foundFood.calories,
        protein: foundFood.protein,
        carbs: foundFood.carbs,
        fat: foundFood.fat,
        micronutrients: foundFood.micronutrients || {},
      });
      toast.success(`Logged "${foundFood.name}" to ${mealType}`);
      onLogged();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || 'Could not log food item');
    } finally {
      setLogging(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanBarcode className="h-5 w-5 text-primary" />
            Barcode Scanner (Open Food Facts)
          </DialogTitle>
          <DialogDescription>
            Scan a packaged food barcode with your camera or enter the digits manually to look up nutrition automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Camera Reader */}
          <div className="space-y-2">
            <div
              id="fitpro-barcode-reader"
              className={
                cameraActive
                  ? 'min-h-[200px] w-full overflow-hidden rounded-md border bg-black'
                  : 'hidden'
              }
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={cameraActive ? stopCamera : startCamera}
            >
              {cameraActive ? (
                <>
                  <CameraOff className="h-4 w-4" />
                  Stop Camera
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" />
                  Scan with Camera
                </>
              )}
            </Button>
          </div>

          {/* Manual Barcode Entry */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLookup(barcode);
            }}
            className="flex flex-col gap-2 sm:flex-row sm:items-end"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <Label className="text-xs">Barcode Number (EAN-13 / UPC)</Label>
              <Input
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="e.g., 8901058851298 or 3017620422003"
                className="tabular-nums"
              />
            </div>
            <Button type="submit" className="w-full sm:w-auto" disabled={searching || !barcode.trim()}>
              <Search className="h-4 w-4" />
              {searching ? 'Searching...' : 'Look Up'}
            </Button>
          </form>

          {/* Found Product Preview */}
          {foundFood && (
            <div className="space-y-3 rounded-lg border bg-muted/40 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">{foundFood.name}</p>
                  <p className="text-xs text-muted-foreground">
                    1 serving = {foundFood.servingSize}
                  </p>
                </div>
                <Badge variant="secondary" className="tabular-nums">
                  {foundFood.calories} kcal
                </Badge>
              </div>
              <div className="text-xs tabular-nums text-muted-foreground">
                {foundFood.protein}g P · {foundFood.carbs}g C · {foundFood.fat}g F
                {foundFood.micronutrients?.fiberG ? ` · ${foundFood.micronutrients.fiberG}g Fiber` : ''}
                {foundFood.micronutrients?.sodiumMg ? ` · ${foundFood.micronutrients.sodiumMg}mg Sodium` : ''}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <Label className="text-xs">Meal Slot</Label>
                  <Select value={mealType} onValueChange={(v: any) => setMealType(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="breakfast">Breakfast</SelectItem>
                      <SelectItem value="lunch">Lunch</SelectItem>
                      <SelectItem value="snacks">Snacks</SelectItem>
                      <SelectItem value="dinner">Dinner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Servings (×)</Label>
                  <Input
                    type="number"
                    min="0.25"
                    step="0.25"
                    value={portion}
                    onChange={(e) => setPortion(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button disabled={!foundFood || logging} onClick={handleLog}>
            {logging ? 'Logging...' : 'Log Food to Day'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
