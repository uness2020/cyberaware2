import Link from "next/link";
import { Shield, Users, BookOpen, BarChart3 } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <header className="border-b border-white/[0.06] bg-[#0a0a0a]/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/[0.08] flex items-center justify-center">
              <Shield className="h-5 w-5 text-zinc-200" />
            </div>
            <span className="text-xl font-bold text-zinc-100">CyberAware</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login" className="inline-flex items-center justify-center h-10 px-4 rounded-lg border border-white/[0.08] bg-white/[0.04] text-sm font-medium text-zinc-300 hover:bg-white/[0.08] transition-colors">
              Sign in
            </Link>
            <Link href="/login" className="inline-flex items-center justify-center h-10 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="container mx-auto px-4 py-24 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-zinc-100 mb-6 tracking-tight">
            Security Awareness
            <br />
            <span className="text-zinc-200">Made Simple</span>
          </h1>
          <p className="text-zinc-400 text-lg max-w-2xl mx-auto mb-10">
            Train your team to recognize and respond to cyber threats with
            interactive courses, quizzes, and progress tracking.
          </p>
          <Link href="/login" className="inline-flex items-center justify-center h-12 px-8 rounded-lg bg-primary text-primary-foreground text-base font-medium hover:bg-primary/90 transition-colors">
            Start Training Now
          </Link>
        </section>

        <section className="container mx-auto px-4 py-20 border-t border-white/[0.06]">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-[#141414] border border-white/[0.08] rounded-xl p-8">
              <div className="w-12 h-12 rounded-lg bg-white/[0.04] flex items-center justify-center mb-5">
                <BookOpen className="h-6 w-6 text-zinc-300" />
              </div>
              <h3 className="text-lg font-semibold text-zinc-100 mb-2">Interactive Courses</h3>
              <p className="text-zinc-400 text-sm">
                Video, article, and PDF-based courses covering phishing, social engineering, and more.
              </p>
            </div>
            <div className="bg-[#141414] border border-white/[0.08] rounded-xl p-8">
              <div className="w-12 h-12 rounded-lg bg-white/[0.04] flex items-center justify-center mb-5">
                <Users className="h-6 w-6 text-zinc-300" />
              </div>
              <h3 className="text-lg font-semibold text-zinc-100 mb-2">Team Management</h3>
              <p className="text-zinc-400 text-sm">
                Organize employees into teams, assign roles, and track organization-wide compliance.
              </p>
            </div>
            <div className="bg-[#141414] border border-white/[0.08] rounded-xl p-8">
              <div className="w-12 h-12 rounded-lg bg-white/[0.04] flex items-center justify-center mb-5">
                <BarChart3 className="h-6 w-6 text-zinc-300" />
              </div>
              <h3 className="text-lg font-semibold text-zinc-100 mb-2">Progress Tracking</h3>
              <p className="text-zinc-400 text-sm">
                Monitor quiz scores, course completion rates, and generate compliance reports.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] py-8">
        <div className="container mx-auto px-4 text-center text-zinc-500 text-sm">
          CyberAware — Security Awareness Training Platform
        </div>
      </footer>
    </div>
  );
}
