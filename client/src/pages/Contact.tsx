import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { XIcon } from "@/components/XIcon";
import { profile, socialLinks } from "@/site/profile";
import { ArrowRight, Github, Mail, MessageSquare, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const contactMethods = [
  {
    icon: Mail,
    title: "正式沟通",
    description: "开源协作、技术交流、播客采访，建议直接邮件说明背景与目标。",
    action: "发送邮件",
    link: socialLinks.email,
  },
  {
    icon: Github,
    title: "开源协作",
    description: `项目 Issue、PR、文档修正与协议讨论，优先提交到 GitHub ${profile.githubUsername}。`,
    action: "访问 GitHub",
    link: socialLinks.github,
  },
  {
    icon: XIcon,
    title: "X 公开动态",
    description: `查看 sats4tokens、中本聪原档检索与作品置顶目录，可通过 @${profile.xHandle} 联系。`,
    action: "打开置顶目录",
    link: socialLinks.xPinnedDirectory,
  },
];

const usefulContext = [
  "你想讨论的问题、仓库或协议细节",
  "相关链接、PR、复现步骤或原档编号",
  "期望时间线与需要我参与的部分",
  "不接广告、不带单、不讨论币价预测",
];

const topics = [
  "sats4tokens / HTTP 402",
  "Bitcoin Core & Taproot",
  "2008–2010 中本聪原档",
  "MCP 与 Signet 任务轨",
];

export default function Contact() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.message) {
      toast.error("请填写所有必填字段");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      toast.error("请输入有效的邮箱地址");
      return;
    }

    setIsSubmitting(true);

    try {
      const formspreeId = import.meta.env.VITE_FORMSPREE_ID;
      if (!formspreeId) {
        const mailto = `${socialLinks.email}?subject=${encodeURIComponent(
          formData.subject || "来自 bhbtc.xyz 的消息"
        )}&body=${encodeURIComponent(
          `来自: ${formData.name} (${formData.email})\n\n${formData.message}`
        )}`;
        window.location.href = mailto;
        toast.success("已尝试打开邮件客户端，请发送邮件。");
        setIsSubmitting(false);
        return;
      }

      const res = await fetch(`https://formspree.io/f/${formspreeId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        toast.success("消息已发送，我会尽快回复。");
        setFormData({ name: "", email: "", subject: "", message: "" });
      } else {
        toast.error("发送失败，请稍后重试或直接发送邮件。");
      }
    } catch {
      toast.error("网络错误，请稍后重试。");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="editorial-page">
      <Navigation />

      <main className="flex-1 overflow-hidden">
        <section className="workstation-dot-grid relative overflow-hidden pt-28 pb-14 md:pt-32 md:pb-20 border-b border-border">
          <div className="container relative z-10">
            <div className="editorial-shell">
              <div className="max-w-4xl">
                <div className="editorial-eyebrow">
                  <MessageSquare className="h-4 w-4" />
                  Contact
                </div>
                <h1 className="text-3xl font-bold leading-tight md:text-5xl">
                  有明确的问题、仓库或协作方向，可以直接联系。
                </h1>
                <p className="mt-5 max-w-3xl text-base leading-8 text-muted-foreground">
                  欢迎讨论 sats4tokens、HTTP 402 / Cashu 协议集成、Bitcoin Core
                  学习、中本聪原始档案校对与开源写作。{profile.policyZh}。
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-14 md:py-20">
          <div className="container">
            <div className="editorial-shell grid gap-4 md:grid-cols-3">
              {contactMethods.map(method => {
                const Icon = method.icon;
                return (
                  <a
                    key={method.title}
                    href={method.link}
                    target={
                      method.link.startsWith("mailto:") ? undefined : "_blank"
                    }
                    rel={
                      method.link.startsWith("mailto:")
                        ? undefined
                        : "noopener noreferrer"
                    }
                    className="editorial-card rounded-lg p-6"
                  >
                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-md bg-primary/12 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="text-lg font-bold">{method.title}</h2>
                    <p className="mt-2.5 min-h-14 text-sm leading-6 text-muted-foreground">
                      {method.description}
                    </p>
                    <div className="link-arrow mt-4">
                      {method.action}
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  </a>
                );
              })}
            </div>

            <div className="editorial-shell mt-10 grid gap-8 lg:grid-cols-[0.82fr_1.18fr]">
              <div className="editorial-panel rounded-lg p-6 md:p-8">
                <div className="editorial-eyebrow">
                  <Mail className="h-4 w-4" />
                  Before writing
                </div>
                <h2 className="text-2xl font-bold">直接切入正题</h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  技术问题请附上复现步骤、日志或仓库链接。协作请写清目标、时间线与分工。
                </p>
                <div className="mt-6 grid gap-2.5">
                  {usefulContext.map(item => (
                    <div
                      key={item}
                      className="rounded-md border border-border bg-background/60 px-4 py-3 text-sm font-medium"
                    >
                      {item}
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  {topics.map(topic => (
                    <span
                      key={topic}
                      className="rounded-md border border-primary/25 bg-primary/10 px-3 py-1 font-mono text-xs font-semibold text-primary"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              <Card className="rounded-lg border-border bg-card">
                <CardHeader className="p-6 md:p-8">
                  <CardTitle className="flex items-center gap-2 text-2xl font-bold">
                    <MessageSquare className="h-5 w-5 text-primary" />
                    发送消息
                  </CardTitle>
                  <CardDescription>
                    未配置 Formspree 时会自动打开本地邮件客户端
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6 pt-0 md:p-8 md:pt-0">
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="name">
                          称呼 <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="name"
                          name="name"
                          placeholder="你的名字或 ID"
                          value={formData.name}
                          onChange={handleChange}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">
                          邮箱 <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="email"
                          name="email"
                          type="email"
                          placeholder="your@email.com"
                          value={formData.email}
                          onChange={handleChange}
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="subject">主题</Label>
                      <Input
                        id="subject"
                        name="subject"
                        placeholder="想讨论什么问题"
                        value={formData.subject}
                        onChange={handleChange}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="message">
                        消息 <span className="text-destructive">*</span>
                      </Label>
                      <Textarea
                        id="message"
                        name="message"
                        placeholder="请写清楚背景、目标、相关链接和你希望推进的下一步。"
                        value={formData.message}
                        onChange={handleChange}
                        rows={6}
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full rounded-md"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        "发送中..."
                      ) : (
                        <>
                          <Send className="mr-2 h-4 w-4" />
                          发送消息
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
