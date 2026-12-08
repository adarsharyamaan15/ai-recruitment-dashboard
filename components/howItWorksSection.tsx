import BrandMark from "@/components/BrandMark";
import { BRAND } from "@/lib/brand";
import Image from "next/image";
import { motion } from "framer-motion";
import { UserPlus, Users, CreditCard, User, Award, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function HowItWorksSection() {
  const clientSteps = [
    {
      icon: <UserPlus className="w-8 h-8 text-primary" />,
      title: "Create your profile",
      description: "Signup as a Provider or Consumer."
    },
    {
      icon: <Users className="w-8 h-8 text-primary" />,
      title: "Connect & Match",
      description: "Let our algorithm suggest the best experts for you."
    },
    {
      icon: <CreditCard className="w-8 h-8 text-primary" />,
      title: "Book & Pay",
      description: "Finalize services and checkout securely."
    }
  ];

  const talentSteps = [
    {
      icon: <User className="w-8 h-8" />,
      title: "Apply & Get Vetted",
      description: "Submit your profile and go through our multi-stage vetting process."
    },
    {
      icon: <Award className="w-8 h-8" />,
      title: "Get Matched to Projects",
      description: "Our platform matches you to high-fit, high-impact projects."
    },
    {
      icon: <Briefcase className="w-8 h-8" />,
      title: "Deliver & Earn",
      description: "Work on exciting projects, deliver results, and get paid on time."
    }
  ];

  return (
    <section className="w-full pt-10 pb-16 md:pt-14 md:pb-20 relative overflow-hidden bg-gradient-to-b from-black via-neutral-950 to-black text-neutral-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(231,111,81,0.12),transparent_35%),radial-gradient(circle_at_80%_0%,rgba(255,255,255,0.06),transparent_30%)]" />
      <div className="container mx-auto px-4 relative">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="space-y-8">
            <div className="space-y-3">
              <div className="h-px w-16 bg-gradient-to-r from-[#E76F51] via-[#E76F51]/60 to-transparent rounded-full" />
              <h2 className="font-light text-2xl sm:text-3xl md:text-4xl lg:text-5xl leading-[1.1] tracking-tight">
                Your Journey with{" "}
                <span className="inline-block bg-yellow-300/35 px-1 font-semibold text-white">
                  {BRAND.name}
                </span>
              </h2>
              <p className="text-neutral-400 max-w-xl">
                A streamlined path for clients and experts, from first hello to delivery.
              </p>
            </div>

            <div className="space-y-12">
              {/* Client Journey */}
              <div className="space-y-6">
                <h3 className="text-lg sm:text-xl font-semibold text-[#E76F51]">For Clients</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {clientSteps.map((step, index) => (
                    <motion.div
                      key={step.title}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      viewport={{ once: true }}
                      className="relative"
                    >
                      <div className="absolute -top-3 -left-3 z-20 w-9 h-9 rounded-full bg-white/15 border border-white/20 text-white flex items-center justify-center font-semibold shadow-lg shadow-black/40">
                        {index + 1}
                      </div>

                      <div className="bg-neutral-900/70 border border-white/5 rounded-xl p-6 shadow-[0_20px_70px_-50px_rgba(0,0,0,0.8)] h-full backdrop-blur-sm">
                        <div className="mb-4 text-[#E76F51]">{step.icon}</div>
                        <h3 className="text-lg font-semibold mb-2 text-white">{step.title}</h3>
                        <p className="text-neutral-400">{step.description}</p>
                      </div>

                      {index < clientSteps.length - 1 && (
                        <div className="hidden md:block absolute top-1/2 -right-4 w-8 h-0.5 bg-white/20" />
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Talent Journey */}
              <div className="space-y-6">
                <h3 className="text-lg sm:text-xl font-semibold text-[#9D7EFF]">For Experts</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {talentSteps.map((step, index) => (
                    <motion.div
                      key={step.title}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      viewport={{ once: true }}
                      className="relative"
                    >
                      <div className="absolute -top-3 -left-3 z-20 w-9 h-9 rounded-full bg-[#9D7EFF] text-white flex items-center justify-center font-semibold shadow-lg shadow-[#9D7EFF]/30">
                        {index + 1}
                      </div>

                      <div className="bg-neutral-900/70 border border-white/5 rounded-xl p-6 shadow-[0_20px_70px_-50px_rgba(0,0,0,0.8)] h-full backdrop-blur-sm">
                        <div className="mb-4 text-[#9D7EFF]">{step.icon}</div>
                        <h3 className="text-lg font-semibold mb-2 text-white">{step.title}</h3>
                        <p className="text-neutral-400">{step.description}</p>
                      </div>

                      {index < talentSteps.length - 1 && (
                        <div className="hidden md:block absolute top-1/2 -right-4 w-8 h-0.5 bg-white/20" />
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                viewport={{ once: true }}
                className="pt-4"
              >
                <Button
                  asChild
                  size="lg"
                  className="px-6 py-2.5 text-base font-medium bg-white text-black hover:bg-neutral-200"
                >
                  <Link href="/how-it-works#client-journey">Learn More</Link>
                </Button>
              </motion.div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-6 bg-gradient-to-b from-[#E76F51]/20 via-transparent to-transparent blur-3xl opacity-80" />
            <div className="relative w-full max-w-sm lg:max-w-md ml-auto">
              <div className="aspect-[9/16] overflow-hidden rounded-3xl border border-white/10 bg-neutral-900 shadow-[0_30px_120px_-60px_rgba(0,0,0,0.9)]">
                <div
                  aria-hidden
                  className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(79,70,229,0.55),transparent_55%),radial-gradient(circle_at_75%_80%,rgba(14,165,233,0.45),transparent_55%)]"
                >
                  <BrandMark className="h-20 w-20 text-white opacity-90 drop-shadow-2xl" />
                </div>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />
              </div>
              <p className="mt-4 text-sm text-neutral-400 text-right">See the flow in action</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
} 