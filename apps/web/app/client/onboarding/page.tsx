'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, ArrowRight, ShieldCheck } from 'lucide-react';
import { FoodPreference } from '@fitpro/constants';
import { useApiClient } from '@/hooks/useApiClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function ClientHealthOnboardingPage() {
  const router = useRouter();
  const api = useApiClient();

  const [age, setAge] = useState('');
  const [heightCm, setHeightCm] = useState('175');
  const [currentWeightKg, setCurrentWeightKg] = useState('80');
  const [targetWeightKg, setTargetWeightKg] = useState('');
  const [goal, setGoal] = useState('Fat Loss');
  const [foodPreference, setFoodPreference] = useState<FoodPreference>(FoodPreference.VEG);
  const [lifestyle, setLifestyle] = useState('Sedentary / Desk Job');
  const [conditionsText, setConditionsText] = useState('');
  const [allergiesText, setAllergiesText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getMyHealthProfile()
      .then((res) => {
        const p = res.data;
        if (!p) return;
        if (p.age) setAge(String(p.age));
        if (p.heightCm) setHeightCm(String(p.heightCm));
        if (p.currentWeightKg) setCurrentWeightKg(String(p.currentWeightKg));
        if (p.targetWeightKg) setTargetWeightKg(String(p.targetWeightKg));
        if (p.goal) setGoal(p.goal);
        if (p.foodPreference) setFoodPreference(p.foodPreference);
        if (p.lifestyle) setLifestyle(p.lifestyle);
        if (p.conditions?.length) setConditionsText(p.conditions.join(', '));
        if (p.allergies?.length) setAllergiesText(p.allergies.join(', '));
      })
      .catch(() => {});
  }, [api]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      await api.submitClientIntake({
        ...(age ? { age: Number(age) } : {}),
        goal,
        heightCm: Number(heightCm),
        currentWeightKg: Number(currentWeightKg),
        ...(targetWeightKg ? { targetWeightKg: Number(targetWeightKg) } : {}),
        foodPreference,
        lifestyle,
        conditions: conditionsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        allergies: allergiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      router.push('/client');
    } catch (err: any) {
      setError(err.message || 'Could not save health profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl py-4">
      <Card>
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2 text-primary">
            <Activity className="h-5 w-5" />
            <span className="text-sm font-semibold">Health Intake</span>
          </div>
          <CardTitle className="text-2xl">Tell your coach about you</CardTitle>
          <CardDescription>
            Takes under 2 minutes. Your coach uses this to personalize your workouts and Indian meal plan.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 md:gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  type="number"
                  min="10"
                  max="110"
                  placeholder="28"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="height">Height (cm)</Label>
                <Input
                  id="height"
                  type="number"
                  min="100"
                  max="230"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="weight">Current Weight (kg)</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  value={currentWeightKg}
                  onChange={(e) => setCurrentWeightKg(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="target-weight">Target Weight (kg)</Label>
                <Input
                  id="target-weight"
                  type="number"
                  step="0.1"
                  placeholder="74.0"
                  value={targetWeightKg}
                  onChange={(e) => setTargetWeightKg(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Primary Goal</Label>
                <Select value={goal} onValueChange={setGoal}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Fat Loss">Fat Loss</SelectItem>
                    <SelectItem value="Muscle Gain">Muscle Gain</SelectItem>
                    <SelectItem value="Strength & Mobility">Strength &amp; Mobility</SelectItem>
                    <SelectItem value="General Fitness">General Fitness</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Food Preference</Label>
                <Select
                  value={foodPreference}
                  onValueChange={(v) => setFoodPreference(v as FoodPreference)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={FoodPreference.VEG}>Vegetarian</SelectItem>
                    <SelectItem value={FoodPreference.NON_VEG}>Non-Vegetarian</SelectItem>
                    <SelectItem value={FoodPreference.EGGETARIAN}>Eggetarian</SelectItem>
                    <SelectItem value={FoodPreference.VEGAN}>Vegan</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Lifestyle</Label>
                <Select value={lifestyle} onValueChange={setLifestyle}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Sedentary / Desk Job">Sedentary / Desk Job</SelectItem>
                    <SelectItem value="Moderately Active">Moderately Active</SelectItem>
                    <SelectItem value="Very Active">Very Active</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="conditions">Medical Conditions or Injuries</Label>
                <Textarea
                  id="conditions"
                  placeholder="e.g., Mild knee pain, PCOS (comma separated)"
                  value={conditionsText}
                  onChange={(e) => setConditionsText(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="allergies">Food Allergies</Label>
                <Textarea
                  id="allergies"
                  placeholder="e.g., Lactose intolerant, peanuts (comma separated)"
                  value={allergiesText}
                  onChange={(e) => setAllergiesText(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2 text-xs text-muted-foreground sm:items-center">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary sm:mt-0" />
                <span>Private to you and your assigned coach</span>
              </div>
              <Button type="submit" disabled={saving} className="w-full sm:w-auto">
                {saving ? 'Saving...' : 'Save & Go to Today'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
