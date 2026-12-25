import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type AiContentPost,
  type AiPostStatus,
  aiPosts,
  aiPostStatuses,
  contentWorkflow,
  getFullPublishPack,
  getPostImages,
  getXhsBody,
  getXhsLengthStatus,
  getXhsTags,
  getXhsTitle,
  statusMeta,
  xhsPublishLimits,
} from "@/data/aiContent";
import {
  Archive,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Clipboard,
  Copy,
  FileText,
  Image as ImageIcon,
  Layers3,
  Lightbulb,
  Link as LinkIcon,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

type BoardFilter = AiPostStatus | "all";

const boardFilters: { value: BoardFilter; label: string }[] = [
  { value: "all", label: "全部" },
  ...aiPostStatuses.map(status => ({
    value: status,
    label: statusMeta[status].boardLabel,
  })),
];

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

function StatusBadge({ status }: { status: AiPostStatus }) {
  const meta = statusMeta[status];

  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-bold ring-1 ${meta.tone}`}
    >
      {meta.label}
    </span>
  );
}

function CopyButton({
  label,
  text,
  variant = "outline",
}: {
  label: string;
  text: string;
  variant?: "default" | "outline" | "secondary";
}) {
  return (
    <Button
      type="button"
      variant={variant}
      size="sm"
      className="h-9 justify-center gap-2 rounded-md"
      onClick={() => void copyToClipboard(label, text)}
    >
      <Copy className="h-4 w-4" />
      {label}
    </Button>
  );
}

function MetricTile({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: typeof Archive;
}) {
  return (
    <div className="editorial-card rounded-lg p-4">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <div className="text-2xl font-black">{value}</div>
      <div className="mt-1 text-sm text-muted-foreground">{label}</div>
    </div>
  );
}

function WorkflowStrip() {
  return (
    <section className="border-y border-border/70 bg-card/30 py-5">
      <div className="container">
        <div className="grid gap-3 md:grid-cols-5">
          {contentWorkflow.map((step, index) => (
            <div key={step.title} className="editorial-card rounded-lg p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-sm font-black text-background">
                  {index + 1}
                </div>
                <Badge
                  variant="outline"
                  className="rounded-md border-primary/20 bg-primary/5 text-primary"
                >
                  {step.metric}
                </Badge>
              </div>
              <h2 className="text-base font-black">{step.title}</h2>
              <div className="mt-3 space-y-2">
                {step.checklist.map(item => (
                  <div
                    key={item}
                    className="flex items-start gap-2 text-xs leading-5 text-muted-foreground"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CoverPreview({ post }: { post: AiContentPost }) {
  const primaryImage = post.coverImage ?? post.images?.[0]?.src;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (primaryImage && failedSrc !== primaryImage) {
    return (
      <img
        src={primaryImage}
        alt={post.coverAlt ?? post.xhsTitle}
        className="aspect-[3/4] w-full rounded-lg object-cover"
        onError={() => setFailedSrc(primaryImage)}
      />
    );
  }

  return (
    <div className="flex aspect-[3/4] w-full flex-col justify-between rounded-lg border border-dashed border-border bg-muted p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-background text-primary shadow-sm">
        <ImageIcon className="h-5 w-5" />
      </div>
      <div>
        <div className="mb-2 text-sm font-black">图片待生成</div>
        <p className="text-xs leading-5 text-muted-foreground">
          {post.imageBrief}
        </p>
      </div>
    </div>
  );
}

function ImageGallery({ post }: { post: AiContentPost }) {
  const images = getPostImages(post);

  if (!images.length) {
    return null;
  }

  return (
    <div className="mt-5 space-y-3">
      <div className="flex items-center gap-2 text-sm font-black">
        <ImageIcon className="h-4 w-4 text-primary" />
        配图
      </div>
      <div className="grid grid-cols-2 gap-3">
        {images.map(image => (
          <div
            key={image.src}
            className="rounded-lg border border-border bg-background/55 p-2"
          >
            <img
              src={image.src}
              alt={image.alt}
              className="aspect-[3/4] w-full rounded-md object-cover"
            />
            <div className="mt-2 truncate text-xs font-bold">
              {image.label ?? image.alt}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <CopyButton label="图链" text={image.src} />
              <Button
                variant="outline"
                size="sm"
                className="h-9 justify-center gap-2 rounded-md"
                asChild
              >
                <a href={image.src} target="_blank" rel="noopener noreferrer">
                  <LinkIcon className="h-4 w-4" />
                  原图
                </a>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PostCard({
  post,
  selected,
  onSelect,
}: {
  post: AiContentPost;
  selected: boolean;
  onSelect: () => void;
}) {
  const lengthStatus = getXhsLengthStatus(post);

  return (
    <Card
      className={`rounded-lg py-0 transition-colors ${
        selected
          ? "border-primary bg-primary/8 shadow-md shadow-primary/10"
          : "editorial-card hover:border-primary/35"
      }`}
    >
      <CardContent className="p-4">
        <button
          type="button"
          className="block w-full text-left"
          onClick={onSelect}
          aria-pressed={selected}
        >
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <StatusBadge status={post.status} />
            <Badge variant="outline" className="rounded-md">
              {post.category}
            </Badge>
          </div>
          <h3 className="text-lg font-black leading-7">{getXhsTitle(post)}</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {post.publicSummary}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Layers3 className="h-3.5 w-3.5" />
              {post.contentPillar}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5" />
              {post.publishedAt ?? "未发布"}
            </span>
            <span
              className={`inline-flex items-center gap-1 ${
                lengthStatus.titleOk && lengthStatus.bodyOk
                  ? ""
                  : "font-bold text-primary"
              }`}
            >
              标题 {lengthStatus.titleLength}/{xhsPublishLimits.title} · 正文{" "}
              {lengthStatus.bodyLength}/{xhsPublishLimits.body}
            </span>
          </div>
        </button>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <CopyButton label="标题" text={getXhsTitle(post)} />
          <CopyButton label="正文" text={getXhsBody(post)} />
          <CopyButton label="标签" text={getXhsTags(post)} />
          <CopyButton label="提示词" text={post.imagePrompt} />
        </div>
      </CardContent>
    </Card>
  );
}

function DetailPanel({ post }: { post: AiContentPost }) {
  const lengthStatus = getXhsLengthStatus(post);

  return (
    <aside className="editorial-panel rounded-lg p-4 lg:sticky lg:top-24">
      <div className="grid gap-4 sm:grid-cols-[160px_1fr] lg:grid-cols-1">
        <CoverPreview post={post} />

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <StatusBadge status={post.status} />
            <Badge variant="secondary" className="rounded-md">
              {post.category}
            </Badge>
          </div>
          <h2 className="text-2xl font-black leading-8">{getXhsTitle(post)}</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {post.hook}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-bold">
            <div
              className={`rounded-md px-2.5 py-2 ${
                lengthStatus.titleOk
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "bg-primary/10 text-primary"
              }`}
            >
              标题 {lengthStatus.titleLength}/{xhsPublishLimits.title}
            </div>
            <div
              className={`rounded-md px-2.5 py-2 ${
                lengthStatus.bodyOk
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "bg-primary/10 text-primary"
              }`}
            >
              正文 {lengthStatus.bodyLength}/{xhsPublishLimits.body}
            </div>
          </div>
          <div className="mt-4 grid gap-2 text-sm">
            <div className="rounded-lg bg-muted p-3">
              <div className="mb-1 font-bold">受众</div>
              <div className="leading-6 text-muted-foreground">
                {post.audience}
              </div>
            </div>
            <div className="rounded-lg bg-muted p-3">
              <div className="mb-1 font-bold">下一步</div>
              <div className="leading-6 text-muted-foreground">
                {post.nextAction}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <CopyButton
          label="复制标题"
          text={getXhsTitle(post)}
          variant="default"
        />
        <CopyButton label="复制正文" text={getXhsBody(post)} />
        <CopyButton label="复制标签" text={getXhsTags(post)} />
        <CopyButton label="复制整包" text={getFullPublishPack(post)} />
      </div>

      {post.sourceUrl ? (
        <Button
          variant="outline"
          size="sm"
          className="mt-2 h-9 w-full justify-center gap-2 rounded-md"
          asChild
        >
          <a href={post.sourceUrl} target="_blank" rel="noopener noreferrer">
            <LinkIcon className="h-4 w-4" />
            打开原文
          </a>
        </Button>
      ) : null}

      <ImageGallery post={post} />

      <div className="mt-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-black">
          <FileText className="h-4 w-4 text-primary" />
          正文预览
        </div>
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-950 p-4 text-sm leading-7 text-white">
          {getXhsBody(post)}
        </pre>
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-black">
          <ImageIcon className="h-4 w-4 text-primary" />
          图片提示词
        </div>
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-4 text-sm leading-7 text-muted-foreground">
          {post.imagePrompt}
        </pre>
      </div>
    </aside>
  );
}

function EmptyState() {
  return (
    <div className="editorial-card rounded-lg border-dashed p-8 text-center">
      <Search className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
      <div className="text-lg font-black">没有匹配内容</div>
      <p className="mt-2 text-sm text-muted-foreground">
        换一个状态或关键词再看。
      </p>
    </div>
  );
}

export default function AIWorkbench() {
  const [activeFilter, setActiveFilter] = useState<BoardFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(aiPosts[0]?.id ?? "");

  const counts = useMemo(
    () =>
      aiPostStatuses.reduce(
        (acc, status) => ({
          ...acc,
          [status]: aiPosts.filter(post => post.status === status).length,
        }),
        {} as Record<AiPostStatus, number>
      ),
    []
  );

  const filteredPosts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return aiPosts.filter(post => {
      const matchStatus =
        activeFilter === "all" || post.status === activeFilter;
      const searchable = [
        post.xhsTitle,
        post.category,
        post.contentPillar,
        post.hook,
        post.publicSummary,
        ...post.tags,
      ]
        .join(" ")
        .toLowerCase();
      const matchQuery =
        normalizedQuery.length === 0 || searchable.includes(normalizedQuery);

      return matchStatus && matchQuery;
    });
  }, [activeFilter, query]);

  const selectedPost =
    filteredPosts.find(post => post.id === selectedId) ??
    filteredPosts[0] ??
    aiPosts[0];

  return (
    <div className="editorial-page">
      <Navigation />

      <main className="flex-1">
        <section className="border-b border-border/70 bg-card/30 pt-24 pb-8">
          <div className="container">
            <div className="grid gap-8 lg:grid-cols-[1fr_320px] lg:items-end">
              <div>
                <div className="editorial-eyebrow">
                  <Sparkles className="h-4 w-4" />
                  AI Lab operations
                </div>
                <h1 className="max-w-4xl text-4xl font-black leading-tight md:text-6xl">
                  AI 内容工作台
                </h1>
                <p className="mt-5 max-w-3xl text-base leading-8 text-muted-foreground md:text-lg">
                  这里记录 AI Lab 的生产情况：发了什么，哪些待发，
                  哪些还在草稿或选题池。每条素材都保留标题、正文、标签、
                  图片提示词和发布状态，方便接着修改。
                </p>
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
                    公开页展示成品，这里保留生产过程。
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <MetricTile
                label="已发布内容"
                value={counts.published}
                icon={Archive}
              />
              <MetricTile label="待发布" value={counts.ready} icon={Send} />
              <MetricTile
                label="写作中"
                value={counts.draft}
                icon={Clipboard}
              />
              <MetricTile label="选题池" value={counts.idea} icon={Lightbulb} />
            </div>
          </div>
        </section>

        <WorkflowStrip />

        <section className="py-8 md:py-10">
          <div className="container">
            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-sm font-black text-primary">
                  <BookOpenCheck className="h-4 w-4" />
                  内容板
                </div>
                <h2 className="text-3xl font-black">
                  标题、正文、标签与图片提示词
                </h2>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative min-w-0 sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                    placeholder="搜索主题、标签、分类"
                    className="h-10 rounded-md bg-background pl-9"
                  />
                </div>
                <Tabs
                  value={activeFilter}
                  onValueChange={value => setActiveFilter(value as BoardFilter)}
                >
                  <TabsList className="h-auto flex-wrap rounded-md bg-muted p-1">
                    {boardFilters.map(filter => (
                      <TabsTrigger
                        key={filter.value}
                        value={filter.value}
                        className="rounded-md px-3"
                      >
                        {filter.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
              <div className="space-y-3">
                {filteredPosts.length > 0 ? (
                  filteredPosts.map(post => (
                    <PostCard
                      key={post.id}
                      post={post}
                      selected={selectedPost.id === post.id}
                      onSelect={() => setSelectedId(post.id)}
                    />
                  ))
                ) : (
                  <EmptyState />
                )}
              </div>

              {selectedPost ? <DetailPanel post={selectedPost} /> : null}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
