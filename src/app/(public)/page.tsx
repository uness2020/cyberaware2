import Link from "next/link";
import { Shield, Users, BookOpen, BarChart3 } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">CA</span>
            </div>
            <span className="text-xl font-bold">CyberAware</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login" className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-background border text-sm font-medium hover:bg-muted transition-colors">
              Sign in
            </Link>
            <Link href="/login" className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/80 transition-colors">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="container mx-auto px-4 py-24 text-center">
          <div className="max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Shield className="h-4 w-4" />
              Cybersecurity Awareness Platform
            </div>
            <h1 className="text-5xl font-bold tracking-tight mb-6">
              Empower your team with
              <span className="text-primary"> security awareness</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Enterprise-grade cybersecurity training platform. Keep your organization
              safe with engaging courses, real-time analytics, and AI-powered insights.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link href="/login" className="inline-flex items-center justify-center h-10 px-6 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/80 transition-colors">
                Start Training
              </Link>
              <Link href="#features" className="inline-flex items-center justify-center h-10 px-6 rounded-lg border border-input bg-background text-sm font-medium hover:bg-muted transition-colors">
                Learn More
              </Link>
            </div>
          </div>
        </section>

        <section id="features" className="container mx-auto px-4 py-24">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Everything you need</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A complete platform for managing cybersecurity awareness across your organization
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="bg-card rounded-xl p-6 border shadow-sm">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">Team Management</h3>
              <p className="text-sm text-muted-foreground">
                Organize users into teams, assign managers, and track progress across departments.
              </p>
            </div>
            <div className="bg-card rounded-xl p-6 border shadow-sm">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <BookOpen className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">Interactive Courses</h3>
              <p className="text-sm text-muted-foreground">
                Engaging security awareness courses with videos, quizzes, and certificates.
              </p>
            </div>
            <div className="bg-card rounded-xl p-6 border shadow-sm">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">Analytics Dashboard</h3>
              <p className="text-sm text-muted-foreground">
                Real-time analytics and reporting to measure training effectiveness.
              </p>
            </div>
            <div className="bg-card rounded-xl p-6 border shadow-sm">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">AI-Powered Insights</h3>
              <p className="text-sm text-muted-foreground">
                Smart recommendations and automated coaching for personalized learning.
              </p>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-24">
          <div className="bg-card rounded-2xl border shadow-sm p-12 text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              Join thousands of organizations that trust CyberAware to keep their teams safe.
            </p>
            <Link href="/login" className="inline-flex items-center justify-center h-10 px-6 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/80 transition-colors">
              Start Free Trial
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} CyberAware. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
