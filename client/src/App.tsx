import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { WorkstationProvider } from "./contexts/WorkstationContext";
import Home from "./pages/Home";
import Projects from "./pages/Projects";
import About from "./pages/About";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import Contact from "./pages/Contact";
import AILearning from "./pages/AILearning";
import AIWorkbench from "./pages/AIWorkbench";
import { sanitizePostSlug } from "./site/routes";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path="/lab/workbench" component={AIWorkbench} />
      <Route path="/lab" component={AILearning} />
      <Route path="/writing/:id" component={BlogPost} />
      <Route path="/writing" component={Blog} />
      <Route path="/projects" component={Projects} />
      <Route path="/about" component={About} />
      <Route path="/contact" component={Contact} />
      <Route path="/ai/workbench">
        <Redirect to="/lab/workbench" replace />
      </Route>
      <Route path="/ai">
        <Redirect to="/lab" replace />
      </Route>
      <Route path="/blog/:id">
        {params => {
          const safeSlug = sanitizePostSlug(params.id);
          return (
            <Redirect
              to={safeSlug ? `/writing/${safeSlug}` : "/writing"}
              replace
            />
          );
        }}
      </Route>
      <Route path="/blog">
        <Redirect to="/writing" replace />
      </Route>
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark" switchable={true}>
        <WorkstationProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </WorkstationProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
