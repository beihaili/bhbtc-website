import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { allTags, blogPosts, categories } from "@/data/blogPosts";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Filter,
  Tag,
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";

export default function Blog() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const filteredPosts = blogPosts.filter(post => {
    if (selectedCategory && post.category !== selectedCategory) return false;
    if (selectedTag && !post.tags.includes(selectedTag)) return false;
    return true;
  });

  const featuredPost = filteredPosts[0];
  const remainingPosts = filteredPosts.slice(1);

  return (
    <div className="editorial-page">
      <Navigation />

      <main className="flex-1 overflow-hidden">
        <section className="relative overflow-hidden pt-32 pb-16 md:pt-36 md:pb-24">
          <img
            src="/images/blockchain-tech.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-[0.22]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/[0.78] via-background/[0.95] to-background" />
          <div className="container relative z-10">
            <div className="editorial-shell">
              <div className="max-w-4xl">
                <div className="editorial-eyebrow">
                  <BookOpen className="h-4 w-4" />
                  Research writing
                </div>
                <h1 className="text-4xl font-black leading-tight md:text-6xl">
                  <span className="block">写作从一个</span>
                  <span className="block">具体问题开始。</span>
                </h1>
                <p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">
                  这里是我的笔记，围绕协议学习、钱包工程、闪电网络、自托管和比特币历史。
                  每篇试着讲清背景、机制、个人判断和后续可以跟进的线索。
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="pb-10">
          <div className="container">
            <div className="editorial-shell">
              <div className="editorial-panel rounded-lg p-5 md:p-6">
                <div className="mb-5 flex items-center gap-2 text-sm font-black text-muted-foreground">
                  <Filter className="h-4 w-4 text-primary" />
                  按研究主题筛选
                </div>

                <div className="grid gap-5 lg:grid-cols-[0.25fr_0.75fr]">
                  <div className="text-sm font-bold text-muted-foreground">
                    分类
                  </div>
                  <div className="flex max-w-full flex-nowrap gap-2 overflow-x-auto pb-1 md:flex-wrap">
                    <Button
                      variant={
                        selectedCategory === null ? "default" : "outline"
                      }
                      size="sm"
                      className="rounded-md"
                      onClick={() => setSelectedCategory(null)}
                    >
                      全部
                    </Button>
                    {categories.map(category => (
                      <Button
                        key={category}
                        variant={
                          selectedCategory === category ? "default" : "outline"
                        }
                        size="sm"
                        className="rounded-md"
                        onClick={() => setSelectedCategory(category)}
                      >
                        {category}
                      </Button>
                    ))}
                  </div>

                  <div className="text-sm font-bold text-muted-foreground">
                    标签
                  </div>
                  <div className="flex max-w-full flex-nowrap gap-2 overflow-x-auto pb-1 md:flex-wrap">
                    <Button
                      variant={selectedTag === null ? "default" : "outline"}
                      size="sm"
                      className="rounded-md"
                      onClick={() => setSelectedTag(null)}
                    >
                      全部
                    </Button>
                    {allTags.map(tag => (
                      <Button
                        key={tag}
                        variant={selectedTag === tag ? "default" : "outline"}
                        size="sm"
                        className="rounded-md"
                        onClick={() => setSelectedTag(tag)}
                      >
                        {tag}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="pb-20">
          <div className="container">
            <div className="editorial-shell">
              {filteredPosts.length === 0 ? (
                <div className="editorial-card rounded-lg py-20 text-center">
                  <p className="text-lg text-muted-foreground">
                    暂无符合条件的研究笔记
                  </p>
                </div>
              ) : (
                <div className="space-y-8">
                  {featuredPost && (
                    <article className="editorial-panel overflow-hidden rounded-lg">
                      <div className="grid lg:grid-cols-[0.86fr_1.14fr]">
                        <div className="relative min-h-[280px] overflow-hidden bg-[#120d0b] p-8 text-white md:min-h-[380px]">
                          <img
                            src="/images/bitcoin-history-bg.jpg"
                            alt=""
                            aria-hidden="true"
                            className="absolute inset-0 h-full w-full object-cover opacity-[0.36]"
                          />
                          <div className="absolute inset-0 bg-gradient-to-br from-black/82 via-black/56 to-black/20" />
                          <div className="relative flex h-full flex-col justify-between">
                            <Badge className="w-fit rounded-md bg-primary text-primary-foreground">
                              推荐阅读
                            </Badge>
                            <div>
                              <div className="mb-4 flex flex-wrap gap-3 text-sm text-white/[0.72]">
                                <span className="flex items-center gap-1.5">
                                  <Calendar className="h-4 w-4" />
                                  {featuredPost.date}
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <Clock className="h-4 w-4" />
                                  {featuredPost.readTime}
                                </span>
                              </div>
                              <h2 className="text-3xl font-black leading-tight md:text-4xl">
                                {featuredPost.title}
                              </h2>
                            </div>
                          </div>
                        </div>

                        <div className="p-6 md:p-8">
                          <div className="metadata-row">
                            {featuredPost.category}
                          </div>
                          <p className="mt-5 text-lg leading-8 text-muted-foreground">
                            {featuredPost.excerpt}
                          </p>
                          <div className="mt-7 flex flex-wrap gap-2">
                            {featuredPost.tags.slice(0, 5).map(tag => (
                              <Badge
                                key={tag}
                                variant="outline"
                                className="rounded-md"
                              >
                                <Tag className="mr-1 h-3 w-3" />
                                {tag}
                              </Badge>
                            ))}
                          </div>
                          <Button className="mt-8 rounded-md" asChild>
                            <Link href={`/writing/${featuredPost.id}`}>
                              阅读全文
                              <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </article>
                  )}

                  <div className="grid gap-4 md:grid-cols-2">
                    {remainingPosts.map(post => (
                      <article
                        key={post.id}
                        className="editorial-card flex min-h-[300px] flex-col rounded-lg p-6"
                      >
                        <div className="mb-5 flex flex-wrap items-center gap-3">
                          <Badge variant="secondary" className="rounded-md">
                            {post.category}
                          </Badge>
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="h-3.5 w-3.5" />
                            {post.date}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" />
                            {post.readTime}
                          </span>
                        </div>

                        <h3 className="text-2xl font-black leading-tight transition-colors hover:text-primary">
                          <Link href={`/writing/${post.id}`}>{post.title}</Link>
                        </h3>
                        <p className="mt-4 line-clamp-3 leading-7 text-muted-foreground">
                          {post.excerpt}
                        </p>

                        <div className="mt-auto pt-6">
                          <div className="mb-5 flex flex-wrap gap-2">
                            {post.tags.slice(0, 3).map(tag => (
                              <Badge
                                key={tag}
                                variant="outline"
                                className="rounded-md text-xs"
                              >
                                {tag}
                              </Badge>
                            ))}
                          </div>
                          <Link href={`/writing/${post.id}`}>
                            <span className="link-arrow">
                              阅读笔记
                              <ArrowRight className="h-4 w-4" />
                            </span>
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
