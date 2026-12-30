import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { ArrowLeft, ScanBarcode } from 'lucide-react-native';
import type { FoodItem } from '@fitpro/shared-types';
import { Screen, Card, Button, Input, Badge, Chip } from '../../src/components/ui';
import { emeraldTheme, tabularNums } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { normalizeId, toISODate } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

const MEAL_SLOTS = ['breakfast', 'lunch', 'snacks', 'dinner'] as const;

export default function DietBarcodeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string; mealType?: string }>();
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);

  const date = params.date || toISODate();
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'snacks' | 'dinner'>(
    (MEAL_SLOTS.includes(params.mealType as any) ? params.mealType : 'snacks') as any
  );

  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [foundFood, setFoundFood] = useState<FoodItem | null>(null);
  const [multiplier, setMultiplier] = useState('1');

  const lookupBarcode = async (code: string) => {
    const clean = code.trim();
    if (!clean || lookingUp) return;
    setLookingUp(true);
    setScanned(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await api.lookupFoodByBarcode(clean);
      setFoundFood(res.data);
      showToast(`Found: ${res.data.name}`);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Barcode not found. Try manual search.'), 'error');
      setScanned(false);
    } finally {
      setLookingUp(false);
    }
  };

  const handleLog = async () => {
    if (!foundFood) return;
    const m = Math.max(0.1, Number(multiplier) || 1);
    try {
      await api.logFoodItem({
        date,
        mealType,
        foodId: normalizeId(foundFood) || undefined,
        name: foundFood.name,
        servingSize: foundFood.servingSize,
        portionMultiplier: m,
        calories: Math.round(foundFood.calories * m),
        protein: Math.round(foundFood.protein * m * 10) / 10,
        carbs: Math.round(foundFood.carbs * m * 10) / 10,
        fat: Math.round(foundFood.fat * m * 10) / 10,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`Logged ${foundFood.name}!`);
      router.back();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const mult = Math.max(0.1, Number(multiplier) || 1);

  return (
    <Screen theme={emeraldTheme} keyboardAware contentStyle={{ paddingHorizontal: 16 }}>
      {/* Translucent top pill bar matching Screen 07 */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.topCircle}>
          <ArrowLeft size={19} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Scan Barcode</Text>
        <View style={{ width: 40 }} />
      </View>

      {!permission?.granted ? (
        <Card theme={emeraldTheme} style={{ alignItems: 'center', paddingVertical: 30, marginTop: 12 }}>
          <ScanBarcode size={38} color={emeraldTheme.primaryDark} />
          <Text style={{ fontSize: 17, fontWeight: '800', color: emeraldTheme.ink, marginTop: 12 }}>
            Camera access needed
          </Text>
          <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, textAlign: 'center', marginTop: 6, marginBottom: 18 }}>
            Point your phone camera at packaged food EAN/UPC barcodes to log macros instantly.
          </Text>
          <Button label="Enable Camera" onPress={requestPermission} fullWidth={false} />
        </Card>
      ) : (
        <View style={styles.cameraWrap}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
            onBarcodeScanned={scanned ? undefined : (res) => void lookupBarcode(res.data)}
          />
          {/* Corner-bracket emerald reticle matching Screen 07 */}
          <View style={styles.reticle}>
            <View style={[styles.corner, styles.tl]} />
            <View style={[styles.corner, styles.tr]} />
            <View style={[styles.corner, styles.bl]} />
            <View style={[styles.corner, styles.br]} />
            <View style={styles.scanLine} />
          </View>
          <Text style={styles.scanHint}>Align barcode inside the corners</Text>
        </View>
      )}

      {foundFood ? (
        <Card theme={emeraldTheme} style={{ marginTop: 14, borderRadius: 28, padding: 18 }}>
          <View style={styles.grabber} />
          <Badge label="Matched via Open Food Facts" tone="primary" theme={emeraldTheme} />
          <Text style={{ fontSize: 20, fontWeight: '800', color: emeraldTheme.ink, marginTop: 10 }}>
            {foundFood.name}
          </Text>
          <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, marginTop: 2 }}>
            {foundFood.servingSize}
          </Text>

          {/* Macro Summary Pill Row */}
          <View style={styles.macroPillRow}>
            <View style={[styles.macroPill, { backgroundColor: '#F2F6F9' }]}>
              <Text style={[styles.macroPillText, tabularNums, { color: '#101828' }]}>
                {Math.round(foundFood.calories * mult)} kcal
              </Text>
            </View>
            <View style={[styles.macroPill, { backgroundColor: '#E8F6E9' }]}>
              <Text style={[styles.macroPillText, tabularNums, { color: '#2E7D32' }]}>
                P {(foundFood.protein * mult).toFixed(1)}g
              </Text>
            </View>
            <View style={[styles.macroPill, { backgroundColor: '#EBF2FF' }]}>
              <Text style={[styles.macroPillText, tabularNums, { color: '#2563EB' }]}>
                C {(foundFood.carbs * mult).toFixed(1)}g
              </Text>
            </View>
            <View style={[styles.macroPill, { backgroundColor: '#FEF3C7' }]}>
              <Text style={[styles.macroPillText, tabularNums, { color: '#B45309' }]}>
                F {(foundFood.fat * mult).toFixed(1)}g
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            {['0.5', '1', '1.5', '2'].map((v) => (
              <Chip
                key={v}
                label={`${v}×`}
                selected={multiplier === v}
                onPress={() => setMultiplier(v)}
                theme={emeraldTheme}
              />
            ))}
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            {MEAL_SLOTS.map((slot) => (
              <TouchableOpacity
                key={slot}
                onPress={() => setMealType(slot)}
                style={[
                  styles.slotChip,
                  mealType === slot && { backgroundColor: emeraldTheme.primarySoft, borderColor: emeraldTheme.primary },
                ]}
              >
                <Text
                  style={[
                    styles.slotChipText,
                    mealType === slot && { color: emeraldTheme.primaryDark },
                  ]}
                >
                  {slot[0].toUpperCase() + slot.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <Button
              label="Scan Again"
              variant="outline"
              onPress={() => {
                setFoundFood(null);
                setScanned(false);
              }}
              style={{ flex: 1 }}
            />
            <Button
              label={`Log to ${mealType[0].toUpperCase() + mealType.slice(1)}`}
              onPress={handleLog}
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      ) : (
        <Card theme={emeraldTheme} style={{ marginTop: 14 }}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
            <Input
              label="Or enter barcode manually"
              placeholder="8901491101837"
              keyboardType="number-pad"
              value={manualCode}
              onChangeText={setManualCode}
              containerStyle={{ flex: 1, marginBottom: 0 }}
              theme={emeraldTheme}
            />
            <Button
              label="Lookup"
              size="md"
              fullWidth={false}
              loading={lookingUp}
              onPress={() => lookupBarcode(manualCode)}
            />
          </View>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#101828',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 7,
    marginBottom: 12,
  },
  topCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  cameraWrap: {
    height: 290,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: '#0B1915',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticle: {
    width: 224,
    height: 138,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: '#4EA854',
  },
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 12 },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 12 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 12 },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 12 },
  scanLine: { width: '90%', height: 2, backgroundColor: '#4EA854', opacity: 0.9 },
  scanHint: {
    position: 'absolute',
    bottom: 14,
    backgroundColor: 'rgba(11,25,21,0.75)',
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  grabber: { alignSelf: 'center', width: 42, height: 4, borderRadius: 2, backgroundColor: '#CBD5E1', marginBottom: 12 },
  macroPillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  macroPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  macroPillText: { fontSize: 12, fontWeight: '800' },
  slotChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  slotChipText: { fontSize: 12, fontWeight: '700', color: '#344054' },
});
