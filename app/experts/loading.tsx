"use client";

import { useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";

function inferCoreCapability(q: string): string {
  const text = (q || "").toLowerCase();
  if (/(cfo|finance|financial|fp\&a|fp&a|valuation|model|accounts|bookkeeping|audit|investor|fundraise)/i.test(text)) return "Finance";
  if (/(ai|ml|data|analytics|llm|rag|machine learning|computer vision|nlp|models|genai|chatgpt)/i.test(text)) return "AI & Data";
  if (/(marketing|growth|brand|seo|performance|paid|ads|campaign|content|social|acquisition)/i.test(text)) return "Marketing";
  if (/(ops|operations|process|supply|logistics|warehouse|fulfillment|sop|lean|six sigma)/i.test(text)) return "Operations";
  if (/(legal|compliance|contract|policy|privacy|terms|regulatory)/i.test(text)) return "Legal";
  if (/(product|pm|manager|roadmap|mvp|discovery|ux|ui)/i.test(text)) return "Product";
  if (/(tech|developer|engineer|architect|devops|cloud|software|backend|frontend|fullstack|mobile|infra)/i.test(text)) return "Technology";
  return "Multiple domains";
}

export default function ExpertsLoading() {
  // Avoid reading search params in loading UI to prevent CSR bailout requirement
  const query = "";
  const domain = useMemo(() => inferCoreCapability(query), [query]);

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* Background pattern */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.03%22%3E%3Ccircle%20cx%3D%2230%22%20cy%3D%2230%22%20r%3D%221%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-30"></div>
      
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900/20 to-black"></div>
      
      <section className="relative z-10 border-b border-white/10 bg-gradient-to-b from-black to-gray-900/30">
        <div className="container mx-auto px-4 py-12 sm:py-16">
          <div className="text-center mb-8">
            <p className="text-gray-300 mb-2 max-w-2xl mx-auto text-lg">
              Scanning our vetted network in: <span className="text-white font-semibold">{domain}</span>
            </p>
            <p className="text-gray-400 mb-8 max-w-2xl mx-auto">We handpicked the most relevant experts based on your search and ratings.</p>
          </div>

          {/* Enhanced search form skeleton */}
          <div className="max-w-4xl mx-auto">
            <div className="rounded-3xl border border-white/20 bg-white/5 backdrop-blur-xl shadow-2xl flex items-center gap-3 p-3 sm:p-4">
              <div className="pl-3 sm:pl-4 text-white/70">
                <div className="h-5 w-5 sm:h-6 sm:w-6 bg-white/20 rounded"></div>
              </div>
              <Skeleton className="h-12 sm:h-14 w-full bg-white/10 rounded-xl" />
              <Skeleton className="h-11 sm:h-12 w-32 bg-white/10 rounded-2xl" />
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 container mx-auto px-4 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-72 sm:h-80 rounded-2xl bg-white/10 animate-pulse border border-white/20" />
          ))}
        </div>
      </section>
    </div>
  );
}



