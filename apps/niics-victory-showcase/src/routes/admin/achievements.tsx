import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { AdminHeader } from '../../components/admin';
import { ProgramLibrary } from '../../components/ProgramLibrary';
import { AchievementLogger } from '../../components/AchievementLogger';

export const Route = createFileRoute('/admin/achievements')({
  validateSearch: z.object({
    tab: z.enum(['library', 'log']).optional().catch(undefined),
    student: z.string().optional().catch(undefined),
  }),
  component: AchievementsAdmin,
});

function AchievementsAdmin() {
  const { tab = 'log', student } = Route.useSearch();
  const navigate = useNavigate({ from: '/admin/achievements' });
  return (
    <>
      <AdminHeader title="Programs & Achievements" text="Manage the program library and log every NIICS result." />
      <Tabs value={tab} onValueChange={v => navigate({ search: { tab: v as 'library' | 'log' }, replace: true })}>
        <TabsList className="mb-6">
          <TabsTrigger value="log">Log Achievements</TabsTrigger>
          <TabsTrigger value="library">Program Library</TabsTrigger>
        </TabsList>
        <TabsContent value="log"><AchievementLogger initialStudent={student} /></TabsContent>
        <TabsContent value="library"><ProgramLibrary /></TabsContent>
      </Tabs>
    </>
  );
}
