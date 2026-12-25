import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type AiContentPost,
  aiPosts,
  getPostImages,
  getXhsBody,
  getXhsTags,
  getXhsTitle,
} from "@/data/aiContent";
import {
  ArrowRight,
  Copy,
  ExternalLink,
  FlaskConical,
  Image as ImageIcon,
  Search,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Link } from "wouter";

const publicPosts = aiPosts.filter(post => post.status !== "idea");

const copyToClipboard = async (label: string, text: string) => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "true");
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    toast.success(`${label}已复制`);
  } catch {
    toast.error(`${label}复制失败`);
  }
};

function PublicCover({ post }: { post: AiContentPost }) {
  const image = getPostImages(post)[0];
  const [failed, setFailed] = useState(false);

  if (image && !failed) {
    return (
      <img
        src={image.src}
        alt={image.alt}
        className="aspect-[3/4] w-full rounded-md object-cover"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div className="flex aspect-[3/4] w-full flex-col justify-between rounded-md border border-dashed border-border bg-muted p-4">
      <ImageIcon className="h-6 w-6 text-primary" />
      <p className="text-sm leading-6 text-muted-foreground">
        {post.imageBrief}
      </p>
    </div>
  );
}

function PromptCard({ post }: { post: AiContentPost }) {
  const images = getPostImages(post);

  return (
    <article className="editorial-card overflow-hidden rounded-lg p-4">
      <div className="grid gap-4 md:grid-cols-[156px_1fr]">
        <PublicCover post={post} />
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge className="rounded-md bg-primary text-primary-foreground">
              {post.category}
            </Badge>
            <Badge variant="outline" className="rounded-md">
              {post.contentPillar}
            </Badge>
          </div>

          <h2 className="text-2xl font-black leading-tight">
            {getXhsTitle(post)}
          </h2>
          <p className="mt-3 leading-7 text-muted-foreground">
            {post.publicSummary}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {post.tags.slice(0, 6).map(tag => (
              <span
                key={tag}
                className="rounded-md bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground"
              >
                #{tag}
              </span>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 md:grid-cols-4">
            <Button
              type="button"
              size="sm"
              className="h-9 gap-2 rounded-md"
              onClick={() => void copyToClipboard("提示词", post.imagePrompt)}
            >
              <Copy className="h-4 w-4" />
              提示词
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 gap-2 rounded-md"
              onClick={() => void copyToClipboard("标题", getXhsTitle(post))}
            >
              <Copy className="h-4 w-4" />
              标题
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 gap-2 rounded-md"
              onClick={() => void copyToClipboard("正文", getXhsBody(post))}
            >
              <Copy className="h-4 w-4" />
              正文
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 gap-2 rounded-md"
              onClick={() => void copyToClipboard("标签", getXhsTags(post))}
            >
              <Copy className="h-4 w-4" />
              标签
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {post.sourceUrl ? (
              <Button
                variant="secondary"
                size="sm"
                className="h-9 gap-2 rounded-md"
                asChild
              >
                <a href={post.sourceUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  小红书原文
                </a>
              </Button>
            ) : null}
            {images[0] ? (
              <Button
                variant="secondary"
                size="sm"
                className="h-9 gap-2 rounded-md"
                asChild
              >
                <a href={images[0].src} target="_blank" rel="noopener noreferrer">
                  <ImageIcon className="h-4 w-4" />
                  效果图
                </a>
              </Button>
            ) : null}
          </div>

          <details className="mt-5 rounded-md border border-border bg-background/55 p-4">
            <summary className="cursor-pointer text-sm font-black">
              查看完整提示词
            </summary>
            <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
              {post.imagePrompt}
            </pre>
          </details>
        </div>
      </div>
    </article>
  );
}

export default function AILearning() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("全部");

  const categories = useMemo(
    () => [
      "全部",
      ...Array.from(new Set(publicPosts.map(post => post.category))),
    ],
    []
  );

  const filteredPosts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return publicPosts.filter(post => {
      const matchesCategory =
        activeCategory === "全部" || post.category === activeCategory;
      const searchable = [
        post.xhsTitle,
        post.category,
        post.contentPillar,
        post.publicSummary,
        post.imageBrief,
        ...post.tags,
      ]
        .join(" ")
        .toLowerCase();
      const matchesQuery =
        normalizedQuery.length === 0 || searchable.includes(normalizedQuery);

      return matchesCategory && matchesQuery;
    });
  }, [activeCategory, query]);

  return (
    <div className="editorial-page">
      <Navigation />

      <main className="flex-1">
        <section className="relative overflow-hidden pt-32 pb-14 md:pt-36 md:pb-20">
          <div className="absolute inset-0 bg-card/25" />
          <div className="container relative z-10">
            <div className="editorial-shell grid gap-8 lg:grid-cols-[1fr_320px] lg:items-end">
              <div>
                <div className="editorial-eyebrow">
                  <FlaskConical className="h-4 w-4" />
                  AI Lab
                </div>
                <h1 className="max-w-4xl text-4xl font-black leading-tight md:text-6xl">
                  <span className="block">AI 内容实验，</span>
                  <span className="block">按案例存档。</span>
                </h1>
                <p className="mt-5 max-w-3xl text-base leading-8 text-muted-foreground md:text-lg">
                  我把在小红书上跑过的案例，整理出提示词、标题、正文、
                  标签和效果图。你可以直接拿去用，也能看到一个想法从选题到发布的全过程。
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Button className="h-11 gap-2 rounded-md px-5" asChild>
                    <a href="#prompts">
                      浏览提示词
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </Button>
                  <Button
                    variant="outline"
                    className="h-11 gap-2 rounded-md"
                    asChild
                  >
                    <Link href="/lab/workbench">进入内容工作台</Link>
                  </Button>
                </div>
              </div>

              <div className="editorial-panel grid gap-4 rounded-lg p-3 sm:grid-cols-[112px_1fr] sm:items-center">
                <img
                  src="/images/xiaohongshu-ai-qr.jpg"
                  alt="北海 AI版 小红书二维码"
                  className="h-28 w-28 rounded-md object-cover"
                />
                <div>
                  <div className="text-sm font-black">小红书号：6735187043</div>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    新增案例会同步整理到这里，方便回看和复用。
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="prompts" className="py-8 md:py-10">
          <div className="container">
            <div className="editorial-shell">
              <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-sm font-black text-primary">
                    <Sparkles className="h-4 w-4" />共 {publicPosts.length}{" "}
                    个公开案例
                  </div>
                  <h2 className="text-3xl font-black">
                    从一个案例开始，直接复用。
                  </h2>
                </div>

                <div className="relative min-w-0 lg:w-80">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                    placeholder="搜索提示词、分类、标签"
                    className="h-10 rounded-md bg-background pl-9"
                  />
                </div>
              </div>

              <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
                {categories.map(category => (
                  <Button
                    key={category}
                    type="button"
                    variant={
                      activeCategory === category ? "default" : "outline"
                    }
                    size="sm"
                    className="h-9 shrink-0 rounded-md"
                    onClick={() => setActiveCategory(category)}
                  >
                    {category}
                  </Button>
                ))}
              </div>

              <div className="space-y-4">
                {filteredPosts.length > 0 ? (
                  filteredPosts.map(post => (
                    <PromptCard key={post.id} post={post} />
                  ))
                ) : (
                  <div className="editorial-card rounded-lg p-8 text-center">
                    <Search className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                    <div className="text-lg font-black">没有匹配内容</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
