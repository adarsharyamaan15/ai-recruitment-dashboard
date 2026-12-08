"use client";
import { AUTHOR, BRAND } from "@/lib/brand";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";

export default function HelpCenterPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", company: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    // Here you would handle sending the form data to your backend or email service
  };

  return (
    <main className="min-h-screen bg-black flex items-center justify-center py-20">
      <div className="container mx-auto px-4 flex flex-col md:flex-row items-center gap-12 md:gap-24">
        {/* Left: Headline */}
        <div className="flex-1 text-center md:text-left">
          <h1 className="text-5xl md:text-6xl font-bold text-white leading-tight mb-4">
            Get in Touch<br />
            <span className="font-normal">with Us</span>
          </h1>
          <p className="text-gray-400 text-lg max-w-md mx-auto md:mx-0">
            The more we know, the better we can help.
          </p>
        </div>
        {/* Right: Contact Card */}
        <div className="flex-1 max-w-lg w-full">
          <Card className="bg-white border border-gray-200 shadow-xl rounded-2xl">
            <CardContent className="p-8">
              <h2 className="text-black text-xl font-semibold mb-6">Contact Information</h2>
              <div className="mb-6 text-gray-700 text-base leading-relaxed">
                {BRAND.name} is an open-source project. Questions, bug reports and feature ideas are handled in the open on GitHub.
              </div>
              <div className="border-t border-gray-200 pt-6 text-gray-600 text-sm space-y-2">
                <div className="mb-3 font-semibold text-black text-base">Get help</div>
                <div className="text-gray-700">Issues: <a href={BRAND.issuesUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 hover:underline transition-colors">github.com/{AUTHOR.githubHandle}/ai-recruitment-dashboard/issues</a></div>
                <div className="text-gray-700">Created by <a href={AUTHOR.githubUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 hover:underline transition-colors">{AUTHOR.name}</a></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
} 