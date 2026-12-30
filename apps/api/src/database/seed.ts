import { connectDB, disconnectDB } from '../config/db.js';
import { ExerciseModel, WorkoutPlanModel } from '../modules/workouts/workout.models.js';
import { GuidedClassModel } from '../modules/workouts/class.model.js';
import { FoodModel, DietPlanModel, RecipeModel } from '../modules/diets/diet.models.js';
import { FoodPreference, MuscleGroup, PlanOwnerType, WorkoutCategory } from '@fitpro/constants';

const SYSTEM_EXERCISES = [
  // Chest
  { name: 'Barbell Bench Press', muscleGroup: MuscleGroup.CHEST, equipment: 'Barbell', instructions: 'Keep shoulder blades retracted, lower bar to mid-chest with control, press up.' },
  { name: 'Incline Dumbbell Press', muscleGroup: MuscleGroup.CHEST, equipment: 'Dumbbell', instructions: 'Set bench to 30-45 degrees, press dumbbells up without locking elbows hard.' },
  { name: 'Push-Up', muscleGroup: MuscleGroup.CHEST, equipment: 'Bodyweight', instructions: 'Maintain a rigid plank line from head to heels, lower chest near floor.' },
  { name: 'Cable Chest Fly', muscleGroup: MuscleGroup.CHEST, equipment: 'Cable', instructions: 'Slight bend in elbows, bring hands together in front of lower chest.' },

  // Back
  { name: 'Lat Pulldown', muscleGroup: MuscleGroup.BACK, equipment: 'Cable', instructions: 'Pull bar toward upper chest by driving elbows down; avoid swinging torso.' },
  { name: 'Barbell Bent-Over Row', muscleGroup: MuscleGroup.BACK, equipment: 'Barbell', instructions: 'Hinge at hips with flat back, row bar toward lower ribs.' },
  { name: 'One-Arm Dumbbell Row', muscleGroup: MuscleGroup.BACK, equipment: 'Dumbbell', instructions: 'Brace on bench, pull dumbbell toward hip while keeping torso square.' },
  { name: 'Seated Cable Row', muscleGroup: MuscleGroup.BACK, equipment: 'Cable', instructions: 'Sit tall, pull handle to abdomen and squeeze shoulder blades together.' },

  // Legs
  { name: 'Barbell Back Squat', muscleGroup: MuscleGroup.LEGS, equipment: 'Barbell', instructions: 'Brace core, sit hips back and down until thighs are at least parallel, drive through mid-foot.' },
  { name: 'Goblet Squat', muscleGroup: MuscleGroup.LEGS, equipment: 'Dumbbell', instructions: 'Hold dumbbell at chest, keep torso upright, knees tracking over toes.' },
  { name: 'Romanian Deadlift', muscleGroup: MuscleGroup.LEGS, equipment: 'Barbell', instructions: 'Soft knee bend, push hips straight back until hamstring stretch, drive hips forward.' },
  { name: 'Walking Lunges', muscleGroup: MuscleGroup.LEGS, equipment: 'Dumbbell', instructions: 'Take controlled steps, lower back knee gently toward floor, push through front heel.' },
  { name: 'Leg Press', muscleGroup: MuscleGroup.LEGS, equipment: 'Machine', instructions: 'Keep lower back flat against pad, lower sled with control, press without locking knees.' },

  // Shoulders
  { name: 'Seated Dumbbell Shoulder Press', muscleGroup: MuscleGroup.SHOULDERS, equipment: 'Dumbbell', instructions: 'Press dumbbells overhead while keeping ribs stacked over pelvis.' },
  { name: 'Dumbbell Lateral Raise', muscleGroup: MuscleGroup.SHOULDERS, equipment: 'Dumbbell', instructions: 'Raise arms out to sides to shoulder height with a slight forward lean.' },
  { name: 'Face Pull', muscleGroup: MuscleGroup.SHOULDERS, equipment: 'Cable', instructions: 'Pull rope toward forehead while externally rotating shoulders.' },

  // Biceps
  { name: 'Dumbbell Bicep Curl', muscleGroup: MuscleGroup.BICEPS, equipment: 'Dumbbell', instructions: 'Keep elbows pinned at sides, curl with control, lower slowly.' },
  { name: 'Hammer Curl', muscleGroup: MuscleGroup.BICEPS, equipment: 'Dumbbell', instructions: 'Neutral palms-in grip, curl without swinging shoulders.' },

  // Triceps
  { name: 'Cable Tricep Pushdown', muscleGroup: MuscleGroup.TRICEPS, equipment: 'Cable', instructions: 'Keep elbows tucked at sides, extend forearms fully at the bottom.' },
  { name: 'Overhead Dumbbell Extension', muscleGroup: MuscleGroup.TRICEPS, equipment: 'Dumbbell', instructions: 'Keep elbows pointed forward, lower weight behind head and extend.' },

  // Core
  { name: 'Forearm Plank', muscleGroup: MuscleGroup.CORE, equipment: 'Bodyweight', instructions: 'Squeeze glutes and brace abs, keep hips level with shoulders.' },
  { name: 'Hanging Knee Raise', muscleGroup: MuscleGroup.CORE, equipment: 'Bodyweight', instructions: 'Curl pelvis up toward ribs without swinging.' },
  { name: 'Dead Bug', muscleGroup: MuscleGroup.CORE, equipment: 'Bodyweight', instructions: 'Press lower back into floor while extending opposite arm and leg.' },

  // Cardio & Full Body
  { name: 'Brisk Incline Treadmill Walk', muscleGroup: MuscleGroup.CARDIO, equipment: 'Treadmill', instructions: 'Walk at 6-10% incline at a steady conversational pace.' },
  { name: 'Kettlebell Swing', muscleGroup: MuscleGroup.FULL_BODY, equipment: 'Kettlebell', instructions: 'Explosive hip hinge, snap hips forward to float bell to chest height.' },
  { name: 'Burpee', muscleGroup: MuscleGroup.FULL_BODY, equipment: 'Bodyweight', instructions: 'Squat down, kick back to plank, step/jump forward and stand or jump.' },
  { name: 'Jumping Jacks', muscleGroup: MuscleGroup.CARDIO, equipment: 'Bodyweight', instructions: 'Keep soft knees and rhythmic breathing; land softly on balls of feet.' },
  { name: 'Mountain Climbers', muscleGroup: MuscleGroup.CARDIO, equipment: 'Bodyweight', instructions: 'Hold high plank, drive knees rapidly toward chest while keeping hips low.' },
  { name: 'Sun Salutation (Surya Namaskar)', muscleGroup: MuscleGroup.FULL_BODY, equipment: 'Yoga Mat', instructions: 'Flow through the 12-posture sequence slowly, matching breath to movement.' },
  { name: 'Downward-Facing Dog', muscleGroup: MuscleGroup.BACK, equipment: 'Yoga Mat', instructions: 'Press palms firmly, lift hips high, lengthen spine and relax heels toward floor.' },
  { name: 'Cat-Cow Stretch', muscleGroup: MuscleGroup.CORE, equipment: 'Yoga Mat', instructions: 'Inhale to drop belly and lift chest; exhale to round spine gently.' },
  { name: 'Child’s Pose', muscleGroup: MuscleGroup.BACK, equipment: 'Yoga Mat', instructions: 'Sit hips back onto heels, reach arms forward, breathe deeply into back ribs.' },
];

const IFCT_FOODS = [
  // Breakfast & Grains
  { name: 'Whole Wheat Roti (Phulka)', servingSize: '1 medium roti', servingWeightGrams: 35, calories: 104, protein: 3.5, carbs: 20.5, fat: 0.9, preference: FoodPreference.VEG, imageUrl: '/images/food-dal-curry.jpg', tags: ['breakfast', 'lunch', 'dinner', 'roti', 'chapati'] },
  { name: 'Cooked White Rice', servingSize: '1 medium katori', servingWeightGrams: 150, calories: 195, protein: 4.0, carbs: 42.5, fat: 0.4, preference: FoodPreference.VEG, imageUrl: '/images/meal-lunch.jpg', tags: ['lunch', 'dinner', 'rice'] },
  { name: 'Cooked Brown Rice', servingSize: '1 medium katori', servingWeightGrams: 150, calories: 168, protein: 3.9, carbs: 34.8, fat: 1.4, preference: FoodPreference.VEG, imageUrl: '/images/meal-lunch.jpg', tags: ['lunch', 'dinner', 'rice'] },
  { name: 'Rolled Oats (Dry)', servingSize: '1/2 cup (40g)', servingWeightGrams: 40, calories: 152, protein: 5.4, carbs: 26.8, fat: 2.7, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-breakfast.jpg', tags: ['breakfast', 'oats'] },
  { name: 'Poha (Cooked Flattened Rice)', servingSize: '1 medium bowl', servingWeightGrams: 180, calories: 230, protein: 4.2, carbs: 41.0, fat: 5.5, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-breakfast.jpg', tags: ['breakfast', 'poha'] },
  { name: 'Moong Dal Chilla', servingSize: '1 medium chilla', servingWeightGrams: 75, calories: 135, protein: 7.2, carbs: 18.5, fat: 3.2, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-breakfast.jpg', tags: ['breakfast', 'high-protein', 'chilla'] },
  { name: 'Besan Chilla', servingSize: '1 medium chilla', servingWeightGrams: 75, calories: 150, protein: 6.5, carbs: 19.0, fat: 4.8, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-breakfast.jpg', tags: ['breakfast', 'chilla'] },
  { name: 'Idli (Steamed)', servingSize: '2 medium idlis', servingWeightGrams: 120, calories: 146, protein: 4.4, carbs: 30.2, fat: 0.6, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-breakfast.jpg', tags: ['breakfast', 'south-indian'] },
  { name: 'Plain Dosa', servingSize: '1 medium dosa', servingWeightGrams: 90, calories: 168, protein: 3.9, carbs: 29.0, fat: 3.7, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-breakfast.jpg', tags: ['breakfast', 'south-indian'] },

  // Dals & Legumes
  { name: 'Toor Dal (Cooked)', servingSize: '1 katori', servingWeightGrams: 150, calories: 152, protein: 8.2, carbs: 23.0, fat: 2.8, preference: FoodPreference.VEGAN, imageUrl: '/images/food-dal-curry.jpg', tags: ['lunch', 'dinner', 'dal'] },
  { name: 'Moong Dal (Cooked)', servingSize: '1 katori', servingWeightGrams: 150, calories: 140, protein: 8.8, carbs: 21.5, fat: 2.0, preference: FoodPreference.VEGAN, imageUrl: '/images/food-dal-curry.jpg', tags: ['lunch', 'dinner', 'dal'] },
  { name: 'Rajma Curry (Cooked)', servingSize: '1 katori', servingWeightGrams: 160, calories: 210, protein: 10.2, carbs: 31.0, fat: 4.5, preference: FoodPreference.VEGAN, imageUrl: '/images/food-dal-curry.jpg', tags: ['lunch', 'rajma'] },
  { name: 'Chole / Chickpeas (Cooked)', servingSize: '1 katori', servingWeightGrams: 160, calories: 230, protein: 11.0, carbs: 35.0, fat: 5.0, preference: FoodPreference.VEGAN, imageUrl: '/images/food-dal-curry.jpg', tags: ['lunch', 'chole'] },
  { name: 'Soya Chunks (Dry)', servingSize: '50g dry', servingWeightGrams: 50, calories: 172, protein: 26.0, carbs: 16.5, fat: 0.3, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-lunch.jpg', tags: ['high-protein', 'soya'] },

  // Dairy & Veg Proteins
  { name: 'Paneer (Fresh Cottage Cheese)', servingSize: '100g', servingWeightGrams: 100, calories: 265, protein: 18.3, carbs: 3.4, fat: 20.8, preference: FoodPreference.VEG, imageUrl: '/images/food-paneer-dairy.jpg', tags: ['high-protein', 'paneer'] },
  { name: 'Low-Fat Paneer', servingSize: '100g', servingWeightGrams: 100, calories: 175, protein: 21.0, carbs: 3.5, fat: 8.5, preference: FoodPreference.VEG, imageUrl: '/images/food-paneer-dairy.jpg', tags: ['high-protein', 'paneer', 'fat-loss'] },
  { name: 'Tofu (Firm)', servingSize: '100g', servingWeightGrams: 100, calories: 120, protein: 14.0, carbs: 2.5, fat: 6.0, preference: FoodPreference.VEGAN, imageUrl: '/images/food-paneer-dairy.jpg', tags: ['high-protein', 'tofu'] },
  { name: 'Curd / Dahi (Homemade)', servingSize: '1 katori (150g)', servingWeightGrams: 150, calories: 98, protein: 5.2, carbs: 7.0, fat: 5.4, preference: FoodPreference.VEG, imageUrl: '/images/food-paneer-dairy.jpg', tags: ['lunch', 'curd', 'dahi'] },
  { name: 'Skim / Toned Milk', servingSize: '1 glass (250ml)', servingWeightGrams: 250, calories: 115, protein: 8.2, carbs: 12.0, fat: 3.8, preference: FoodPreference.VEG, imageUrl: '/images/food-paneer-dairy.jpg', tags: ['breakfast', 'milk'] },
  { name: 'Whey Protein Isolate', servingSize: '1 scoop (30g)', servingWeightGrams: 30, calories: 115, protein: 25.0, carbs: 1.5, fat: 0.8, preference: FoodPreference.VEG, imageUrl: '/images/meal-snack.jpg', tags: ['supplement', 'high-protein', 'snacks'] },

  // Eggs & Non-Veg Proteins
  { name: 'Whole Egg (Boiled)', servingSize: '1 large egg', servingWeightGrams: 50, calories: 72, protein: 6.3, carbs: 0.4, fat: 5.0, preference: FoodPreference.EGGETARIAN, imageUrl: '/images/food-egg-protein.jpg', tags: ['breakfast', 'high-protein', 'egg'] },
  { name: 'Egg Whites (Boiled)', servingSize: '3 egg whites', servingWeightGrams: 100, calories: 52, protein: 11.0, carbs: 0.7, fat: 0.2, preference: FoodPreference.EGGETARIAN, imageUrl: '/images/food-egg-protein.jpg', tags: ['high-protein', 'fat-loss', 'egg'] },
  { name: 'Chicken Breast (Skinless, Cooked)', servingSize: '100g', servingWeightGrams: 100, calories: 165, protein: 31.0, carbs: 0.0, fat: 3.6, preference: FoodPreference.NON_VEG, imageUrl: '/images/food-egg-protein.jpg', tags: ['high-protein', 'lunch', 'dinner', 'chicken'] },
  { name: 'Tandoori Chicken (Skinless)', servingSize: '150g', servingWeightGrams: 150, calories: 245, protein: 36.0, carbs: 3.5, fat: 9.0, preference: FoodPreference.NON_VEG, imageUrl: '/images/meal-dinner.jpg', tags: ['high-protein', 'dinner', 'chicken'] },
  { name: 'Rohu / Surmai Fish (Grilled/Pan-seared)', servingSize: '150g', servingWeightGrams: 150, calories: 195, protein: 30.0, carbs: 0.0, fat: 7.5, preference: FoodPreference.NON_VEG, imageUrl: '/images/meal-dinner.jpg', tags: ['high-protein', 'fish'] },

  // Fats, Nuts, Fruits & Snacks
  { name: 'Almonds (Soaked/Raw)', servingSize: '10 almonds (12g)', servingWeightGrams: 12, calories: 70, protein: 2.5, carbs: 2.5, fat: 6.0, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-snack.jpg', tags: ['snacks', 'nuts'] },
  { name: 'Natural Peanut Butter', servingSize: '1 tbsp (16g)', servingWeightGrams: 16, calories: 95, protein: 4.0, carbs: 3.0, fat: 8.0, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-snack.jpg', tags: ['snacks', 'healthy-fat'] },
  { name: 'Desi Ghee', servingSize: '1 tsp (5g)', servingWeightGrams: 5, calories: 45, protein: 0.0, carbs: 0.0, fat: 5.0, preference: FoodPreference.VEG, imageUrl: '/images/food-paneer-dairy.jpg', tags: ['cooking-fat', 'ghee'] },
  { name: 'Roasted Chana', servingSize: '1 handful (30g)', servingWeightGrams: 30, calories: 110, protein: 6.2, carbs: 17.5, fat: 1.6, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-snack.jpg', tags: ['snacks', 'chana'] },
  { name: 'Banana', servingSize: '1 medium (110g)', servingWeightGrams: 110, calories: 98, protein: 1.2, carbs: 25.0, fat: 0.3, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-snack.jpg', tags: ['pre-workout', 'fruit'] },
  { name: 'Apple', servingSize: '1 medium (150g)', servingWeightGrams: 150, calories: 78, protein: 0.4, carbs: 20.7, fat: 0.2, preference: FoodPreference.VEGAN, imageUrl: '/images/meal-snack.jpg', tags: ['snacks', 'fruit'] },
];

async function runSeed(): Promise<void> {
  await connectDB();

  const exerciseOps = SYSTEM_EXERCISES.map((ex) => ({
    updateOne: {
      filter: { name: ex.name, createdBy: null },
      update: { $set: { ...ex, createdBy: null } },
      upsert: true,
    },
  }));

  const foodOps = IFCT_FOODS.map((food) => ({
    updateOne: {
      filter: { name: food.name, createdBy: null },
      update: { $set: { ...food, isVerified: true, createdBy: null } },
      upsert: true,
    },
  }));

  const [exResult, foodResult] = await Promise.all([
    ExerciseModel.bulkWrite(exerciseOps),
    FoodModel.bulkWrite(foodOps),
  ]);

  console.log(
    `Seeded Exercises: ${exResult.upsertedCount} inserted, ${exResult.modifiedCount} updated (total ${SYSTEM_EXERCISES.length})`
  );
  console.log(
    `Seeded IFCT Foods: ${foodResult.upsertedCount} inserted, ${foodResult.modifiedCount} updated (total ${IFCT_FOODS.length})`
  );

  // Add baseline micronutrients to seeded IFCT foods
  const microDefaults: Record<string, Record<string, number>> = {
    'Whole Wheat Roti (Phulka)': { fiberG: 3.1, ironMg: 1.4, calciumMg: 16, potassiumMg: 120, sodiumMg: 110 },
    'Cooked White Rice': { fiberG: 0.6, ironMg: 0.3, calciumMg: 12, potassiumMg: 52, sodiumMg: 5 },
    'Cooked Brown Rice': { fiberG: 2.8, ironMg: 0.8, calciumMg: 18, potassiumMg: 115, sodiumMg: 8 },
    'Rolled Oats (Dry)': { fiberG: 4.1, ironMg: 1.8, calciumMg: 21, potassiumMg: 145, sodiumMg: 2 },
    'Poha (Cooked Flattened Rice)': { fiberG: 2.2, ironMg: 3.2, calciumMg: 18, potassiumMg: 140, vitaminCMg: 8, sodiumMg: 240 },
    'Moong Dal Chilla': { fiberG: 3.4, ironMg: 1.9, calciumMg: 28, potassiumMg: 220, sodiumMg: 180 },
    'Besan Chilla': { fiberG: 3.8, ironMg: 2.1, calciumMg: 30, potassiumMg: 230, sodiumMg: 190 },
    'Toor Dal (Cooked)': { fiberG: 3.9, ironMg: 1.6, calciumMg: 35, potassiumMg: 280, sodiumMg: 210 },
    'Moong Dal (Cooked)': { fiberG: 4.2, ironMg: 1.7, calciumMg: 32, potassiumMg: 295, sodiumMg: 195 },
    'Rajma Curry (Cooked)': { fiberG: 6.4, ironMg: 2.8, calciumMg: 52, potassiumMg: 380, sodiumMg: 260 },
    'Chole / Chickpeas (Cooked)': { fiberG: 6.1, ironMg: 2.5, calciumMg: 58, potassiumMg: 340, sodiumMg: 250 },
    'Soya Chunks (Dry)': { fiberG: 6.5, ironMg: 5.2, calciumMg: 120, potassiumMg: 850, sodiumMg: 10 },
    'Paneer (Fresh Cottage Cheese)': { fiberG: 0, ironMg: 0.2, calciumMg: 480, potassiumMg: 95, sodiumMg: 18 },
    'Low-Fat Paneer': { fiberG: 0, ironMg: 0.3, calciumMg: 500, potassiumMg: 110, sodiumMg: 22 },
    'Tofu (Firm)': { fiberG: 1.2, ironMg: 2.7, calciumMg: 350, potassiumMg: 148, sodiumMg: 14 },
    'Curd / Dahi (Homemade)': { fiberG: 0, ironMg: 0.1, calciumMg: 210, potassiumMg: 210, sodiumMg: 60 },
    'Skim / Toned Milk': { fiberG: 0, ironMg: 0.1, calciumMg: 300, potassiumMg: 360, vitaminDMcg: 1.2, sodiumMg: 105 },
    'Whole Egg (Boiled)': { fiberG: 0, ironMg: 0.9, calciumMg: 28, potassiumMg: 69, vitaminDMcg: 1.1, sodiumMg: 62 },
    'Chicken Breast (Skinless, Cooked)': { fiberG: 0, ironMg: 1.0, calciumMg: 15, potassiumMg: 256, sodiumMg: 74 },
    'Almonds (Soaked/Raw)': { fiberG: 1.5, ironMg: 0.5, calciumMg: 32, potassiumMg: 88, sodiumMg: 1 },
    'Banana': { fiberG: 2.9, ironMg: 0.3, calciumMg: 6, potassiumMg: 394, vitaminCMg: 9.6, sodiumMg: 1 },
    'Apple': { fiberG: 3.6, ironMg: 0.2, calciumMg: 9, potassiumMg: 160, vitaminCMg: 6.9, sodiumMg: 2 },
  };
  await FoodModel.bulkWrite(
    Object.entries(microDefaults).map(([name, micronutrients]) => ({
      updateOne: {
        filter: { name, createdBy: null },
        update: { $set: { micronutrients } },
      },
    }))
  );

  // Fetch inserted IDs for starter programs & diet plans
  const allEx = await ExerciseModel.find({ createdBy: null }).lean();
  const exByName = new Map(allEx.map((e) => [e.name, String(e._id)]));
  const pickEx = (name: string, sets: number, reps: number, restSeconds: number, exerciseType: 'reps' | 'time' = 'reps', notes = '') => {
    const id = exByName.get(name);
    if (!id) return null;
    return {
      exerciseId: id,
      exerciseType,
      restSeconds,
      notes,
      sets: Array.from({ length: sets }, (_, i) => ({
        setNumber: i + 1,
        targetReps: reps,
        targetLabel: exerciseType === 'time' ? `${reps}s` : String(reps),
      })),
    };
  };

  const STARTER_PROGRAMS = [
    {
      name: 'Beginner Full-Body Strength (3-Day)',
      description: 'Build foundational strength and lean muscle with 3 balanced full-body sessions per week.',
      goal: 'Strength & Muscle',
      category: WorkoutCategory.STRENGTH,
      level: 'beginner' as const,
      durationWeeks: 8,
      days: [
        {
          dayOfWeek: 1,
          dayName: 'Day 1 — Full Body A',
          isRestDay: false,
          exercises: [
            pickEx('Goblet Squat', 3, 10, 90),
            pickEx('Push-Up', 3, 10, 60),
            pickEx('Lat Pulldown', 3, 12, 75),
            pickEx('Forearm Plank', 3, 45, 45, 'time'),
          ].filter(Boolean),
        },
        { dayOfWeek: 2, dayName: 'Day 2 — Rest & Walk', isRestDay: true, exercises: [] },
        {
          dayOfWeek: 3,
          dayName: 'Day 3 — Full Body B',
          isRestDay: false,
          exercises: [
            pickEx('Romanian Deadlift', 3, 10, 90),
            pickEx('Incline Dumbbell Press', 3, 10, 75),
            pickEx('One-Arm Dumbbell Row', 3, 10, 75),
            pickEx('Dead Bug', 3, 12, 45),
          ].filter(Boolean),
        },
        { dayOfWeek: 4, dayName: 'Day 4 — Rest', isRestDay: true, exercises: [] },
        {
          dayOfWeek: 5,
          dayName: 'Day 5 — Full Body C',
          isRestDay: false,
          exercises: [
            pickEx('Walking Lunges', 3, 10, 75),
            pickEx('Seated Dumbbell Shoulder Press', 3, 10, 75),
            pickEx('Seated Cable Row', 3, 12, 75),
            pickEx('Dumbbell Bicep Curl', 2, 12, 60),
            pickEx('Cable Tricep Pushdown', 2, 12, 60),
          ].filter(Boolean),
        },
      ],
    },
    {
      name: 'HIIT Conditioning Burn (3-Day)',
      description: 'High-energy bodyweight and kettlebell circuits designed to boost cardio capacity and burn calories.',
      goal: 'Fat Loss & Conditioning',
      category: WorkoutCategory.HIIT,
      level: 'intermediate' as const,
      durationWeeks: 6,
      days: [
        {
          dayOfWeek: 1,
          dayName: 'Day 1 — Metabolic Circuit',
          isRestDay: false,
          exercises: [
            pickEx('Jumping Jacks', 4, 45, 20, 'time'),
            pickEx('Burpee', 4, 10, 30),
            pickEx('Mountain Climbers', 4, 40, 20, 'time'),
            pickEx('Kettlebell Swing', 4, 15, 45),
          ].filter(Boolean),
        },
        { dayOfWeek: 2, dayName: 'Day 2 — Active Recovery', isRestDay: true, exercises: [] },
        {
          dayOfWeek: 3,
          dayName: 'Day 3 — Core & Cardio',
          isRestDay: false,
          exercises: [
            pickEx('Mountain Climbers', 4, 45, 20, 'time'),
            pickEx('Push-Up', 3, 15, 30),
            pickEx('Forearm Plank', 3, 60, 30, 'time'),
            pickEx('Brisk Incline Treadmill Walk', 1, 900, 0, 'time'),
          ].filter(Boolean),
        },
      ],
    },
    {
      name: 'Morning Yoga & Mobility Flow',
      description: 'Gentle daily sequence to open hips, spine, and shoulders while reducing stress and stiffness.',
      goal: 'Mobility & Recovery',
      category: WorkoutCategory.YOGA,
      level: 'beginner' as const,
      durationWeeks: 4,
      days: [
        {
          dayOfWeek: 1,
          dayName: 'Daily Flow (15 min)',
          isRestDay: false,
          exercises: [
            pickEx('Cat-Cow Stretch', 2, 60, 15, 'time'),
            pickEx('Sun Salutation (Surya Namaskar)', 3, 120, 30, 'time'),
            pickEx('Downward-Facing Dog', 3, 45, 15, 'time'),
            pickEx('Child’s Pose', 2, 60, 15, 'time'),
          ].filter(Boolean),
        },
      ],
    },
    {
      name: 'Cardio & Steps Fat-Loss Starter',
      description: 'Accessible incline walking and light core routine ideal for beginners building daily consistency.',
      goal: 'Cardio & Weight Loss',
      category: WorkoutCategory.CARDIO,
      level: 'beginner' as const,
      durationWeeks: 6,
      days: [
        {
          dayOfWeek: 1,
          dayName: 'Day 1 — Incline Walk + Core',
          isRestDay: false,
          exercises: [
            pickEx('Brisk Incline Treadmill Walk', 1, 1800, 0, 'time', '30 min steady incline walk'),
            pickEx('Dead Bug', 3, 10, 45),
            pickEx('Forearm Plank', 2, 40, 45, 'time'),
          ].filter(Boolean),
        },
      ],
    },
  ];

  for (const prog of STARTER_PROGRAMS) {
    await WorkoutPlanModel.updateOne(
      { name: prog.name, ownerType: PlanOwnerType.SYSTEM, isTemplate: true },
      { $set: { ...prog, trainerId: null, clientId: null, ownerType: PlanOwnerType.SYSTEM, isTemplate: true, isActive: true } },
      { upsert: true }
    );
  }
  console.log(`Seeded System Workout Programs: ${STARTER_PROGRAMS.length}`);

  // Seed Starter Guided Classes
  const STARTER_CLASSES = [
    {
      title: '20-Min Beginner Full-Body Dumbbell Class',
      category: WorkoutCategory.STRENGTH,
      level: 'beginner',
      durationMinutes: 20,
      instructorName: 'Coach Priya',
      description: 'Guided compound movements covering squats, presses, and rows.',
      equipment: 'Dumbbells',
      caloriesEstimate: 190,
      isLive: false,
      videoUrl: 'https://www.youtube.com/watch?v=U0bhE67HuDY',
    },
    {
      title: '15-Min No-Equipment HIIT Fat Burn',
      category: WorkoutCategory.HIIT,
      level: 'intermediate',
      durationMinutes: 15,
      instructorName: 'Coach Arjun',
      description: 'Fast-paced 40s work / 20s rest intervals to spike heart rate.',
      equipment: 'Bodyweight',
      caloriesEstimate: 210,
      isLive: false,
      videoUrl: 'https://www.youtube.com/watch?v=ml6cT4AZdqI',
    },
    {
      title: 'Morning Surya Namaskar & Mobility Flow',
      category: WorkoutCategory.YOGA,
      level: 'beginner',
      durationMinutes: 18,
      instructorName: 'Ananya Yoga',
      description: 'Energizing morning yoga flow for spine health and flexibility.',
      equipment: 'Yoga Mat',
      caloriesEstimate: 95,
      isLive: false,
      videoUrl: 'https://www.youtube.com/watch?v=v7AYKMP6rOE',
    },
    {
      title: '25-Min Low-Impact Cardio Sweat',
      category: WorkoutCategory.CARDIO,
      level: 'beginner',
      durationMinutes: 25,
      instructorName: 'Coach Rohit',
      description: 'Apartment-friendly standing cardio with zero jumping.',
      equipment: 'Bodyweight',
      caloriesEstimate: 230,
      isLive: false,
      videoUrl: 'https://www.youtube.com/watch?v=8fd9mF5kKJk',
    },
    {
      title: 'Weekend Live Mobility & Stretch Session',
      category: WorkoutCategory.MOBILITY,
      level: 'beginner',
      durationMinutes: 30,
      instructorName: 'FitPro Team',
      description: 'Join our weekly community stretch & Q&A session.',
      equipment: 'Yoga Mat',
      caloriesEstimate: 110,
      isLive: true,
      liveUrl: 'https://meet.google.com',
      scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    },
  ];
  for (const cls of STARTER_CLASSES) {
    await GuidedClassModel.updateOne(
      { title: cls.title },
      { $set: cls },
      { upsert: true }
    );
  }
  console.log(`Seeded Guided Classes: ${STARTER_CLASSES.length}`);

  // Seed Starter System Diet Plans
  const allFoods = await FoodModel.find({ createdBy: null }).lean();
  const foodByName = new Map(allFoods.map((f) => [f.name, f]));
  const pickFood = (name: string, mult = 1) => {
    const f = foodByName.get(name);
    if (!f) return null;
    return {
      foodId: String(f._id),
      portionMultiplier: mult,
      cachedCalories: Math.round(f.calories * mult),
      cachedProtein: Number((f.protein * mult).toFixed(1)),
      cachedCarbs: Number((f.carbs * mult).toFixed(1)),
      cachedFat: Number((f.fat * mult).toFixed(1)),
    };
  };

  const STARTER_DIETS = [
    {
      name: 'Indian Veg Fat Loss (~1500 kcal)',
      targetCalories: 1500,
      targetProteinG: 90,
      waterGoalMl: 3000,
      meals: [
        { mealType: 'breakfast', mealName: 'High-Protein Breakfast', time: '08:30 AM', substitutions: ['Besan Chilla', 'Poha + Whey'], items: [pickFood('Moong Dal Chilla', 2), pickFood('Curd / Dahi (Homemade)', 1)].filter(Boolean) },
        { mealType: 'lunch', mealName: 'Balanced Lunch', time: '01:30 PM', substitutions: ['Brown Rice + Rajma'], items: [pickFood('Whole Wheat Roti (Phulka)', 2), pickFood('Toor Dal (Cooked)', 1), pickFood('Low-Fat Paneer', 1)].filter(Boolean) },
        { mealType: 'snacks', mealName: 'Evening Snack', time: '05:00 PM', substitutions: ['Apple + Almonds'], items: [pickFood('Roasted Chana', 1), pickFood('Whey Protein Isolate', 1)].filter(Boolean) },
        { mealType: 'dinner', mealName: 'Light Dinner', time: '08:30 PM', substitutions: ['Tofu Stir Fry'], items: [pickFood('Whole Wheat Roti (Phulka)', 1), pickFood('Moong Dal (Cooked)', 1), pickFood('Tofu (Firm)', 1)].filter(Boolean) },
      ],
    },
    {
      name: 'High-Protein Muscle Gain (~2200 kcal)',
      targetCalories: 2200,
      targetProteinG: 140,
      waterGoalMl: 3500,
      meals: [
        { mealType: 'breakfast', mealName: 'Oats & Protein', time: '08:00 AM', items: [pickFood('Rolled Oats (Dry)', 1.5), pickFood('Skim / Toned Milk', 1), pickFood('Whey Protein Isolate', 1), pickFood('Banana', 1)].filter(Boolean) },
        { mealType: 'lunch', mealName: 'Chicken Rice Bowl', time: '01:30 PM', items: [pickFood('Cooked White Rice', 1.5), pickFood('Chicken Breast (Skinless, Cooked)', 1.5), pickFood('Curd / Dahi (Homemade)', 1)].filter(Boolean) },
        { mealType: 'snacks', mealName: 'Pre-Workout Fuel', time: '05:00 PM', items: [pickFood('Banana', 1), pickFood('Natural Peanut Butter', 1.5), pickFood('Almonds (Soaked/Raw)', 1)].filter(Boolean) },
        { mealType: 'dinner', mealName: 'Post-Workout Dinner', time: '08:30 PM', items: [pickFood('Whole Wheat Roti (Phulka)', 2), pickFood('Tandoori Chicken (Skinless)', 1), pickFood('Toor Dal (Cooked)', 1)].filter(Boolean) },
      ],
    },
  ];

  for (const dp of STARTER_DIETS) {
    await DietPlanModel.updateOne(
      { name: dp.name, ownerType: PlanOwnerType.SYSTEM, isTemplate: true },
      { $set: { ...dp, trainerId: null, clientId: null, ownerType: PlanOwnerType.SYSTEM, isTemplate: true, isActive: true } },
      { upsert: true }
    );
  }
  console.log(`Seeded System Diet Plans: ${STARTER_DIETS.length}`);

  // Seed Starter Recipes
  const STARTER_RECIPES = [
    {
      name: 'High-Protein Moong Dal Chilla',
      description: 'Savory Indian lentil crepes packed with plant protein and fiber.',
      prepMinutes: 15,
      servings: 2,
      preference: FoodPreference.VEGAN,
      tags: ['breakfast', 'high-protein', 'indian'],
      ingredients: [
        { name: 'Soaked Yellow Moong Dal', quantityText: '1 cup', calories: 220, protein: 16, carbs: 35, fat: 1.2, micronutrients: { fiberG: 7, ironMg: 3.1 } },
        { name: 'Paneer / Tofu Filling', quantityText: '80g', calories: 110, protein: 12, carbs: 2, fat: 6, micronutrients: { calciumMg: 240 } },
        { name: 'Onions, Coriander & Spices', quantityText: '1/2 cup', calories: 25, protein: 1, carbs: 5, fat: 0.2, micronutrients: { vitaminCMg: 12 } },
      ],
      instructions: [
        'Blend soaked moong dal with ginger, green chili, and water into a smooth batter.',
        'Season with turmeric, cumin, and salt.',
        'Cook on a hot non-stick tawa with minimal oil, add filling, fold, and serve hot.',
      ],
    },
    {
      name: 'Overnight Protein Oats Bowl',
      description: 'Zero-cook prep-ahead breakfast with slow carbs, whey, and healthy fats.',
      prepMinutes: 5,
      servings: 1,
      preference: FoodPreference.VEG,
      tags: ['breakfast', 'meal-prep', 'high-protein'],
      ingredients: [
        { name: 'Rolled Oats', quantityText: '40g', calories: 152, protein: 5.4, carbs: 26.8, fat: 2.7, micronutrients: { fiberG: 4.1, ironMg: 1.8 } },
        { name: 'Whey Protein Isolate', quantityText: '1 scoop', calories: 115, protein: 25, carbs: 1.5, fat: 0.8 },
        { name: 'Toned Milk', quantityText: '200ml', calories: 92, protein: 6.5, carbs: 9.6, fat: 3.0, micronutrients: { calciumMg: 240 } },
        { name: 'Banana & Almonds', quantityText: '1/2 banana + 6 almonds', calories: 91, protein: 2.1, carbs: 14, fat: 3.8, micronutrients: { potassiumMg: 230 } },
      ],
      instructions: [
        'Whisk whey protein and milk together in a jar.',
        'Stir in oats and refrigerate overnight (at least 4 hours).',
        'Top with sliced banana and chopped almonds before serving.',
      ],
    },
    {
      name: 'Grilled Paneer Tikka Salad Bowl',
      description: 'Smoky tandoori-spiced low-fat paneer over crunchy fresh veggies.',
      prepMinutes: 20,
      servings: 1,
      preference: FoodPreference.VEG,
      tags: ['lunch', 'dinner', 'low-carb', 'high-protein'],
      ingredients: [
        { name: 'Low-Fat Paneer Cubes', quantityText: '150g', calories: 262, protein: 31.5, carbs: 5.2, fat: 12.8, micronutrients: { calciumMg: 600 } },
        { name: 'Curd Marinade + Spices', quantityText: '2 tbsp', calories: 40, protein: 2, carbs: 3, fat: 2 },
        { name: 'Bell Peppers, Cucumber & Lettuce', quantityText: '2 cups', calories: 45, protein: 2, carbs: 9, fat: 0.4, micronutrients: { fiberG: 3.5, vitaminCMg: 48 } },
      ],
      instructions: [
        'Marinate paneer cubes in hung curd, turmeric, chili powder, and chaat masala for 10 min.',
        'Pan-sear or air-fry at 190°C for 8–10 minutes until charred at edges.',
        'Toss over crisp salad veggies with a squeeze of lemon.',
      ],
    },
    {
      name: 'Desi Chicken & Rice Power Bowl',
      description: 'Simple macro-friendly lunch built for muscle recovery.',
      prepMinutes: 25,
      servings: 1,
      preference: FoodPreference.NON_VEG,
      tags: ['lunch', 'dinner', 'high-protein'],
      ingredients: [
        { name: 'Chicken Breast (Cubed)', quantityText: '150g cooked', calories: 248, protein: 46.5, carbs: 0, fat: 5.4, micronutrients: { ironMg: 1.5, potassiumMg: 380 } },
        { name: 'Cooked Brown Rice', quantityText: '1 katori (150g)', calories: 168, protein: 3.9, carbs: 34.8, fat: 1.4, micronutrients: { fiberG: 2.8 } },
        { name: 'Cucumber Raita', quantityText: '100g curd', calories: 65, protein: 3.5, carbs: 4.5, fat: 3.5, micronutrients: { calciumMg: 140 } },
      ],
      instructions: [
        'Sauté spiced chicken breast cubes in 1 tsp olive oil/ghee until cooked through.',
        'Serve over warm brown rice with chilled cucumber raita on the side.',
      ],
    },
  ];
  for (const r of STARTER_RECIPES) {
    await RecipeModel.updateOne(
      { name: r.name, ownerType: 'system' },
      { $set: { ...r, ownerType: 'system', createdBy: null } },
      { upsert: true }
    );
  }
  console.log(`Seeded System Recipes: ${STARTER_RECIPES.length}`);

  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
