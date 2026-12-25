import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Github, Sun, Moon, Menu } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { primaryNavigation } from "@/site/routes";
import { profile, socialLinks } from "@/site/profile";
import { XIcon } from "@/components/XIcon";

export default function Navigation() {
  const [location] = useLocation();
  const { theme, toggleTheme, switchable } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = primaryNavigation;

  const ThemeToggle = () =>
    switchable ? (
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleTheme}
        className="hover:bg-muted relative"
        aria-label="切换主题"
      >
        <AnimatePresence mode="wait" initial={false}>
          {theme === "dark" ? (
            <motion.span
              key="moon"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="absolute"
            >
              <Moon className="w-4 h-4" />
            </motion.span>
          ) : (
            <motion.span
              key="sun"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="absolute"
            >
              <Sun className="w-4 h-4" />
            </motion.span>
          )}
        </AnimatePresence>
      </Button>
    ) : null;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/92 backdrop-blur-md transition-colors duration-200">
      <div className="container mx-auto">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer group">
              <div className="flex h-8 w-8 items-center justify-center rounded border border-primary/40 bg-primary/12 font-mono text-sm font-bold text-primary">
                ₿
              </div>
              <div className="leading-none">
                <span className="block font-mono text-sm font-bold tracking-tight text-foreground group-hover:text-primary transition-colors duration-150">
                  @{profile.handle}
                </span>
                <span className="text-[10px] font-mono text-muted-foreground">
                  bhbtc.xyz
                </span>
              </div>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-6">
            {navItems.map(item => (
              <Link key={item.path} href={item.path}>
                <span
                  className={`text-sm font-medium transition-colors duration-150 cursor-pointer ${
                    (
                      item.path === "/"
                        ? location === "/"
                        : location === item.path ||
                          location.startsWith(`${item.path}/`)
                    )
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            ))}
          </div>

          {/* Right side: social + theme + mobile menu */}
          <div className="flex shrink-0 items-center gap-1 pl-2">
            <Button
              variant="ghost"
              size="icon"
              asChild
              className="hidden md:flex hover:text-primary hover:bg-muted"
            >
              <a
                href={socialLinks.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
              >
                <Github className="w-4 h-4" />
              </a>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              asChild
              className="hidden md:flex hover:text-primary hover:bg-muted"
            >
              <a
                href={socialLinks.x}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X"
              >
                <XIcon className="w-4 h-4" />
              </a>
            </Button>

            <ThemeToggle />

            {/* Mobile hamburger */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden hover:bg-muted"
                  aria-label="菜单"
                >
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-64 pt-12">
                <SheetTitle className="sr-only">站点导航</SheetTitle>
                <SheetDescription className="sr-only">
                  切换工作站、研究写作、开源项目、关于与联系页面
                </SheetDescription>
                <div className="flex flex-col gap-1">
                  {navItems.map(item => (
                    <Link key={item.path} href={item.path}>
                      <span
                        onClick={() => setMobileOpen(false)}
                        className={`block px-4 py-3 rounded-md text-sm font-medium cursor-pointer transition-colors duration-150 ${
                          (
                            item.path === "/"
                              ? location === "/"
                              : location === item.path ||
                                location.startsWith(`${item.path}/`)
                          )
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        {item.label}
                      </span>
                    </Link>
                  ))}

                  <div className="mt-6 pt-6 border-t border-border flex items-center gap-2 px-4">
                    <Button
                      variant="ghost"
                      size="icon"
                      asChild
                      className="hover:text-primary hover:bg-muted"
                    >
                      <a
                        href={socialLinks.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="GitHub"
                      >
                        <Github className="w-4 h-4" />
                      </a>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      asChild
                      className="hover:text-primary hover:bg-muted"
                    >
                      <a
                        href={socialLinks.x}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="X"
                      >
                        <XIcon className="w-4 h-4" />
                      </a>
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
}
