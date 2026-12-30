'use client';

import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { FoodPreference } from '@fitpro/constants';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface ManagedClientDialogProps {
  onCreated?: () => void;
}

export function ManagedClientDialog({ onCreated }: ManagedClientDialogProps) {
  const api = useApiClient();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [goal, setGoal] = useState('Fat Loss');
  const [age, setAge] = useState('');
  const [heightCm, setHeightCm] = useState('170');
  const [weightKg, setWeightKg] = useState('');
  const [foodPreference, setFoodPreference] = useState<FoodPreference>(FoodPreference.VEG);
  const [tagsText, setTagsText] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.createManagedClient({
        name: name.trim(),
        phone: phone.trim(),
        goal: goal.trim(),
        ...(age ? { age: Number(age) } : {}),
        heightCm: Number(heightCm) || 170,
        ...(weightKg ? { currentWeightKg: Number(weightKg) } : {}),
        foodPreference,
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
      toast.success(`Managed profile created for ${name.trim()}`);
      setName('');
      setPhone('');
      setTagsText('');
      setOpen(false);
      onCreated?.();
    } catch (err: any) {
      toast.error(err.message || 'Could not create managed client');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UserPlus className="h-4 w-4" />
          Add Managed Client
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Managed Client (No Login)</DialogTitle>
          <DialogDescription>
            Create a profile you manage directly without requiring the client to sign in.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mc-name">Full Name</Label>
              <Input
                id="mc-name"
                placeholder="Suresh Verma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mc-phone">Phone</Label>
              <Input
                id="mc-phone"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="mc-age">Age</Label>
              <Input
                id="mc-age"
                type="number"
                placeholder="32"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mc-height">Height (cm)</Label>
              <Input
                id="mc-height"
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mc-weight">Weight (kg)</Label>
              <Input
                id="mc-weight"
                type="number"
                step="0.1"
                placeholder="78.0"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mc-goal">Goal</Label>
              <Input
                id="mc-goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                required
              />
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
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mc-tags">Tags / Groups (comma separated)</Label>
            <Input
              id="mc-tags"
              placeholder="weight loss, batch A"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Managed Client'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
