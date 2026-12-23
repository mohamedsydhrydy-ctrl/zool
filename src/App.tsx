/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LifeOSProvider, useLifeOS } from './store/LifeOSContext';
import { AppShell } from './components/AppShell';
import { OverviewView } from './views/OverviewView';
import { GoalsView } from './views/GoalsView';
import { DailyPlannerView } from './views/DailyPlannerView';
import { HabitsView } from './views/HabitsView';
import { CareerView } from './views/CareerView';
import { ProjectsView } from './views/ProjectsView';
import { FinanceView } from './views/FinanceView';
import { HealthView } from './views/HealthView';
import { ReviewView } from './views/ReviewView';
import { CompareYearsView } from './views/CompareYearsView';
import { YearManagementView } from './views/YearManagementView';
import { ErrorBoundary } from './components/ErrorBoundary';

function DashboardRouter() {
  const { activeSection } = useLifeOS();

  switch (activeSection) {
    case 'goals':
      return <GoalsView />;
    case 'planner':
      return <DailyPlannerView />;
    case 'habits':
      return <HabitsView />;
    case 'career':
      return <CareerView />;
    case 'projects':
      return <ProjectsView />;
    case 'finance':
      return <FinanceView />;
    case 'health':
      return <HealthView />;
    case 'review':
      return <ReviewView />;
    case 'compare':
      return <CompareYearsView />;
    case 'years':
      return <YearManagementView />;
    case 'overview':
    default:
      return <OverviewView />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <LifeOSProvider>
        <AppShell>
          <DashboardRouter />
        </AppShell>
      </LifeOSProvider>
    </ErrorBoundary>
  );
}
