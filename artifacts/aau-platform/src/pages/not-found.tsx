import { Link } from "wouter";
import { ArrowRight, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center h-full">
      <div className="bg-white dark:bg-card p-12 rounded-xl border shadow-sm max-w-md w-full">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
          <LayoutDashboard className="w-8 h-8 text-muted-foreground" />
        </div>
        <h1 className="text-3xl font-serif font-bold text-foreground mb-3">Page Not Found</h1>
        <p className="text-muted-foreground mb-8">
          The requested page does not exist or has been moved. Please check the URL and try again.
        </p>
        <Link href="/">
          <Button className="w-full flex items-center gap-2">
            Return to Dashboard
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
