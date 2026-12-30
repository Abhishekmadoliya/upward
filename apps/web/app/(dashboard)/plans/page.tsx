'use client';

import React from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { ExerciseLibraryPanel } from '@/components/plans/ExerciseLibraryPanel';
import { FoodDatabasePanel } from '@/components/plans/FoodDatabasePanel';
import { PlanTemplatesPanel } from '@/components/plans/PlanTemplatesPanel';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function PlansPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Workout & Diet Plans"
        description="Build reusable templates, assign plans to clients, and manage exercises & IFCT foods."
        actions={
          <Button asChild>
            <Link href="/plans/new">
              <Plus className="h-4 w-4" />
              New Plan Template
            </Link>
          </Button>
        }
      />

      <Tabs defaultValue="workouts">
        <TabsList>
          <TabsTrigger value="workouts">Workout Plans</TabsTrigger>
          <TabsTrigger value="diets">Diet Plans</TabsTrigger>
          <TabsTrigger value="exercises">Exercise Library</TabsTrigger>
          <TabsTrigger value="foods">IFCT Food Database</TabsTrigger>
        </TabsList>

        <TabsContent value="workouts">
          <PlanTemplatesPanel type="workout" />
        </TabsContent>

        <TabsContent value="diets">
          <PlanTemplatesPanel type="diet" />
        </TabsContent>

        <TabsContent value="exercises">
          <ExerciseLibraryPanel />
        </TabsContent>

        <TabsContent value="foods">
          <FoodDatabasePanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
