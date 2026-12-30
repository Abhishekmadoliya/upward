import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Clock, Plus } from 'lucide-react-native';
import type { Recipe } from '@fitpro/shared-types';
import { Screen, Card, Badge, Button, SheetModal, Skeleton } from '../../src/components/ui';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { FadeInUp, PulseView } from '../../src/components/ui/Motion';
import { SubtleHeaderPattern } from '../../src/components/visuals/VectorArt';
import { emeraldTheme, tabularNums } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { getRecipeFallbackSource, resolveImageSource } from '../../src/lib/localMedia';
import { normalizeId, toISODate } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

export default function RecipesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string }>();
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);

  const date = params.date || toISODate();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<Recipe | null>(null);
  const [logging, setLogging] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await api.getRecipes();
        setRecipes(res.data || []);
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [api, showToast]);

  const calcTotals = (r: Recipe) => {
    const s = Math.max(1, r.servings || 1);
    const total = (r.ingredients || []).reduce(
      (acc, i) => ({
        cal: acc.cal + (i.calories || 0),
        p: acc.p + (i.protein || 0),
        c: acc.c + (i.carbs || 0),
        f: acc.f + (i.fat || 0),
      }),
      { cal: 0, p: 0, c: 0, f: 0 }
    );
    return {
      cal: Math.round(total.cal / s),
      p: Math.round((total.p / s) * 10) / 10,
      c: Math.round((total.c / s) * 10) / 10,
      f: Math.round((total.f / s) * 10) / 10,
    };
  };

  const logRecipe = async (mealType: 'breakfast' | 'lunch' | 'snacks' | 'dinner') => {
    if (!active) return;
    const t = calcTotals(active);
    setLogging(true);
    try {
      await api.logFoodItem({
        date,
        mealType,
        name: active.name,
        servingSize: '1 serving',
        portionMultiplier: 1,
        calories: t.cal,
        protein: t.p,
        carbs: t.c,
        fat: t.f,
      });
      showToast(`Logged ${active.name} to ${mealType}`);
      setActive(null);
      router.back();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLogging(false);
    }
  };

  return (
    <Screen theme={emeraldTheme}>
      <View style={styles.decor} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.09} />
      </View>
      <StackHeader title="Healthy Recipes" subtitle="High-protein Indian meals" />

      {loading ? (
        <PulseView style={{ gap: 12 }}>
          <Skeleton height={240} radius={24} />
          <Skeleton height={240} radius={24} />
        </PulseView>
      ) : (
        <View style={{ gap: 14 }}>
          {recipes.map((r, idx) => {
            const t = calcTotals(r);
            const imgSrc = resolveImageSource(r.imageUrl) || getRecipeFallbackSource(r.name);
            return (
              <FadeInUp key={normalizeId(r) || idx} delay={idx * 55}>
                <Card
                  theme={emeraldTheme}
                  padded={false}
                  style={{ overflow: 'hidden' }}
                  onPress={() => setActive(r)}
                >
                  <Image source={imgSrc} style={styles.cover} resizeMode="cover" />
                  <View style={{ padding: 14 }}>
                    <View style={{ flexDirection: 'row', gap: 6, marginBottom: 7 }}>
                      <Badge label={r.preference} tone="primary" theme={emeraldTheme} />
                      {r.prepMinutes ? (
                        <Badge
                          label={`${r.prepMinutes} min`}
                          tone="neutral"
                          icon={<Clock size={11} color={emeraldTheme.inkSecondary} />}
                          theme={emeraldTheme}
                        />
                      ) : null}
                    </View>
                    <Text style={{ fontSize: 17.5, fontWeight: '800', color: emeraldTheme.ink }}>
                      {r.name}
                    </Text>
                    <Text style={[{ fontSize: 12.5, color: emeraldTheme.inkMuted, marginTop: 4, fontWeight: '600' }, tabularNums]}>
                      {t.cal} kcal / serving · P {t.p}g · C {t.c}g · F {t.f}g
                    </Text>
                    <Button
                      label="Log 1 Serving"
                      size="sm"
                      icon={<Plus size={14} color="#FFFFFF" />}
                      onPress={() => setActive(r)}
                      style={{ marginTop: 12 }}
                    />
                  </View>
                </Card>
              </FadeInUp>
            );
          })}
        </View>
      )}

      <SheetModal visible={Boolean(active)} onClose={() => setActive(null)} title={active?.name || 'Recipe'} theme={emeraldTheme}>
        {active ? (
          <View>
            {active.description ? (
              <Text style={{ fontSize: 13, color: emeraldTheme.inkSecondary, marginBottom: 14, lineHeight: 19 }}>
                {active.description}
              </Text>
            ) : null}
            <Text style={styles.secLabel}>Ingredients</Text>
            {active.ingredients.map((i, idx) => (
              <Text key={idx} style={styles.line}>
                • {i.name} {i.quantityText ? `(${i.quantityText})` : ''} — {Math.round(i.calories)} kcal
              </Text>
            ))}
            {active.instructions?.length ? (
              <>
                <Text style={[styles.secLabel, { marginTop: 14 }]}>Steps</Text>
                {active.instructions.map((step, idx) => (
                  <Text key={idx} style={styles.line}>
                    {idx + 1}. {step}
                  </Text>
                ))}
              </>
            ) : null}
            <Text style={[styles.secLabel, { marginTop: 18 }]}>Log 1 serving to:</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              {(['breakfast', 'lunch', 'snacks', 'dinner'] as const).map((m) => (
                <Button
                  key={m}
                  label={m[0].toUpperCase() + m.slice(1)}
                  size="sm"
                  fullWidth={false}
                  loading={logging}
                  icon={<Plus size={14} color="#FFFFFF" />}
                  onPress={() => logRecipe(m)}
                />
              ))}
            </View>
          </View>
        ) : null}
      </SheetModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  decor: { position: 'absolute', top: 0, left: 0, right: 0, height: 170 },
  cover: { width: '100%', height: 168, backgroundColor: '#EFF4F2' },
  secLabel: { fontSize: 14, fontWeight: '800', color: '#101828', marginBottom: 6 },
  line: { fontSize: 13, color: '#344054', lineHeight: 20, marginBottom: 3 },
});
