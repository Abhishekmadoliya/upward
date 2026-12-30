import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  selectRoleSchema,
  createInviteSchema,
  bulkInviteSchema,
  createManagedClientSchema,
} from '@fitpro/validation';
import { FoodPreference, MuscleGroup, UserRole, WorkoutCategory } from '@fitpro/constants';
import {
  adminCreateFoodSchema,
  adminCreateExerciseSchema,
  adminMediaSignatureSchema,
  adminCreateWorkoutPlanSchema,
} from '../modules/admin/admin.validation.js';

describe('Role-lock security', () => {
  it('accepts trainer and client during self-onboarding', () => {
    assert.equal(selectRoleSchema.safeParse({ role: UserRole.TRAINER }).success, true);
    assert.equal(selectRoleSchema.safeParse({ role: UserRole.CLIENT }).success, true);
  });

  it('rejects self-assigning admin role', () => {
    const res = selectRoleSchema.safeParse({ role: UserRole.ADMIN });
    assert.equal(res.success, false);
  });

  it('rejects unknown role strings', () => {
    const res = selectRoleSchema.safeParse({ role: 'superadmin' });
    assert.equal(res.success, false);
  });
});

describe('Admin validation schemas', () => {
  it('accepts valid food with relative or https media URLs', () => {
    const res = adminCreateFoodSchema.safeParse({
      name: 'Paneer Bhurji',
      servingSize: '1 bowl (150g)',
      servingWeightGrams: 150,
      calories: 320,
      protein: 22,
      carbs: 8,
      fat: 22,
      preference: FoodPreference.VEG,
      imageUrl: '/images/food-paneer-dairy.jpg',
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    });
    assert.equal(res.success, true);
  });

  it('rejects javascript: or invalid food media URLs', () => {
    const badImg = adminCreateFoodSchema.safeParse({
      name: 'Paneer Bhurji',
      servingSize: '1 bowl',
      servingWeightGrams: 150,
      calories: 320,
      protein: 22,
      carbs: 8,
      fat: 22,
      imageUrl: 'javascript:alert(1)',
    });
    assert.equal(badImg.success, false);

    const badVid = adminCreateFoodSchema.safeParse({
      name: 'Paneer Bhurji',
      servingSize: '1 bowl',
      servingWeightGrams: 150,
      calories: 320,
      protein: 22,
      carbs: 8,
      fat: 22,
      videoUrl: 'ftp://example.com/clip.mp4',
    });
    assert.equal(badVid.success, false);
  });

  it('validates exercise creation and rejects negative/invalid muscle groups', () => {
    const valid = adminCreateExerciseSchema.safeParse({
      name: 'Barbell Back Squat',
      muscleGroup: MuscleGroup.LEGS,
      equipment: 'Barbell',
      imageUrl: '/images/exercise-strength-demo.jpg',
      videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
    });
    assert.equal(valid.success, true);

    const invalid = adminCreateExerciseSchema.safeParse({
      name: 'Unknown Lift',
      muscleGroup: 'neck_lasers',
      equipment: 'None',
    });
    assert.equal(invalid.success, false);
  });

  it('validates admin Cloudinary signature category and resourceType', () => {
    assert.equal(
      adminMediaSignatureSchema.safeParse({ resourceType: 'image', category: 'food' }).success,
      true
    );
    assert.equal(
      adminMediaSignatureSchema.safeParse({ resourceType: 'video', category: 'exercise' }).success,
      true
    );
    assert.equal(
      adminMediaSignatureSchema.safeParse({ resourceType: 'raw', category: 'food' }).success,
      false
    );
    assert.equal(
      adminMediaSignatureSchema.safeParse({ resourceType: 'image', category: 'secrets' }).success,
      false
    );
  });

  it('defaults workout plan ownerType and category safely', () => {
    const res = adminCreateWorkoutPlanSchema.safeParse({
      name: 'Full Body Starter',
    });
    assert.equal(res.success, true);
    if (res.success) {
      assert.equal(res.data.category, WorkoutCategory.STRENGTH);
      assert.equal(res.data.isTemplate, true);
    }
  });
});

describe('Invite and managed client validation', () => {
  it('validates single and bulk invites', () => {
    assert.equal(createInviteSchema.safeParse({ email: 'client@example.com' }).success, true);
    assert.equal(createInviteSchema.safeParse({ email: 'not-an-email' }).success, false);

    assert.equal(
      bulkInviteSchema.safeParse({
        items: [{ name: 'Asha', phone: '+919876543210' }, { email: 'rahul@example.com' }],
      }).success,
      true
    );
    assert.equal(bulkInviteSchema.safeParse({ items: [{ name: 'No contact' }] }).success, false);
  });

  it('validates managed client payloads', () => {
    assert.equal(
      createManagedClientSchema.safeParse({
        name: 'Vikram Patel',
        phone: '+919999988888',
        goal: 'Fat loss',
      }).success,
      true
    );
    assert.equal(
      createManagedClientSchema.safeParse({
        name: 'V',
        phone: '123',
        goal: 'x',
      }).success,
      false
    );
  });
});
