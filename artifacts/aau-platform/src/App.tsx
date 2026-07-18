import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { AppLayout } from '@/components/layout';

// Pages — existing modules
import Dashboard from '@/pages/dashboard';
import DeanListBatches from '@/pages/dean-list/index';
import DeanListBatchDetail from '@/pages/dean-list/[batchId]';
import EmailLogs from '@/pages/dean-list/email-logs';
import WorkshopsList from '@/pages/workshops/index';
import WorkshopNew from '@/pages/workshops/new';
import WorkshopDetail from '@/pages/workshops/[workshopId]';
import Settings from '@/pages/settings';

// Pages — new modules
import OperationsDashboard from '@/pages/operations/index';
import ImpactDashboard from '@/pages/impact/index';
import FeedbackList from '@/pages/feedback/index';
import FeedbackDetail from '@/pages/feedback/[surveyId]';
import PublicSurvey from '@/pages/public/survey';

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      {/* Public survey — no layout chrome */}
      <Route path="/s/:token" component={PublicSurvey} />

      {/* App shell */}
      <Route>
        <AppLayout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/dean-list" component={DeanListBatches} />
            <Route path="/dean-list/email-logs" component={EmailLogs} />
            <Route path="/dean-list/:batchId" component={DeanListBatchDetail} />
            <Route path="/workshops" component={WorkshopsList} />
            <Route path="/workshops/new" component={WorkshopNew} />
            <Route path="/workshops/:workshopId" component={WorkshopDetail} />
            <Route path="/operations" component={OperationsDashboard} />
            <Route path="/impact" component={ImpactDashboard} />
            <Route path="/feedback" component={FeedbackList} />
            <Route path="/feedback/:surveyId" component={FeedbackDetail} />
            <Route path="/settings" component={Settings} />
            <Route component={NotFound} />
          </Switch>
        </AppLayout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
