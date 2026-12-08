"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Download, 
  Eye, 
  Search, 
  FileText, 
  Calendar,
  User,
  Mail,
  Phone,
  Filter
} from "lucide-react";
import { format } from "date-fns";

interface CVData {
  id: string;
  userId: string;
  fileName: string | null;
  fileSize: number | null;
  uploadedAt: string | null;
  hasContent: boolean;
  hasData: boolean;
  contentLength: number;
  url: string | null;
  user: {
    name: string | null;
    email: string;
    role: string;
  };
  createdAt: string;
  updatedAt: string;
}

export default function CVManagementPage() {
  const [cvs, setCvs] = useState<CVData[]>([]);
  const [filteredCVs, setFilteredCVs] = useState<CVData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"date" | "name" | "size">("date");

  useEffect(() => {
    fetchCVs();
  }, []);

  useEffect(() => {
    filterAndSortCVs();
  }, [cvs, searchTerm, statusFilter, sortBy]);  

  const fetchCVs = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/admin/cvs");
      if (!response.ok) {
        throw new Error("Failed to fetch CVs");
      }
      const result = await response.json();
      console.log('Fetched CV data:', result);
      setCvs(result.cvs || []);
    } catch (error) {
      console.error("Error fetching CVs:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterAndSortCVs = () => {
    let filtered = cvs.filter((cv) => {
      const matchesSearch = 
        cv.user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cv.user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cv.fileName?.toLowerCase().includes(searchTerm.toLowerCase());
      
      // Since we don't have status in the new API, we'll filter by role or show all
      const matchesStatus = statusFilter === "all" || 
        (statusFilter === "APPROVED" && cv.hasData) ||
        (statusFilter === "PENDING" && !cv.hasData);
      
      return matchesSearch && matchesStatus;
    });

    // Sort CVs
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return (a.user.name || "").localeCompare(b.user.name || "");
        case "size":
          return (b.fileSize || 0) - (a.fileSize || 0);
        case "date":
        default:
          return new Date(b.uploadedAt || b.createdAt || "").getTime() - new Date(a.uploadedAt || a.createdAt || "").getTime();
      }
    });

    setFilteredCVs(filtered);
  };

  const downloadCV = async (userId: string, fileName: string) => {
    try {
      console.log('Downloading CV for user:', userId, 'filename:', fileName);
      const response = await fetch(`/api/provider/cv/${userId}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to download CV");
      }
      
      const blob = await response.blob();
      console.log('CV blob downloaded, size:', blob.size);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      console.log('CV download completed successfully');
    } catch (error) {
      console.error("Error downloading CV:", error);
      alert(`Failed to download CV: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const viewCV = async (userId: string) => {
    try {
      console.log('Opening CV for user:', userId);
      // First check if CV exists
      const response = await fetch(`/api/provider/cv/${userId}`, { method: 'HEAD' });
      if (!response.ok) {
        const errorResponse = await fetch(`/api/provider/cv/${userId}`);
        const errorData = await errorResponse.json();
        throw new Error(errorData.error || "CV not found");
      }
      
      // Open in new tab if CV exists
      window.open(`/api/provider/cv/${userId}`, "_blank");
    } catch (error) {
      console.error("Error viewing CV:", error);
      alert(`Failed to view CV: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return "Unknown";
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + " " + sizes[i];
  };



  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 lg:p-6">
      <div className="mb-4 lg:mb-6">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">CV Management</h1>
        <p className="text-sm lg:text-base text-gray-600">
          View and manage all CV files uploaded by providers
        </p>
      </div>

      {/* Filters and Search */}
      <Card className="mb-4 lg:mb-6">
        <CardContent className="p-4 lg:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name, email, or filename..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All CVs</option>
              <option value="APPROVED">Has CV Data</option>
              <option value="PENDING">No CV Data</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "date" | "name" | "size")}
              className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="date">Sort by Date</option>
              <option value="name">Sort by Name</option>
              <option value="size">Sort by Size</option>
            </select>

            <Button onClick={fetchCVs} variant="outline">
              <Filter className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* CV List */}
      <div className="grid gap-4">
        {filteredCVs.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600">No CV files found</p>
            </CardContent>
          </Card>
        ) : (
          filteredCVs.map((cv) => (
            <Card key={cv.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 lg:p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-3">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-gray-500" />
                        <span className="font-semibold text-gray-900 text-sm lg:text-base">
                          {cv.user.name || "No name provided"}
                        </span>
                      </div>
                      <Badge className={cv.hasData ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"} style={{ width: 'fit-content' }}>
                        {cv.hasData ? "Has CV" : "No CV"}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 text-xs lg:text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        <span>{cv.user.email}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span className="capitalize">{cv.user.role.toLowerCase()}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        <span>{cv.fileName || "No file"}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>
                          {cv.uploadedAt 
                            ? format(new Date(cv.uploadedAt), "MMM d, yyyy")
                            : format(new Date(cv.createdAt), "MMM d, yyyy")
                          }
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 text-xs text-gray-500 grid grid-cols-2 gap-2">
                      <div>File size: {formatFileSize(cv.fileSize)}</div>
                      <div>Content: {cv.hasContent ? `${cv.contentLength} chars` : "No content"}</div>
                      <div>Status: {cv.hasData ? "CV Available" : "No CV"}</div>
                      <div>Format: {cv.fileName ? cv.fileName.split('.').pop()?.toUpperCase() : "Unknown"}</div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 sm:ml-4 mt-3 sm:mt-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => viewCV(cv.userId)}
                      title="View CV"
                      disabled={!cv.hasData}
                      className="flex-1 sm:flex-none"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">View</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => downloadCV(cv.userId, cv.fileName || "cv.pdf")}
                      title="Download CV"
                      disabled={!cv.hasData}
                      className="flex-1 sm:flex-none"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">Download</span>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Summary */}
      <Card className="mt-4 lg:mt-6">
        <CardContent className="p-3 lg:p-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 text-xs lg:text-sm text-gray-600">
            <span>Showing {filteredCVs.length} of {cvs.length} provider profiles</span>
            <span className="text-center sm:text-right">
              CVs available: {cvs.filter(cv => cv.hasData).length} | Total size: {formatFileSize(cvs.reduce((sum, cv) => sum + (cv.fileSize || 0), 0))}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 