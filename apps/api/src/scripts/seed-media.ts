import { connectDB, disconnectDB } from '../config/db.js';
import { ExerciseModel } from '../modules/workouts/workout.models.js';
import { RecipeModel } from '../modules/diets/diet.models.js';

interface MediaSeedEntry {
  youtubeId: string;
  imageUrl: string;
}

const EXERCISE_MEDIA: Record<string, MediaSeedEntry> = {
  // Chest
  'Barbell Bench Press': { youtubeId: 'HmzhfGUGQRc', imageUrl: '/images/ex-chest.jpg' },
  'Incline Dumbbell Press': { youtubeId: 'sK4Rvug6ufo', imageUrl: '/images/ex-chest.jpg' },
  'Push-Up': { youtubeId: 'IODxDxX7oi4', imageUrl: '/images/ex-chest.jpg' },
  'Cable Chest Fly': { youtubeId: 'JUDTGZh4rhg', imageUrl: '/images/ex-chest.jpg' },

  // Back
  'Lat Pulldown': { youtubeId: 'SALxEARiMkw', imageUrl: '/images/ex-back.jpg' },
  'Barbell Bent-Over Row': { youtubeId: 'Nqh7q3zDCoQ', imageUrl: '/images/ex-back.jpg' },
  'One-Arm Dumbbell Row': { youtubeId: 'gfUg6qWohTk', imageUrl: '/images/ex-back.jpg' },
  'Seated Cable Row': { youtubeId: 'GZbfZ033f74', imageUrl: '/images/ex-back.jpg' },

  // Legs
  'Barbell Back Squat': { youtubeId: 'gcNh17Ckjgg', imageUrl: '/images/exercise-strength-demo.jpg' },
  'Goblet Squat': { youtubeId: 'MeIiIdhvXT4', imageUrl: '/images/exercise-strength-demo.jpg' },
  'Romanian Deadlift': { youtubeId: 'uhghy9pFIPY', imageUrl: '/images/exercise-strength-demo.jpg' },
  'Walking Lunges': { youtubeId: 'Pbmj6xPo-Hw', imageUrl: '/images/exercise-strength-demo.jpg' },
  'Leg Press': { youtubeId: 'nDh_BlnLCGc', imageUrl: '/images/exercise-strength-demo.jpg' },

  // Shoulders & Arms
  'Seated Dumbbell Shoulder Press': { youtubeId: 'qEwKCR5JCog', imageUrl: '/images/ex-arms-shoulders.jpg' },
  'Dumbbell Lateral Raise': { youtubeId: 'pgrWjBfaFe8', imageUrl: '/images/ex-arms-shoulders.jpg' },
  'Face Pull': { youtubeId: 'ljgqer1ZpXg', imageUrl: '/images/ex-arms-shoulders.jpg' },
  'Dumbbell Bicep Curl': { youtubeId: 'XE_pHwbst04', imageUrl: '/images/ex-arms-shoulders.jpg' },
  'Hammer Curl': { youtubeId: 'zC3nLlEvin4', imageUrl: '/images/ex-arms-shoulders.jpg' },
  'Cable Tricep Pushdown': { youtubeId: '2-LAMcpzODU', imageUrl: '/images/ex-arms-shoulders.jpg' },
  'Overhead Dumbbell Extension': { youtubeId: 'YbX7Wd8jQ-Q', imageUrl: '/images/ex-arms-shoulders.jpg' },

  // Core
  'Forearm Plank': { youtubeId: 'mH5Sfb_KTGg', imageUrl: '/images/exercise-core-demo.jpg' },
  'Hanging Knee Raise': { youtubeId: 'l7OroezzX9k', imageUrl: '/images/exercise-core-demo.jpg' },
  'Dead Bug': { youtubeId: 'GbSC02oU3To', imageUrl: '/images/exercise-core-demo.jpg' },

  // Cardio & Full Body
  'Brisk Incline Treadmill Walk': { youtubeId: 'NAsObfFJXvE', imageUrl: '/images/ex-cardio-hiit.jpg' },
  'Kettlebell Swing': { youtubeId: 'DU4HHdW0uaA', imageUrl: '/images/ex-cardio-hiit.jpg' },
  Burpee: { youtubeId: 'qLBImHhCXSw', imageUrl: '/images/ex-cardio-hiit.jpg' },
  'Jumping Jacks': { youtubeId: 'nGaXj3kkmrU', imageUrl: '/images/ex-cardio-hiit.jpg' },
  'Mountain Climbers': { youtubeId: 'nmwgirgXLYM', imageUrl: '/images/ex-cardio-hiit.jpg' },

  // Yoga & Mobility
  'Sun Salutation (Surya Namaskar)': { youtubeId: 'BgdJzqfavHI', imageUrl: '/images/exercise-core-demo.jpg' },
  'Downward-Facing Dog': { youtubeId: 'Km2oxamKhhA', imageUrl: '/images/exercise-core-demo.jpg' },
  'Cat-Cow Stretch': { youtubeId: 'y39PrKY_4JM', imageUrl: '/images/exercise-core-demo.jpg' },
  'Child’s Pose': { youtubeId: 'EniGBCHAEVQ', imageUrl: '/images/exercise-core-demo.jpg' },
  "Child's Pose": { youtubeId: 'EniGBCHAEVQ', imageUrl: '/images/exercise-core-demo.jpg' },
};

const RECIPE_MEDIA: Record<string, { imageUrl: string; youtubeId?: string }> = {
  'High-Protein Moong Dal Chilla': {
    imageUrl: '/images/recipe-moong-chilla.jpg',
    youtubeId: 'jAoqFvt1Sec',
  },
  'Overnight Protein Oats Bowl': {
    imageUrl: '/images/recipe-overnight-oats.jpg',
    youtubeId: 'MK6b6dv5SUU',
  },
  'Grilled Paneer Tikka Salad Bowl': {
    imageUrl: '/images/food-paneer-dairy.jpg',
    youtubeId: '3oA8HijO3jE',
  },
  'Desi Chicken & Rice Power Bowl': {
    imageUrl: '/images/meal-lunch.jpg',
    // Preserve existing videoUrl already set in MongoDB
  },
};

async function main() {
  await connectDB();

  let exercisesUpdated = 0;
  for (const [name, entry] of Object.entries(EXERCISE_MEDIA)) {
    const watchUrl = `https://www.youtube.com/watch?v=${entry.youtubeId}`;
    const embedUrl = `https://www.youtube-nocookie.com/embed/${entry.youtubeId}`;
    const res = await ExerciseModel.updateMany(
      { name },
      {
        $set: {
          imageUrl: entry.imageUrl,
          videoUrl: watchUrl,
          media: {
            id: `yt-${entry.youtubeId}`,
            provider: 'youtube',
            url: watchUrl,
            embedUrl,
            thumbnailUrl: entry.imageUrl,
            title: `${name} — Form Guide`,
            status: 'ready',
            rightsConfirmed: true,
          },
        },
      }
    );
    exercisesUpdated += res.modifiedCount;
  }

  let recipesUpdated = 0;
  for (const [name, entry] of Object.entries(RECIPE_MEDIA)) {
    const $set: Record<string, unknown> = { imageUrl: entry.imageUrl };
    if (entry.youtubeId) {
      $set.videoUrl = `https://www.youtube.com/watch?v=${entry.youtubeId}`;
    }
    const res = await RecipeModel.updateMany({ name }, { $set });
    recipesUpdated += res.modifiedCount;
  }

  const [exTotal, exImg, exVid, recTotal, recImg, recVid] = await Promise.all([
    ExerciseModel.countDocuments(),
    ExerciseModel.countDocuments({ imageUrl: { $exists: true, $nin: [null, ''] } }),
    ExerciseModel.countDocuments({ videoUrl: { $exists: true, $nin: [null, ''] } }),
    RecipeModel.countDocuments(),
    RecipeModel.countDocuments({ imageUrl: { $exists: true, $nin: [null, ''] } }),
    RecipeModel.countDocuments({ videoUrl: { $exists: true, $nin: [null, ''] } }),
  ]);

  console.log(`EXERCISES_UPDATED=${exercisesUpdated} (${exImg}/${exTotal} img, ${exVid}/${exTotal} vid)`);
  console.log(`RECIPES_UPDATED=${recipesUpdated} (${recImg}/${recTotal} img, ${recVid}/${recTotal} vid)`);

  await disconnectDB();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
