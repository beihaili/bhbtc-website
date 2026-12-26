import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { ArrowLeft, BookOpen, Compass } from "lucide-react";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="editorial-page">
      <Navigation />

      <main className="workstation-dot-grid flex flex-1 items-center justify-center px-4 pt-24 pb-16">
        <div className="editorial-panel w-full max-w-lg rounded-lg border-t-4 border-t-primary p-8 text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-md border border-primary/30 bg-primary/10 text-primary">
            <Compass className="h-6 w-6" />
          </div>

          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">
            HTTP 404 · Not Found
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight">页面未找到</h1>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            你访问的地址可能已移动、已合并或不存在。可以返回比特币交互工作站，或继续浏览研究写作。
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button className="rounded-md" asChild>
              <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" />
                返回工作站
              </Link>
            </Button>
            <Button variant="outline" className="rounded-md" asChild>
              <Link href="/writing">
                <BookOpen className="mr-2 h-4 w-4" />
                浏览研究写作
              </Link>
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
