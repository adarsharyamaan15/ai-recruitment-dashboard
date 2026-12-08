"use client";
import { BRAND } from "@/lib/brand";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MessageSquare, Calendar, ArrowLeft, Globe, Github, Linkedin, Twitter } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import Head from "next/head";

interface Experience {
  id: string;
  title: string;
  company: string;
  description: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

interface Project {
  id: string;
  name: string;
  description: string;
  link?: string;
  technologies: string[];
}

interface Talent {
  id: string;
  userId: string;
  name: string;
  email: string;
  profileImage?: string;
  bio: string;
  experience: string;
  expertise: string;
  location: string;
  socials: {
    website?: string;
    github?: string;
    linkedin?: string;
    twitter?: string;
  };
  videoUrl?: string;
  experiences: Experience[];
  projects: Project[];
  isMatched?: boolean;
}

interface PageProps {
  params: Promise<{ talentId: string }>;
}

export default function TalentProfile({ params }: PageProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [talent, setTalent] = useState<Talent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolvedParams, setResolvedParams] = useState<{ talentId: string } | null>(null);

  useEffect(() => {
    const resolveParams = async () => {
      const resolved = await params;
      setResolvedParams(resolved);
    };
    resolveParams();
  }, [params]);

  useEffect(() => {
    const fetchTalentData = async () => {
      if (!resolvedParams) return;
      
      try {
        const response = await fetch(`/api/talents/${resolvedParams.talentId}`);
        if (!response.ok) throw new Error("Failed to fetch talent data");
        const data = await response.json();
        setTalent(data);
      } catch (err) {
        setError("Failed to load talent profile");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTalentData();
  }, [resolvedParams]);

  const handleChatClick = () => {
    if (!session?.user?.id) {
      router.push("/login");
      return;
    }
    router.push(`/consumer-dashboard?chat=${talent?.userId}`);
  };

  const handleBookClick = () => {
    // TODO: Implement booking functionality
    console.log("Book talent:", talent?.id);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (error || !talent) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg text-red-600 mb-4">{error || "Talent not found"}</div>
          <Link href="/consumer-dashboard">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const getSectorColor = (sector: string): string => {
    const sectorColors: Record<string, string> = {
      'Tech': 'bg-blue-100 text-blue-800',
      'Design': 'bg-purple-100 text-purple-800',
      'Finance': 'bg-green-100 text-green-800',
      'Marketing': 'bg-pink-100 text-pink-800',
      'Sales': 'bg-orange-100 text-orange-800',
      'HR': 'bg-yellow-100 text-yellow-800',
      'Legal': 'bg-red-100 text-red-800',
      'Healthcare': 'bg-teal-100 text-teal-800',
      'Education': 'bg-indigo-100 text-indigo-800',
    };

    return sectorColors[sector] || 'bg-gray-100 text-gray-800';
  };

  const sector = (talent.expertise || '').split(',')[0] || '';
  const skills = (talent.expertise || '').split(',').filter(Boolean).map(s => s.trim());
  const experiences = Array.isArray(talent.experiences) ? talent.experiences : [];
  const projects = Array.isArray(talent.projects) ? talent.projects : [];

  return (
    <>
      <Head>
        <title>{`${talent.name} | ${BRAND.name}`}</title>
      </Head>

      <div className="min-h-screen bg-gray-50">
        {/* Back Button */}
        <div className="container mx-auto px-4 py-4">
          <Link href="/consumer-dashboard">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <div className="container mx-auto px-4 py-8">
          {/* Hero Section */}
          <Card className="mb-8">
            <CardContent className="p-8">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
                <Avatar className="h-32 w-32">
                  <AvatarImage src={talent.profileImage} alt={talent.name} />
                  <AvatarFallback className="text-3xl">{talent.name[0]}</AvatarFallback>
                </Avatar>

                <div className="flex-1 text-center md:text-left">
                  <div className="flex flex-col md:flex-row md:items-center gap-4 mb-4">
                    <h1 className="text-3xl font-bold">{talent.name}</h1>
                    <Badge 
                      variant="secondary" 
                      className={cn("text-sm font-medium", getSectorColor(sector))}
                    >
                      {sector}
                    </Badge>
                  </div>

                  <p className="text-gray-600 mb-6 max-w-2xl">
                    {talent.bio}
                  </p>

                  <div className="flex flex-wrap gap-4 justify-center md:justify-start">
                    {talent.socials.website && (
                      <a href={talent.socials.website} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="icon">
                          <Globe className="h-4 w-4" />
                        </Button>
                      </a>
                    )}
                    {talent.socials.github && (
                      <a href={talent.socials.github} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="icon">
                          <Github className="h-4 w-4" />
                        </Button>
                      </a>
                    )}
                    {talent.socials.linkedin && (
                      <a href={talent.socials.linkedin} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="icon">
                          <Linkedin className="h-4 w-4" />
                        </Button>
                      </a>
                    )}
                    {talent.socials.twitter && (
                      <a href={talent.socials.twitter} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="icon">
                          <Twitter className="h-4 w-4" />
                        </Button>
                      </a>
                    )}
                  </div>

                  <div className="flex gap-4 mt-6 justify-center md:justify-start">
                    <Button
                      className="flex-1 md:flex-none"
                      onClick={handleChatClick}
                    >
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Chat Now
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1 md:flex-none"
                      onClick={handleBookClick}
                    >
                      <Calendar className="h-4 w-4 mr-2" />
                      Book Talent
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Skills Section */}
          <Card className="mb-8">
            <CardContent className="p-8">
              <h2 className="text-2xl font-bold mb-4">Skills & Expertise</h2>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="text-sm px-3 py-1"
                  >
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Experience Timeline */}
          <Card className="mb-8">
            <CardContent className="p-8">
              <h2 className="text-2xl font-bold mb-6">Experience</h2>
              <div className="space-y-6">
                {experiences.map((exp) => (
                  <div key={exp.id} className="relative pl-8 border-l-2 border-gray-200">
                    <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-blue-600" />
                    <div className="mb-2">
                      <h3 className="text-lg font-semibold">{exp.title}</h3>
                      <p className="text-gray-600">{exp.company}</p>
                      <p className="text-sm text-gray-500">
                        {exp.startDate} - {exp.isCurrent ? "Present" : exp.endDate}
                      </p>
                    </div>
                    <p className="text-gray-600">{exp.description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Projects Section */}
          {projects.length > 0 && (
            <Card>
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold mb-6">Projects</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {projects.map((project) => (
                    <Card key={project.id}>
                      <CardContent className="p-6">
                        <h3 className="text-lg font-semibold mb-2">{project.name}</h3>
                        <p className="text-gray-600 mb-4">{project.description}</p>
                        <div className="flex flex-wrap gap-2 mb-4">
                          {project.technologies.map((tech, index) => (
                            <Badge
                              key={index}
                              variant="outline"
                              className="text-xs"
                            >
                              {tech}
                            </Badge>
                          ))}
                        </div>
                        {project.link && (
                          <a
                            href={project.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline text-sm"
                          >
                            View Project →
                          </a>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
} 